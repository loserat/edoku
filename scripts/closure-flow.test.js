const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {scopes}=require('../src/api/schemas');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {createDocumentationWorkflowService}=require('../services/documentationWorkflowService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {writeJson}=require('../services/jsonService');
const archive=require('../services/deletionQuestionArchiveService');
const area='Elektroinstallation / DIN VDE 0100',target={kind:'device',listId:'devices',position:1},quote='Diesen Artikel nicht verwendet, aus der Doku entfernen.';
const evidence={sourceLabel:'Ausdrückliche künstliche Benutzerantwort',sourceQuote:quote};
const question={id:'old_identity',prompt:'Welcher Artikel?',required:true,stage:'research',context:'Künstliche alte Identitätsfrage',targets:[{...target,field:'typ'}],answer:quote,evidence:{kind:'gui',recordedBy:'alice'},answeredAt:'2026-12-01T10:00:00.000Z'};
const fault=(message,status,apiCode)=>Object.assign(Error(message),{status,apiCode});
async function setup(){
 const f=await fixture({setup:async({root})=>{const files=dataFilesForProject(root,'alice','same');await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Schneider Electric',typ:'OFFEN',system:'Testsystem',beschreibung:'Testgerät',custom:'erhalten'},{pos:2,hersteller:'Schneider Electric',typ:'SPARE200',system:'Testsystem',custom:'unabhängig'}]}]);}});
 const token=f.makeToken('alice',{scopes}).token,req=(url,options={})=>f.request(url,{token,...options});
 const assistant=createDocumentAssistantService(f.root,{db:f.db});let job=assistant.create('alice','same',{instruction:'Künstlichen Abschluss mit erhaltenen Antworten und Freigaben prüfen.'});
 f.db.prepare('UPDATE documentation_jobs SET questions=? WHERE id=?').run(JSON.stringify([question]),job.id);job=assistant.get('alice',job.id);
 const etag=async()=>(await req('/projects/same')).etag;
 return {...f,req,assistant,job,token,etag};
}
test('Fragenarchiv: nur beantwortete Einzelgeräteziele mit exakt gespeichertem Beleg',()=>{
 const jobs=[{id:'j',questions:JSON.stringify([question])}],selection=[{jobId:'j',questionId:question.id,evidence}];
 const p=archive.prepare(jobs,target,selection,'d1',fault);assert.equal(p[0].before.answer,quote);assert.equal(p[0].after.archivedByDeletion,'d1');assert.equal(p[0].after.answer,quote);
 const changed=archive.updatedJobs(jobs,p,'archive',fault);assert.equal(JSON.parse(changed[0].questions)[0].obsolete,true);
 assert.deepEqual(JSON.parse(archive.updatedJobs([{id:'j',questions:changed[0].questions}],p,'restore',fault)[0].questions),[question]);
 for(const q of [{...question,answer:''},{...question,obsolete:true},{...question,targets:[...question.targets,{kind:'project',field:'projektname'}]},{...question,targets:[{kind:'fact',subject:target,key:'typ'}]}])assert.throws(()=>archive.prepare([{id:'j',questions:JSON.stringify([q])}],target,selection,'d1',fault),{apiCode:'DELETE_QUESTION_NOT_RESOLVED'});
 assert.throws(()=>archive.prepare(jobs,target,[{...selection[0],evidence:{...evidence,sourceQuote:'Andere Aussage'}}],'d1',fault),{apiCode:'DELETE_QUESTION_EVIDENCE_CHANGED'});
 assert.throws(()=>archive.prepare(jobs,target,[...selection,...selection],'d1',fault),{apiCode:'VALIDATION_ERROR'});
 assert.throws(()=>archive.updatedJobs([{id:'j',questions:JSON.stringify([{...p[0].after,answer:'Inzwischen geändert'}])}],p,'restore',fault),{apiCode:'RESTORE_CONFLICT'});
});
test('MCP: beantwortete Gerätefrage explizit mitarchivieren, Papierkorb und gezielte Wiederherstellung erhalten',async()=>{
 const f=await setup(),m=mcpClient(f.base,f.token,true);try{
  await m.initialize();const call=async(name,args)=>{const r=await m.rpc('tools/call',{name,arguments:args});return r.result.structuredContent||JSON.parse(r.result.content[0].text);};
  const p=(await call('edoku_preview_deletion',{projectId:'same',target})).data;assert.equal(p.canDelete,false);assert.equal(p.canDeleteWithAnsweredQuestions,true);
  const input={confirm:true,reason:'Ausdrücklich bestätigten Testartikel entfernen.',evidence,previewCheckpoint:p.previewCheckpoint};
  const no=await f.req('/projects/same/device-lists/devices/positions/1',{method:'DELETE',headers:{'If-Match':p.etag,'Idempotency-Key':'archive_no_selection'},body:input});assert.equal(no.status,409);
  const removed=await call('edoku_delete_device_position',{projectId:'same',listId:'devices',position:1,etag:p.etag,requestId:'archive_exact_question',input:{...input,archiveAnsweredQuestions:[{jobId:f.job.id,questionId:question.id,evidence}]}});assert.equal(removed.success,true,JSON.stringify(removed));
  const q=f.assistant.get('alice',f.job.id).questions[0];assert.equal(q.answer,quote);assert.equal(q.obsolete,true);assert.equal(q.archivedByDeletion,removed.data.deletionId);
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,0);
  const original=JSON.parse(f.db.prepare('SELECT snapshot FROM project_item_deletions WHERE id=?').get(removed.data.deletionId).snapshot);assert.deepEqual(original.questionPatches[0].before,question);
  const newQuestion={id:'independent',prompt:'Andere Frage',answer:'Erhalten'};f.db.prepare('UPDATE documentation_jobs SET questions=? WHERE id=?').run(JSON.stringify([q,newQuestion]),f.job.id);
  const restored=await call('edoku_restore_deleted_item',{projectId:'same',deletionId:removed.data.deletionId,etag:await f.etag(),requestId:'archive_restore_exact',input:{confirm:true,reason:'Künstliche Wiederherstellung prüfen.',evidence}});assert.equal(restored.success,true,JSON.stringify(restored));
  assert.deepEqual(f.assistant.get('alice',f.job.id).questions,[question,newQuestion]);
  assert.equal(f.db.prepare('SELECT count(*) n FROM project_item_deletion_events').get().n,2);
 }finally{await m.close();await f.cleanup();}
});
test('API: offene Fragen und echte Anforderungen bleiben trotz Archivierungswunsch geschützt',async()=>{
 const f=await setup();try{
  f.db.prepare('UPDATE documentation_jobs SET questions=? WHERE id=?').run(JSON.stringify([{...question,answer:''}]),f.job.id);
  const preview=async()=>(await f.req('/projects/same/deletions/preview?kind=device&listId=devices&position=1')).data.data;
  let p=await preview();assert.equal(p.canDeleteWithAnsweredQuestions,false);
  const remove=async p=>f.req('/projects/same/device-lists/devices/positions/1',{method:'DELETE',headers:{'If-Match':p.etag,'Idempotency-Key':'protected-'+p.previewCheckpoint},body:{confirm:true,reason:'Schutzprüfung',evidence,previewCheckpoint:p.previewCheckpoint,archiveAnsweredQuestions:[{jobId:f.job.id,questionId:question.id,evidence}]}});
  assert.equal((await remove(p)).status,409);
  f.db.prepare('UPDATE documentation_jobs SET questions=? WHERE id=?').run(JSON.stringify([question]),f.job.id);
  f.assistant.update('alice',f.job.id,{requirements:[{id:'protected',title:'Pflichtunterlage',category:'Datenblätter',device:{listId:'devices',position:1,manufacturer:'Schneider Electric',model:'OFFEN'}}]});
  p=await preview();assert.equal(p.canDeleteWithAnsweredQuestions,false);assert.equal((await remove(p)).status,409);
  assert.equal(f.assistant.get('alice',f.job.id).questions[0].obsolete,undefined);assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,0);
 }finally{await f.cleanup();}
});
test('Aufgabensteuerung: alte Zurückstellung verbirgt weder neue Kandidaten noch bestätigte Folgearbeit; dokumentierter Nichtfund stoppt Wiederholung',async()=>{
 const f=await setup();try{
  const q={...question,answer:'Artikelnummer unbekannt'};f.db.prepare('UPDATE documentation_jobs SET questions=? WHERE id=?').run(JSON.stringify([q]),f.job.id);
  let r=await f.req('/projects/same/assistant/jobs/'+f.job.id+'/decisions',{method:'POST',headers:{'If-Match':await f.etag(),'Idempotency-Key':'old_identity_defer'},body:{jobVersion:f.assistant.get('alice',f.job.id).version,evidence:{sourceLabel:'Künstlicher Chat',sourceQuote:q.answer},answers:[{questionId:q.id,answer:q.answer,disposition:'deferred',reason:'Die Artikelnummer ist derzeit noch unbekannt.',resumeCondition:'Wenn neue Optionen vorliegen.'}]}});assert.equal(r.status,200,JSON.stringify(r.data));
  const page='https://www.se.com/de/de/product/ART100/item/';
  r=await f.req('/projects/same/article-candidates',{method:'POST',headers:{'If-Match':await f.etag()},body:{kind:'article',target:{listId:'devices',position:1},reason:'Neu belegte Auswahl nach alter Zurückstellung.',candidates:[{manufacturer:'Schneider Electric',model:'ART100',title:'Belegter Artikel',differences:'Bestellnummer konkret belegt',manufacturerPageUrl:page,evidence:{sourceLabel:'Künstlicher Herstellerbeleg',sourceQuote:'ART100'}}]}});assert.equal(r.status,201,JSON.stringify(r.data));
  const group=(await f.req('/projects/same/article-candidates?groupId='+r.data.data.id)).data.data.items[0];
  const inspect=()=>createDocumentationWorkflowService(f.root).inspect('alice','same',{jobId:f.job.id,view:'full',limit:10});
  let plan=await inspect();assert.ok(plan.userActions.items.some(t=>t.code==='SELECT_ARTICLE_CANDIDATE'));
  assert.notEqual(plan.nextAction?.code,'REPORT_BLOCKERS');
  r=await f.req('/projects/same/article-candidates/'+group.id+'/decisions',{method:'POST',headers:{'If-Match':await f.etag()},body:{version:group.version,outcome:'select',candidateId:group.candidates[0].id,evidence:{sourceLabel:'Künstlicher Benutzer',sourceQuote:'ART100 ist richtig'}}});assert.equal(r.status,200);
  plan=await inspect();assert.ok(plan.agentActions.items.some(t=>t.code==='FIND_SELECTED_ARTICLE_DOCUMENT'));
  const article=(await f.req('/projects/same/datasheet-coverage?listId=devices&position=1&limit=1')).data.data.items[0];
  r=await f.req('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':await f.etag()},body:{articleId:article.id,outcome:'not_found',reason:'Herstellerseite enthält keinen veröffentlichten Original-PDF-Link.',sources:[page],evidence:{sourceLabel:'Künstlicher Quellencheck',sourceQuote:'no_bound_pdf_link'}}});assert.equal(r.status,200);
  plan=await inspect();assert.ok(!plan.agentActions.items.some(t=>t.code==='FIND_SELECTED_ARTICLE_DOCUMENT'));
  r=await f.req('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':await f.etag()},body:{articleId:article.id,outcome:'blocked',blockerCode:'SOURCE_HTTP_ERROR',reason:'Anderer bereits geprüfter Katalogweg liefert HTTP 403.',sources:['https://www.se.com/older-catalog.pdf'],evidence:{sourceLabel:'Künstliche Quelle',sourceQuote:'HTTP 403'}}});assert.equal(r.status,200);
  const reread=(await f.req('/projects/same/datasheet-coverage?listId=devices&position=1&limit=1')).data.data.items[0];
  const other='https://www.se.com/older-catalog.pdf';
  r=await f.req('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':await f.etag()},body:{articleId:article.id,outcome:'reviewed',reviewOf:reread.recovery.fingerprint,reason:'Offizielle Katalogwege einschließlich der alten Auswahl ohne neuen Originalbeleg abgeglichen.',sources:[other],evidence:{sourceLabel:'Künstlicher abgeschlossener Quellenabgleich',sourceQuote:'Keine neue Originaldatei gefunden'}}});assert.equal(r.status,200);
  plan=await inspect();assert.ok(!plan.agentActions.items.some(t=>t.code==='FIND_SELECTED_ARTICLE_DOCUMENT'));
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,0);
 }finally{await f.cleanup();}
});

test('Archivierte Gerätefragen: Datenbankfehler rollen Geräte- und Fragenänderung gemeinsam zurück',async()=>{
 const f=await setup();try{
  const p=(await f.req('/projects/same/deletions/preview?kind=device&listId=devices&position=1')).data.data;
  const before=f.db.prepare('SELECT name,payload FROM project_documents WHERE user_id=? AND project_id=? ORDER BY name').all('alice','same');
  f.db.exec("CREATE TRIGGER archive_update_fail BEFORE UPDATE OF questions ON documentation_jobs BEGIN SELECT RAISE(ABORT,'synthetic archive failure'); END");
  const r=await f.req('/projects/same/device-lists/devices/positions/1',{method:'DELETE',headers:{'If-Match':p.etag,'Idempotency-Key':'archive_atomic_failure'},body:{confirm:true,reason:'Atomare Schutzprüfung',evidence,previewCheckpoint:p.previewCheckpoint,archiveAnsweredQuestions:[{jobId:f.job.id,questionId:question.id,evidence}]}});assert.equal(r.status,500);
  assert.deepEqual(f.db.prepare('SELECT name,payload FROM project_documents WHERE user_id=? AND project_id=? ORDER BY name').all('alice','same'),before);
  assert.deepEqual(f.assistant.get('alice',f.job.id).questions,[question]);
 }finally{await f.cleanup();}
});
test('Wiederherstellung überschreibt keine nachträglich bearbeitete archivierte Antwort',async()=>{
 const f=await setup();try{
  const p=(await f.req('/projects/same/deletions/preview?kind=device&listId=devices&position=1')).data.data;
  const r=await f.req('/projects/same/device-lists/devices/positions/1',{method:'DELETE',headers:{'If-Match':p.etag,'Idempotency-Key':'archive_restore_conflict'},body:{confirm:true,reason:'Wiederherstellungskonflikt prüfen',evidence,previewCheckpoint:p.previewCheckpoint,archiveAnsweredQuestions:[{jobId:f.job.id,questionId:question.id,evidence}]}});assert.equal(r.status,200);
  const q=f.assistant.get('alice',f.job.id).questions[0];f.db.prepare('UPDATE documentation_jobs SET questions=? WHERE id=?').run(JSON.stringify([{...q,answer:'Nachträglich bewusst geändert'}]),f.job.id);
  const before=f.db.prepare('SELECT name,payload FROM project_documents WHERE user_id=? AND project_id=? ORDER BY name').all('alice','same');
  const restored=await f.req('/projects/same/deletions/'+r.data.data.deletionId+'/restore',{method:'POST',headers:{'If-Match':await f.etag(),'Idempotency-Key':'archive_conflict_restore'},body:{confirm:true,reason:'Geänderte Antwort schützen',evidence}});assert.equal(restored.status,409);
  assert.deepEqual(f.db.prepare('SELECT name,payload FROM project_documents WHERE user_id=? AND project_id=? ORDER BY name').all('alice','same'),before);
  assert.equal(f.assistant.get('alice',f.job.id).questions[0].answer,'Nachträglich bewusst geändert');
 }finally{await f.cleanup();}
});

test('Erledigter Artikel: freigegebenes Original beendet alte Kandidaten-Linksuche auch ohne URL im Kandidaten',async()=>{
 const f=await setup();try{
  const page='https://www.se.com/de/de/product/ART100/item/';
  let r=await f.req('/projects/same/article-candidates',{method:'POST',headers:{'If-Match':await f.etag()},body:{kind:'article',target:{listId:'devices',position:1},reason:'Artikel ohne PDF-URL auswählen.',candidates:[{manufacturer:'Schneider Electric',model:'ART100',title:'Artikel ART100',differences:'Bestätigte Ausführung',manufacturerPageUrl:page,evidence:{sourceLabel:'Künstliche Quelle',sourceQuote:'ART100'}}]}});assert.equal(r.status,201);
  const group=(await f.req('/projects/same/article-candidates?groupId='+r.data.data.id)).data.data.items[0];
  r=await f.req('/projects/same/article-candidates/'+group.id+'/decisions',{method:'POST',headers:{'If-Match':await f.etag()},body:{version:group.version,outcome:'select',candidateId:group.candidates[0].id,evidence:{sourceLabel:'Künstlicher Benutzer',sourceQuote:'ART100 ist richtig'}}});assert.equal(r.status,200);
  const {PDFDocument}=require('pdf-lib'),d=await PDFDocument.create();d.addPage().drawText('Synthetic ART100');
  const assistant=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
  const proposal=await assistant.propose('alice',f.job.id,{title:'ART100 Datenblatt',category:'Datenblätter',sourceLabel:'Künstlicher Hersteller',reason:'Bestätigtes Testgerät',deviceReferences:[{listId:'devices',position:1,manufacturer:'Schneider Electric',model:'ART100'}]},{buffer:Buffer.from(await d.save()),originalName:'art100.pdf'});
  await assistant.content('alice',f.job.id,proposal.id);assistant.viewed('alice',f.job.id,proposal.id,proposal.sha256);
  await assistant.approve('alice',f.job.id,proposal.id,{reviewed:'on',sha256:proposal.sha256,revision:(await f.etag()).slice(1,-1),metadata:{title:proposal.title,category:proposal.category}});
  const coverage=(await f.req('/projects/same/datasheet-coverage?listId=devices&position=1&limit=1')).data.data.items[0];assert.equal(coverage.status,'approved');
  const plan=await createDocumentationWorkflowService(f.root).inspect('alice','same',{jobId:f.job.id,view:'full',limit:10});assert.ok(!plan.agentActions.items.some(t=>t.candidateGroupId===group.id));
 }finally{await f.cleanup();}
});
