const test = require('node:test'), assert = require('node:assert/strict');
const { buildProgress, compactProgress } = require('../services/documentationProgressService');
const { buildDashboardStats } = require('../services/dashboardService');
const { fixture, mcpClient } = require('./helpers/integrationFixture');
const { readJson, writeJson } = require('../services/jsonService');
const { dataFilesForProject } = require('../services/projectArchiveService');
const { scopes } = require('../src/api/schemas');
const area = 'Elektroinstallation / DIN VDE 0100';
const data = () => ({ projekt: { projektname:'DUMMY',projektnummer:'X',auftraggeber:'DUMMY',liegenschaft:'Halle',baumassnahme:'Test' }, leistungsbereiche:{aktiv:[area]}, geraetelisten:[],brandschutz:[],matrix:[],anhaenge:[] });

test('Neues Projekt zeigt keinen Gesamtwert; Stammdaten oder leere Vorlagen legen keinen Umfang fest', () => {
  const d = data();
  d.projekt = {projektname:'Neues Testprojekt',projektnummer:'NEU',assistantMaterialImports:{version:1,imports:[]}};
  d.leistungsbereiche.aktiv = [];
  const before = JSON.stringify(d), p = buildProgress(d);
  assert.equal(p.percent,null); assert.equal(p.complete,false);
  assert.equal(p.data.done,2); assert.equal(p.data.total,7);
  assert.deepEqual(p.scope,{known:false,missing:['service_areas','materials_or_inventory'],label:'Dokumentationsumfang noch offen'});
  assert.deepEqual(compactProgress(p).scope,p.scope); assert.equal(compactProgress(p).percent,null);
  assert.equal(JSON.stringify(d),before);
  d.projekt = {...d.projekt,...data().projekt}; d.leistungsbereiche.aktiv = [area];
  d.geraetelisten = [{id:'empty',aktiv:true,export:true,leistungsbereich:area,positionen:[{pos:1}]}];
  assert.equal(buildProgress(d).percent,null);
  d.geraetelisten[0].positionen[0] = {pos:1,typ:'Beispieldatensatz'};
  assert.equal(buildProgress(d).percent,null);
});

test('Umfang wird aus manuellen Geräten oder vollständiger Materialquelle abgeleitet und bei Rücknahme wieder offen', () => {
  const d = data();
  d.projekt.assistantMaterialImports = {version:1,activeId:'source',imports:[]};
  const source = {id:'source',finished:false,expectedRows:2,rows:[{id:'one',text:'DUMMY',candidate:{},disposition:'pending'}]};
  d.projekt.assistantMaterialImports.imports.push(source);
  assert.equal(buildProgress(d).percent,null);
  source.finished = true;
  assert.equal(buildProgress(d).percent,null,'Unvollständig erfasste Quelle reicht nicht');
  source.rows.push({id:'two',text:'DUMMY 2',candidate:{},disposition:'pending'});
  let p = buildProgress(d);
  assert.equal(p.scope.known,true); assert.ok(Number.isFinite(p.percent)); assert.equal(p.complete,false);
  assert.equal(p.checks.find(c=>c.id==='materials').missing,2,'Offene Artikelzuordnung bleibt offen');
  d.leistungsbereiche.aktiv = []; assert.equal(buildProgress(d).percent,null);
  d.leistungsbereiche.aktiv = [area]; d.projekt.assistantMaterialImports.imports = [];
  d.geraetelisten = [{id:'manual',aktiv:true,export:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'DUMMY',typ:'DUMMY-1'}]}];
  p = buildProgress(d); assert.equal(p.scope.known,true); assert.ok(Number.isFinite(p.percent));
  d.geraetelisten[0].export = false; assert.equal(buildProgress(d).percent,null);
  d.geraetelisten[0].export = true; d.geraetelisten[0].positionen = []; assert.equal(buildProgress(d).percent,null);
});

test('Manuelles Schott zählt zum Umfang; reine Vorlage und inaktive Schotts zählen nicht', () => {
  const d = data(); d.leistungsbereiche.aktiv = ['Brandschutzabschottungen'];
  d.brandschutz = [{id:'schott',aktiv:true}]; assert.equal(buildProgress(d).percent,null);
  d.brandschutz[0].raum = 'DUMMY Wand'; assert.equal(buildProgress(d).scope.known,true);
  d.brandschutz[0].aktiv = false; assert.equal(buildProgress(d).percent,null);
});

test('Benötigte Daten/Originale zählen getrennt; PDF-Erzeugung ist kein inhaltlicher Fortschritt', () => {
  const d = data(), coverage = { articles:119, approved:51, pending:0 };
  const p = buildProgress(d,{coverage});
  assert.equal(p.data.percent,100); assert.equal(p.documents.done,51); assert.equal(p.documents.total,119);
  assert.equal(p.percent,71); assert.equal(p.complete,false);
  const stats=buildDashboardStats({...d,progress:p});
  assert.equal(stats.workflow.find(step=>step.nr===7).href,'/assistent');
  assert.notEqual(stats.workflow.find(step=>step.nr===7).status,'fertig');
  const generated = [{id:'toc',isToc:true,requiresFile:true,status:'vorhanden',seiten:200}];
  assert.deepEqual(buildDashboardStats({...d,progress:p,exportliste:[]}).completion,buildDashboardStats({...d,progress:p,exportliste:generated}).completion);
  const pending = buildProgress(d,{coverage:{...coverage,approved:118,pending:1},pendingFiles:1});
  assert.equal(pending.documents.done,118); assert.equal(pending.complete,false); assert.ok(pending.percent<100);
  assert.equal(buildProgress(d,{coverage:{...coverage,approved:119}}).percent,100);
  assert.equal(buildProgress(d,{coverage:{articles:10000,approved:9999}}).percent,99,'Rundung darf fehlende Originale nicht verstecken');
});
test('Ausschlüsse und Muster erzeugen keine Pflicht; offene Fakten und echte Datenlücken bleiben sichtbar', () => {
  const d = data();
  d.projekt.assistantMaterialImports = {version:1,activeId:'new',imports:[]};
  let p = buildProgress(d);assert.equal(p.checks.find(c=>c.id==='source').missing,1);
  d.geraetelisten=[{id:'x',aktiv:true,export:true,titel:'Test',leistungsbereich:area,positionen:[{pos:1,hersteller:'Testhersteller',typ:'X',beschreibung:'Test',system:'Installation'}]}];
  const requirements=[{id:'a',applicable:true,scope:'documentation',category:'Nachweise',fulfilled:false},{id:'b',applicable:false,fulfilled:false},{id:'c',scope:'internal',fulfilled:false}];
  p=buildProgress(d,{requirements,facts:[{id:'depth',state:'unknown'},{id:'location',state:'confirmed'}]});
  assert.equal(p.checks.find(c=>c.id==='facts').missing,1);assert.equal(p.documents.total,1);assert.equal(p.documents.missing,1);
  assert.equal(p.complete,false);
});
test('API und MCP benennen technische Sperren trotz Dateiprüfung; unabhängige Artikel bleiben ausführbar und Bestand unverändert', async () => {
  const f = await fixture({setup:async({root})=>{
    const files=dataFilesForProject(root,'alice','same');
    await writeJson(files.projekt,{...await readJson(files.projekt),...data().projekt});
    await writeJson(files.leistungsbereiche,{optionen:[area],aktiv:[area]});
    await writeJson(files.dokumentenmatrix,[]);
    await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,export:true,leistungsbereich:area,titel:'Test',positionen:[{pos:1,hersteller:'Testhersteller',typ:'X-1',beschreibung:'Test',system:'Installation'}]}]);
  }});
  const token=f.makeToken('alice',{scopes}).token;
  const request=(url,o={})=>f.request(url,{token,...o});
  const client=mcpClient(f.base,token,true);
  try {
    const job=(await request('/projects/same/assistant/jobs',{method:'POST',body:{instruction:'DUMMY Materialdokumentation prüfen.'}})).data.data;
    const pdf=await require('pdf-lib').PDFDocument.create();pdf.addPage().drawText('DUMMY INTERNAL');
    const assistant=require('../services/documentAssistantService').createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
    await assistant.propose('alice',job.id,{title:'DUMMY',category:'Nachweise',sourceLabel:'Test',reason:'Künstliche Einzelprüfung'},{buffer:Buffer.from(await pdf.save()),originalName:'dummy.pdf'});
    let plan=(await request('/projects/same/next-action?view=compact')).data.data;
    const article=(await request('/projects/same/datasheet-coverage')).data.data.items[0];
    const blocked=await request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':plan.projectETag},body:{articleId:article.id,outcome:'blocked',blockerCode:'SOURCE_FILE_LIMIT',reason:'Künstlicher technischer Prüfbefund.',sources:['https://example.invalid/original.pdf'],evidence:{sourceLabel:'Test',sourceQuote:'SOURCE_FILE_LIMIT'}}});
    assert.equal(blocked.status,200);
    const before=JSON.stringify(assistant.get('alice',job.id));
    const files=dataFilesForProject(f.root,'alice','same'),stored=await readJson(files.geraetelisten);
    await client.initialize();
    const result=(await client.rpc('tools/call',{name:'edoku_next_action',arguments:{projectId:'same',limit:1}})).result;
    assert.ok(!result.isError,JSON.stringify(result));plan=result.structuredContent.data;
    assert.equal(plan.execution.stopReason,'technical_blockers');assert.equal(plan.execution.pendingFiles,1);
    assert.equal(plan.state,'blocked_technical');assert.equal(plan.nextAction.code,'REPORT_BLOCKERS');
    assert.equal(plan.nextAction.contextRead.arguments.articleId,article.id);assert.equal(plan.blockers.counts.technical,1);
    assert.equal(plan.progress.documents.done,0);assert.equal(plan.progress.exportAffectsProgress,false);
    assert.ok(Buffer.byteLength(JSON.stringify(plan))<7168);
    const status=(await request('/projects/same/documentation-status?view=compact')).data.data;
    assert.deepEqual(status.progress,plan.progress);
    assert.equal(JSON.stringify(assistant.get('alice',job.id)),before);assert.deepEqual(await readJson(files.geraetelisten),stored);
    assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
    stored[0].positionen.push({...stored[0].positionen[0],pos:2,typ:'X-2'});await writeJson(files.geraetelisten,stored);
    plan=(await request('/projects/same/next-action?view=compact')).data.data;
    assert.equal(plan.execution.action,'continue',JSON.stringify({next:plan.nextAction,datasheets:plan.datasheets,execution:plan.execution}));assert.equal(plan.nextAction.code,'RESEARCH_DATASHEET');assert.equal(plan.execution.pendingFiles,1);
  } finally {await client.close();await f.cleanup();}
});
