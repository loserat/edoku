const test = require('node:test'), assert = require('node:assert/strict');
const {fixture,mcpClient} = require('./helpers/integrationFixture');
const {scopes} = require('../src/api/schemas');
const {dataFilesForProject} = require('../services/projectArchiveService');
const {readJson,writeJson} = require('../services/jsonService');
const resolution = require('../services/questionResolutionService');
const question = (id,targets,extra={}) => ({id,prompt:'Synthetische Projektangabe klären.',required:true,stage:'project',context:'Keine tatsächlichen Projektdaten.',targets,...extra});
const evidence = {sourceLabel:'Synthetischer Testbeleg',sourceQuote:'Testartikel, nicht mit echten Projekten verbunden.'};
test('Belegabgleich öffnet weder erledigte Artikel noch technische Sperren; Fingerprint bleibt ohne neue Evidenz stabil',()=>{
 const recovery=require('../services/articleRecoveryService');
 const record={outcome:'blocked',blockerCode:'SOURCE_HTTP_ERROR',reason:'Nicht erreichbar',sources:['https://new.abb.com/synthetic'],verificationPolicy:'v1'};
 const article={id:'article_'+'a'.repeat(24),status:'blocked'},blocker={kind:'source'};
 const first=recovery.project(article,record,blocker);assert.equal(first.state,'available');
 assert.equal(recovery.project(article,{...record,review:{fingerprint:first.fingerprint}},blocker).state,'exhausted');
 assert.equal(recovery.project(article,record,blocker,[{...record,articleId:article.id,review:{fingerprint:first.fingerprint}}]).state,'exhausted');
 assert.equal(recovery.project(article,{...record,recordedAt:'later'},blocker).fingerprint,first.fingerprint);
 assert.notEqual(recovery.project(article,{...record,sources:['https://new.abb.com/other']},blocker).fingerprint,first.fingerprint);
 for(const status of ['approved','pending','ready_to_link'])assert.equal(recovery.project({...article,status},record,blocker),null);
 assert.equal(recovery.project(article,record,{kind:'technical'}),null);assert.equal(recovery.project(article,record,{kind:'configuration'}),null);
});
test('Sammelfragen nutzen nur spätere Einzelantworten; Teilziele und echte Bestätigungsfragen bleiben',()=>{
 const customer={kind:'project',field:'auftraggeber'},site={kind:'project',field:'liegenschaft'};
 const data={projekt:{auftraggeber:'Testkunde'},geraetelisten:[],leistungsbereiche:{aktiv:[]}};
 const old=question('old',[customer,site]);const job={questions:[old,question('new',[{field:'auftraggeber',kind:'project'}],{answer:'Testkunde'})]};
 const partial=resolution.project(data,job,old);assert.deepEqual(partial.targets,[site]);assert.ok(!partial.prompt.includes('auftraggeber'));
 job.questions.push(question('site',[site],{answer:'Testhalle'}));assert.equal(resolution.project(data,job,old),null);assert.equal(old.answer,undefined);
 const confirmation=question('confirm',[customer]);job.questions.push(confirmation);assert.ok(resolution.project(data,job,confirmation));
 const missing=question('missing',[customer],{intent:'missing_information'});job.questions.push(missing);assert.equal(resolution.project(data,job,missing),null);
 const unknown=question('unknown',[{kind:'structure',resource:'device_list',requested:'Sonderanlage'}]);job.questions.push(unknown);assert.ok(resolution.project(data,job,unknown));
 const fact={kind:'fact',subject:{kind:'device',listId:'devices',position:1},key:'installationStatus',revision:'a'.repeat(64)};
 assert.equal(resolution.key(fact),resolution.key({...fact,subject:{position:1,listId:'devices',kind:'device'}}));
});
async function setup(){
 const f=await fixture({setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');
  await writeJson(files.projekt,{projektname:'Synthetischer Kurzauftrag',projektnummer:'SYN-1',auftraggeber:'Testkunde',liegenschaft:'Testhalle',baumassnahme:'Testinstallation'});
  const area='Elektroinstallation / DIN VDE 0100';await writeJson(files.leistungsbereiche,{optionen:[area],aktiv:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',leistungsbereich:area,aktiv:true,export:true,positionen:[{pos:1,hersteller:'ABB',typ:'SYN-1',beschreibung:'Künstliches Gerät',system:'Installation'},{pos:2,hersteller:'ABB',typ:'SYN-2',beschreibung:'Anderes künstliches Gerät',system:'Installation'}]}]);
  await writeJson(files.dokumentenmatrix,[]);
 }});
 const token=f.makeToken('alice',{scopes}).token;const request=(route,options={})=>f.request(route,{token,...options});
 const job=(await request('/projects/same/assistant/jobs',{method:'POST',body:{instruction:'Erstelle aus dieser Materialliste die Dokumentation. Arbeite selbstständig und schlage Dateien ausschließlich zur manuellen Einzelprüfung vor.'}})).data.data;
 return {...f,token,request,job,route:'/projects/same/assistant/jobs/'+job.id};
}
test('API/MCP: Quellenabgleich einmal je Befund, Versionsschutz, neue Quelle statt Schleife, manuelle Prüfung bleibt',async()=>{
 const f=await setup(),client=mcpClient(f.base,f.token,true);try{
  await client.initialize();let calls=0,bytes=0;const sizes=[];
  const call=async(name,args)=>{calls++;const r=(await client.rpc('tools/call',{name,arguments:args})).result;const size=Buffer.byteLength(JSON.stringify(r));bytes+=size;sizes.push(size);assert.ok(size<8192);assert.ok(!r.isError,JSON.stringify(r));return r.structuredContent;};
  let plan=(await call('edoku_next_action',{projectId:'same',jobId:f.job.id,limit:1})).data;
  assert.equal(plan.material.intake.tool,'edoku_record_material_import');assert.equal(plan.material.intake.when,'new_list_in_current_request');
  const coverage=(await call('edoku_datasheet_coverage',{projectId:'same',limit:3})).data;
  const a=coverage.items[0],b=coverage.items[1],source='https://new.abb.com/products/synthetic';
  const blocked={articleId:a.id,outcome:'blocked',blockerCode:'PDF_LINK_UNCONFIRMED',reason:'Künstlicher Quellenfehler ohne neue Produktidentität.',sources:[source],evidence};
  let reply=await call('edoku_record_datasheet_search',{projectId:'same',etag:plan.projectETag,input:blocked});
  plan=reply.continuation?.state==='refresh_required' || !reply.continuation ? (await call('edoku_next_action',{projectId:'same',jobId:f.job.id,limit:1})).data : reply.continuation;
  // Easy independent research wins over a second source-discovery attempt.
  assert.equal(plan.execution.action,'continue');assert.equal(plan.nextAction.code,'RESEARCH_DATASHEET');assert.equal(plan.nextAction.target.articleId,b.id);
  const current=(await call('edoku_datasheet_coverage',{projectId:'same',articleId:a.id,limit:1})).data.items[0];assert.equal(current.recovery.state,'available');
  const reviewed={articleId:a.id,outcome:'reviewed',reviewOf:current.recovery.fingerprint,reason:'Zwei gezielte Quellenwege ohne alternative passende Originalunterlage geprüft.',sources:[source],evidence};
  const wrong=await f.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':plan.projectETag},body:{...reviewed,reviewOf:'0'.repeat(64)}});assert.equal(wrong.status,409);
  reply=await call('edoku_record_datasheet_search',{projectId:'same',etag:plan.projectETag,input:reviewed});
  let details=(await call('edoku_datasheet_coverage',{projectId:'same',articleId:a.id,limit:1})).data;
  assert.equal(details.items[0].recovery.state,'exhausted');assert.equal(details.items[0].status,'blocked');assert.equal(details.items[0].search.reason,blocked.reason);
  const files=dataFilesForProject(f.root,'alice','same'),project=await readJson(files.projekt);assert.equal(project.datenblattRecherche.length,2);assert.equal(project.datenblattRecherche[0].review,undefined);
  const etag='"'+details.revision+'"';
  const same=await f.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':etag},body:reviewed});assert.equal(same.status,200);assert.equal(same.etag,etag);assert.equal((await readJson(files.projekt)).datenblattRecherche.length,2);
  const repeated=await f.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':same.etag},body:{...blocked,reason:'Anders formulierter gleicher Quellenfehler ohne neue Evidenz.'}});assert.equal(repeated.status,200);assert.equal((await readJson(files.projekt)).datenblattRecherche.length,2);
  const blind=await f.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':same.etag},body:{...blocked,outcome:'retry'}});assert.equal(blind.status,409);assert.equal(blind.data.error.code,'NEW_RESEARCH_EVIDENCE_REQUIRED');
  const newer=await f.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':same.etag},body:{...blocked,outcome:'retry',sources:['https://new.abb.com/products/new-synthetic-source']}});assert.equal(newer.status,200);
  const sameFailure=await f.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':newer.etag},body:blocked});assert.equal(sameFailure.status,200);
  details=(await call('edoku_datasheet_coverage',{projectId:'same',articleId:a.id,limit:1})).data;assert.equal(details.items[0].recovery.state,'exhausted');
  const reviewedAgain=await f.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':sameFailure.etag},body:reviewed});assert.equal(reviewedAgain.status,200);assert.equal(reviewedAgain.etag,sameFailure.etag);assert.equal((await readJson(files.projekt)).datenblattRecherche.length,4);
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
  console.log('MEASURED_MCP '+JSON.stringify({calls,responseBytes:bytes,maxResponseBytes:Math.max(...sizes),modelTokens:null,reason:'Deterministic MCP client; no model invocation or estimated token substitution.'}));
 }finally{await client.close();await f.cleanup();}
});
test('Große Fragenhistorie: Antworten/Überholungen liefern bestätigten kleinen Speicherbeleg statt writeOutcome unknown',async()=>{
 const f=await setup(),client=mcpClient(f.base,f.token,true);try{
  const q=question('old',[{kind:'project',field:'auftraggeber'}]);
  const added=await f.request(f.route+'/questions',{method:'POST',body:{version:f.job.version,question:q}});assert.equal(added.status,200);
  f.db.prepare('UPDATE documentation_jobs SET instruction=? WHERE id=?').run('G'.repeat(25000),f.job.id);
  const assistant=require('../services/documentAssistantService').createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
  await client.initialize();
  const result=(await client.rpc('tools/call',{name:'edoku_record_user_answers',arguments:{projectId:'same',jobId:f.job.id,input:{version:assistant.get('alice',f.job.id).version,obsolete:[{questionId:q.id,reason:'Synthetische Frage durch vorhandene Einzelantwort ersetzt.',evidence}]}}})).result;
  assert.ok(!result.isError,JSON.stringify(result));assert.ok(Buffer.byteLength(JSON.stringify(result))<8192);const data=result.structuredContent.data;assert.equal(data.obsoleteQuestions,1);assert.ok(data.version);assert.equal(data.instruction,undefined);assert.ok(result.structuredContent.continuation);
  assert.ok(assistant.get('alice',f.job.id).questions[0].obsolete);assert.equal(assistant.get('alice',f.job.id).instruction,'G'.repeat(25000));
 }finally{await client.close();await f.cleanup();}
});
