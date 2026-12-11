const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {PDFDocument}=require('pdf-lib');
const {inspect}=require('../services/manufacturerCopyVerificationService');
const {compactVerification,retryManufacturerCopy,POLICY}=require('../services/productDocumentVerificationService');
const {documentDecisionView}=require('../services/assistantDecisionViewService');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {writeJson,readJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {realVerification}=require('./helpers/productVerificationFixture');
const {scopes}=require('../src/api/schemas');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const target={listId:'devices',position:1,manufacturer:'Maker',model:'A-100',variant:''};
const pageUrl='https://maker.example/product/A-100',sourceUrl='https://merchant.example/A-100.pdf';
const profiles={maker:{domains:['maker.example']}};
const sheet=(patch={})=>({pages:[{page:1,text:'Data sheet\nCopyright Maker GmbH\nSKU: A-100\nColour: red\nVoltage: 24 V',...patch}],totalPages:1,truncated:false});
function result(e=sheet(),t=target){return inspect(e,[t],profiles);}
test('Zusatzquelle: PDF-eigener Herausgeber, Artikel und Variante statt erfundener Herstellerverlinkung',()=>{
 let r=result(sheet(),{...target,variant:'24 V · rot'});assert.equal(r.match.state,'matched');assert.equal(r.match.targets[0].via,'pdf_article');
 for(const variant of ['12 V','blau'])assert.equal(result(sheet(),{...target,variant}).match.state,'unclear');
 for(const model of ['A-1000','A-100-FM','A100'])assert.equal(result(sheet(),{...target,model}).match.state,'unclear');
 for(const text of ['Data sheet\nManufacturer: Maker\nSKU: A-100\nColour: red\nVoltage: 24 V','Data sheet\nSKU: A-100\nColour: red\nVoltage: 24 V'])assert.equal(result(sheet({text})).reason,'COPY_PUBLISHER_UNCONFIRMED');
});
test('Katalog, Anleitung, Händlerausdruck, beschnittene Auswertung und fremde Varianten bleiben gesperrt',()=>{
 for(const label of ['Product catalogue','Katalogauszug','Installation instructions','In den Warenkorb']){const r=result(sheet({text:label+'\n'+sheet().pages[0].text}));assert.ok(r.reason,label);}
 assert.equal(result({...sheet(),truncated:true}).reason,'PDF_FULL_READ_INCOMPLETE');
 assert.equal(result({...sheet(),extraction:{complete:false}}).reason,'PDF_FULL_READ_INCOMPLETE');
 assert.equal(result(sheet({text:sheet().pages[0].text+'\nSKU: A-100\nColour: blue\nVoltage: 12 V'})).match.state,'unclear');
});
test('Einzelproduktkopf behält Typ, Bestellnummer und GTIN; Beschreibungen liefern keine Varianten',()=>{
 const rows=[['Extended Product Type','A-100'],['Product ID','SKU-17'],['EAN','4016779549691'],['Voltage','24 V']].map(([a,b])=>({cells:[{text:a,x:0},{text:b,x:100}]}));
 const e=sheet({text:'PRODUCT-DETAILS\nCopyright Maker GmbH\nTechnical\nAvailable in blue and red, 12 V or 24 V',tableLines:rows});
 assert.equal(result(e,{...target,variant:'24 V',storedArticleNumber:'SKU-17',storedProductGtin:'04016779549691'}).match.state,'matched');
 assert.equal(result(e,{...target,variant:'12 V'}).match.state,'unclear');
 assert.equal(result(e,{...target,variant:'blau'}).match.state,'unclear');
 assert.equal(result(e,{...target,storedArticleNumber:'SKU-18'}).match.targets[0].reason,'document_order_number_unconfirmed');
 assert.equal(result(e,{...target,storedProductGtin:'04016779549707'}).match.targets[0].reason,'document_product_gtin_conflict');
 const changed=structuredClone(e);changed.pages[0].tableLines.push(rows[0]);changed.pages[0].tableLines[changed.pages[0].tableLines.length-1]={cells:[{text:'Type',x:0},{text:'OTHER',x:100}]};assert.ok(result(changed).reason);
});
test('Eigene Administratorprofile behalten Vorrang vor ergänzten Konzernnamen',()=>{
 const policy=require('../services/manufacturerSourcePolicy');assert.ok(policy.publisherNames('Busch-Jäger').includes('ABB'));assert.ok(!policy.publisherNames('Busch-Jäger',{'Busch-Jäger':{domains:['busch.example'],names:['Busch-Jäger']}}).includes('ABB'));
});
test('Wiederholte Kürzung und GUI erhalten externe Herkunft und bestätigen keine offizielle Quelle',()=>{
 const r=compactVerification({policy:POLICY,state:'matched',source:{assurance:'external_manufacturer_copy',finalUrl:sourceUrl,linked:false,manualSourceReviewRequired:true},targets:[]});
 assert.deepEqual(compactVerification(r),r);assert.equal(r.sourceLinkConfirmed,false);assert.equal(r.sourceOrigin,sourceUrl);
 const view=documentDecisionView({state:'pending',productVerification:r});assert.equal(view.external,true);assert.equal(view.kind,'source');assert.match(view.checks[0],/Externe/);
});
test('Alte reine Link-Sperre mit eigener Herstellerseite und externer PDF öffnet genau einmal',()=>{
 const r={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v29',blockerCode:'PDF_LINK_UNCONFIRMED',reason:'pdf_not_linked_by_manufacturer',sources:['https://new.abb.com/product','https://cdn-reichelt.de/x.pdf']},t={manufacturer:'ABB'};
 assert.equal(retryManufacturerCopy(r,t),true);
 for(const patch of [{verificationPolicy:POLICY},{reason:'variant_not_confirmed'},{reason:'SOURCE_HTTP_ERROR'},{sources:[r.sources[1]]},{outcome:'not_found'}])assert.equal(retryManufacturerCopy({...r,...patch},t),false);
});
async function setup(){
 let bytes;
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Elektroinstallation / DIN VDE 0100';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Maker',typ:'A-100',custom:'erhalten'},{pos:2,hersteller:'Maker',typ:'A-100',farbe:'blau'}]}]);
  await writeJson(path.join(root,'config/manufacturerSources.json'),profiles);
  const pdf=await PDFDocument.create();pdf.addPage().drawText('Data sheet\nCopyright Maker GmbH\nSKU: A-100\nColour: red\nVoltage: 24 V',{x:40,y:700});bytes=Buffer.from(await pdf.save());
  await fs.writeFile(path.join(root,'source.pdf'),bytes);await fs.writeFile(path.join(root,'source.html'),'<h1>Maker A-100</h1>');
  await writeJson(path.join(root,'product-source-fixture.json'),{[sourceUrl]:'source.pdf',[pageUrl]:'source.html'});
 }});
 const assistant=createDocumentAssistantService(f.root,{db:f.db,verificationService:realVerification(f.root)}),job=assistant.create('alice','same',{instruction:'Synthetische Herstellerkopie und manuelle Einzelprüfung testen.'});
 const token=f.makeToken('alice',{scopes}).token;
 const metadata={sourceKind:'manufacturer_copy',title:'A-100 Datenblatt',category:'Datenblätter',sourceLabel:'Maker über Händler',reason:'Externe Herstellerfassung separat prüfen.',manufacturerPageUrl:pageUrl,sourceUrl,deviceReferences:[target]};
 return {...f,assistant,job,token,metadata,bytes};
}
test('API und MCP prüfen und schlagen fertige PDFs vor; keine aktiven Daten/Freigaben werden verändert',async()=>{
 const f=await setup();let mcp;try{
  const files=dataFilesForProject(f.root,'alice','same'),before=await readJson(files.geraetelisten),attachments=await readJson(files.anhaenge),route='/projects/same/assistant/jobs/'+f.job.id+'/manufacturer-documents';
  let r=await f.request(route,{token:f.token,method:'POST',body:{mode:'check',metadata:f.metadata}});assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.data.state,'matched');assert.equal(r.data.data.proposalCreated,false);
  mcp=mcpClient(f.base,f.token,true);await mcp.initialize();const call=async args=>(await mcp.rpc('tools/call',{name:'edoku_propose_document',arguments:args})).result;let reply=await call({projectId:'same',jobId:f.job.id,mode:'check',metadata:f.metadata});assert.equal(reply.isError,undefined,JSON.stringify(reply));assert.equal(reply.structuredContent.data.verification.sourceAssurance,'external_manufacturer_copy');
  r=await f.request(route,{token:f.token,method:'POST',body:{metadata:f.metadata}});assert.equal(r.status,201,JSON.stringify(r.data));const doc=r.data.data;assert.equal(doc.state,'pending');assert.equal(doc.sha256,sha(f.bytes));assert.equal(doc.productVerification.manualSourceReviewRequired,true);
  reply=await call({projectId:'same',jobId:f.job.id,metadata:f.metadata});assert.equal(reply.isError,undefined,JSON.stringify(reply));assert.equal(reply.structuredContent.data.id,doc.id);
  assert.equal(f.assistant.get('alice',f.job.id).documents.length,1);assert.deepEqual(await readJson(files.geraetelisten),before);assert.deepEqual(await readJson(files.anhaenge),attachments);assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
  for(const [patch,reason] of [[{sourceKind:'manufacturer'},'pdf_not_linked_by_manufacturer'],[{category:'Bedienungsanleitungen'},'COPY_INPUT_UNSUPPORTED'],[{manufacturerPageUrl:'https://merchant.example/product'},'manufacturer_source_unconfirmed'],[{deviceReferences:[{...target,position:2,variant:'blau'}]},'variant_not_confirmed']]){r=await f.request(route,{token:f.token,method:'POST',body:{mode:'check',metadata:{...f.metadata,...patch}}});assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.data.state,'unclear',JSON.stringify(r.data));assert.equal(r.data.data.verification.reason,reason);}
 }finally{await mcp?.close();await f.cleanup();}
});
test('GUI fordert zusätzliche Quellenbestätigung und prüft genau die gesichteten gespeicherten Bytes',async()=>{
 const f=await setup();try{
  const doc=await f.assistant.propose('alice',f.job.id,f.metadata,{buffer:f.bytes,originalName:'source.pdf'});
  const cookies=new Map(),browser=async(url,options={})=>{const r=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of r.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return r;};
  let html=await(await browser('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];await browser('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:f.password,_csrf:csrf})});
  const base='/assistent/auftraege/'+f.job.id+'/dateien/'+doc.id;
  html=await(await browser(base)).text();csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];assert.match(html,/Externe Quelle und Herstellerfassung/);assert.match(html,/name="browserSourceReviewed" required/);assert.doesNotMatch(html,/Herstellerquelle und Artikelzuordnung bestätigt/);
  const revision=async()=>(await f.request('/projects/same',{token:f.token})).etag.slice(1,-1);
  const approve=async(extra={})=>browser(base+'/uebernehmen',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({_csrf:csrf,_projectRevision:await revision(),revision:await revision(),title:doc.title,category:'Datenblätter',sha256:doc.sha256,reviewed:'on',...extra})});
  assert.equal((await approve({browserSourceReviewed:'on'})).status,409,'Sichtung bleibt erforderlich');await(await browser(base+'/inhalt')).arrayBuffer();
  let r=await approve();assert.equal(r.status,409);assert.match(await r.text(),/COPY_SOURCE_REVIEW_REQUIRED/);
  await fs.writeFile(path.join(f.root,'source.pdf'),Buffer.from('Changed external source'));
  const sql=f.db.prepare('SELECT metadata FROM document_proposals WHERE id=?').get(doc.id),saved=JSON.parse(sql.metadata),forged=structuredClone(saved);forged.productVerification.sha256='0'.repeat(64);
  f.db.prepare('UPDATE document_proposals SET metadata=? WHERE id=?').run(JSON.stringify(forged),doc.id);r=await approve({browserSourceReviewed:'on'});assert.equal(r.status,422);
  f.db.prepare('UPDATE document_proposals SET metadata=? WHERE id=?').run(sql.metadata,doc.id);
  r=await approve({browserSourceReviewed:'on'});assert.equal(r.status,200,await r.text());const all=await readJson(dataFilesForProject(f.root,'alice','same').anhaenge);assert.equal(all[0].assistantProvenance.externalSourceReview.sha256,sha(f.bytes));assert.equal(all[0].assistantProvenance.reviewProductVerification.sourceAssurance,'external_manufacturer_copy');assert.equal(sha((await f.assistant.content('alice',f.job.id,doc.id)).bytes),sha(f.bytes));
 }finally{await f.cleanup();}
});
test('Zusatzquellen verwenden denselben öffentlichen HTTPS-/Redirect-Schutz, auch bei unbekannten Händlern',async()=>{
 const f=await setup();try{
  const {createProductDocumentVerificationService}=require('../services/productDocumentVerificationService'),{downloadResource}=require('../services/mcpDocumentSourceService'),{Readable}=require('node:stream');let requests=0;
  const verifier=createProductDocumentVerificationService(f.root,{sourceLoader:(url,options)=>downloadResource(url,{...options,lookup:async()=>[{address:'93.184.216.34',family:4}],request:async()=>{requests++;const r=Readable.from([]);r.statusCode=302;r.headers={location:'https://127.0.0.1/private.pdf'};return r;}})});
  let r=await verifier.check('alice','same',f.job.id,f.metadata);assert.equal(r.report.reason,'SOURCE_ADDRESS_BLOCKED');assert.equal(requests,1);
  for(const sourceUrl of ['https://127.0.0.1/private.pdf','http://merchant.example/file.pdf','https://user:pass@merchant.example/file.pdf']){requests=0;r=await verifier.check('alice','same',f.job.id,{...f.metadata,sourceUrl});assert.ok(['SOURCE_ADDRESS_BLOCKED','SOURCE_URL_INVALID'].includes(r.report.reason));assert.equal(requests,0);}
  await writeJson(path.join(f.root,'config/manufacturerSources.json'),{maker:{domains:[]}});requests=0;r=await verifier.check('alice','same',f.job.id,f.metadata);assert.equal(r.report.reason,'manufacturer_source_unconfirmed');assert.equal(requests,0,'Ein gesperrtes Administratorprofil darf nicht umgangen werden');
 }finally{await f.cleanup();}
});
test('Mehr als 100 frühere Dateientscheidungen stoppen weitere Originalvorschläge nicht; obere Grenze bleibt begrenzt',async()=>{
 const f=await setup();try{
  const metadata=JSON.stringify({...f.metadata,sourceKind:undefined,category:'Nachweise',deviceReferences:[]});
  const insert=f.db.prepare('INSERT INTO document_proposals(id,job_id,metadata,filename,mime_type,bytes,sha256,state,created_at) VALUES(?,?,?,?,?,?,?,?,?)');
  const add=(start,end)=>f.db.transaction(()=>{for(let n=start;n<end;n++)insert.run('history_'+n,f.job.id,metadata,'synthetic.pdf','application/pdf',32,String(n).padStart(64,'0'),'rejected','2026-01-01T00:00:00Z');})();
  add(0,100);const before=f.db.prepare('SELECT id,metadata,state FROM document_proposals ORDER BY id').all();
  const doc=await f.assistant.propose('alice',f.job.id,f.metadata,{buffer:f.bytes,originalName:'source.pdf'});assert.equal(doc.state,'pending');assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,101);
  assert.deepEqual(f.db.prepare("SELECT id,metadata,state FROM document_proposals WHERE id LIKE 'history_%' ORDER BY id").all(),before);
  add(100,999);const pdf=await PDFDocument.create();pdf.addPage().drawText('Synthetic new proof');
  await assert.rejects(f.assistant.propose('alice',f.job.id,JSON.parse(metadata),{buffer:Buffer.from(await pdf.save()),originalName:'new.pdf'}),e=>e.apiCode==='PROPOSAL_LIMIT');assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,1000);
 }finally{await f.cleanup();}
});
