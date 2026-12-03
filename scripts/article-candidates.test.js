const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {PDFDocument}=require('pdf-lib');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {readJson,writeJson}=require('../services/jsonService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {scopes}=require('../src/api/schemas');
const page='https://www.se.com/de/de/product/ART100/item/',pdf='https://www.se.com/synthetic-a.pdf',badPdf='https://www.se.com/synthetic-b.pdf';
const target={listId:'devices',position:1},evidence={sourceLabel:'Ausdrückliche künstliche Benutzerantwort',sourceQuote:'Ja, ART100 wurde verwendet.'};
function option(model='ART100',sourceUrl=pdf){return {manufacturer:'Schneider Electric',model,title:'Künstliches Gerät '+model,differences:model==='ART100'?'Künstliche Ausführung A':'Künstliche Ausführung B',manufacturerPageUrl:page,sourceUrl,evidence:{sourceLabel:'Künstliche Herstellerquelle',sourceQuote:'Artikel '+model+' laut synthetischem Beleg.'}};}
async function setup({linked=false}={}){
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Niederspannungsschaltanlagen / Verteilungen';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Schneider Electric',typ:'LED-Band 48V',custom:'erhalten',...(linked?{datenblattId:'protected-original'}:{})},{pos:2,hersteller:'Schneider Electric',typ:'SPARE200',custom:'unabhängig'}]}]);
  await fs.writeFile(path.join(root,'source.html'),'<h1>ART100</h1><a href="'+pdf+'">Produktdatenblatt A</a><a href="'+badPdf+'">Produktdatenblatt B</a>');
  for(const [name,model] of [['a','ART100'],['b','ART200']]){const d=await PDFDocument.create();d.addPage().drawText('Schneider Electric\nArtikelnummer: '+model+'\nTechnisches Datenblatt',{x:40,y:700});await fs.writeFile(path.join(root,name+'.pdf'),await d.save());}
  await writeJson(path.join(root,'product-source-fixture.json'),{[page]:'source.html',[pdf]:'a.pdf',[badPdf]:'b.pdf'});
 }});
 const key=f.makeToken('alice',{scopes}),base='/projects/same/article-candidates';
 const assistant=createDocumentAssistantService(f.root,{db:f.db});const job=assistant.create('alice','same',{instruction:'Künstliche Kandidatenauswahl; Dateien nur manuell freigeben.'});
 const request=(route,options={})=>f.request(route,{token:key.token,...options});
 const etag=async()=>(await request('/projects/same')).etag;
 const propose=async(input={})=>request(base,{method:'POST',headers:{'If-Match':await etag()},body:{kind:'article',target,reason:'Künstliche Artikelidentität anhand belegter Alternativen klären.',candidates:[option(),option('ART200')],...input}});
 const read=async id=>(await request(base+'?groupId='+id+'&limit=1')).data.data.items[0];
 const decide=async(g,outcome='select',candidateId=g.candidates[0].id)=>request(base+'/'+g.id+'/decisions',{method:'POST',headers:{'If-Match':await etag()},body:{version:g.version,outcome,...(outcome==='select'?{candidateId}:{}),evidence}});
 return {f,key,assistant,job,request,etag,propose,read,decide,base,files:dataFilesForProject(f.root,'alice','same')};
}
test('API: begrenzte Kandidaten, Herkunft, Rechte, Projektgrenze, Versionsschutz und idempotente Wiederholung',async()=>{
 const c=await setup();try{
  const before=await readJson(c.files.geraetelisten),attachments=await readJson(c.files.anhaenge);
  let r=await c.request(c.base,{method:'POST',body:{}});assert.equal(r.status,400);
  r=await c.propose({candidates:[option(),option('ART200'),option('ART300'),option('ART400')]});assert.equal(r.status,400);
  r=await c.propose({candidates:[{...option(),manufacturerPageUrl:'https://attacker.invalid/product'}]});assert.equal(r.status,422);
  r=await c.propose({candidates:[option(),option()]});assert.equal(r.status,400);
  r=await c.propose({candidates:[{...option(),variant:'Erfundene Variante'}]});assert.equal(r.status,422);
  r=await c.propose();assert.equal(r.status,201,JSON.stringify(r.data));const id=r.data.data.id;let g=await c.read(id);assert.equal(g.candidates.length,2);
  assert.ok(JSON.stringify((await c.request(c.base)).data).length<5000);
  r=await c.propose();assert.equal(r.data.data.changed,false);assert.equal(r.data.data.id,id);
  const restricted=c.f.makeToken('alice',{scopes:['projects:read'],projectIds:['second']});assert.equal((await c.f.request(c.base,{token:restricted.token})).status,403);
  const second=await c.request('/projects/second/article-candidates?groupId='+id);assert.equal(second.data.data.total,0);
  const bob=c.f.makeToken('bob',{scopes});assert.equal((await c.f.request(c.base+'?groupId='+id,{token:bob.token})).data.data.total,0);
  const reader=c.f.makeToken('alice',{scopes:scopes.filter(s=>s.endsWith(':read'))});assert.equal((await c.f.request(c.base+'/'+id+'/decisions',{method:'POST',token:reader.token,headers:{'If-Match':await c.etag()},body:{version:g.version,outcome:'unknown',evidence}})).status,403);
  const stale=await c.etag();await c.request('/projects/same',{method:'PATCH',headers:{'If-Match':stale},body:{projektname:'Neue künstliche Revision'}});
  r=await c.request(c.base+'/'+id+'/decisions',{method:'POST',headers:{'If-Match':stale},body:{version:g.version,outcome:'select',candidateId:g.candidates[0].id,evidence}});assert.equal(r.status,412);
  g=await c.read(id);r=await c.decide(g);assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.data.fileApproved,false);
  const lists=await readJson(c.files.geraetelisten);assert.equal(lists[0].positionen[0].typ,'ART100');assert.equal(lists[0].positionen[0].custom,'erhalten');assert.deepEqual(lists[0].positionen[1],before[0].positionen[1]);assert.deepEqual(await readJson(c.files.anhaenge),attachments);
  g=await c.read(id);assert.equal((await c.decide(g)).data.data.changed,false);assert.equal((await c.propose()).data.data.changed,false);
  assert.equal(c.f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,0);
 }finally{await c.f.cleanup();}
});
test('MCP: Auswahlentscheidungen dauerhaft, keine wiederholte Rückfrage, unabhängige Aufgaben bleiben möglich',async()=>{
 const c=await setup(),client=mcpClient(c.f.base,c.key.token,true);try{
  await client.initialize();const catalog=(await client.rpc('tools/list',{})).result.tools;for(const name of ['edoku_article_candidates','edoku_propose_article_candidates','edoku_decide_article_candidate'])assert.ok(catalog.some(t=>t.name===name));assert.ok(!catalog.some(t=>/approve|release_document/.test(t.name)));
  let r=await client.rpc('tools/call',{name:'edoku_propose_article_candidates',arguments:{projectId:'same',etag:await c.etag(),input:{kind:'article',target,reason:'Künstliche zwei Artikelalternativen zur Benutzerentscheidung.',candidates:[option(),option('ART200')]}}});assert.ok(!r.result.isError,JSON.stringify(r));
  const id=r.result.structuredContent.data.id;let g=await c.read(id);
  let plan=await c.request('/projects/same/next-action?view=full&limit=10');assert.match(JSON.stringify(plan.data),/SELECT_ARTICLE_CANDIDATE/);assert.equal(plan.data.data.execution.action,'continue');
  r=await client.rpc('tools/call',{name:'edoku_decide_article_candidate',arguments:{projectId:'same',groupId:id,etag:await c.etag(),input:{version:g.version,outcome:'unknown',evidence:{...evidence,sourceQuote:'Ich weiß nicht, welcher Artikel passt.'}}}});assert.ok(!r.result.isError,JSON.stringify(r));
  plan=await c.request('/projects/same/next-action?view=full&limit=10');assert.doesNotMatch(JSON.stringify(plan.data),/SELECT_ARTICLE_CANDIDATE|CLARIFY_DATASHEET_IDENTITY/);assert.equal(plan.data.data.execution.action,'continue');
  g=await c.read(id);assert.equal(g.state,'unknown');assert.match(g.decision.evidence.sourceQuote,/weiß nicht/);
  assert.equal((await c.propose()).data.data.changed,false);
  assert.equal((await c.decide(g)).status,200);g=await c.read(id);assert.equal(g.state,'selected');assert.equal(g.decisionHistory.length,1);assert.equal(g.decisionHistory[0].decision.outcome,'unknown');
 }finally{await client.close();await c.f.cleanup();}
});
test('Dokumentwahl: technische Fehler bleiben gesperrt; andere Alternative prüft regulär und wird ausschließlich pending',async()=>{
 const c=await setup();try{
  let r=await c.propose(),g=await c.read(r.data.data.id);
  const metadata={title:'Künstliche Herstellerunterlage',category:'Datenblätter',sourceLabel:'Künstliche Quelle',reason:'Technische Originalprüfung bleibt bindend.',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[{...target,manufacturer:'Schneider Electric',model:'ART100'}]};
  const route='/projects/same/assistant/jobs/'+c.job.id+'/manufacturer-documents';
  r=await c.request(route,{method:'POST',body:{metadata}});assert.equal(r.status,409);assert.equal(r.data.error.code,'CANDIDATE_DECISION_REQUIRED');
  assert.equal((await c.decide(g)).status,200);
  r=await c.propose({kind:'document',candidates:[option('ART100',badPdf),option()]});assert.equal(r.status,201,JSON.stringify(r.data));g=await c.read(r.data.data.id);
  assert.equal((await c.decide(g)).status,200);metadata.sourceUrl=badPdf;
  r=await c.request(route,{method:'POST',body:{metadata}});assert.equal(r.status,422,JSON.stringify(r.data));g=await c.read(g.id);assert.equal(g.attempt.state,'blocked');
  const plan=await c.request('/projects/same/next-action?view=full&limit=10');assert.doesNotMatch(JSON.stringify(plan.data),/CHECK_SELECTED_DOCUMENT/);assert.match(JSON.stringify(plan.data),/CANDIDATE_VERIFICATION_BLOCKED/);
  r=await c.decide(g,'select',g.candidates[1].id);assert.equal(r.status,200);metadata.sourceUrl=pdf;
  r=await c.request(route,{method:'POST',body:{metadata}});assert.equal(r.status,201,JSON.stringify(r.data));assert.equal(r.data.data.state,'pending');assert.equal(r.data.data.attachmentId,null);assert.equal(r.data.data.productVerification.state,'matched');
  assert.deepEqual(await readJson(c.files.anhaenge),[]);g=await c.read(g.id);assert.equal(g.attempt.state,'proposed');assert.equal(g.decisionHistory.length,1);
  r=await c.decide(g,'select',g.candidates[0].id);assert.equal(r.status,409);assert.equal(r.data.error.code,'CANDIDATE_FILE_DECISION_PROTECTED');
 }finally{await c.f.cleanup();}
});
test('Bestandsschutz: Artikelentscheidung bleibt als Beleg erhalten, bestehender Dateibezug wird nicht umgedeutet',async()=>{
 const c=await setup({linked:true});try{
  const before=await readJson(c.files.geraetelisten);const r=await c.propose(),g=await c.read(r.data.data.id),selected=await c.decide(g);
  assert.equal(selected.status,200);assert.equal(selected.data.data.application.code,'CANDIDATE_REFERENCES_PROTECTED');assert.deepEqual(await readJson(c.files.geraetelisten),before);
  const saved=await c.read(g.id);assert.equal(saved.state,'selected');assert.equal(saved.decision.evidence.sourceQuote,evidence.sourceQuote);
  const plan=await c.request('/projects/same/next-action?view=full&limit=10');assert.match(JSON.stringify(plan.data),/CANDIDATE_REFERENCES_PROTECTED/);assert.doesNotMatch(JSON.stringify(plan.data),/CHECK_SELECTED_DOCUMENT/);
 }finally{await c.f.cleanup();}
});
test('GUI: einzelne Artikelentscheidung mit CSRF, Projektbezug und eigener Dateifreigabe; keine fremden Projekte',async()=>{
 const c=await setup();try{
  const created=await c.propose(),g=await c.read(created.data.data.id),cookies=new Map();
  const browser=async(url,options={})=>{const r=await fetch(c.f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of r.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return r;};
  let html=await(await browser('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];await browser('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:c.f.password,_csrf:csrf})});
  let response=await browser('/assistent/kandidaten/'+g.id+'?panel=1');assert.equal(response.status,200);html=await response.text();assert.match(html,/Zuordnung bestätigen/);assert.doesNotMatch(html,/Dieser Artikel wurde verbaut/);assert.match(html,/Keiner passt/);assert.match(html,/Weiß ich nicht/);assert.doesNotMatch(html,/<details/);
  csrf=html.match(/name="_csrf" value="([a-f0-9]+)"/)[1];const revision=html.match(/name="_projectRevision" value="([^"]+)"/)[1];
  response=await browser('/assistent/kandidaten/'+g.id+'/entscheidung',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({_csrf:csrf,_projectRevision:revision,projectId:'second',version:g.version,outcome:'select',candidateId:g.candidates[0].id})});assert.equal(response.status,409);
  response=await browser('/assistent/kandidaten/'+g.id+'/entscheidung',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({_csrf:csrf,_projectRevision:revision,projectId:'same',version:g.version,outcome:'select',candidateId:g.candidates[0].id})});assert.equal(response.status,200,await response.text());
  assert.equal(c.f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,0);assert.deepEqual(await readJson(c.files.anhaenge),[]);
 }finally{await c.f.cleanup();}
});
test('Kandidatenrecherche wird einmal geplant, belegter Abschluss verhindert Schleifen; Materialausschlüsse und veraltete Ziele bleiben geschützt',async()=>{
 const c=await setup();try{
  const article=(await c.request('/projects/same/datasheet-coverage?listId=devices&position=1&limit=1')).data.data.items[0];
  const search={articleId:article.id,outcome:'needs_identity',reason:'Künstliche Eckdaten erlauben noch keine eindeutige Artikelnummer.',sources:[page],evidence:{sourceLabel:'Künstlicher Quellenabgleich',sourceQuote:'Mehrere Ausführungen möglich.'}};
  let r=await c.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':await c.etag()},body:search});assert.equal(r.status,200);
  let plan=await c.request('/projects/same/next-action?view=full&limit=10');assert.match(JSON.stringify(plan.data),/FIND_ARTICLE_CANDIDATES/);
  r=await c.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':await c.etag()},body:{...search,candidateSearchCompleted:true}});assert.equal(r.status,200);
  plan=await c.request('/projects/same/next-action?view=full&limit=10');assert.doesNotMatch(JSON.stringify(plan.data),/FIND_ARTICLE_CANDIDATES/);assert.match(JSON.stringify(plan.data),/CLARIFY_DATASHEET_IDENTITY/);
  const created=await c.propose(),g=await c.read(created.data.data.id);
  r=await c.request('/projects/same/device-lists/devices/positions/1',{method:'PATCH',headers:{'If-Match':await c.etag()},body:{typ:'Extern geändert'}});assert.equal(r.status,200,JSON.stringify(r.data));
  r=await c.decide(g);assert.equal(r.status,409);assert.equal(r.data.error.code,'CANDIDATE_CHANGED');assert.equal((await c.read(g.id)).state,'stale');
  const excluded=await c.request('/projects/same/device-lists/devices/positions/1',{method:'PATCH',headers:{'If-Match':await c.etag()},body:{beschreibung:'Historische Testposition'}});assert.equal(excluded.status,200);
  assert.equal((await c.propose()).status,409);
 }finally{await c.f.cleanup();}
});
test('Bestätigte Wahl wird nach geklärten Altbezügen mit unverändertem Originalbeleg anwendbar',async()=>{
 const c=await setup({linked:true});try{
  const created=await c.propose(),g=await c.read(created.data.data.id);assert.equal((await c.decide(g)).data.data.application.state,'blocked');
  let saved=await c.read(g.id);assert.equal((await c.decide(saved)).data.data.changed,false);
  // Only artificial setup data: simulate completion of the independent reference correction.
  const lists=await readJson(c.files.geraetelisten);delete lists[0].positionen[0].datenblattId;await writeJson(c.files.geraetelisten,lists);
  const plan=await c.request('/projects/same/next-action?view=full&limit=10');assert.match(JSON.stringify(plan.data),/APPLY_CONFIRMED_ARTICLE_CANDIDATE/);
  saved=await c.read(g.id);assert.equal((await c.decide(saved)).status,200);saved=await c.read(g.id);assert.equal(saved.application,undefined);assert.equal(saved.decisionHistory[0].application.state,'blocked');assert.equal((await readJson(c.files.geraetelisten))[0].positionen[0].typ,'ART100');
 }finally{await c.f.cleanup();}
});
