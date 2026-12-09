const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const { fixture, mcpClient } = require('./helpers/integrationFixture');
const { readJson, writeJson } = require('../services/jsonService');
const { dataFilesForProject } = require('../services/projectArchiveService');
const { coverageView, detailBlocks, detailValues, SECTIONS } = require('../services/datasheetCoverageViewService');
const { coverageQuery, coverage, coverageSections } = require('../src/api/datasheetSchemas');
const { scopes } = require('../src/api/schemas');
const { encodedBytes } = require('../services/statusQueryService');
const { compactPlan } = require('../services/workflowPlanViewService');
const query = values => coverageQuery.parse(values);
const articleId = model => 'article_' + crypto.createHash('sha256').update(JSON.stringify(['test', model.toLowerCase(), '', ''])).digest('hex').slice(0, 24);
const hostile = ('Ä漢😀\\"\u0001').repeat(400);
const article = (i, large = false) => ({ id: 'article_' + String(i).padStart(24, '0'), manufacturer: 'Test', model: 'SYN-' + i,
  variant: '', description: large ? hostile : 'Künstliches Gerät', status: 'blocked',
  references: Array.from({ length: large ? 80 : 1 }, (_, n) => ({ listId: 'devices', position: n + 1, manufacturer: 'Test', model: 'SYN-' + i, variant: large ? hostile : '' })),
  uncoveredReferences: [], linkedPositions: 0, proposedPositions: 0, documents: [], reusable: [], rejected: [],
  search: { outcome: 'blocked', reason: large ? hostile : ('Ü Quelle \\ "').repeat(35), sources: Array.from({ length: large ? 8 : 2 }, (_, n) => 'https://manufacturer.example/' + n + '?q=' + 'x'.repeat(large ? 1800 : 500)), recordedAt: '2026-12-09T00:00:00.000Z' } });
const input = items => ({ projectId: 'same', revision: 'same:1', inventorySource: 'active_device_lists',
  summary: { articles: items.length, positions: items.reduce((n, item) => n + item.references.length, 0), excludedPositions: 0,
    approved: 0, pending: 0, research: 0, readyToLink: 0, needsIdentity: 0, conflicts: 0, rejected: 0, notFound: 0, unsupported: 0, blocked: items.length, complete: false }, items, exclusions: [] });
function reconstruct(blocks) {
  const records = new Map(), fragments = new Map();
  for (const block of blocks) {
    if (block.kind === 'record') { assert.ok(!records.has(block.index)); records.set(block.index, block.value); }
    else { if (!fragments.has(block.index)) fragments.set(block.index, []); fragments.get(block.index).push(block); }
  }
  for (const [index, rows] of fragments) {
    rows.sort((a,b) => a.part - b.part); assert.equal(rows.length, rows[0].parts);
    assert.deepEqual(rows.map(row => row.part), Array.from({ length: rows[0].parts }, (_, i) => i));
    records.set(index, JSON.parse(rows.map(row => row.value).join('')));
  }
  return [...records].sort(([a],[b]) => a - b).map(([,value]) => value);
}
test('Antwortbudget: Seiten überspringen keine Artikel; UTF-8/JSON-Escaping und leere Endseiten bleiben begrenzt', () => {
  assert.deepEqual(SECTIONS, coverageSections);
  const data = input(Array.from({ length: 11 }, (_, i) => article(i))), before = JSON.stringify(data), seen = [];
  let offset = 0;
  do {
    const page = coverageView(data, query({ limit: 3, offset }), undefined); assert.ok(coverage.safeParse(page).success);
    assert.ok(encodedBytes(page) <= 6144); assert.ok(page.returned > 0 && page.returned < 3);
    assert.equal(page.returned, page.items.length); assert.equal(page.total, 11); seen.push(...page.items.map(row => row.id)); offset = page.nextOffset;
  } while (offset !== null);
  assert.deepEqual(seen, data.items.map(row => row.id)); assert.equal(JSON.stringify(data), before);
  const empty = coverageView(data, query({ offset: 100 }), undefined); assert.equal(empty.returned, 0); assert.equal(empty.hasMore, false); assert.equal(empty.nextOffset, null);
  assert.equal(coverageView(data, query({ status: 'approved' }), undefined).total, 0);
});
test('Große Einzelartikel: gekennzeichnete Vorschau und verlustfreie Detailseiten statt Sackgasse', () => {
  const item = article(1, true); item.uncoveredReferences = item.references.slice(0, 50);
  item.documents = [{ id: 'doc_synthetic', title: hostile, jobId: null, url: null }];
  item.candidateGroups = [{ id: 'candidate_synthetic', kind: 'article', category: 'Datenblätter', state: 'open', target: { listId: 'devices', position: 1 }, version: 'v1', candidateCount: 2 }];
  item.identifiers = { source: hostile }; const data = input([item]), before = JSON.stringify(data);
  const page = coverageView(data, query({}), undefined); assert.ok(coverage.safeParse(page).success); assert.equal(page.items[0].details.required, true);
  assert.equal(page.items[0].referenceCount, 80); assert.equal(page.items[0].uncoveredReferenceCount, 50); assert.equal(page.items[0].documents.length, 0);
  for (const section of SECTIONS.slice(1)) {
    const blocks = []; let offset = 0;
    do {
      const detail = coverageView(data, query({ articleId: item.id, section, limit: 10, offset }), undefined);
      assert.ok(coverage.safeParse(detail).success); assert.ok(encodedBytes(detail) <= 6144); blocks.push(...detail.items); offset = detail.nextOffset;
    } while (offset !== null);
    assert.deepEqual(reconstruct(blocks), detailValues(item, section), section);
  }
  assert.equal(JSON.stringify(data), before);
  assert.throws(() => coverageQuery.parse({ section: 'references' }));
  assert.throws(() => coverageView(data, query({ articleId: 'article_' + 'f'.repeat(24), section: 'search' }), undefined), error => error.status === 404);
  assert.ok(detailBlocks([{ text: hostile }]).every(block => encodedBytes(block) < 3000));
});
test('Große Fragenpläne behalten Ausführungszustand und gezielte Original-Fragenleser', () => {
  const task = { id: 'task_question', code: 'ANSWER_IN_CHAT', owner: 'user', stage: 'materials', questionId: 'q_synthetic',
    title: hostile, tool: 'edoku_record_user_answers', context: hostile, targets: [{ kind: 'device', listId: 'devices', position: 1, field: 'typ' }] };
  const plan = { projectId: 'same', jobId: 'job_synthetic', checkpoint: 'original-checkpoint', projectETag: '"same:1"',
    state: 'waiting_user', nextAction: task, taskCounts: { agent: 0, user: 7 }, policy: { fileApproval: 'manual_gui_per_file' },
    blockers: { groups: [{ code: 'SOURCE_DYNAMIC_CONTENT', resumeWhen: 'Unveränderte Herkunft prüfen. '.repeat(30) }], next: { code: 'SOURCE_DYNAMIC_CONTENT' } },
    execution: { action: 'ask_batch', independentTasks: 0, questions: 7, pendingFiles: 0, stopReason: 'user_answers', questionBatch: { topic: 'Artikel', remaining: 6, maxQuestions: 3, tool: 'edoku_record_chat_decision', items: [{ taskId: task.id, registered: true, question: { id: task.questionId, prompt: hostile } }] } } };
  const before = JSON.stringify(plan), result = compactPlan(plan, [task]);
  assert.ok(encodedBytes(result) <= 6144); assert.equal(result.execution.action, 'ask_batch'); assert.equal(result.execution.questions, 7);
  assert.equal(result.nextAction.contextRead.arguments.entryId, 'q_synthetic'); assert.equal(result.nextAction.needsDetail, true);
  assert.equal(result.execution.questionBatch.items[0].contextRead.arguments.entryId, 'q_synthetic');
  assert.equal(result.execution.questionBatch.items[0].needsDetail, true); assert.equal(result.checkpoint, plan.checkpoint); assert.equal(JSON.stringify(plan), before);
});
async function setup() {
  const f = await fixture({ setup: async ({ root }) => {
    const files = dataFilesForProject(root, 'alice', 'same'), area = 'Elektroinstallation / DIN VDE 0100';
    await writeJson(files.leistungsbereiche, { aktiv: [area], optionen: [area] });
    await writeJson(files.geraetelisten, [{ id: 'devices', leistungsbereich: area, aktiv: true, positionen: Array.from({ length: 9 }, (_, i) => ({ pos: i + 1, hersteller: 'Test', typ: 'SYN-' + i, beschreibung: i === 8 ? hostile : 'Künstlich' })) }]);
    const project = await readJson(files.projekt);
    project.datenblattRecherche = Array.from({ length: 9 }, (_, i) => ({ articleId: articleId('SYN-' + i), outcome: 'blocked', blockerCode: 'ARTICLE_SOURCE_UNCONFIRMED', reason: ('Nur Test Ü漢 \\ " ').repeat(35),
      sources: Array.from({ length: 3 }, (_, n) => 'https://manufacturer.example/' + i + '/' + n + '?q=' + 'x'.repeat(600)), recordedAt: '2026-12-09T00:00:00.000Z' }));
    await writeJson(files.projekt, project);
  } });
  const token = f.makeToken('alice', { scopes }).token;
  return { ...f, token, request: (route, options = {}) => f.request(route, { token, ...options }) };
}
test('Echte HTTP-API und beide MCP-Modi liefern kleine vollständige Seiten und erhalten alle gespeicherten Daten', { timeout: 120000 }, async () => {
  const f = await setup(), clients = ['structured', 'text'].map(mode => mcpClient(f.base, f.token, true, '', mode));
  const route = '/projects/same/datasheet-coverage';
  const capture = () => Object.fromEntries(f.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(({name}) => [name, JSON.stringify(f.db.prepare('SELECT * FROM "' + name + '" ORDER BY rowid').all())]));
  try {
    await f.request(route + '?limit=1'); const before = capture();
    let offset = 0, seen = [], short = false;
    do { const r = await f.request(route + '?status=open&limit=3&offset=' + offset); assert.equal(r.status, 200); const page = r.data.data;
      assert.ok(Buffer.byteLength(JSON.stringify(JSON.stringify(r.data))) < 8192); seen.push(...page.items.map(row => row.id)); short ||= page.returned < 3; offset = page.nextOffset;
    } while (offset !== null);
    assert.equal(short, true); assert.equal(new Set(seen).size, 9); assert.equal(seen.length, 9);
    for (const client of clients) {
      await client.initialize(); let offset = 0; const ids = [];
      do { const response = (await client.rawRpc('tools/call', { name: 'edoku_datasheet_coverage', arguments: { projectId: 'same', status: 'open', limit: 3, offset } })).result;
        assert.ok(!response.isError, JSON.stringify(response)); assert.ok(Buffer.byteLength(JSON.stringify(response)) < 8192);
        const body = response.structuredContent || JSON.parse(response.content[0].text); ids.push(...body.data.items.map(row => row.id)); offset = body.data.nextOffset;
      } while (offset !== null);
      assert.deepEqual(ids, seen);
      const blocks = []; let partOffset = 0;
      do { const response = (await client.rawRpc('tools/call', { name: 'edoku_datasheet_coverage', arguments: { projectId: 'same', articleId: articleId('SYN-8'), section: 'identity', limit: 10, offset: partOffset } })).result;
        assert.ok(!response.isError, JSON.stringify(response)); assert.ok(Buffer.byteLength(JSON.stringify(response)) < 8192);
        const body = response.structuredContent || JSON.parse(response.content[0].text); blocks.push(...body.data.items); partOffset = body.data.nextOffset;
      } while (partOffset !== null);
      assert.equal(reconstruct(blocks).find(row => row.field === 'description').value, hostile);
    }
    assert.deepEqual(capture(), before);
    assert.equal((await f.request(route + '?section=search')).status, 400);
    const reader = f.makeToken('alice', { scopes: ['projects:read'] }).token;
    assert.equal((await f.request(route + '?articleId=' + articleId('SYN-0') + '&section=references', { token: reader })).status, 403);
  } finally { for (const client of clients) await client.close(); await f.cleanup(); }
});
test('Echte gespeicherte Rückfrage mit Quellenblockern bleibt über next_action und Detailreader in beiden MCP-Modi erreichbar', { timeout: 120000 }, async () => {
  let jobId;
  const f = await fixture({ setup: async ({ root, db }) => {
    const files = dataFilesForProject(root, 'alice', 'same'), area = 'Elektroinstallation / DIN VDE 0100';
    const project = { ...await readJson(files.projekt), projektname: 'SYNTHETISCHER FRAGENPLAN', projektnummer: 'SYN', auftraggeber: 'Test', liegenschaft: 'Test', baumassnahme: 'Test' };
    await writeJson(files.leistungsbereiche, { aktiv: [area], optionen: [area] }); await writeJson(files.dokumentenmatrix, []);
    await writeJson(files.geraetelisten, [{ id: 'devices', aktiv: true, leistungsbereich: area, positionen: [{ pos: 1, hersteller: 'Test', typ: 'SYN-0', system: 'Installation', beschreibung: 'Künstlich' }, { pos: 2, beschreibung: '' }, { pos: 3, beschreibung: '' }] }]);
    project.datenblattRecherche = [{ articleId: articleId('SYN-0'), outcome: 'blocked', blockerCode: 'SOURCE_DYNAMIC_CONTENT', reason: 'Nur synthetischer dynamischer Quellenbefund.', sources: ['https://manufacturer.example/product'], recordedAt: '2026-12-09T00:00:00.000Z' }];
    await writeJson(files.projekt, project);
    const assistant = require('../services/documentAssistantService').createDocumentAssistantService(root, { db });
    jobId = assistant.create('alice', 'same', { instruction: 'Synthetische Rückfrage vorlegen, keine Datei oder Ausführung bestätigen.' }).id;
    await require('../services/documentationWorkflowService').createDocumentationWorkflowService(root).ask({user:db.prepare("SELECT * FROM users WHERE id='alice'").get(),token:{projectIds:null}}, 'same', jobId, { version: assistant.get('alice', jobId).version, question: { id: 'q_synthetic_source_conflict', prompt: ('Künstliche Produktzuordnung: Ä漢 \\ " ').repeat(24), context: ('Nur Testkontext Ä \\ " ').repeat(20), required: true, stage: 'materials',
      targets: [{ kind: 'device', listId: 'devices', position: 1, field: 'typ' }, { kind: 'device', listId: 'devices', position: 1, field: 'beschreibung' }] } });
  } });
  const token = f.makeToken('alice', { scopes }).token, clients = ['structured', 'text'].map(mode => mcpClient(f.base, token, true, '', mode));
  try {
    const before = JSON.stringify(f.db.prepare('SELECT * FROM documentation_jobs ORDER BY id').all());
    for (const client of clients) {
      await client.initialize(); const response = (await client.rawRpc('tools/call', { name: 'edoku_next_action', arguments: { projectId: 'same', jobId, limit: 1, view: 'compact' } })).result;
      assert.ok(!response.isError, JSON.stringify(response)); assert.ok(Buffer.byteLength(JSON.stringify(response)) < 8192);
      const body = response.structuredContent || JSON.parse(response.content[0].text); assert.equal(body.data.execution.action, 'ask_batch'); assert.ok(body.data.execution.questions >= 1);
      const read = (await client.rawRpc('tools/call', { name: 'edoku_get_documentation_job', arguments: { projectId: 'same', jobId, section: 'questions', entryId: 'q_synthetic_source_conflict', limit: 1 } })).result;
      assert.ok(!read.isError, JSON.stringify(read)); const detail = read.structuredContent || JSON.parse(read.content[0].text); assert.match(detail.data.items[0].prompt, /Künstliche Produktzuordnung/);
    }
    assert.equal(JSON.stringify(f.db.prepare('SELECT * FROM documentation_jobs ORDER BY id').all()), before);
  } finally { for (const client of clients) await client.close(); await f.cleanup(); }
});
