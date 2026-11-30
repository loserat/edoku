const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {PDFDocument}=require('pdf-lib');
const {fixture}=require('./helpers/integrationFixture');
const {scopes}=require('../src/api/schemas'),{dataFilesForProject}=require('../services/projectArchiveService');
const {writeJson,readJson}=require('../services/jsonService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const page='https://www.striebelundjohn.com/produkte/tz110',pdf='https://www.striebelundjohn.com/voltimum_product_catalog/pdf/12161?name=tz110.pdf';
const reference={listId:'devices',position:1,manufacturer:'ABB / Striebel & John',model:'TZ110',revision:''};
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
async function document(stamp){const d=await PDFDocument.create();d.setCreationDate(new Date(stamp));d.addPage().drawText('STRIEBEL & JOHN\nTyp: TZ110\nTechnische Daten',{x:40,y:700});return Buffer.from(await d.save());}
test('GUI-Freigabe prüft das gesichtete Original erneut, auch wenn der Hersteller inzwischen andere PDF-Bytes liefert',async()=>{
 const original=await document('2026-01-01T00:00:00Z'),fresh=await document('2026-02-01T00:00:00Z');assert.notEqual(sha(original),sha(fresh));
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Niederspannungsschaltanlagen / Verteilungen';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:reference.manufacturer,typ:'TZ110'},{pos:2,hersteller:reference.manufacturer,typ:'TZ110'}]}]);
  await fs.writeFile(path.join(root,'source.html'),'<h1>TZ110</h1><a href="'+pdf+'">Datenblatt</a>');await fs.writeFile(path.join(root,'source.pdf'),original);
  await writeJson(path.join(root,'product-source-fixture.json'),{[page]:'source.html',[pdf]:'source.pdf'});
 }});
 try{
  const key=f.makeToken('alice',{scopes}),assistant=createDocumentAssistantService(f.root,{db:f.db});
  const job=assistant.create('alice','same',{instruction:'Künstliche Prüfung einer historischen Originaldatei.'});
  const proposed=await f.request('/projects/same/assistant/jobs/'+job.id+'/manufacturer-documents',{method:'POST',token:key.token,body:{metadata:{title:'TZ110 Datenblatt',category:'Datenblätter',sourceLabel:'Künstliche Herstellerquelle',reason:'Historische Datei und manuelle Einzelprüfung testen.',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[reference]}}});
  assert.equal(proposed.status,201,JSON.stringify(proposed.data));const doc=assistant.get('alice',job.id).documents[0];assert.equal(doc.sha256,sha(original));
  // The byte guard must still reject an arbitrary uploaded replacement.
  await fs.writeFile(path.join(f.root,'source.pdf'),fresh);
  await fs.rm(path.join(f.root,'storage/users/alice/assistant',job.id,'product-checks'),{recursive:true,force:true});
  const cookies=new Map(),browser=async(url,options={})=>{const response=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return response;};
  let html=await(await browser('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];await browser('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:f.password,_csrf:csrf})});
  const base='/assistent/auftraege/'+job.id+'/dateien/'+doc.id;
  html=await(await browser(base)).text();csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];assert.match(html,/Produktprüfung bei Einreichung/);
  const revision=async()=>(await f.request('/projects/same',{token:key.token})).etag.slice(1,-1);
  const approve=async(extra={})=>browser(base+'/uebernehmen',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({_csrf:csrf,_projectRevision:await revision(),revision:await revision(),title:doc.title,category:'Datenblätter',sha256:doc.sha256,reviewed:'on',...extra})});
  assert.equal((await approve()).status,409,'Manuelle Sichtung darf nicht umgangen werden');
  await(await browser(base+'/inhalt')).arrayBuffer();
  const sql=f.db.prepare('SELECT metadata FROM document_proposals WHERE id=?').get(doc.id),saved=JSON.parse(sql.metadata);
  // A stale/forged target proof must not authorize use of stored bytes.
  const forged=structuredClone(saved);forged.productVerification.targets[0].model='OTHER';
  f.db.prepare('UPDATE document_proposals SET metadata=? WHERE id=?').run(JSON.stringify(forged),doc.id);
  let response=await approve();assert.equal(response.status,422);assert.equal(assistant.get('alice',job.id).documents[0].state,'pending');
  f.db.prepare('UPDATE document_proposals SET metadata=? WHERE id=?').run(sql.metadata,doc.id);
  response=await approve({deviceReferencesPresent:'1',deviceReferences:JSON.stringify({...reference,position:2})});assert.equal(response.status,422,'Andere Geräteposition benötigt reguläre neue Prüfung');
  response=await approve();assert.equal(response.status,200,await response.text());
  const approved=assistant.get('alice',job.id).documents[0];assert.equal(approved.state,'approved');assert.equal(approved.sha256,sha(original));
  const file=await assistant.content('alice',job.id,doc.id);assert.equal(sha(file.bytes),sha(original));
  const attachments=await readJson(dataFilesForProject(f.root,'alice','same').anhaenge);assert.equal(attachments.length,1);assert.equal(attachments[0].assistantProvenance.reviewProductVerification.state,'matched');assert.equal(attachments[0].assistantProvenance.reviewProductVerification.sha256,sha(original));
 }finally{await f.cleanup();}
});
