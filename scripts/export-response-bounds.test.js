const test = require('node:test'), assert = require('node:assert/strict');
const { fixture, mcpClient } = require('./helpers/integrationFixture');
const { readJson, writeJson } = require('../services/jsonService');
const { dataFilesForProject } = require('../services/projectArchiveService');
const { createDocumentAssistantService } = require('../services/documentAssistantService');
const { createDocumentationReadinessService } = require('../services/documentationReadinessService');
const { createExportJobService, compactExportJob } = require('../services/exportJobService');
const { createIdempotencyService } = require('../services/idempotencyService');
const { scopes } = require('../src/api/schemas');
const output = require('../src/api/responses');
const area = 'Elektroinstallation / DIN VDE 0100';
const longText = ('Änderung 漢字 "Original" \\ Quelle\n').repeat(30);
const bytes = value => Buffer.byteLength(JSON.stringify(value));
const escapedBytes = value => Buffer.byteLength(JSON.stringify(JSON.stringify(value)));

async function setup() {
  let jobId, exportId;
  const f = await fixture({ setup: async ({ root, db }) => {
    const files = dataFilesForProject(root, 'alice', 'same');
    await writeJson(files.projekt, { ...await readJson(files.projekt), projektname: 'SYNTHETISCHER EXPORTTEST',
      projektnummer: 'SYN-134', auftraggeber: 'SYNTHETISCH', liegenschaft: 'SYNTHETISCH', baumassnahme: 'SYNTHETISCH' });
    await writeJson(files.leistungsbereiche, { aktiv: [area], optionen: [area] });
    await writeJson(files.dokumentenmatrix, []);
    await writeJson(files.geraetelisten, [{ id: 'devices', aktiv: true, export: true, titel: 'Synthetische Geräte',
      leistungsbereich: area, positionen: Array.from({ length: 134 }, (_, i) => ({ pos: i + 1,
        hersteller: 'SYNTHETISCHER HERSTELLER', typ: 'SYN-' + i, beschreibung: 'Künstliches Gerät', system: 'Synthetisch' })) }]);
    jobId = createDocumentAssistantService(root, { db }).create('alice', 'same', {
      instruction: 'Isolierter künstlicher Größen- und Bestandstest, keine Dateifreigabe.'
    }, { jobId: 'job_synthetic_export_bounds' }).id;
    const insert = db.prepare('INSERT INTO document_proposals(id,job_id,metadata,filename,mime_type,bytes,sha256,state,created_at) VALUES(?,?,?,?,?,?,?,?,?)');
    for (let i = 1; i <= 3; i++) insert.run('doc_pending_' + i, jobId,
      JSON.stringify({ title: 'Synthetisch ' + i, category: 'Nachweise', requirementIds: [] }),
      'synthetic-' + i + '.pdf', 'application/pdf', 1, String(i).repeat(64), 'pending', '2026-12-08T00:00:00.000Z');
    const readiness = await createDocumentationReadinessService(root, { db }).inspect('alice', 'same', { assistantJobId: jobId });
    assert.equal(readiness.datasheets.articles, 134); assert.equal(readiness.pendingDocuments.length, 3);
    // Historical snapshot stress data, not current project facts or real files.
    readiness.issues = Array.from({ length: 134 }, (_, i) => ({ code: 'SYNTHETIC_ISSUE', key: 'synthetic:' + i, message: longText + i }));
    readiness.suggestedQuestions = readiness.issues.map((row, i) => ({ id: 'q_synthetic_' + i, prompt: longText, required: true, issueKey: row.key }));
    readiness.requirements = readiness.issues.map((row, i) => ({ id: 'req_synthetic_' + i, jobId, title: longText,
      category: 'Nachweise', fulfilled: false, fulfilledBy: null }));
    readiness.export.missingOutputs = Array.from({ length: 39 }, (_, i) => ({ id: 'synthetic_output_' + i,
      title: longText, status: 'fehlt', required: false, reason: longText }));
    readiness.inputComplete = false;
    const jobs = createExportJobService(root, { db });
    exportId = jobs.create('alice', 'same', { assistantJobId: jobId }, { exportId: 'exp_synthetic_waiting' }).id;
    const snapshot = JSON.stringify({ readiness });
    db.prepare("UPDATE documentation_exports SET state='waiting_review',result=?,input_revision=?,next_check_at=?,created_at=? WHERE id=?")
      .run(snapshot, readiness.revision, Date.now() + 86400000, '2099-01-01T00:00:00.000Z', exportId);
    const historical = db.prepare("INSERT INTO documentation_exports(id,user_id,project_id,assistant_job_id,state,input_revision,result,error_code,next_check_at,created_at,updated_at) VALUES(?,'alice','same',?,'failed',?,?, 'SYNTHETIC_ERROR',?,?,?)");
    for (let i = 0; i < 104; i++) historical.run('exp_synthetic_history_' + String(i).padStart(3, '0'), jobId,
      readiness.revision, snapshot, Date.now() + 86400000, '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z');
  } });
  const token = f.makeToken('alice', { scopes }).token;
  return { ...f, token, jobId, exportId, request: (route, options = {}) => f.request(route, { token, ...options }) };
}
const capture = f => Object.fromEntries(['documentation_exports', 'document_proposals', 'document_review_views',
  'project_documents', 'project_data_revisions', 'project_device_lists', 'project_device_positions']
  .map(table => [table, JSON.stringify(f.db.prepare('SELECT * FROM ' + table + ' ORDER BY rowid').all())]));

test('Exportantworten: große gespeicherte Snapshots und alte Replays bleiben kompakt, Originale und GUI vollständig', async t => {
  const f = await setup(), jobs = createExportJobService(f.root, { db: f.db });
  const client = mcpClient(f.base, f.token, true), textClient = mcpClient(f.base, f.token, true, '', 'text');
  const route = '/projects/same/export-jobs';
  const raw = jobs.get('alice', 'same', f.exportId), before = capture(f);
  const max = { structured: 0, text: 0, http: 0, escapedHttp: 0 };
  const checkHttp = response => {
    assert.equal(response.status < 300, true, JSON.stringify(response.data));
    assert.ok(bytes(response.data) < 8192); assert.ok(escapedBytes(response.data) < 8192);
    max.http = Math.max(max.http, bytes(response.data)); max.escapedHttp = Math.max(max.escapedHttp, escapedBytes(response.data));
    return response.data.data;
  };
  async function call(name, args, text = false) {
    const result = (await (text ? textClient : client).rpc('tools/call', { name, arguments: args })).result;
    assert.ok(!result.isError, JSON.stringify(result)); assert.ok(bytes(result) < 8192);
    max[text ? 'text' : 'structured'] = Math.max(max[text ? 'text' : 'structured'], bytes(result));
    return text ? JSON.parse(result.content[0].text) : result.structuredContent;
  }
  try {
    assert.ok(bytes(raw) > 8192); assert.equal(raw.result.readiness.issues.length, 134);
    await client.initialize(); await textClient.initialize();
    await t.test('Listenseiten, Einzelabruf und Folgeaufruf erhalten Status und Zähler', async () => {
      for (const limit of [undefined, 1, 3, 10]) {
        const page = checkHttp(await f.request(route + (limit ? '?limit=' + limit + '&offset=0' : '')));
        assert.ok(output.exportPage.safeParse(page).success); assert.equal(page.total, 105);
        assert.equal(page.returned, page.items.length); assert.equal(page.nextOffset, page.returned);
        assert.equal(page.hasMore, true); assert.equal(page.items[0].id, f.exportId);
        assert.equal(page.items[0].result.readiness.counts.missingOutputs, 39);
        for (const text of [false, true]) {
          const value = (await call('edoku_list_export_jobs', { projectId: 'same', ...(limit ? { limit, offset: 0 } : {}) }, text)).data;
          assert.equal(value.items.length, page.items.length); assert.equal(value.total, 105);
        }
      }
      assert.equal((await f.request(route + '?limit=100')).status, 400);
      const invalid = await client.rpc('tools/call', { name: 'edoku_list_export_jobs', arguments: { projectId: 'same', limit: 100 } });
      assert.ok(invalid.error || invalid.result.isError);
      const single = checkHttp(await f.request(route + '/' + f.exportId));
      assert.ok(output.exportJob.safeParse(single).success);
      assert.equal(single.current, true); assert.equal(single.state, 'waiting_review');
      assert.equal(single.result.readiness.datasheets.articles, 134);
      assert.equal(single.result.readiness.counts.pendingDocuments, 3);
      assert.equal(single.result.readiness.counts.issues, 134);
      assert.equal(single.result.readiness.issues, undefined);
      assert.equal(single.result.readiness.export.missingOutputs, undefined);
      assert.equal(single.currentReadiness.scope, 'current_project');
      const current = (await call(single.currentReadiness.tool, single.currentReadiness.arguments)).data;
      assert.equal(current.counts.requirements, 0, 'Aktueller Projektstand wird nicht als historischer Snapshot ausgegeben');
      for (const text of [false, true]) assert.equal((await call('edoku_get_export_job', { projectId: 'same', exportId: f.exportId }, text)).data.id, f.exportId);
      for (const transport of ['http', 'mcp']) {
        let offset = 0; const ids = [];
        do {
          const page = transport === 'http' ? checkHttp(await f.request(route + '?limit=10&offset=' + offset))
            : (await call('edoku_list_export_jobs', { projectId: 'same', limit: 10, offset })).data;
          assert.equal(page.offset, offset); assert.equal(page.returned, page.items.length);
          assert.equal(page.hasMore, page.nextOffset !== null);
          ids.push(...page.items.map(row => row.id));
          assert.ok(!page.hasMore || page.nextOffset > offset);
          offset = page.nextOffset;
        } while (offset !== null);
        assert.equal(ids.length, 105); assert.equal(new Set(ids).size, 105);
        assert.ok(ids.includes('exp_synthetic_history_103'));
      }
      const end = checkHttp(await f.request(route + '?limit=1&offset=105'));
      assert.deepEqual(end.items, []); assert.equal(end.hasMore, false); assert.equal(end.nextOffset, null);
      assert.deepEqual(capture(f), before);
    });
    await t.test('Neue und alte gespeicherte Queue-Replays behalten Originalergebnis und genau einen aktiven Auftrag', async () => {
      const operations = createIdempotencyService(f.db), legacyKey = 'synthetic_legacy_export_20261208';
      await operations.run({ userId: 'alice', key: legacyKey, operation: 'documentation.export.create',
        request: { projectId: 'same', assistantJobId: f.jobId } }, () => raw);
      const legacyReceipt = f.db.prepare('SELECT result FROM integration_operations').get().result;
      assert.ok(Buffer.byteLength(legacyReceipt) > 8192);
      for (const requestId of [legacyKey, legacyKey, 'synthetic_new_export_20261208', 'synthetic_new_export_20261208']) {
        const queued = await call('edoku_queue_export', { projectId: 'same', jobId: f.jobId, requestId });
        assert.equal(queued.data.id, f.exportId); assert.equal(queued.data.result.readiness.counts.missingOutputs, 39);
        assert.ok(output.exportJob.safeParse(queued.data).success);
      }
      const replay = await f.request(route, { method: 'POST', headers: { 'Idempotency-Key': legacyKey }, body: { assistantJobId: f.jobId } });
      checkHttp(replay); assert.equal(replay.replayed, 'true');
      assert.equal(f.db.prepare('SELECT result FROM integration_operations WHERE result=?').get(legacyReceipt).result, legacyReceipt);
      assert.equal(f.db.prepare("SELECT count(*) n FROM documentation_exports WHERE state IN ('queued','waiting_review','waiting_input','running')").get().n, 1);
      assert.deepEqual(capture(f), before);
      const text = await call('edoku_queue_export', { projectId: 'same', jobId: f.jobId, requestId: legacyKey }, true);
      assert.equal(text.data.id, f.exportId);
    });
    await t.test('GUI und gespeicherter Snapshot bleiben vollständig; fremde Konten bleiben gesperrt', async () => {
      assert.deepEqual(jobs.get('alice', 'same', f.exportId), raw);
      const cookies = new Map();
      const gui = async (path, options = {}) => {
        const response = await fetch(f.base + path, { redirect: 'manual', ...options, headers: {
          Cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; '), ...options.headers } });
        for (const line of response.headers.getSetCookie()) { const pair = line.split(';')[0], i = pair.indexOf('='); cookies.set(pair.slice(0, i), pair.slice(i + 1)); }
        return response;
      };
      const login = await (await gui('/login')).text(), csrf = login.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
      assert.equal((await gui('/login', { method: 'POST', body: new URLSearchParams({ email: 'alice', password: f.password, _csrf: csrf }) })).status, 302);
      const response = await gui('/assistent/auftraege/' + f.jobId + '?ansicht=export');
      assert.equal(response.status, 200); const html = await response.text();
      assert.match(html, /Offene Voraussetzungen anzeigen/); assert.match(html, /Änderung 漢字/);
      const other = f.makeToken('bob', { scopes }).token;
      assert.equal((await f.request(route + '/' + f.exportId, { token: other })).status, 404);
      assert.deepEqual(capture(f), before);
    });
    await t.test('Kleine fertige Ergebnisse und Fehler bleiben vollständig; Cancel und Retry sind kompakt', async () => {
      const files = ['pdf', 'zip', 'report'].map((kind, i) => ({ kind, name: 'Synthetisch-Ä漢-' + kind + '.bin', bytes: i + 1, sha256: String(i + 4).repeat(64) }));
      const { missingOutputs, latestExportId, ...summary } = raw.result.readiness.export;
      const completed = { ...raw, state: 'succeeded', result: { summary, pages: 7, files }, files };
      const completedBytes = JSON.stringify(completed);
      const projected = compactExportJob(completed);
      assert.deepEqual(projected.result, completed.result); assert.deepEqual(projected.files, files);
      assert.equal(JSON.stringify(completed), completedBytes); assert.ok(escapedBytes(projected) < 8192);
      assert.deepEqual(compactExportJob(projected), projected);
      const failedId = 'exp_synthetic_history_000';
      const failed = checkHttp(await f.request(route + '/' + failedId));
      assert.equal(failed.errorCode, 'SYNTHETIC_ERROR');
      const cancelled = (await call('edoku_cancel_export', { projectId: 'same', exportId: f.exportId })).data;
      assert.equal(cancelled.state, 'cancelled'); assert.equal(cancelled.result.readiness.counts.issues, 134);
      const retried = (await call('edoku_retry_export', { projectId: 'same', exportId: failedId })).data;
      assert.ok(['queued', 'waiting_review', 'waiting_input'].includes(retried.state));
      assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n, 0);
      assert.equal(f.db.prepare("SELECT count(*) n FROM document_proposals WHERE state!='pending'").get().n, 0);
    });
    console.log('EXPORT_RESPONSE_BYTES ' + JSON.stringify({ historicalJobBytes: bytes(raw), maxima: max, jobs: 105 }));
  } finally { await client.close(); await textClient.close(); await f.cleanup(); }
});
