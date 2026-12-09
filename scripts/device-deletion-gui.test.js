const test = require('node:test'), assert = require('node:assert/strict');
const { fixture } = require('./helpers/integrationFixture');
const { client } = require('./gui-consistency.test');
const { readJson, writeJson } = require('../services/jsonService');
const { dataFilesForProject } = require('../services/projectArchiveService');
const area = 'Elektroinstallation / DIN VDE 0100';
const field = (html, name) => html.match(new RegExp('name="' + name + '" value="([^"]*)"'))?.[1];
const files = f => dataFilesForProject(f.root, 'alice', 'same');
async function setup() {
  return fixture({ setup: async ({ root }) => {
    const f = dataFilesForProject(root, 'alice', 'same');
    await writeJson(f.leistungsbereiche, { aktiv: [area], optionen: [area] });
    await writeJson(f.geraetelisten, [{ id: 'devices', aktiv: true, leistungsbereich: area, titel: 'Künstliche Löschprüfung', positionSequence: 10,
      positionen: [1, 4, 9].map(pos => ({ pos, hersteller: 'Test', typ: 'TEST-' + pos, datenblattId: 'approved-original', custom: { keep: pos } })) }]);
    await writeJson(f.anhaenge, [{ id: 'approved-original', mimeType: 'application/pdf', category: 'Datenblätter', title: 'Erhaltenes Original', deviceReferences: [{ listId: 'devices', position: 4, manufacturer: 'Test', model: 'TEST-4' }, { listId: 'devices', position: 9, manufacturer: 'Test', model: 'TEST-9' }], custom: 'erhalten' }]);
  } });
}
const preview = ui => ui.request('/geraetelisten/position/loeschen?listId=devices&position=4');
const deleteBody = html => new URLSearchParams(Object.fromEntries(['_csrf', '_projectRevision', 'listId', 'position', 'previewCheckpoint', 'requestId'].map(name => [name, field(html, name)]).concat([['reason', 'Nur künstliche Geräteposition entfernen.'], ['confirm', 'yes']])));
const post = (ui, path, body) => ui.request(path, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body });
async function loginAs(f, email) {
  const cookies = new Map();
  const request = async (path, options = {}) => {
    const r = await fetch(f.base + path, { redirect: 'manual', ...options, headers: { Cookie: [...cookies].map(([k,v]) => k+'='+v).join('; '), ...options.headers } });
    for (const cookie of r.headers.getSetCookie()) { const pair = cookie.split(';')[0], i = pair.indexOf('='); cookies.set(pair.slice(0,i), pair.slice(i+1)); }
    return { status: r.status, text: await r.text() };
  };
  const login = await request('/login'), csrf = login.text.match(/name="csrf-token" content="([^"]+)"/)[1];
  assert.equal((await post({ request }, '/login', new URLSearchParams({ _csrf: csrf, email, password: f.password }))).status, 302);
  return { request };
}
test('GUI: beide Listenansichten zeigen sichere Löschlinks; Vorschau und Papierkorb bleiben lesend', async () => {
  const f = await setup(); try {
    const ui = await client(f), before = await readJson(files(f).geraetelisten);
    for (const route of ['/geraetelisten', '/geraetelisten?ansicht=seiten']) {
      const r = await ui.request(route); assert.equal(r.status, 200); assert.match(r.text, /position\/loeschen\?/); assert.match(r.text, /geraetelisten\/papierkorb/);
      assert.doesNotMatch(r.text, /data-delete-label="Geräteposition/);
    }
    const r = await preview(ui); assert.equal(r.status, 200); assert.match(r.text, /Geräteposition löschen\?/); assert.match(r.text, /1 Dokumentzuordnung/); assert.ok(field(r.text, 'previewCheckpoint'));
    assert.equal((await ui.request('/geraetelisten/papierkorb')).status, 200); assert.deepEqual(await readJson(files(f).geraetelisten), before);
    assert.equal(f.db.prepare("SELECT count(*) n FROM sqlite_master WHERE name='project_item_deletions'").get().n, 0);
  } finally { await f.cleanup(); }
});
test('GUI: einzelne Position löschen und wiederherstellen erhält Nummern, Dokumente, Verlauf und fremde Projekte', async () => {
  const f = await setup(); try {
    const ui = await client(f), before = await readJson(files(f).geraetelisten), attachments = await readJson(files(f).anhaenge);
    const foreign = JSON.stringify(f.db.prepare("SELECT * FROM project_documents WHERE user_id='bob' ORDER BY project_id,name").all());
    const r = await post(ui, '/geraetelisten/position/loeschen', deleteBody((await preview(ui)).text)); assert.equal(r.status, 302, r.text);
    const after = await readJson(files(f).geraetelisten); assert.deepEqual(after[0].positionen, before[0].positionen.filter(row => row.pos !== 4)); assert.equal(after[0].positionSequence, 10);
    const kept = await readJson(files(f).anhaenge); assert.equal(kept[0].id, attachments[0].id); assert.deepEqual(kept[0].deviceReferences, [{ listId: 'devices', position: 9, manufacturer: 'Test', model: 'TEST-9' }]);
    const entry = f.db.prepare('SELECT * FROM project_item_deletions').get(); assert.equal(entry.state, 'deleted');
    const trash = await ui.request('/geraetelisten/papierkorb'); assert.equal(trash.status, 200); assert.match(trash.text, /Wiederherstellen/);
    const body = new URLSearchParams({ _csrf: field(trash.text, '_csrf'), _projectRevision: field(trash.text, '_projectRevision'), requestId: field(trash.text, 'requestId'), confirm: 'yes' });
    const restored = await post(ui, '/geraetelisten/papierkorb/' + entry.id + '/wiederherstellen', body); assert.equal(restored.status, 302, restored.text);
    assert.deepEqual(await readJson(files(f).geraetelisten), before); assert.deepEqual(await readJson(files(f).anhaenge), attachments);
    assert.deepEqual(f.db.prepare('SELECT action FROM project_item_deletion_events ORDER BY id').all().map(row => row.action), ['deleted', 'restored']);
    assert.equal(JSON.stringify(f.db.prepare("SELECT * FROM project_documents WHERE user_id='bob' ORDER BY project_id,name").all()), foreign);
    assert.equal(f.db.prepare("SELECT 1 FROM sqlite_master WHERE name='document_review_views'").get() ? f.db.prepare('SELECT count(*) n FROM document_review_views').get().n : 0, 0);
  } finally { await f.cleanup(); }
});
test('GUI: Bestätigung, frische Vorschau, CSRF und Projektversion sind verbindlich', async () => {
  const f = await setup(); try {
    const ui = await client(f), html = (await preview(ui)).text, original = await readJson(files(f).geraetelisten);
    const absent = deleteBody(html); absent.delete('confirm'); assert.equal((await post(ui, '/geraetelisten/position/loeschen', absent)).status, 400);
    const csrf = deleteBody(html); csrf.set('_csrf', 'wrong'); assert.equal((await post(ui, '/geraetelisten/position/loeschen', csrf)).status, 403);
    const missing = deleteBody(html); missing.delete('_projectRevision'); assert.equal((await post(ui, '/geraetelisten/position/loeschen', missing)).status, 409);
    const stale = deleteBody(html); stale.set('previewCheckpoint', '0'.repeat(64)); assert.equal((await post(ui, '/geraetelisten/position/loeschen', stale)).status, 412);
    const changed = structuredClone(original); changed[0].positionen[1].typ = 'INZWISCHEN GEÄNDERT'; await writeJson(files(f).geraetelisten, changed);
    assert.equal((await post(ui, '/geraetelisten/position/loeschen', deleteBody(html))).status, 409);
    assert.deepEqual(await readJson(files(f).geraetelisten), changed);
    assert.equal(f.db.prepare("SELECT 1 FROM sqlite_master WHERE name='project_item_deletions'").get() ? f.db.prepare('SELECT count(*) n FROM project_item_deletions').get().n : 0, 0);
  } finally { await f.cleanup(); }
});
test('GUI: offene Vorschläge sperren Löschen auch bei gefälschtem Formular; Freigabestatus bleibt unverändert', async () => {
  const f = await setup(); try {
    const service = require('../services/documentAssistantService').createDocumentAssistantService(f.root, { db: f.db, verificationService: f.productVerification });
    const job = service.create('alice', 'same', { instruction: 'Synthetische Löschsperre prüfen.' });
    const pdf = await require('pdf-lib').PDFDocument.create(); pdf.addPage().drawText('SYNTHETIC ONLY');
    const proposal = await service.propose('alice', job.id, { title: 'Künstlicher Vorschlag', category: 'Datenblätter', sourceLabel: 'Test', reason: 'Nur synthetischer Sperrtest.', deviceReferences: [{ listId: 'devices', position: 4, manufacturer: 'Test', model: 'TEST-4' }] }, { buffer: Buffer.from(await pdf.save()), originalName: 'test.pdf' });
    const ui = await client(f), r = await preview(ui); assert.equal(r.status, 200); assert.match(r.text, /Dateivorschlag zur Prüfung/); assert.doesNotMatch(r.text, /name="previewCheckpoint"/);
    const auth = { user: f.db.prepare("SELECT * FROM users WHERE id='alice'").get(), token: { projectIds: null } };
    const p = await require('../services/itemDeletionService').createItemDeletionService(f.root).preview(auth, 'same', { kind: 'device', listId: 'devices', position: 4 });
    const body = new URLSearchParams({ _csrf: field(r.text, '_csrf') || r.text.match(/name="csrf-token" content="([^"]+)"/)[1], _projectRevision: p.etag.slice(1, -1), listId: 'devices', position: '4', previewCheckpoint: p.previewCheckpoint, requestId: 'synthetic_blocked_delete', reason: 'Nur synthetischer Sperrtest.', confirm: 'yes' });
    assert.equal((await post(ui, '/geraetelisten/position/loeschen', body)).status, 409);
    assert.equal(f.db.prepare('SELECT state FROM document_proposals WHERE id=?').get(proposal.id).state, 'pending');
    assert.equal(f.db.prepare("SELECT 1 FROM sqlite_master WHERE name='document_review_views'").get() ? f.db.prepare('SELECT count(*) n FROM document_review_views').get().n : 0, 0);
  } finally { await f.cleanup(); }
});
test('GUI: Lesezugriff, fremder Papierkorb und doppelte Bestätigung verändern keine weiteren Daten', async () => {
  const f = await setup(); try {
    const viewer = await loginAs(f, 'viewer'), readOnly = await viewer.request('/geraetelisten?ansicht=seiten');
    assert.equal(readOnly.status, 200); assert.doesNotMatch(readOnly.text, /class="device-editor-delete"/);
    const view = await viewer.request('/geraetelisten/position/loeschen?listId=devices&position=1');
    assert.equal(view.status, 200); assert.doesNotMatch(view.text, /name="previewCheckpoint"/);
    assert.equal((await post(viewer, '/geraetelisten/position/loeschen', new URLSearchParams({ _csrf: view.text.match(/name="csrf-token" content="([^"]+)"/)[1], _projectRevision: field(readOnly.text, '_projectRevision'), listId: 'devices', position: '1', confirm: 'yes' }))).status, 403);
    const ui = await client(f), body = deleteBody((await preview(ui)).text);
    assert.equal((await post(ui, '/geraetelisten/position/loeschen', body)).status, 302);
    assert.equal((await post(ui, '/geraetelisten/position/loeschen', body)).status, 409);
    assert.equal(f.db.prepare('SELECT count(*) n FROM project_item_deletions').get().n, 1);
    const entry = f.db.prepare('SELECT id FROM project_item_deletions').get(), bob = await loginAs(f, 'bob');
    const foreign = await bob.request('/geraetelisten?ansicht=seiten');
    const rejected = await post(bob, '/geraetelisten/papierkorb/' + entry.id + '/wiederherstellen', new URLSearchParams({ _csrf: field(foreign.text, '_csrf'), _projectRevision: field(foreign.text, '_projectRevision'), confirm: 'yes', requestId: 'synthetic_foreign_restore' }));
    assert.equal(rejected.status, 404); assert.equal(f.db.prepare('SELECT state FROM project_item_deletions').get().state, 'deleted');
    assert.equal(f.db.prepare('SELECT count(*) n FROM project_item_deletion_events').get().n, 1);
  } finally { await f.cleanup(); }
});
test('GUI: Mandantenmitglied löscht im gemeinsamen Projekt; Eigentümer, Belege und handelnder Benutzer bleiben getrennt', async () => {
  const f = await setup(); try {
    const original = f.db.prepare("SELECT * FROM users WHERE id='alice'").get();
    require('../services/dbService').createUser({ id: 'colleague', email: 'colleague', name: 'Testkollege', role: 'user', status: 'active', passwordHash: original.password_hash,
      passwordSalt: original.password_salt, currentProjectId: 'same', createdAt: original.created_at, updatedAt: original.updated_at, tenantId: require('../services/tenantService').tenantForUser('alice').id });
    const colleague = await loginAs(f, 'colleague'), before = await readJson(files(f).geraetelisten);
    assert.equal((await post(colleague, '/geraetelisten/position/loeschen', deleteBody((await preview(colleague)).text))).status, 302);
    const deletion = f.db.prepare('SELECT * FROM project_item_deletions').get(); assert.equal(deletion.user_id, 'alice');
    assert.equal(f.db.prepare("SELECT user_id FROM integration_operations WHERE operation='item.delete' AND state='done'").get().user_id, 'colleague');
    const owner = await client(f), trash = await owner.request('/geraetelisten/papierkorb');
    assert.equal((await post(owner, '/geraetelisten/papierkorb/' + deletion.id + '/wiederherstellen', new URLSearchParams({ _csrf: field(trash.text, '_csrf'), _projectRevision: field(trash.text, '_projectRevision'), requestId: field(trash.text, 'requestId'), confirm: 'yes' }))).status, 302);
    assert.deepEqual(await readJson(files(f).geraetelisten), before);
    assert.equal(f.db.prepare("SELECT count(*) n FROM projects WHERE user_id='colleague'").get().n, 0);
  } finally { await f.cleanup(); }
});
