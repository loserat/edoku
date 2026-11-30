const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {PDFDocument}=require('pdf-lib');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {scopes}=require('../src/api/schemas');
const {writeJson,readJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {buildProgress}=require('../services/documentationProgressService');
const {pageEvidence}=require('../services/manufacturerPageService');
const {retryAfterPolicyChange,POLICY}=require('../services/productDocumentVerificationService');
const {classify}=require('../services/workflowBlockerService');
const {confirmation}=require('../services/requirementIdentityService');
const {matchDocument}=require('../services/productDocumentMatchingService');
const store=require('../services/projectDataStoreService');
const area='Sicherheitsbeleuchtung',page='https://www.sikora-notlicht.de/content/systeme/zentralbatterie-cps-systeme/sultsm.html';
const pdf='https://www.sikora-notlicht.de/assets/downloads/sikora-notbeleuchtungssysteme/produktdatenblaetter-t/bnw-s-dok_v7-0.pdf';
const html='<h1>SULTSM LI</h1>'+('<p>Systeminformationen</p>'.repeat(180))+'<h2>Netzwächter BNW-S</h2><p>Technische Daten</p><h2>BNW-5i-S</h2><a href="'+pdf+'">Datenblatt BNW-S-DOK_V7-0</a>';
const ref={listId:'devices',position:1,manufacturer:'Sikora',model:'BNW-S',revision:''};

test('Fortschritt bleibt bei Sammel-/Einzelfragen und doppelten Zielen gleich; Originale/Freigabe bleiben erforderlich',()=>{
  const data={projekt:{projektname:'DUMMY',projektnummer:'X',auftraggeber:'DUMMY',liegenschaft:'Halle',baumassnahme:'Test',assistantMaterialImports:{version:1,activeId:'list',imports:[{id:'list',expectedRows:9,finished:true,rows:Array.from({length:9},(_,i)=>({id:'r'+i,text:'Artikel '+i,candidate:{},disposition:'clarify'}))}]}},leistungsbereiche:{aktiv:[area]},geraetelisten:[],brandschutz:[]};
  const targets=Array.from({length:9},(_,i)=>({kind:'material',importId:'list',rowId:'r'+i,field:'assignment'}));
  const issue=(id,targets)=>({code:'ANSWER_REQUIRED',key:id,targets});
  const common={coverage:{articles:146,approved:62,pending:1},pendingFiles:1};
  const grouped=buildProgress(data,{...common,issues:[issue('all',targets)]});
  const separate=buildProgress(data,{...common,issues:targets.map((t,i)=>issue('q'+i,[t]))});
  assert.deepEqual(grouped,separate);assert.equal(grouped.checks.find(row=>row.id==='answers').total,0);assert.ok(!grouped.complete);
  const extra={kind:'project',field:'ortDatum'};
  assert.deepEqual(buildProgress(data,{issues:[issue('x',[extra,extra])]}),buildProgress(data,{issues:[issue('x',[extra]),issue('y',[extra])]}));
  const completeData={...data,projekt:{...data.projekt,assistantMaterialImports:undefined}};
  const waiting=buildProgress(completeData,{coverage:{articles:1,approved:1},pendingFiles:1});
  assert.equal(waiting.percent,99);assert.equal(waiting.complete,false);
});

test('Hersteller-Zubehörbindung: exakter Abschnitt, Linkbeschriftung und Dateiname; Nachbarvarianten und Skripte bleiben gesperrt',()=>{
  const check=body=>pageEvidence({html:body,pageUrl:page,sourceUrl:pdf,model:'BNW-S'});
  assert.equal(check(html).matched,true);assert.equal(check(html).via,'accessory_document');
  for(const body of [
    html.replace('Netzwächter BNW-S','Netzwächter BNW-5i-S'),
    html.replace('Datenblatt BNW-S-DOK_V7-0','Datenblatt BNW-5i-S'),
    html.replace('<a href=','<script><a href=')+'</script>',
    html.replace('</h1>','</h1><h2>BNW-S</h2>'),
    html.replace(pdf,pdf.replace('bnw-s-dok','bnw-5i-s-dok'))
  ])assert.equal(check(body).matched,false);
  const old={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v11',blockerCode:'ARTICLE_SOURCE_UNCONFIRMED',reason:'Herstellerabschnitt nicht bestätigt.',sources:[page,pdf]};
  assert.equal(retryAfterPolicyChange(old,ref),true);
  assert.equal(retryAfterPolicyChange({...old,verificationPolicy:POLICY},ref),false);
  assert.equal(retryAfterPolicyChange({...old,reason:'SOURCE_HTTP_ERROR'},ref),false);
  assert.equal(classify({outcome:'not_found',reason:'SOURCE_HTTP_ERROR'}).code,'SOURCE_HTTP_ERROR');
});

test('Herstellerbestätigung braucht echte positive Antwort und positiven Originalbeleg zum eindeutigen Ziel',()=>{
  const requirement={id:'manual',device:{...ref,manufacturer:'SRB'}};
  const question={id:'confirm',intent:'confirmation',prompt:'Hersteller für BNW-S von SRB auf Sikora ändern?',targets:[{kind:'requirement',requirementId:'manual'}],answer:'Ja, bestätigen.',evidence:{kind:'chat',sourceQuote:'Ja, bestätigen.'}};
  assert.ok(confirmation({questions:[question]},requirement,ref));
  for(const patch of [{answer:'Nein'},{answer:'Ja, aber später'},{evidence:{kind:'chat',sourceQuote:'Nein'}},{evidence:{kind:'research',sourceQuote:'Ja'}},{targets:[{kind:'requirement',requirementId:'other'}]},{obsolete:{reason:'alt'}}])assert.ok(!confirmation({questions:[{...question,...patch}]},requirement,ref));
});

test('Grafisches Herstellerlogo nur mit serverseitig gebundener Originalherkunft und exakter PDF-Artikelüberschrift',()=>{
  const target={...ref,pageArticleConfirmed:true,accessoryDocument:true,accessoryOriginBound:true,variant:''};
  const check=(text,patch={})=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,pageText:'',sourceLinked:true,targets:[{...target,...patch}]});
  const result=check('BNW-S\nTechnische Daten');assert.equal(result.state,'matched');assert.equal(result.targets[0].manufacturerEvidence,'manufacturer_accessory_origin');
  for(const [text,patch]of [['BNW-5i-S\nTechnische Daten',{}],['BNW-S\nHersteller: Fremdfirma',{}],['SIKORA\nBNW-S\nHersteller: Fremdfirma',{}],['BNW-S\nTechnische Daten',{accessoryOriginBound:false}],['BNW-S\nTechnische Daten',{accessoryDocument:false}]])assert.equal(check(text,patch).state,'unclear');
});

async function prepared(productChecks=false) {
  const f=await fixture({productChecks,setup:async({root})=>{
    const files=dataFilesForProject(root,'alice','same');
    await writeJson(files.projekt,{projektname:'DUMMY-Test',projektnummer:'X',auftraggeber:'DUMMY',liegenschaft:'Testhalle',baumassnahme:'Künstlicher Test'});
    await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
    await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Sikora',typ:'BNW-S',system:'Sicherheitsbeleuchtung',custom:'erhalten'}]}]);
    if(productChecks){
      const doc=await PDFDocument.create();const sheet=doc.addPage();['SIKORA','BNW-S','Technical datasheet 24 V DC'].forEach((line,i)=>sheet.drawText(line,{x:40,y:750-i*30,size:12}));
      await fs.writeFile(path.join(root,'source.html'),html);await fs.writeFile(path.join(root,'source.pdf'),await doc.save());
      await writeJson(path.join(root,'product-source-fixture.json'),{[page]:'source.html',[pdf]:'source.pdf'});
    }
  }});
  const key=f.makeToken('alice',{scopes});
  const request=(url,opts={})=>f.request(url,{...opts,token:key.token});
  const assistant=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
  const job=assistant.create('alice','same',{instruction:'Künstliche Diagnosefälle ohne Produktionsdaten prüfen.',requirements:[{id:'manual',title:'Historische Anleitung',category:'Bedienungsanleitungen',device:{...ref,manufacturer:'SRB'}}]});
  return {...f,request,assistant,job,key};
}

test('API/MCP: blockierter Altbezug erzeugt keinen Dauerauftrag; bestätigte Herstellerkorrektur ist versioniert und erhält Bestand',async()=>{
  const f=await prepared();
  try{
    const url='/projects/same/assistant/jobs/'+f.job.id;
    const etag=()=>f.request('/projects/same').then(r=>r.etag);
    const sources=[page,pdf];
    const independent=(await f.request('/projects/same/next-action?view=compact')).data.data;
    assert.equal(independent.execution.action,'continue');assert.equal(independent.nextAction.code,'RESEARCH_DATASHEET');
    const coverage=(await f.request('/projects/same/datasheet-coverage?listId=devices&position=1')).data.data;
    assert.equal(coverage.items.length,1);const articleId=coverage.items[0].id;
    assert.equal((await f.request('/projects/same/datasheet-coverage?listId=devices')).status,400);
    const p=await f.request('/projects/same');
    await f.request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':p.etag},body:{articleId,outcome:'blocked',blockerCode:'MANUFACTURER_SOURCE_UNCONFIRMED',reason:'Herstellerquelle derzeit nicht registriert.',sources,evidence:{sourceLabel:'Synthetischer Befund',sourceQuote:'Keine Herstellerfreischaltung im künstlichen Test.'}}});
    await f.request(url+'/document-work',{method:'POST',headers:{'If-Match':await etag()},body:{jobVersion:f.job.version,target:{kind:'requirement',requirementId:'manual'},state:'not_found',reason:'Historische Anleitung noch nicht bestätigt.',sources,evidence:{kind:'research',sourceLabel:'Künstliche Recherche',sourceQuote:'Keine geprüfte Anleitung verfügbar.'}}});
    let plan=(await f.request('/projects/same/next-action?view=compact')).data.data;
    assert.equal(plan.execution.action,'ask_batch');assert.equal(plan.execution.independentTasks,0);assert.equal(plan.blockers.counts.references,1);
    assert.notEqual(plan.nextAction.code,'RESOLVE_VALIDATION');
    const question=plan.execution.questionBatch.items.find(row=>row.question)?.question;assert.ok(question);
    let version=f.assistant.get('alice',f.job.id).version;
    const correction={version,category:'Bedienungsanleitungen',devices:[ref],evidence:{sourceLabel:'Benutzer',sourceQuote:'Ja, bestätigen.'}};
    assert.equal((await f.request(url+'/requirements/manual',{method:'PATCH',headers:{'If-Match':await etag()},body:correction})).status,409);
    const asked=await f.request(url+'/questions',{method:'POST',body:{version,question}});assert.equal(asked.status,200);
    version=f.assistant.get('alice',f.job.id).version;
    await f.request(url+'/answers',{method:'POST',body:{version,answers:[{questionId:question.id,answer:'Ja, bestätigen.',evidence:{sourceLabel:'Benutzerantwort im Test',sourceQuote:'Ja, bestätigen.'}}]}});
    plan=(await f.request('/projects/same/next-action?view=compact')).data.data;
    assert.equal(plan.nextAction.code,'CORRECT_REQUIREMENT_MANUFACTURER');assert.equal(plan.execution.action,'continue');
    const call=plan.nextAction.call.arguments;
    const bad=await f.request(url+'/requirements/manual',{method:'PATCH',headers:{'If-Match':call.etag},body:{...call.input,evidence:{sourceLabel:'Test',sourceQuote:'Erfundene Bestätigung'}}});assert.equal(bad.status,409);
    const fixed=await f.request(url+'/requirements/manual',{method:'PATCH',headers:{'If-Match':call.etag},body:call.input});assert.equal(fixed.status,200,JSON.stringify(fixed.data));
    assert.equal(f.assistant.get('alice',f.job.id).requirements[0].devices[0].manufacturer,'Sikora');
    const files=dataFilesForProject(f.root,'alice','same'),project=await readJson(files.projekt);
    assert.equal(project.assistantRequirementCorrections.at(-1).previous.device.manufacturer,'SRB');
    assert.equal((await readJson(files.geraetelisten))[0].positionen[0].custom,'erhalten');assert.equal(f.assistant.get('alice',f.job.id).documents.length,0);
    const client=mcpClient(f.base,f.key.token);
    try{await client.initialize();const result=await client.rpc('tools/call',{name:'edoku_datasheet_coverage',arguments:{projectId:'same',listId:'devices',position:1,limit:1}});assert.ok(!result.error&&!result.result.isError,JSON.stringify(result));}finally{await client.close();}
  }finally{await f.cleanup();}
});

test('Hersteller-PDF vom Zubehörabschnitt wird tatsächlich extrahiert und nur vorgeschlagen; keine automatische Freigabe',async()=>{
  const f=await prepared(true);
  try{
    const url='/projects/same/assistant/jobs/'+f.job.id+'/manufacturer-documents';
    const result=await f.request(url,{method:'POST',body:{mode:'propose',metadata:{title:'Künstliches BNW-S-Datenblatt',category:'Datenblätter',sourceLabel:'Synthetische Herstellerquelle',reason:'Prüfung der sicheren Zubehörbindung.',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[ref]}}});
    assert.equal(result.status,201,JSON.stringify(result.data));
    const saved=f.assistant.get('alice',f.job.id).documents;
    assert.equal(saved.length,1);assert.equal(saved[0].state,'pending');
    assert.deepEqual(await readJson(dataFilesForProject(f.root,'alice','same').anhaenge),[]);
  }finally{await f.cleanup();}
});

test('Auch eine gültige Herstellerbestätigung darf bestehende freigegebene Anforderungsbezüge nicht umdeuten',async()=>{
  const f=await prepared();
  try{
    const files=dataFilesForProject(f.root,'alice','same'),lists=await readJson(files.geraetelisten);
    lists[0].positionen[0].hersteller='SRB';await writeJson(files.geraetelisten,lists);
    const job=f.assistant.create('alice','same',{instruction:'Historische Freigabe nur in künstlichen Daten schützen.',requirements:[{id:'protected',title:'Herstellerdatenblatt BNW-S',category:'Nachweise',device:{...ref,manufacturer:'SRB'}}]});
    const pdf=await PDFDocument.create();pdf.addPage().drawText('Synthetic historical original');
    const doc=await f.assistant.propose('alice',job.id,{title:'Künstliches Original',category:'Nachweise',sourceLabel:'Testquelle',reason:'Historischen Zustand prüfen.',requirementIds:['protected']},{originalName:'Original.pdf',buffer:Buffer.from(await pdf.save())});
    f.assistant.viewed('alice',job.id,doc.id,doc.sha256);
    await f.assistant.approve('alice',job.id,doc.id,{reviewed:'on',sha256:doc.sha256,revision:store.projectDataRevision(f.root,'alice','same'),metadata:{title:doc.title,category:'Nachweise'}});
    lists[0].positionen[0].hersteller='Sikora';await writeJson(files.geraetelisten,lists);
    const question={id:'confirmed',intent:'confirmation',prompt:'Hersteller für BNW-S von SRB auf Sikora korrigieren?',required:true,stage:'evidence',context:'Nur synthetischer Test',targets:[{kind:'requirement',requirementId:'protected'}]};
    f.assistant.update('alice',job.id,{questions:[question]});
    f.assistant.recordAnswers('alice',job.id,{version:f.assistant.get('alice',job.id).version,answers:[{questionId:question.id,answer:'Ja, bestätigen.',evidence:{sourceLabel:'Benutzer im Test',sourceQuote:'Ja, bestätigen.'}}]});
    const current=f.assistant.get('alice',job.id);
    assert.ok(confirmation(current,current.requirements[0],ref,'confirmed',{sourceQuote:'Ja, bestätigen.'}));
    const before=f.db.prepare('SELECT * FROM document_proposals WHERE id=?').get(doc.id),attachments=await readJson(files.anhaenge);
    const result=await f.request('/projects/same/assistant/jobs/'+job.id+'/requirements/protected',{method:'PATCH',headers:{'If-Match':(await f.request('/projects/same')).etag},body:{version:current.version,category:'Datenblätter',devices:[ref],manufacturerCorrection:{questionId:'confirmed'},evidence:{sourceLabel:'Benutzer im Test',sourceQuote:'Ja, bestätigen.'}}});
    assert.equal(result.status,409);assert.equal(result.data.error.code,'REQUIREMENT_IDENTITY_CONFIRMATION_REQUIRED');
    assert.deepEqual(f.db.prepare('SELECT * FROM document_proposals WHERE id=?').get(doc.id),before);assert.deepEqual(await readJson(files.anhaenge),attachments);
  }finally{await f.cleanup();}
});

test('Zubehör-Montageanleitung mit fremder Artikelvariante bleibt trotz korrekter Linkbeschriftung gesperrt',async()=>{
  const f=await prepared(true);
  try{
    await fs.writeFile(path.join(f.root,'source.html'),html.replace('Datenblatt BNW-S','Montageanleitung BNW-S'));
    const bad=await PDFDocument.create(),sheet=bad.addPage();['SIKORA','BNW-5i-S','Installation instructions'].forEach((line,i)=>sheet.drawText(line,{x:40,y:750-i*30,size:12}));
    await fs.writeFile(path.join(f.root,'source.pdf'),await bad.save());
    const result=await f.request('/projects/same/assistant/jobs/'+f.job.id+'/manufacturer-documents',{method:'POST',body:{mode:'propose',metadata:{title:'Künstliche falsche Anleitung',category:'Bedienungsanleitungen',sourceLabel:'Testquelle',reason:'Falsche Variante darf nicht freigegeben werden.',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[ref]}}});
    assert.equal(result.status,422);assert.equal(f.assistant.get('alice',f.job.id).documents.length,0);
  }finally{await f.cleanup();}
});
