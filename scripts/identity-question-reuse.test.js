const test = require('node:test'), assert = require('node:assert/strict');
const { fixture } = require('./helpers/integrationFixture');
const { scopes } = require('../src/api/schemas');
const { dataFilesForProject } = require('../services/projectArchiveService');
const { readJson, writeJson } = require('../services/jsonService');
const resolution = require('../services/questionResolutionService');

const target = { kind:'device', listId:'devices', position:1, field:'typ' };
const question = { id:'existing-identity', intent:'missing_information', prompt:'Welche Ausführung gehört zur Geräteposition?', required:true, stage:'research', context:'Synthetische uneindeutige Variantenangabe.', targets:[target], answer:'' };
const data = { projekt:{}, geraetelisten:[{ id:'devices', aktiv:true, leistungsbereich:'Installation', positionen:[{pos:1,hersteller:'Synthetisch',typ:'CASE-25'}] }], leistungsbereiche:{aktiv:['Installation']} };
const coverage = (status = 'needs_identity', position = 1, outcome = 'needs_identity') => ({items:[{ status, search:{outcome}, references:[{listId:'devices',position}] }]});

test('Eine belegte ungeklärte Artikelidentität erhält die vorhandene Rückfrage trotz gefülltem Typ', () => {
  const job = {questions:[question]}, before = JSON.stringify({data,job});
  assert.equal(resolution.project(data,job,question,{datasheetCoverage:coverage()}),question);
  assert.equal(JSON.stringify({data,job}),before,'Lesende Projektion ändert Frage, Gerät und Historie nicht');
  assert.equal(resolution.project(data,job,question),null,'Ein gewöhnliches fehlendes Feld bleibt durch vorhandenen Wert lösbar');
  assert.equal(resolution.project(data,job,question,{datasheetCoverage:coverage('needs_identity',2)}),null,'Andere Position hält keine fremde Frage offen');
  assert.equal(resolution.project(data,job,question,{datasheetCoverage:coverage('approved')}),null,'Abgedeckter Artikel erzeugt keine neue Klärung');
  assert.equal(resolution.project(data,job,question,{datasheetCoverage:coverage('needs_identity',1,'not_found')}),null,'Ein Nichtfund ist keine gespeicherte Identitätsklärung');
});

test('Spätere tatsächliche Antwort und erledigte Teilziele bleiben bei Identitätskontext wirksam', () => {
  const description = {...target,field:'beschreibung'};
  const grouped = {...question,targets:[target,description]};
  const populated = {...data,geraetelisten:[{...data.geraetelisten[0],positionen:[{...data.geraetelisten[0].positionen[0],beschreibung:'Vorhandene Beschreibung'}]}]};
  const job = {questions:[grouped]}, context = {datasheetCoverage:coverage()};
  assert.deepEqual(resolution.project(populated,job,grouped,context).targets,[target]);
  job.questions.push({...question,id:'later',answer:'Tatsächliche Variante bestätigt.'});
  assert.equal(resolution.project(populated,job,grouped,context),null);
  assert.equal(grouped.answer,'','Keine simulierte Antwort in der ursprünglichen Frage');
});

test('API-Fortsetzung verwendet die registrierte Identitätsfrage und hält Bereitschaft konsistent', async () => {
  const f = await fixture({setup:async ({root}) => {
    const files = dataFilesForProject(root,'alice','same'), project = await readJson(files.projekt);
    Object.assign(project,{projektname:'Synthetische Artikelklärung',projektnummer:'SYN-ID',auftraggeber:'Testkunde',liegenschaft:'Testhalle',baumassnahme:'Testinstallation'});
    await writeJson(files.projekt,project);
    const area = 'Elektroinstallation / DIN VDE 0100';
    await writeJson(files.leistungsbereiche,{optionen:[area],aktiv:[area]});
    await writeJson(files.geraetelisten,[{id:'devices',leistungsbereich:area,titel:'Synthetische Geräte',aktiv:true,export:true,positionen:[{pos:1,hersteller:'Spelsberg',typ:'CASE-25',system:'Installation',beschreibung:'Künstliches Gehäuse mit unbekannter Ausführung'}]}]);
    await writeJson(files.dokumentenmatrix,[]);
  }});
  try {
    const token = f.makeToken('alice',{scopes}).token;
    const request = (route,options={}) => f.request(route,{token,...options});
    const job = (await request('/projects/same/assistant/jobs',{method:'POST',body:{instruction:'Synthetische Artikelidentität klären; neue Dateien bleiben Vorschläge.'}})).data.data;
    let plan = (await request('/projects/same/next-action?jobId='+job.id+'&view=compact')).data.data;
    const article = (await request('/projects/same/datasheet-coverage?limit=1')).data.data.items[0];
    const search = await request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':plan.projectETag},body:{articleId:article.id,outcome:'needs_identity',candidateSearchCompleted:true,reason:'Synthetischer Variantenkonflikt trotz vorhandener Grundbezeichnung.',sources:['https://www.spelsberg.de/synthetic-case-25'],evidence:{sourceLabel:'Künstlicher Regressionstest',sourceQuote:'Keine echte Einbauvariante bestätigt.'}}});
    assert.equal(search.status,200,JSON.stringify(search.data));
    const {answer:ignoredAnswer,...questionInput} = question;
    const added = await request('/projects/same/assistant/jobs/'+job.id+'/questions',{method:'POST',body:{version:job.version,question:questionInput}});
    assert.equal(added.status,200,JSON.stringify(added.data));
    const before = (await request('/projects/same/assistant/jobs/'+job.id)).data.data;
    plan = (await request('/projects/same/next-action?jobId='+job.id+'&view=compact')).data.data;
    assert.equal(plan.execution.action,'ask_batch');
    assert.equal(plan.execution.questions,1);
    assert.equal(plan.execution.questionBatch.tool,'edoku_record_chat_decision');
    assert.equal(plan.execution.questionBatch.items[0].registered,true);
    assert.equal(plan.execution.questionBatch.items[0].question.id,question.id);
    assert.equal(plan.nextAction.code,'ANSWER_IN_CHAT');
    assert.equal(plan.nextAction.questionId,question.id);
    const status = (await request('/projects/same/documentation-status?assistantJobId='+job.id+'&view=compact')).data;
    assert.equal(status.success,true,JSON.stringify(status));
    assert.equal(status.data.counts.questions,1,'GUI-/Status-Projektion zählt dieselbe offene Frage');
    assert.equal(status.data.inputComplete,false);
    assert.deepEqual((await request('/projects/same/assistant/jobs/'+job.id)).data.data,before,'Lesende Fortsetzung legt keine Frage an und beantwortet keine bestehende');
    assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0,'Keine Dateisichtung simuliert');
  } finally { await f.cleanup(); }
});
