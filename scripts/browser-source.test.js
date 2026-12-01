const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {PDFDocument}=require('pdf-lib');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {scopes}=require('../src/api/schemas'),{dataFilesForProject}=require('../services/projectArchiveService');
const {writeJson,readJson}=require('../services/jsonService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {validateBrowserSource}=require('../services/browserSourceService');
const page='https://ecatalog.rdm.com/product/R1001',pdf='https://ecatalog.rdm.com/print.pdf?item=R1001';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const reference={listId:'devices',position:1,manufacturer:'R&M',model:'R1001'};
const capture=bytes=>({kind:'browser_capture_v1',capturedAt:new Date().toISOString(),pageUrl:page,pdfUrl:pdf,pdfSha256:sha(bytes),pageHtml:'<h1>R1001</h1><p>Artikelnummer: R1001</p><a href="'+pdf+'">Datenblatt</a>'});
test('R&M: vollständiger juristischer Herstellername gilt als Textbeleg, fremde Hersteller bleiben gesperrt',()=>{
 const match=text=>require('../services/productDocumentMatchingService').matchDocument({pages:[{page:1,text}],totalPages:1,sourceLinked:true,targets:[{...reference,pageArticleConfirmed:true,variant:''}]});
 assert.equal(match('Reichle & De-Massari AG\nArtikelnummer: R1001').state,'matched');
 assert.equal(match('Reichelt\nArtikelnummer: R1001').state,'unclear');
 assert.equal(match('Reichle & De-Massari AG\nArtikelnummer: OTHER').state,'unclear');
});
test('Browserbeleg: Bytebindung, Alter, URLs, Publisher, öffentliche Ziele und aktive Inhalte konservativ prüfen',async()=>{
 const bytes=Buffer.from('%PDF-1.4 synthetic'),input={manufacturerPageUrl:page,sourceUrl:pdf},targets=[reference],c=capture(bytes),urls=[];
 const options={publicUrl:async url=>urls.push(url)};
 const result=await validateBrowserSource(c,input,bytes,targets,{},Date.now(),options);
 assert.equal(result.assurance,'client_browser_observation');assert.equal(result.independentlyFetched,false);assert.equal(result.manualSourceReviewRequired,true);assert.equal(urls.length,2);
 for(const [patch,body,code]of [[{pdfSha256:'0'.repeat(64)},bytes,'BROWSER_SOURCE_HASH_MISMATCH'],[{},null,'BROWSER_ORIGINAL_REQUIRED'],[{capturedAt:'2020-01-01T00:00:00Z'},bytes,'BROWSER_SOURCE_EXPIRED'],[{capturedAt:'2099-01-01T00:00:00Z'},bytes,'BROWSER_SOURCE_EXPIRED'],[{pageUrl:page+'/other'},bytes,'BROWSER_SOURCE_URL_MISMATCH'],[{pageHtml:c.pageHtml+'<script>bad()</script>'},bytes,'BROWSER_SOURCE_CONTENT_INVALID'],[{pageHtml:c.pageHtml+'<form>secret</form>'},bytes,'BROWSER_SOURCE_CONTENT_INVALID']]){
  await assert.rejects(validateBrowserSource({...c,...patch},input,body,targets,{},Date.now(),options),{code});
 }
 await assert.rejects(validateBrowserSource({...c,pdfUrl:'https://evil.invalid/file.pdf'},{...input,sourceUrl:'https://evil.invalid/file.pdf'},bytes,targets,{},Date.now(),options),{code:'BROWSER_SOURCE_PUBLISHER_UNCONFIRMED'});
 await assert.rejects(validateBrowserSource(c,input,bytes,targets,{},Date.now(),{publicUrl:async()=>{throw Object.assign(Error(),{code:'SOURCE_ADDRESS_BLOCKED'});}}),{code:'SOURCE_ADDRESS_BLOCKED'});
 await assert.rejects(require('../services/mcpDocumentSourceService').assertPublicSource(page,{lookup:async()=>[{address:'127.0.0.1',family:4}]}),{code:'SOURCE_ADDRESS_BLOCKED'});
});
test('API/MCP: Browseroriginal nur pending; falsche Artikel/Varianten bleiben gesperrt, Quelle zusätzlich manuell bestätigen',async()=>{
 let bytes;
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Elektroinstallation / DIN VDE 0100';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'R&M',typ:'R1001',custom:'erhalten'},{pos:2,hersteller:'R&M',typ:'R1001',farbe:'weiss'},{pos:3,hersteller:'R&M',typ:'OTHER'}]}]);
  const d=await PDFDocument.create();d.addPage().drawText('R&M\nArtikelnummer: R1001\nFarbe: schwarz\nTechnische Daten',{x:40,y:700});bytes=Buffer.from(await d.save());await fs.writeFile(path.join(root,'original.pdf'),bytes);
  // Only the isolated fixture replaces DNS. Real matching/worker/provenance run.
  await fs.appendFile(path.join(root,'services/browserSourceService.js'),`\nconst realBrowserValidation=module.exports.validateBrowserSource;module.exports.validateBrowserSource=(c,d,b,t,e,n,o)=>realBrowserValidation(c,d,b,t,e,n,{...o,publicUrl:async()=>{}});\n`);
  await fs.writeFile(path.join(root,'test-clock-offset'),'0');
  await fs.appendFile(path.join(root,'services/productDocumentVerificationService.js'),`\nconst clockFactory=module.exports.createProductDocumentVerificationService;module.exports.createProductDocumentVerificationService=(root,options)=>clockFactory(root,{...options,clock:()=>Date.now()+Number(require('node:fs').readFileSync(require('node:path').join(root,'test-clock-offset'),'utf8'))});\n`);
 }});
 let client;
 try{
  const key=f.makeToken('alice',{scopes}),assistant=createDocumentAssistantService(f.root,{db:f.db}),job=assistant.create('alice','same',{instruction:'Synthetische Browser-Originale sicher prüfen'});
  const files=dataFilesForProject(f.root,'alice','same'),before=await readJson(files.geraetelisten),attachments=await readJson(files.anhaenge),base='/projects/same/assistant/jobs/'+job.id;
  const metadata={title:'Browser-Original',category:'Datenblätter',sourceLabel:'Synthetische Browserbeobachtung',reason:'Quellenbeleg und manuelle Einzelprüfung testen',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[reference],browserSource:capture(bytes)};
  const upload=async(data,mode)=>{const form=new FormData();form.set('metadata',JSON.stringify(data));form.set('file',new Blob([bytes]),'original.pdf');if(mode)form.set('mode',mode);const response=await fetch(f.base+'/api/v1'+base+'/documents',{method:'POST',headers:{Authorization:'Bearer '+key.token},body:form});return {status:response.status,data:await response.json()};};
  let r=await upload(metadata,'check');assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.data.verification.state,'matched');assert.equal(r.data.data.verification.sourceAssurance,'client_browser_observation');assert.equal(r.data.data.proposalCreated,false);assert.equal(assistant.get('alice',job.id).documents.length,0);
  for(const [data,reason]of [[{...metadata,browserSource:{...metadata.browserSource,pageHtml:metadata.browserSource.pageHtml.replace('href=','data-other=')}},'pdf_not_linked_by_manufacturer'],[{...metadata,deviceReferences:[{...reference,position:2}]},'variant_not_confirmed'],[{...metadata,deviceReferences:[{...reference,position:3,model:'OTHER'}]},'manufacturer_page_article_not_confirmed'],[{...metadata,browserSource:{...metadata.browserSource,pdfSha256:'0'.repeat(64)}},'BROWSER_SOURCE_HASH_MISMATCH']]){
   r=await upload(data);assert.equal(r.status,422,JSON.stringify(r.data));assert.equal(r.data.error.verification.reason,reason);
  }
  client=mcpClient(f.base,key.token,true,f.root);await client.initialize();
  r=await client.rpc('tools/call',{name:'edoku_propose_document',arguments:{projectId:'same',jobId:job.id,filePath:path.join(f.root,'original.pdf'),metadata}});
  assert.ok(!r.error&&!r.result.isError,JSON.stringify(r));
  const doc=assistant.get('alice',job.id).documents[0];assert.equal(doc.state,'pending');assert.equal(doc.sha256,sha(bytes));assert.equal(doc.productVerification.manualSourceReviewRequired,true);assert.equal(doc.browserSource.pageHtml,undefined);assert.equal(doc.browserSource.pageHtmlSha256.length,64);
  const parsed=require('../src/api/responses').proposal.safeParse(JSON.parse(JSON.stringify(doc)));assert.equal(parsed.success,true,JSON.stringify(parsed.error));
  await f.request(base,{token:key.token});
  assert.deepEqual(await readJson(files.anhaenge),attachments);assert.deepEqual(await readJson(files.geraetelisten),before);
  await fs.writeFile(path.join(f.root,'test-clock-offset'),'172800000');
  r=await upload(metadata,'check');assert.equal(r.data.data.verification.reason,'BROWSER_SOURCE_EXPIRED','Alter Browserbeleg darf keine neue Einreichung erlauben');
  const cookies=new Map(),browser=async(url,options={})=>{const res=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of res.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return res;};
  let html=await(await browser('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];await browser('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:f.password,_csrf:csrf})});
  const url='/assistent/auftraege/'+job.id+'/dateien/'+doc.id;html=await(await browser(url)).text();assert.match(html,/Herkunft nicht unabhängig/);assert.match(html,/name="browserSourceReviewed" required/);assert.ok(!html.includes('Herstellerquelle und Artikelzuordnung bestätigt.'));csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
  await(await browser(url+'/inhalt')).arrayBuffer();
  const approve=async(extra={})=>browser(url+'/uebernehmen',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({_csrf:csrf,_projectRevision:(await f.request('/projects/same',{token:key.token})).etag.slice(1,-1),revision:(await f.request('/projects/same',{token:key.token})).etag.slice(1,-1),title:doc.title,category:'Datenblätter',sha256:doc.sha256,reviewed:'on',...extra})});
  assert.equal((await approve()).status,409,'Sichtung allein bestätigt keine Browserquelle');
  // Stored receipt permits later review, but must never renew the capture time.
  const row=f.db.prepare('SELECT metadata FROM document_proposals WHERE id=?').get(doc.id),saved=JSON.parse(row.metadata),originalTime=saved.browserSource.capturedAt;
  const modified=structuredClone(saved);modified.browserSource.pageHtml=modified.browserSource.pageHtml.replace('R1001','OTHER');f.db.prepare('UPDATE document_proposals SET metadata=? WHERE id=?').run(JSON.stringify(modified),doc.id);
  assert.equal((await approve({browserSourceReviewed:'on'})).status,422);f.db.prepare('UPDATE document_proposals SET metadata=? WHERE id=?').run(row.metadata,doc.id);
  r=await approve({browserSourceReviewed:'on'});assert.equal(r.status,200,await r.text());const attached=(await readJson(files.anhaenge))[0];assert.equal(attached.assistantProvenance.browserSource.capturedAt,originalTime);assert.equal(attached.assistantProvenance.browserSourceReview.by,'alice');assert.equal(attached.assistantProvenance.sha256,sha(bytes));
 }finally{if(client)await client.close();await f.cleanup();}
});
