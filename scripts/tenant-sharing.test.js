const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { PDFDocument } = require('pdf-lib');
const dbService = require('../services/dbService');
const { fixture, mcpClient } = require('./helpers/integrationFixture');
const { createDocumentAssistantService } = require('../services/documentAssistantService');

const allScopes = ['projects:read','projects:write','devices:read','devices:write','documents:read','assistant:read','assistant:write','exports:read','exports:write'];
function colleague(db, id, role) {
  const original = db.prepare("SELECT * FROM users WHERE id='alice'").get();
  dbService.createUser({ id, email:id, name:id, role, status:'active', passwordHash:original.password_hash,
    passwordSalt:original.password_salt, currentProjectId:null, createdAt:original.created_at, updatedAt:original.updated_at,
    tenantId:require('../services/tenantService').tenantForUser('alice').id });
}
function browser(base) {
  const cookies=new Map();let csrf='';
  return async (route, fields, extraHeaders = {}) => {
    const multipart=fields instanceof FormData;
    if(multipart)fields.set('_csrf',csrf);
    const response=await fetch(base+route,{redirect:'manual',method:fields?'POST':'GET',headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(fields&&!multipart?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...extraHeaders},body:multipart?fields:fields?new URLSearchParams({_csrf:csrf,...fields}):undefined});
    for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}
    const text=await response.text();csrf=text.match(/name="csrf-token" content="([a-f0-9]+)"/)?.[1]||csrf;
    return {response,text};
  };
}

test('Mandant: echte API und MCP teilen dasselbe Projekt und dieselben offenen Dateien, ohne Freigaben oder Kopien', async () => {
  const f=await fixture({setup:async({db})=>{colleague(db,'colleague','user');colleague(db,'colleague_reader','user');}});
  let mcp;
  try {
    const member=f.makeToken('colleague',{scopes:allScopes});
    const reader=f.makeToken('colleague_reader',{scopes:allScopes});
    dbService.updateUserRole('colleague_reader','viewer');
    const req=(route,options={})=>f.request(route,{token:member.token,...options});
    const otherBefore=f.db.prepare("SELECT payload FROM project_documents WHERE user_id='bob' ORDER BY project_id,name").all();
    const list=await req('/projects');assert.equal(list.status,200);assert.equal(list.data.data.total,2);
    assert.ok(list.data.data.items.every(p=>p.projektname.startsWith('alice')));
    assert.equal((await req('/me')).data.data.userId,'colleague');
    const shared=await req('/projects/same');assert.equal(shared.status,200);assert.equal(shared.data.data.projekt.projektname,'alice same');
    const changed=await req('/projects/same',{method:'PATCH',headers:{'If-Match':shared.etag},body:{projektname:'Gemeinsames künstliches Projekt'}});
    assert.equal(changed.status,200);assert.equal((await f.request('/projects/same')).data.data.projekt.projektname,'Gemeinsames künstliches Projekt');
    assert.equal(f.db.prepare("SELECT count(*) n FROM projects WHERE user_id='colleague'").get().n,0);
    assert.deepEqual(f.db.prepare("SELECT payload FROM project_documents WHERE user_id='bob' ORDER BY project_id,name").all(),otherBefore);
    const limited=f.makeToken('colleague',{scopes:allScopes,projectIds:['second']});
    assert.equal((await req('/projects/same',{token:limited.token})).status,404);
    assert.equal((await req('/projects/second',{token:limited.token})).status,200);
    const fresh=await req('/projects/same',{token:reader.token});assert.equal(fresh.status,200);
    assert.equal((await req('/projects/same',{token:reader.token,method:'PATCH',headers:{'If-Match':fresh.etag},body:{projektname:'Nicht erlaubt'}})).status,403);
    const foreign=f.makeToken('bob',{scopes:allScopes});
    assert.notEqual((await req('/projects/colleague-only',{token:foreign.token})).status,200);

    const service=createDocumentAssistantService(f.root);
    const job=service.create('alice','same',{instruction:'Synthetische gemeinsame Dateiprüfung.'});
    const pdf=await PDFDocument.create();pdf.addPage();
    const proposal=await service.propose('alice',job.id,{title:'Gemeinsamer Testnachweis',category:'Nachweise',sourceLabel:'Künstliche Prüfdaten',reason:'Gemeinsame Ansicht; keine Freigabe.'},{buffer:Buffer.from(await pdf.save()),originalName:'shared-test.pdf'});
    const jobRoute='/projects/same/assistant/jobs/'+job.id;
    const seen=await req(jobRoute);assert.equal(seen.status,200);assert.equal(seen.data.data.documents.length,1);assert.equal(seen.data.data.documents[0].state,'pending');
    assert.equal((await req(jobRoute,{token:foreign.token})).status,404);
    assert.equal((await req(jobRoute+'/documents/'+proposal.id+'/approve',{method:'POST',body:{}})).status,404);
    const count=f.db.prepare('SELECT count(*) n FROM document_proposals').get().n;
    mcp=mcpClient(f.base,member.token,true);await mcp.initialize();
    const response=await mcp.rpc('tools/call',{name:'edoku_next_action',arguments:{projectId:'same',view:'compact',limit:1}});
    assert.ok(response.result && !response.result.isError,JSON.stringify(response));
    assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,count);
    assert.equal(service.get('alice',job.id).documents[0].state,'pending');
    assert.equal(f.db.prepare("SELECT count(*) n FROM documentation_jobs WHERE user_id='colleague'").get().n,0);
    const archive=require('../services/projectArchiveService');
    const exported=await archive.exportProject(f.root,'same','colleague',{includeUploads:false,includeGenerated:false,includeFinal:false,createZip:false});
    assert.equal((await archive.listExports(f.root,'colleague','same')).length,1);
    const manifest=path.join(exported.packageRoot,'manifest.json');
    assert.equal(await archive.resolveArchiveDownload(f.root,'colleague',path.relative(f.root,manifest)),manifest);
    await assert.rejects(archive.resolveArchiveDownload(f.root,'bob',path.relative(f.root,manifest)));

  } finally {if(mcp)await mcp.close();await f.cleanup();}
});

test('Mandant: GUI öffnet dasselbe Projekt und denselben Assistenten als tatsächlicher Kollege', async () => {
  const f=await fixture({setup:async({db})=>{colleague(db,'colleague','user');}});
  try {
    const service=createDocumentAssistantService(f.root),job=service.create('alice','same',{instruction:'Künstlicher GUI-Mandantentest.'});
    const ui=browser(f.base);await ui('/login');assert.equal((await ui('/login',{email:'colleague',password:f.password})).response.status,302);
    const list=await ui('/projekte');assert.equal(list.response.status,200);assert.match(list.text,/alice same/);assert.doesNotMatch(list.text,/bob same/);
    assert.equal((await ui('/projekte/same/oeffnen',{})).response.status,302);
    const editor=await ui('/projekte?ansicht=projekt');assert.equal(editor.response.status,200);assert.match(editor.text,/value="alice same"/);
    const assistant=await ui('/assistent/auftraege/'+job.id);assert.equal(assistant.response.status,200);assert.ok(assistant.text.includes(job.id));
    assert.match(assistant.text,/<strong>colleague<\/strong>/);
    assert.equal(f.db.prepare("SELECT current_project_id FROM users WHERE id='colleague'").get().current_project_id,'same');
    assert.equal(f.db.prepare("SELECT count(*) n FROM projects WHERE user_id='colleague'").get().n,0);
    await assert.rejects(fs.access(path.join(f.root,'storage/users/colleague/projects/same')),{code:'ENOENT'});
    const pdf=await PDFDocument.create();pdf.addPage();
    const document=await service.propose('alice',job.id,{title:'Personengebundene Einzelprüfung',category:'Nachweise',sourceLabel:'Künstliche Prüfdaten',reason:'Sichtung muss zum tatsächlichen Benutzer gehören.'},{buffer:Buffer.from(await pdf.save()),originalName:'review.pdf'});
    service.viewed('alice',job.id,document.id,document.sha256);
    await ui('/assistent/auftraege/'+job.id+'/dateien/'+document.id);
    const revision=require('../services/projectDataStoreService').projectDataRevision(f.root,'alice','same');
    const fields={_projectRevision:revision,reviewed:'on',sha256:document.sha256,revision,title:document.title,category:document.category};
    const approval='/assistent/auftraege/'+job.id+'/dateien/'+document.id+'/uebernehmen';
    const denied=await ui(approval,fields,{Accept:'application/json'});assert.equal(denied.response.status,409);assert.match(denied.text,/REVIEW_REQUIRED|zuerst die Datei/);
    assert.equal(service.get('alice',job.id).documents[0].state,'pending');
    const viewed=await ui('/assistent/auftraege/'+job.id+'/dateien/'+document.id+'/inhalt');assert.equal(viewed.response.status,200);
    assert.ok(f.db.prepare('SELECT 1 FROM document_review_views WHERE proposal_id=? AND user_id=?').get(document.id,'colleague'));
    const approved=await ui(approval,fields,{Accept:'application/json'});assert.equal(approved.response.status,200);
    assert.equal(f.db.prepare('SELECT state,decided_by FROM document_proposals WHERE id=?').get(document.id).decided_by,'colleague');
    assert.equal(service.get('alice',job.id).documents[0].state,'approved');
    const queuedRevision=require('../services/projectDataStoreService').projectDataRevision(f.root,'alice','same');
    const queued=await ui('/assistent/auftraege/'+job.id+'/export',{_projectRevision:queuedRevision,requestId:'synthetic-colleague-gui-export-001'});assert.equal(queued.response.status,302);
    const guiRun=f.db.prepare('SELECT e.user_id,e.origin_token_id,a.actor_id FROM documentation_exports e JOIN documentation_export_actors a ON a.export_id=e.id WHERE e.assistant_job_id=?').get(job.id);
    assert.deepEqual(guiRun,{user_id:'alice',origin_token_id:null,actor_id:'colleague'});


  } finally {await f.cleanup();}
});

test('Mandant: Hintergrundexport nutzt den tatsächlichen Tokeninhaber und stoppt bei Widerruf oder Mandantenwechsel', async () => {
  const f=await fixture({setup:async({db})=>{colleague(db,'colleague','user');}});
  try {
    const member=f.makeToken('colleague',{scopes:allScopes}),owner=f.makeToken('alice',{scopes:allScopes});
    const req=(route,options={})=>f.request(route,{token:member.token,...options});
    const queued=await req('/projects/same/export-jobs',{method:'POST',body:{},headers:{'Idempotency-Key':'shared-export-token-001'}});
    assert.equal(queued.status,202);const exportId=queued.data.data.id;
    const waitFor=async expected=>{
      for(let i=0;i<200;i++){
        const response=await f.request('/projects/same/export-jobs/'+exportId,{token:owner.token});
        if(expected.includes(response.data.data.state))return response.data.data;
        await new Promise(resolve=>setTimeout(resolve,30));
      }
      throw Error('Synthetischer Export erreichte '+expected.join('/')+' nicht');
    };
    const waiting=await waitFor(['waiting_input','waiting_review']);assert.notEqual(waiting.errorCode,'ACCESS_REVOKED');
    const stored=f.db.prepare('SELECT user_id,origin_token_id FROM documentation_exports WHERE id=?').get(exportId);
    assert.deepEqual(stored,{user_id:'alice',origin_token_id:member.id});
    f.db.prepare("UPDATE users SET status='disabled' WHERE id='alice'").run();
    assert.equal((await req('/projects/same/export-jobs/'+exportId)).status,200);
    assert.equal((await req('/projects/same/export-jobs/'+exportId+'/cancel',{method:'POST',body:{}})).status,200);
    f.db.prepare("UPDATE users SET status='active' WHERE id='alice'").run();

    await f.stop();
    f.db.prepare("UPDATE documentation_exports SET state='queued',next_check_at=0 WHERE id=?").run(exportId);
    f.tokens.revoke('colleague',member.id);await f.restart();
    const revoked=await waitFor(['failed']);assert.equal(revoked.errorCode,'ACCESS_REVOKED');assert.deepEqual(revoked.files,[]);

    const otherMember=f.makeToken('colleague',{scopes:allScopes});await f.stop();
    f.db.prepare("UPDATE documentation_exports SET state='queued',origin_token_id=?,next_check_at=0,error_code=NULL WHERE id=?").run(otherMember.id,exportId);
    const destination=require('../services/tenantService').tenantForUser('bob').id;
    f.db.prepare('UPDATE tenant_memberships SET tenant_id=? WHERE user_id=?').run(destination,'colleague');
    await f.restart();
    const changed=await waitFor(['failed']);assert.equal(changed.errorCode,'ACCESS_REVOKED');assert.deepEqual(changed.files,[]);
    const proposalsExist=f.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='document_proposals'").get();
    assert.equal(proposalsExist?f.db.prepare("SELECT count(*) n FROM document_proposals WHERE state='approved'").get().n:0,0);
  } finally {await f.cleanup();}
});

test('Mandant: künstlicher Projektreset sichert auch den tatsächlichen GUI-Exportauftraggeber', async () => {
  const f=await fixture({setup:async({db})=>{colleague(db,'colleague','user');}});
  try {
    await f.stop();
    const worker=require('../services/exportJobService').createExportJobService(f.root,{db:f.db});
    const queued=worker.create('alice','same',{}, {actorId:'colleague'});
    const tenantsBefore=f.db.prepare('SELECT * FROM tenants ORDER BY id').all();
    const reset=require('../services/projectResetService').createProjectResetService(f.root);
    const auth={user:{id:'alice',role:'systemadmin'},token:{projectIds:null}};
    const preview=await reset.preview(auth,'same');
    const receipt=await reset.execute(auth,'same',preview.etag,{previewCheckpoint:preview.previewCheckpoint,confirm:true,confirmProjectId:'same',confirmProjectNumber:'',evidence:{sourceLabel:'Künstlicher Regressionstest',sourceQuote:'Nur synthetisches Projekt zurücksetzen und Actorbeleg im Archiv prüfen.'}},'rst_synthetic_tenant_actor');
    const saved=JSON.parse(await fs.readFile(path.join(f.root,receipt.backupPath,'snapshot.json'),'utf8'));
    assert.deepEqual(saved.exportActors,[{export_id:queued.id,actor_id:'colleague'}]);
    assert.equal(f.db.prepare('SELECT count(*) n FROM documentation_export_actors').get().n,0);
    assert.deepEqual(f.db.prepare('SELECT * FROM tenants ORDER BY id').all(),tenantsBefore);
    await worker.stop();
  } finally {await f.cleanup();}
});

test('Mandant: persönliche Einstellungen bleiben für Benutzer offen, Firmendaten nur für Firmenverwalter und globale Administration gesperrt', async () => {
  const f=await fixture({setup:async({db})=>{colleague(db,'colleague','user');const original=db.prepare("SELECT * FROM users WHERE id='alice'").get();dbService.createUser({id:'founder',email:'founder',name:'founder',role:'user',status:'active',passwordHash:original.password_hash,passwordSalt:original.password_salt,currentProjectId:null,createdAt:original.created_at,updatedAt:original.updated_at});}});
  try {
    const member=browser(f.base),manager=browser(f.base);
    for(const [client,name]of [[member,'colleague'],[manager,'founder']]){await client('/login');assert.equal((await client('/login',{email:name,password:f.password})).response.status,302);const settings=await client('/einstellungen');assert.equal(settings.response.status,200,name+': '+settings.text.slice(-1800));}
    const profile=require('../services/creatorProfileService'),company=require('../services/tenantService');
    const personal=await member('/einstellungen/ersteller',{name:'Künstliche Kollegin',bearbeiter:'Künstliche Bearbeitung',email:'colleague@example.invalid',userId:'alice'},{Accept:'application/json'});
    assert.equal(personal.response.status,200);
    assert.equal((await profile.userCreatorSettings(f.root,'colleague')).personalProfile.name,'Künstliche Kollegin');
    assert.notEqual((await profile.userCreatorSettings(f.root,'alice')).personalProfile.name,'Künstliche Kollegin');
    const beforeCompany=company.tenantForUser('colleague').company;
    assert.equal((await member('/einstellungen/mandant',{firma:'Nicht erlaubt'},{Accept:'application/json'})).response.status,403);
    assert.deepEqual(company.tenantForUser('colleague').company,beforeCompany);
    assert.equal(company.tenantForUser('founder').canManageCompany,true);
    const companyPage=(await manager('/einstellungen')).text;
    const companyFields=Object.fromEntries(['_companyRevision','_companyTenantId'].map(key=>[key,companyPage.match(new RegExp('name="'+key+'" value="([^"]+)"'))[1]]));
    assert.equal((await manager('/einstellungen/mandant',{...companyFields,adressModus:'frei',anschrift:'',firma:'Künstliche Firmenverwaltung'},{Accept:'application/json'})).response.status,200);
    assert.equal(company.tenantForUser('founder').company.firma,'Künstliche Firmenverwaltung');
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf5kAAAAASUVORK5CYII=','base64');
    const upload=(field='logo')=>{const body=new FormData();body.set(field,new Blob([png],{type:'image/png'}),'synthetic.png');return body;};
    const signature=await member('/einstellungen/unterschrift',upload('signature'));assert.equal(signature.response.status,302);assert.doesNotMatch(signature.response.headers.get('location'),/error=/);
    assert.equal((await member('/einstellungen/unterschrift')).response.status,200);
    assert.equal((await profile.userCreatorSettings(f.root,'colleague')).personalSignature.enabled,false);
    assert.equal((await member('/einstellungen/ersteller-logo',upload())).response.status,403);
    const logo=await manager('/einstellungen/ersteller-logo',upload());assert.equal(logo.response.status,302);assert.doesNotMatch(logo.response.headers.get('location'),/error=/);
    assert.equal((await manager('/einstellungen/ersteller-logo')).response.status,200);
    assert.equal((await member('/einstellungen/unterschrift/entfernen',{})).response.status,302);
    assert.equal((await profile.userCreatorSettings(f.root,'colleague')).personalProfile.signaturePfad,'');
    for(const route of ['/einstellungen/system','/einstellungen/theme','/einstellungen/benutzer'])assert.equal((await member(route,{name:'Nicht erlaubt'},{Accept:'application/json'})).response.status,403);
    await member('/projekte/same/oeffnen',{});
    const overview=await member('/projekte');const archiveForm=overview.text.match(/<form action="\/projekte\/second\/archivieren"[\s\S]*?<\/form>/)[0];
    const archiveFields=Object.fromEntries([...archiveForm.matchAll(/<input[^>]*name="([^"]+)"[^>]*value="([^"]*)"/g)].map(match=>[match[1],match[2]]));
    assert.equal((await member('/projekte/second/archivieren',archiveFields)).response.status,302);
    await f.stop();
    const events=(await fs.readFile(path.join(f.root,'storage/audit/events.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);
    const archival=events.filter(event=>event.event==='project.archive'&&event.phase==='result').at(-1);
    assert.equal(archival.actorId,'colleague');assert.equal(archival.projectId,'second');assert.equal(archival.targetId,'second');
  } finally {await f.cleanup();}
});

test('Mandant: gemeinsamer GUI-Revisionsschutz weist fremde Besitzerfelder und veraltete Projektformulare sicher zu', async () => {
  const f=await fixture({setup:async({db})=>{colleague(db,'colleague','user');}});
  try {
    const member=browser(f.base);await member('/login');await member('/login',{email:'colleague',password:f.password});await member('/projekte');assert.equal((await member('/projekte/same/oeffnen',{})).response.status,302);
    const page=await member('/projekte?ansicht=projekt');const originalRevision=page.text.match(/name="edoku-project-revision" content="([^"]+)"/)[1];assert.ok(originalRevision.startsWith('same:'),JSON.stringify({revision:originalRevision,status:page.response.status,meta:page.text.match(/<meta[^>]*edoku[^>]*>/g)}));
    const actual=await f.request('/projects/same');assert.equal((await f.request('/projects/same',{method:'PATCH',headers:{'If-Match':actual.etag},body:{projektname:'Neue Angabe des Besitzers'}})).status,200);
    const stale=await member('/projekt',{_projectRevision:originalRevision,projektname:'Veraltete Angabe'},{Accept:'application/json'});assert.equal(stale.response.status,409);
    assert.equal((await f.request('/projects/same')).data.data.projekt.projektname,'Neue Angabe des Besitzers');
    await member('/projekte/second/oeffnen',{});
    const switched=await member('/projekt',{_projectRevision:originalRevision,projektname:'Falsches Projekt'},{Accept:'application/json'});assert.equal(switched.response.status,409);
    assert.equal((await f.request('/projects/second')).data.data.projekt.projektname,'alice second');
    await member('/projekte/same/oeffnen',{});const current=await f.request('/projects/same');
    const foreign=f.db.prepare("SELECT payload FROM project_documents WHERE user_id='bob' ORDER BY project_id,name").all();
    assert.equal((await member('/projekt',{_projectRevision:current.etag.slice(1,-1),projektname:'Zulässige gemeinsame Änderung',userId:'bob',ownerId:'bob'},{Accept:'application/json'})).response.status,200);
    assert.equal((await f.request('/projects/same')).data.data.projekt.projektname,'Zulässige gemeinsame Änderung');
    assert.deepEqual(f.db.prepare("SELECT payload FROM project_documents WHERE user_id='bob' ORDER BY project_id,name").all(),foreign);
    assert.equal(f.db.prepare("SELECT count(*) n FROM projects WHERE user_id='colleague'").get().n,0);
  } finally {await f.cleanup();}
});
