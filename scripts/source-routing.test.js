const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {PDFDocument}=require('pdf-lib');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {readJson,writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {scopes}=require('../src/api/schemas');
const verification=require('../services/productDocumentVerificationService');
const {matchDocument}=require('../services/productDocumentMatchingService');
const {trustedPage}=require('../services/manufacturerSourcePolicy');
const {classify}=require('../services/workflowBlockerService');
const {assess}=require('../services/structureReconciliationService');
const area='Elektroinstallation / DIN VDE 0100';
const page='https://www.obo.de/de-de/produkte/example-6278680.html',pdf='https://www.obo.de/datasheet/de-de/6278680/GK-OTGRW-6278680-de_DE.pdf';
const channelPage='https://www.obo.de/de-de/produkte/example-6274500.html',channelPdf='https://www.obo.de/datasheet/de-de/6274500/GK-70130RW-6274500-de_DE.pdf';
const own='Technisches Datenblatt\nArtikelnummer: 6278680\nStammdaten\nArtikelnummer\nTyp\n6278680\nGK-OTGRW\nOBO\nKanaloberteil glatt, zum Verschließen von Geräteeinbaukanälen mit 80er-Systemöffnung.\nBreite: 76,5 mm';
const channel='Technisches Datenblatt\nArtikelnummer: 6274500\nStammdaten\nArtikelnummer\nTyp\n6274500\nGK-70130RW\nOBO\nGeräteeinbaukanal Rapid 80\nDie Systemöffnung beträgt 76,5 mm.';
const target={listId:'devices',position:1,manufacturer:'OBO Bettermann',model:'GK-OTGRW',variant:'passend für GK-70130RW',pageArticleConfirmed:true};
const compatibility={state:'matched',sourceLinked:true,model:'GK-70130RW',truncated:false,text:channel};
const match=(text=own,c=compatibility,extra={})=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,sourceLinked:true,manual:false,targets:[target],compatibility:c,...extra});

test('ISOLED: verifizierter Shop, keine fremden/ähnlichen Hosts; korrigierte Sperre genau einmal wieder aufnehmen',()=>{
 assert.ok(trustedPage('ISOLED','https://www.isoled.shop/de/contact/'));
 for(const url of ['https://isoled.shop.evil.example','https://evil-isoled.shop','http://isoled.shop','https://isoled.shop:8443','https://user@isoled.shop'])assert.equal(trustedPage('ISOLED',url),false,url);
 assert.equal(trustedPage('Other','https://www.isoled.shop'),false);
 const t={manufacturer:'ISOLED',model:'unknown'},record={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v16',blockerCode:'CANDIDATE_MANUFACTURER_SOURCE_UNCONFIRMED',reason:'Quellensperre',sources:['https://www.isoled.shop/de/product.html']};
 assert.ok(verification.retryAfterPolicyChange(record,t));
 assert.equal(verification.retryAfterPolicyChange({...record,verificationPolicy:verification.POLICY},t),false);
 assert.equal(verification.retryAfterPolicyChange({...record,blockerCode:'SOURCE_HTTP_ERROR',reason:'HTTP 403'},t),false);
 assert.equal(verification.retryAfterPolicyChange({...record,sources:['https://evil.example/']},t),false);
});
test('Historische Strukturziele: vorhandene Wege erkennen, Inhalt/Import und fehlende Struktur nicht erfinden',()=>{
 const data={geraetelisten:[{id:'devices',leistungsbereich:area,positionen:[]}],brandschutz:[]};
 const q={id:'legacy',answer:'Tatsächliche alte Antwort',targets:[{kind:'structure',resource:'device_list',requested:'Material abgleichen',listId:'devices'}]},before=JSON.stringify(q);
 const routed=assess(data,q);assert.equal(routed.state,'routed');assert.equal(routed.contentFulfilled,false);assert.equal(routed.historyChanged,false);assert.equal(JSON.stringify(q),before);
 assert.equal(assess(data,{...q,answer:''}),null);
 assert.equal(assess(data,{...q,targets:[{...q.targets[0],listId:'missing'}]}).state,'unsupported');
 assert.equal(assess({...data,geraetelisten:[...data.geraetelisten,...data.geraetelisten]},q).state,'unsupported');
 const fire={...data,geraetelisten:[{id:'fire',leistungsbereich:'Brandschutzabschottungen'}],brandschutz:[{id:'seal',wallType:''}]};
 const field={...q,targets:[{kind:'structure',resource:'device_field',listId:'fire',requested:'Wandbauart für Systemzuordnung klären'}]};
 assert.equal(assess(fire,field).routes[0].field,'wallType');assert.equal(fire.brandschutz[0].wallType,'');
 assert.equal(assess({...fire,brandschutz:[]},field).state,'unsupported');
 assert.equal(assess({...fire,brandschutz:[{id:'a'},{id:'b'}]},field).state,'unsupported');
});
test('NIEDAX: Nenn-/Innenmaß bleibt echter Konflikt mit bearbeitbarem Belegabgleich, keine technische Scheinfrage',()=>{
 const result=classify({outcome:'blocked',reason:'Gespeichert ist Breite 300 mm, das Original nennt innen 302 mm. Nennmaß und tatsächliches Maß nicht still gleichsetzen.'});
 assert.equal(result.code,'DOCUMENT_DIMENSION_CONFLICT');assert.equal(result.kind,'identity');
 const r=matchDocument({pages:[{page:1,text:'NIEDAX\nAusschreibungstext\nHöhe H x Breite B (innen) : 60 x 302 mm\nNIEDAX Modell-Nr. : RES 60.300'}],totalPages:1,sourceLinked:true,targets:[{manufacturer:'NIEDAX',model:'RES 60.300',variant:'Höhe 60 mm, Breite 300 mm'}]});
 assert.equal(r.state,'unclear');assert.equal(r.targets[0].variantMatched,false);
});
test('OBO: beide eigene Artikel und explizite Systemöffnung, keine bloße Nennung oder Gleichsetzung beliebiger Maße',()=>{
 const r=match();assert.equal(r.state,'matched');assert.equal(r.targets[0].variantEvidence,'obo_rapid80_bound_channel_pdf');
 for(const c of [undefined,{...compatibility,model:'GK-70130CW'},{...compatibility,state:'unclear'},{...compatibility,sourceLinked:false},{...compatibility,truncated:true},{...compatibility,text:channel.replace('76,5','80')},{...compatibility,text:'GK-70130RW 76,5 mm'}])assert.equal(match(own,c||null).state,'unclear');
 assert.equal(match(own.replace('76,5','80')).state,'unclear');
 assert.equal(match(own.replace('zum Verschließen','irgendetwas')).state,'unclear');
 assert.equal(match(own,compatibility,{truncated:true}).state,'unclear');
 const old={outcome:'blocked',reason:'Variantenbezug wird nicht bestätigt',sources:[page],verificationPolicy:'manufacturer_pdf_article_variant_v16'};
 assert.ok(verification.retryCompatibilityAfterPolicyChange(old,target));assert.equal(verification.retryCompatibilityAfterPolicyChange({...old,verificationPolicy:verification.POLICY},target),false);
});
test('OBO: reale vertikale Maßtabelle der Folgeseite nur mit identischer Artikelnummer und richtiger Breitenachse',()=>{
 const first=own.replace('\nBreite: 76,5 mm','');
 const second='Technisches Datenblatt\nArtikelnummer: 6278680\nAbmessungen\nLänge\nBreite\nHöhe\n2.000 mm\n76,5 mm\n12 mm\nTechnische Daten';
 const check=s=>match(first,compatibility,{pages:[{page:1,text:first},{page:2,text:s}],totalPages:2});
 assert.equal(check(second).state,'matched');
 for(const bad of [second.replace('76,5 mm','80 mm'),second.replace('6278680','6278681'),second.replace('Breite\nHöhe','Höhe\nBreite')])assert.equal(check(bad).state,'unclear');
});

async function makePdf(root,name,text){const d=await PDFDocument.create(),p=d.addPage([612,792]);text.split('\n').forEach((line,i)=>p.drawText(line,{x:30,y:750-i*16,size:8}));const bytes=Buffer.from(await d.save());await fs.writeFile(path.join(root,name),bytes);return bytes;}
async function setup(){
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:target.manufacturer,typ:target.model,abmessung:target.variant,custom:'erhalten'}]}]);
 }});
 try{
  await makePdf(f.root,'cover.pdf',own);await makePdf(f.root,'channel.pdf',channel);
  await fs.writeFile(path.join(f.root,'cover.html'),`<h1>GK-OTGRW</h1><p>6278680</p><a href="${pdf}">Datenblatt</a>`);
  await fs.writeFile(path.join(f.root,'channel.html'),`<h1>GK-70130RW</h1><p>6274500</p><a href="${channelPdf}">Datenblatt</a>`);
  await fs.writeFile(path.join(f.root,'product-source-fixture.json'),JSON.stringify({[page]:'cover.html',[pdf]:'cover.pdf',[channelPage]:'channel.html',[channelPdf]:'channel.pdf'}));
  const token=f.makeToken('alice',{scopes}).token,request=(url,options={})=>f.request(url,{token,...options});
  const assistant=require('../services/documentAssistantService').createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
  const job=assistant.create('alice','same',{instruction:'Synthetischen Hersteller-/Strukturabgleich prüfen',requirements:[]});
  return {...f,token,request,assistant,job};
 }catch(error){await f.cleanup();throw error;}
}
test('HTTP/MCP: Zusatzoriginal wird geprüft, nur Vorschlag; geänderte Belegbytes blockieren spätere GUI-Übernahme',async()=>{
 const f=await setup();let client;
 try{
  client=mcpClient(f.base,f.token,true);await client.initialize();
  const invoke=async(metadata,mode)=>{const r=await client.rpc('tools/call',{name:'edoku_propose_document',arguments:{projectId:'same',jobId:f.job.id,...(mode?{mode}:{}),metadata}});assert.ok(!r.error,JSON.stringify(r));return r.result;};
  const metadata={title:'Künstliches OBO-Datenblatt',category:'Datenblätter',sourceLabel:'Künstliche Herstellerbelege',reason:'Zwei Artikeloriginale prüfen',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[{listId:'devices',position:1,manufacturer:target.manufacturer,model:target.model}],compatibilitySource:{model:'GK-70130RW',manufacturerPageUrl:channelPage,sourceUrl:channelPdf}};
  const dbBefore=f.db.prepare('select * from project_device_positions').all();
  for(const bad of [{...metadata,compatibilitySource:undefined},{...metadata,compatibilitySource:{...metadata.compatibilitySource,sourceUrl:'https://evil.example/proof.pdf'}},{...metadata,compatibilitySource:{...metadata.compatibilitySource,model:'GK-70130CW'}}]){
   const r=await invoke(bad);assert.ok(r.isError,JSON.stringify(r));
  }
  assert.equal(f.db.prepare('select count(*) n from document_proposals').get().n,0);
  const r=await invoke(metadata);assert.ok(!r.isError,JSON.stringify(r));const doc=r.structuredContent.data;
  assert.equal(doc.state,'pending');assert.equal(doc.attachmentId,null);assert.equal(doc.productVerification.state,'matched');assert.equal(doc.productVerification.targets[0].variantEvidence,'obo_rapid80_bound_channel_pdf');assert.ok(doc.productVerification.compatibilitySource.sha256);
  assert.deepEqual(f.db.prepare('select * from project_device_positions').all(),dbBefore);
  const args={reviewed:'on',sha256:doc.sha256,revision:(await f.request('/projects/same')).etag.slice(1,-1),metadata:{title:doc.title,category:doc.category}};
  await assert.rejects(f.assistant.approve('alice',f.job.id,doc.id,args),e=>e.apiCode==='REVIEW_REQUIRED');
  await f.assistant.content('alice',f.job.id,doc.id);f.assistant.viewed('alice',f.job.id,doc.id,doc.sha256);
  const old=await fs.readFile(path.join(f.root,'channel.pdf'));await makePdf(f.root,'channel.pdf',channel+'\nRevised manufacturer original');
  await assert.rejects(f.assistant.approve('alice',f.job.id,doc.id,args),e=>e.verification?.reason==='compatibility_original_changed');
  assert.equal(f.db.prepare('select state from document_proposals where id=?').get(doc.id).state,'pending');
  await fs.writeFile(path.join(f.root,'channel.pdf'),old);
  await f.assistant.approve('alice',f.job.id,doc.id,args);
  assert.equal(f.db.prepare('select state from document_proposals where id=?').get(doc.id).state,'approved');
  const attachments=await readJson(dataFilesForProject(f.root,'alice','same').anhaenge);assert.equal(attachments.length,1);assert.equal(attachments[0].assistantProvenance.sha256,doc.sha256);
 }finally{if(client)await client.close();await f.cleanup();}
});
test('HTTP: alter Strukturauftrag wird zum aktuellen Weg zugeordnet; Originalantwort und Fortschrittslücken bleiben erhalten',async()=>{
 const f=await setup();try{
  const q={id:'old',stage:'materials',required:true,prompt:'Material zuordnen',context:'Historische Strukturfrage',answer:'Alte tatsächliche Antwort',answeredAt:'2026-01-01T10:00:00Z',targets:[{kind:'structure',resource:'device_list',listId:'devices',requested:'Alten Materialbestand klären'}],evidence:{kind:'gui',recordedBy:'alice'},history:[{answer:null}]};
  f.db.prepare('update documentation_jobs set questions=? where id=?').run(JSON.stringify([q]),f.job.id);
  const before=f.db.prepare('select * from documentation_jobs').all();
  const r=await f.request('/projects/same/next-action?view=compact&jobId='+f.job.id);assert.equal(r.status,200,JSON.stringify(r.data));const p=r.data.data;
  assert.equal(p.structureRouting.routed,1);assert.equal(p.structureRouting.unsupported,0);assert.ok(!p.blockers.groups.some(x=>x.code==='STRUCTURE_RECONCILIATION_REQUIRED'));
  assert.equal(p.material.source,'legacy_inventory');assert.equal(p.material.recording,'not_recorded');assert.equal(p.progress.complete,false);assert.equal(p.execution.action,'continue');
  assert.deepEqual(f.db.prepare('select * from documentation_jobs').all(),before);
 }finally{await f.cleanup();}
});
test('ISOLED-Folgeplan: nach Quellenkorrektur Kandidaten klären, kein PDF-Wiederholungsauftrag für eine unbekannte Artikelnummer',async()=>{
 const f=await setup();try{
  const files=dataFilesForProject(f.root,'alice','same'),lists=await readJson(files.geraetelisten);
  lists[0].positionen.push({pos:2,hersteller:'ISOLED',typ:'48 V / 8 W/m / IP20 / 3000 K'});await writeJson(files.geraetelisten,lists);
  const coverage=(await f.request('/projects/same/datasheet-coverage?limit=3')).data.data;
  const article=coverage.items.find(x=>x.manufacturer==='ISOLED');assert.ok(article);
  const project=await readJson(files.projekt);project.datenblattRecherche=[{articleId:article.id,outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v16',blockerCode:'CANDIDATE_MANUFACTURER_SOURCE_UNCONFIRMED',reason:'Offizieller Shop noch nicht registriert; Bestellnummer nicht bestätigt',sources:['https://www.isoled.shop/de/48v-flexbaender'],recordedAt:'2026-01-01T10:00:00Z'}];await writeJson(files.projekt,project);
  const result=await f.request('/projects/same/next-action?view=full&limit=10&jobId='+f.job.id);assert.equal(result.status,200);
  const task=result.data.data.agentActions.items.find(x=>x.target?.articleId===article.id);assert.equal(task.code,'FIND_ARTICLE_CANDIDATES');assert.equal(task.tool,'edoku_propose_article_candidates');
  assert.equal(f.db.prepare('select count(*) n from document_proposals').get().n,0);
 }finally{await f.cleanup();}
});
