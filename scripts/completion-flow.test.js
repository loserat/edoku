const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {scopes}=require('../src/api/schemas');
const {readJson,writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {encodedBytes}=require('../services/statusQueryService');
const area='Elektroinstallation / DIN VDE 0100';
async function setup({requiredProof=true}={}){
 const f=await fixture({setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),project=await readJson(files.projekt);
  await writeJson(files.projekt,{...project,projektname:'Synthetischer Ablauf',projektnummer:'EXAMPLE-1',auftraggeber:'Beispielkunde',liegenschaft:'Testhalle',baumassnahme:'Beispielinstallation'});
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Testhersteller',typ:'EXAMPLE-100',custom:'erhalten'}]}]);
  await writeJson(files.dokumentenmatrix,[]);
 }});
 try{
 const token=f.makeToken('alice',{scopes}).token,request=(url,options={})=>f.request(url,{token,...options});
 const assistant=createDocumentAssistantService(f.root,{db:f.db});
 const job=assistant.create('alice','same',{instruction:'Synthetischen Gesamtprozess prüfen',requirements:requiredProof?[{id:'proof',title:'Künstlicher Pflichtnachweis',category:'Nachweise'}]:[]});
 // Seed only this isolated historical fixture; no production tables are used.
 const oldQuestion={id:'old_structure',prompt:'Eine neue fachliche Struktur klären',required:true,stage:'materials',context:'Künstlicher historischer Strukturwunsch',targets:[{kind:'structure',resource:'device_list',requested:'Neue nicht unterstützte Fachliste erfassen',listId:'not_available'}],answer:'Das Material ist bereits bestätigt erfasst.',answeredAt:'2026-01-01T10:00:00Z',evidence:{kind:'gui',recordedBy:'alice',recordedAt:'2026-01-01T10:00:00Z'},history:[{answer:null}]};
 f.db.prepare('UPDATE documentation_jobs SET questions=? WHERE id=?').run(JSON.stringify([oldQuestion]),job.id);
 return{...f,request,token,assistant,job};
 }catch(error){await f.cleanup();throw error;}
}
const snapshot=f=>Object.fromEntries(['project_documents','project_data_revisions','project_device_positions','documentation_jobs','documentation_requirements','document_proposals','document_review_views'].map(t=>[t,JSON.stringify(f.db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all())]));
test('Statusproblem: exakter zusammengesetzter Schlüssel, HTTP/MCP und Detailplan bleiben lesend und projektgebunden',async()=>{
 const f=await setup();let client;
 try{
  const before=snapshot(f),base='/projects/same/documentation-status',query='?view=compact&assistantJobId='+f.job.id+'&section=issues';
  const page=await f.request(base+query);assert.equal(page.status,200,JSON.stringify(page.data));
  const issue=page.data.data.items.find(x=>x.requirementId==='proof');assert.ok(issue);assert.ok(issue.key.includes(':'));
  assert.equal(issue.contextRead.arguments.issueKey,issue.key);assert.equal(issue.contextRead.arguments.view,'full');
  const detail=await f.request(base+query.replace('view=compact','view=full')+'&issueKey='+encodeURIComponent(issue.key));
  assert.equal(detail.status,200,JSON.stringify(detail.data));assert.equal(detail.data.data.total,1);assert.equal(detail.data.data.items[0].key,issue.key);assert.equal(detail.etag,page.etag);
  for(const suffix of ['&section=requirements&issueKey='+encodeURIComponent(issue.key),'&section=issues&entryId=proof&issueKey='+encodeURIComponent(issue.key),'&section=issues&issueKey='+encodeURIComponent('bad\nkey')])assert.equal((await f.request(base+'?view=compact&assistantJobId='+f.job.id+suffix)).status,400);
  assert.equal((await f.request(base+query+'&issueKey=NOT_PRESENT')).status,404);
  assert.equal((await f.request('/projects/second/documentation-status?view=compact&section=issues&issueKey='+encodeURIComponent(issue.key))).status,404);
  client=mcpClient(f.base,f.token,false);await client.initialize();
  const response=await client.rpc('tools/call',{name:issue.contextRead.tool,arguments:issue.contextRead.arguments});assert.ok(!response.error&&!response.result.isError,JSON.stringify(response));
  assert.deepEqual(snapshot(f),before);
 }finally{if(client)await client.close();await f.cleanup();}
});
test('Beantwortete Strukturfrage bleibt historisch erhalten und verdrängt keine unabhängige Recherche',async()=>{
 const f=await setup();try{
  const before=snapshot(f),r=await f.request('/projects/same/next-action?view=full&jobId='+f.job.id);assert.equal(r.status,200,JSON.stringify(r.data));
  const p=r.data.data;assert.ok(!p.agentActions.items.some(x=>x.code==='RESOLVE_STRUCTURE_GAP'));assert.equal(p.execution.action,'continue');
  assert.ok(p.agentActions.items.some(x=>x.code==='RESEARCH_DATASHEET'));
  const compact=await f.request('/projects/same/next-action?view=compact&jobId='+f.job.id);assert.equal(compact.status,200);assert.ok(compact.data.data.blockers.groups.some(x=>x.code==='STRUCTURE_RECONCILIATION_REQUIRED'));
  const saved=f.assistant.get('alice',f.job.id).questions.find(q=>q.id==='old_structure');assert.equal(saved.answer,'Das Material ist bereits bestätigt erfasst.');assert.ok(!saved.obsolete);
  assert.deepEqual(snapshot(f),before);assert.ok(encodedBytes(compact.data)<8192);
 }finally{await f.cleanup();}
});
test('Ohne unabhängige Arbeit wird eine Alt-Strukturfrage als konkreter Blocker statt endlosem continue geführt',async()=>{
 const f=await setup({requiredProof:false});try{
  const files=dataFilesForProject(f.root,'alice','same');await writeJson(files.leistungsbereiche,{aktiv:[],optionen:[area]});
  const r=await f.request('/projects/same/next-action?view=compact&jobId='+f.job.id);assert.equal(r.status,200,JSON.stringify(r.data));
  const p=r.data.data;assert.equal(p.execution.independentTasks,0);assert.notEqual(p.execution.action,'continue');assert.ok(['technical_blockers','user_answers'].includes(p.execution.stopReason));assert.ok(!JSON.stringify(p.execution.questionBatch).includes('old_structure'));
  const blocker=p.blockers.groups.find(x=>x.code==='STRUCTURE_RECONCILIATION_REQUIRED');assert.ok(blocker);assert.equal(blocker.owner,'maintainer');
  assert.notEqual(p.state,'technically_complete');
 }finally{await f.cleanup();}
});
