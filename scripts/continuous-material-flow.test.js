const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {PDFDocument}=require('pdf-lib');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {scopes}=require('../src/api/schemas');
const {writeJson}=require('../services/jsonService');

const area='Beleuchtungsanlage';
const instruction='Erstelle aus dieser Materialliste die Dokumentation. Arbeite selbstständig weiter und frage nur nach tatsächlich fehlenden Angaben. Dateien ausschließlich zur manuellen Einzelprüfung vorschlagen.';
const evidence={sourceLabel:'Neue künstliche Abnahmeliste',sourceQuote:'A-101 weiß zweimal; B-202 weiß; C-303 weiß; D-404; E-505; unbekanntes Gerät; Klemmen, Leitung und Schrauben ausgeschlossen.'};
const row=(rowId,typ,extra={})=>({rowId,text:typ?'Testhersteller '+typ+'; System Installation':'Unbekanntes Gerät ohne Hersteller/Typ',...(typ?{candidate:{hersteller:'Testhersteller',typ,beschreibung:'Künstliches Testgerät',...extra}}:{})});
const rows=[row('a1','A-101',{farbe:'weiß'}),row('a2','A-101',{farbe:'weiß'}),row('b','B-202',{farbe:'weiß'}),row('c','C-303',{farbe:'weiß'}),row('d','D-404'),row('e','E-505'),row('unknown',null),{rowId:'terminal',text:'Verbindungsklemmen WAGO 221'},{rowId:'cable',text:'Kabel NYM-J 3x2,5'},{rowId:'screw',text:'Befestigungsmaterial Schrauben M6'}];

async function setup(){
 return fixture({productChecks:true,setup:async({root})=>{
  await writeJson(path.join(root,'config/manufacturerSources.json'),{testhersteller:['manufacturer.example']});
  // Only test transports are replaced. Link extraction, PDF worker, identity,
  // variant checks, persistence, HTTP and the MCP adapter remain real.
  await fs.appendFile(path.join(root,'services/manufacturerLinkService.js'),`
   const originalLinkFactory=module.exports.createManufacturerLinkService;
   module.exports.createManufacturerLinkService=(root)=>originalLinkFactory(root,{sourceLoader:async url=>{
    const map=JSON.parse(await require('node:fs/promises').readFile(require('node:path').join(root,'product-source-fixture.json'),'utf8'));
    if(!Object.hasOwn(map,url))throw Object.assign(Error('Synthetic source unavailable'),{code:'SOURCE_HTTP_ERROR',httpStatus:503});
    return {bytes:await require('node:fs/promises').readFile(require('node:path').join(root,map[url])),finalUrl:url};
   }});`);
  const map={},dir=path.join(root,'flow-sources');await fs.mkdir(dir);
  for(const model of ['A-101','B-202','C-303','E-505']){
   const pageUrl='https://manufacturer.example/p/'+model,pdfUrl='https://manufacturer.example/'+model+'.pdf';
   const html='<h1>Testhersteller '+model+'</h1><p>Art.-Nr. '+model+'</p><p>Farbe white</p>'+(model==='E-505'?'':`<a href="${pdfUrl}">Datenblatt</a>`);
   await fs.writeFile(path.join(dir,model+'.html'),html);map[pageUrl]='flow-sources/'+model+'.html';
   map['https://manufacturer.example/alternative/'+model]='flow-sources/'+model+'.html';
   const pdf=await PDFDocument.create(),page=pdf.addPage();['Testhersteller','Technical datasheet','Art.-Nr. '+model,'Farbe '+(model==='B-202'?'black':'white')].forEach((line,i)=>page.drawText(line,{x:30,y:780-i*25,size:12}));
   await fs.writeFile(path.join(dir,model+'.pdf'),await pdf.save());map[pdfUrl]='flow-sources/'+model+'.pdf';
  }
  await writeJson(path.join(root,'product-source-fixture.json'),map);
 }});
}

for(const restartAfterAnswer of [false,true])test('Kurzauftrag: neue Materialliste bis Restlücken und Einzelprüfung '+(restartAfterAnswer?'mit neuer Verbindung':'direkt aus continuation'), {timeout:120000},async()=>{
 const f=await setup(),token=f.makeToken('alice',{scopes}).token;
 let client=mcpClient(f.base,token,true),plan,projectId,jobId,listId;
 const trace=[],decisions=[],research=new Set();let responseBytes=0,maxResponseBytes=0,restarts=0;
 const existingBefore=JSON.stringify(f.db.prepare("SELECT * FROM project_documents WHERE project_id IN ('same','second') ORDER BY user_id,project_id,name").all());
 const call=async(name,args,allowVerificationFailure=false)=>{
  const start=Date.now(),r=(await client.rpc('tools/call',{name,arguments:args})).result;
  const bytes=Buffer.byteLength(JSON.stringify(r));responseBytes+=bytes;maxResponseBytes=Math.max(maxResponseBytes,bytes);
  trace.push({tool:name,task:plan?.nextAction?.code||null,elapsedMs:Date.now()-start,responseBytes:bytes,error:Boolean(r?.isError)});
  assert.ok(bytes<=8192,name+' oversized');
  if(r?.isError&&allowVerificationFailure){const failure=JSON.parse(r.content[0].text);assert.equal(failure.code,'PRODUCT_DOCUMENT_UNCONFIRMED');return {failure};}
  assert.ok(!r?.isError, name+': '+JSON.stringify(r));
  const body=r.structuredContent||JSON.parse(r.content[0].text);assert.notEqual(body.success,false,JSON.stringify(body));return body;
 };
 const refresh=async()=>{plan=(await call('edoku_next_action',{projectId,...(jobId?{jobId}:{}),limit:1})).data;return plan;};
 const write=async(name,args)=>{
  const reply=await call(name,args);
  if(reply.continuation?.execution)plan=reply.continuation;else await refresh();
  return reply.data;
 };
 const saveSearch=async(input)=>write('edoku_record_datasheet_search',{projectId,etag:plan.projectETag,input:{evidence,...input}});
 try{
  await client.initialize();
  const created=(await call('edoku_create_project',{input:{projektname:'Künstlicher Durchlauftest',projektnummer:'FLOW-NEU',auftraggeber:'Testkunde',liegenschaft:'Testhalle',baumassnahme:'Künstliche Elektroinstallation'},requestId:'flow_empty_project'})).data;
  projectId=created.id;await refresh();
  assert.equal(plan.nextAction.code,'CREATE_JOB');
  jobId=(await call('edoku_create_documentation_job',{projectId,input:{instruction},requestId:'flow_new_job'})).data.id;await refresh();
  await write('edoku_start_workflow',{projectId,etag:plan.projectETag,input:{jobId,evidence,materialExclusions:{connectionTerminals:true,cablesAndWires:true,fasteningMaterial:true}}});
  for(const input of [{operation:'begin',expectedRows:rows.length},{operation:'stage',rows},{operation:'finish'}])await write('edoku_record_material_import',{projectId,etag:plan.projectETag,input:{importId:'flow_new_material',evidence,...input}});
  await write('edoku_select_service_areas',{projectId,etag:plan.projectETag,selection:{active:[area]}});
  for(let offset=0;!listId;offset+=3){
   const lists=(await call('edoku_list_device_lists',{projectId,limit:3,offset})).data;
   listId=lists.items.find(l=>l.leistungsbereich===area&&l.aktiv)?.id;
   if(offset+lists.items.length>=lists.total)break;
  }
  assert.ok(listId,'Aktive Liste aus der vorgegebenen Projektstruktur fehlt');
  const seen=new Set();
  for(let step=0;step<80;step++){
   assert.ok(plan?.execution,JSON.stringify(plan));
   if(plan.execution.action!=='continue'){
    assert.equal(plan.execution.independentTasks,0);
    if(plan.execution.action==='ask_batch'&&!decisions.length){
     const item=plan.execution.questionBatch.items.find(i=>i.question?.targets?.some(t=>t.kind==='material'&&t.rowId==='unknown'));
     assert.ok(item,'Die tatsächliche fehlende Materialidentität muss einzeln fragbar sein: '+JSON.stringify(plan));
     let q=item.question;
     if(!item.registered){await write('edoku_ask_question',{projectId,jobId,input:{version:plan.jobVersion,question:q}});}
     const answer='Dieses unbekannte Gerät wurde nicht verwendet.';
     await write('edoku_record_chat_decision',{projectId,jobId,etag:plan.projectETag,requestId:'flow_unused_answer',input:{jobVersion:plan.jobVersion,evidence:{sourceLabel:'Künstliche Benutzerantwort',sourceQuote:answer},answers:[{questionId:q.id,answer,disposition:'confirmed'}]}});
     decisions.push(q.id);
     if(restartAfterAnswer){await client.close();client=mcpClient(f.base,token,true);await client.initialize();restarts++;await refresh();}
     continue;
    }
    break;
   }
   const task=plan.nextAction;assert.ok(task);
   const key=plan.checkpoint+':'+task.id;assert.ok(!seen.has(key),'Vorzeitige Schleife: '+task.code);seen.add(key);
   if(['MAP_MATERIAL_ROW','IDENTIFY_MATERIAL_ROW','CHECK_MATERIAL_REFERENCE','APPLY_MATERIAL_ANSWER'].includes(task.code)){
    const rowId=task.materialRow?.rowId||task.target.rowId;
    const material=(await call('edoku_material_import',{projectId,importId:'flow_new_material',rowId,limit:1})).data.items[0];
    if(task.code==='APPLY_MATERIAL_ANSWER'){
     assert.ok(task.answer||task.contextRead?.arguments?.entryId===task.userDecision.questionId,'continuation verliert die gespeicherte Antwort und den gezielten Frageabruf');
     await write('edoku_record_material_import',{projectId,etag:plan.projectETag,input:{importId:'flow_new_material',operation:'resolve',evidence:{sourceLabel:'Künstliche Benutzerantwort',sourceQuote:task.answer},userDecision:task.userDecision,rows:[{rowId,disposition:'not_used',reason:task.answer}]}});continue;
    }
    if(!material.candidate?.typ){await write('edoku_record_material_import',{projectId,etag:plan.projectETag,input:{importId:'flow_new_material',operation:'resolve',evidence,rows:[{rowId,disposition:'clarify',reason:'Welcher Hersteller und Typ gehört zum unbekannten Gerät?'}]}});continue;}
    let ref=material.existingCandidates?.find(r=>r.listId===listId),disposition='existing';
    if(!ref){const added=await write('edoku_add_device_position',{projectId,listId,etag:plan.projectETag,values:{...material.candidate,system:'Installation'},requestId:'flow_position_'+rowId});ref={listId,position:added.pos||added.position?.pos||added.position};disposition='linked';}
    await write('edoku_record_material_import',{projectId,etag:plan.projectETag,input:{importId:'flow_new_material',operation:'resolve',evidence,rows:[{rowId,disposition,device:{listId:ref.listId,position:ref.position}}]}});continue;
   }
   if(task.code==='RESEARCH_DATASHEET'){
    const article=(await call('edoku_datasheet_coverage',{projectId,articleId:task.target.articleId,limit:1})).data.items[0];
    assert.ok(!research.has(article.id),'Gleicher Artikel erneut recherchiert: '+article.model);research.add(article.id);
    const ref=article.uncoveredReferences[0],page='https://manufacturer.example/p/'+article.model;
    const links=(await call('edoku_find_manufacturer_documents',{projectId,jobId,listId:ref.listId,position:ref.position,manufacturerPageUrl:page,category:'Datenblätter'})).data;
    if(links.state!=='found'){
     assert.ok(links.recovery?.call,'Quellenfehler/Nichtfund benötigt einen konkreten Folgeaufruf');
     await write(links.recovery.call.tool,links.recovery.call.arguments);continue;
    }
    const reply=await call('edoku_propose_document',{projectId,jobId,metadata:{title:'Datenblatt '+article.model,category:'Datenblätter',sourceLabel:'Künstliche Herstellerseite',reason:'Artikel und Variante mit Original-PDF prüfen.',manufacturerPageUrl:page,sourceUrl:links.candidates[0].sourceUrl,deviceReferences:article.uncoveredReferences}},true);
    if(reply.failure){
     assert.ok(reply.failure.recovery?.call,'Prüfsperre liefert keinen unmittelbar ausführbaren Folgeschritt; Gefahr eines Abbruchs oder derselben Prüfung.');
     await write(reply.failure.recovery.call.tool,reply.failure.recovery.call.arguments);
    }else if(reply.continuation?.execution)plan=reply.continuation;else await refresh();
    continue;
   }
   if(['DISCOVER_ALTERNATIVE_SOURCE','CHECK_ARTICLE_EVIDENCE'].includes(task.code)){
    const article=(await call('edoku_datasheet_coverage',{projectId,articleId:task.target.articleId,limit:1})).data.items[0];
    const ref=article.references[0],alternative='https://manufacturer.example/alternative/'+article.model;
    const checked=(await call('edoku_find_manufacturer_documents',{projectId,jobId,listId:ref.listId,position:ref.position,manufacturerPageUrl:alternative,category:'Datenblätter'})).data;
    assert.equal(checked.pdfDownloaded,false);
    if(checked.state==='found')assert.ok(checked.candidates.every(c=>article.search.sources.includes(c.sourceUrl)),'Neue passende Datei nicht als erledigten Nichtfund behandeln');
    await saveSearch({articleId:article.id,outcome:'reviewed',reviewOf:article.recovery.fingerprint,
     reason:'Künstlichen Materialbeleg, gespeicherten Erstbefund und tatsächlich abgerufene alternative Produktquelle ohne neues passendes Original abgeglichen.',
     sources:[article.search.sources[0],alternative],evidence:{sourceLabel:'Künstlicher begrenzter Quellenabgleich',sourceQuote:'Erstbefund '+article.search.outcome+'; alternative Produktquelle: '+checked.state+'. Kein neues passendes PDF.'}});continue;
   }
   assert.fail('Kein eigenständig ausführbarer Folgeschritt für '+JSON.stringify(task));
  }
  assert.notEqual(plan.execution.action,'continue','Schrittgrenze erreicht, obwohl Aufgaben offen');
  const proposals=f.db.prepare('SELECT * FROM document_proposals WHERE job_id=?').all(jobId);
  assert.equal(proposals.length,2,'Alle eindeutig lösbaren Unterlagen müssen vorgeschlagen sein');
  assert.ok(proposals.every(p=>p.state==='pending'));
  const pendingRef={listId,position:1,manufacturer:'Testhersteller',model:'A-101',variant:'weiß'};
  assert.equal(await require('../services/datasheetRecoveryService').recoveryForFailure(f.root,'alice',projectId,{
   category:'Datenblätter',targets:[pendingRef],sources:['https://manufacturer.example/A-101.pdf'],reason:'variant_not_confirmed'}),null);
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
  assert.equal(JSON.stringify(f.db.prepare("SELECT * FROM project_documents WHERE project_id IN ('same','second') ORDER BY user_id,project_id,name").all()),existingBefore);
  assert.equal(f.db.prepare("SELECT current_project_id FROM users WHERE id='alice'").get().current_project_id,'same');
  assert.equal(restarts,restartAfterAnswer?1:0);assert.equal(decisions.length,1);
  const materialSummary=(await call('edoku_material_import',{projectId,importId:'flow_new_material',limit:1})).data.summary;
  assert.equal(materialSummary.counts.excluded,3);assert.equal(materialSummary.counts.not_used,1);assert.equal(materialSummary.assignmentComplete,true);
  assert.equal(research.size,5);assert.equal(plan.execution.independentTasks,0);
  assert.ok(trace.some(row=>row.tool==='edoku_propose_document'));assert.equal(plan.execution.pendingFiles,2);
  assert.ok(!JSON.stringify(plan.execution.questionBatch).includes(decisions[0]));
  const metrics={calls:trace.length,responseBytes,maxResponseBytes,modelTokens:null,reason:'Deterministischer echter MCP-Client; kein Modellaufruf und keine geschätzten Tokens.',proposals:proposals.length,pending:proposals.length,restarts,remaining:plan.execution};
  console.log('MEASURED_CONTINUOUS_MCP '+JSON.stringify(metrics));
 }finally{
  if(process.env.EDOKU_FLOW_TRACE)await fs.writeFile(process.env.EDOKU_FLOW_TRACE.replace(/\.json$/,(restartAfterAnswer?'-restart':'-direct')+'.json'),JSON.stringify({trace,lastPlan:plan},null,2));
  await client.close();await f.cleanup();
 }
});

test('Folgeaufruf: lesend, artikel-/variantengebunden, begrenzt und mit unverändertem Versionsschutz',async()=>{
 const {dataFilesForProject}=require('../services/projectArchiveService');
 const store=require('../services/projectDataStoreService');
 const {recoveryForFailure}=require('../services/datasheetRecoveryService');
 const f=await fixture({setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[
   {pos:1,hersteller:'Testhersteller',typ:'A-101',farbe:'weiß',system:'Installation'},
   {pos:2,hersteller:'Testhersteller',typ:'B-202',farbe:'schwarz',system:'Installation'}]}]);
 }});
 try{
  const target={listId:'devices',position:1,manufacturer:'Testhersteller',model:'A-101',variant:'weiß'};
  const input={category:'Datenblätter',targets:[target],sources:['https://manufacturer.example/A-101.pdf'],reason:'variant_not_confirmed'};
  const before=store.projectDataRevision(f.root,'alice','same');
  const advice=await recoveryForFailure(f.root,'alice','same',input);
  assert.equal(advice.writesPerformed,false);assert.equal(advice.call.arguments.etag,'"'+before+'"');
  assert.equal(advice.call.arguments.input.blockerCode,'VARIANT_UNCONFIRMED');
  assert.equal(store.projectDataRevision(f.root,'alice','same'),before);
  for(const changed of [{category:'Bedienungsanleitungen'},{targets:[{...target,variant:'schwarz'}]},
   {targets:[{...target,position:999}]},{targets:[{...target,manufacturer:'Fremdhersteller'}]},
   {sources:['file:///private.pdf']},{sources:['https://manufacturer.example/'+ 'a'.repeat(1900)]},
   {targets:[target,{listId:'devices',position:2,manufacturer:'Testhersteller',model:'B-202',variant:'schwarz'}]}]){
    assert.equal(await recoveryForFailure(f.root,'alice','same',{...input,...changed}),null);
  }
  assert.equal(await recoveryForFailure(f.root,'bob','same',input),null);
  const token=f.makeToken('alice',{scopes}).token;
  const edited=await f.request('/projects/same',{token,method:'PATCH',headers:{'If-Match':'"'+before+'"'},body:{projektnummer:'NEUER-STAND'}});assert.equal(edited.status,200);
  const stale=await f.request('/projects/same/datasheet-searches',{token,method:'POST',headers:{'If-Match':advice.call.arguments.etag},body:advice.call.arguments.input});
  assert.equal(stale.status,412);
  const proposalTable=f.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='document_proposals'").get();
  assert.ok(!proposalTable||f.db.prepare('SELECT count(*) n FROM document_proposals').get().n===0);
 }finally{await f.cleanup();}
});
