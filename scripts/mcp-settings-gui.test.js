const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), crypto = require('node:crypto');
const { fixture } = require('./helpers/integrationFixture');

async function client(context, user = 'alice') {
  const cookies = new Map(); let csrf = '';
  async function request(route, options = {}) {
    const response = await fetch(context.base + route, { redirect: 'manual', ...options, headers: { Cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; '), ...(options.headers || {}) } });
    for (const raw of response.headers.getSetCookie()) { const pair = raw.split(';')[0], index = pair.indexOf('='); cookies.set(pair.slice(0, index), pair.slice(index + 1)); }
    const text = await response.text(); csrf = text.match(/name="csrf-token" content="([a-f0-9]+)"/)?.[1] || csrf;
    return { status: response.status, text, headers: response.headers };
  }
  const post = (route, fields = []) => request(route, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams([['_csrf', csrf], ...fields]) });
  await request('/login'); assert.equal((await post('/login', [['email', user], ['password', context.password]])).status, 302);
  return { request, post };
}
const hash = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const dialogsIn = html => [...html.matchAll(/<dialog\b[^>]*>[\s\S]*?<\/dialog>/g)].map(match => match[0]);

test('Kompakte MCP-Einstellungen bieten Diagnose und neue Zugänge in nativen Dialogen ohne vorhandene Schlüssel offenzulegen', async () => {
  const context = await fixture();
  try {
    const own = context.makeToken('alice', { name: 'Synthetischer eigener Lesezugang', scopes: ['projects:read'], projectIds: ['same'] });
    const foreign = context.makeToken('bob', { name: 'Fremder synthetischer Prüfzugang', scopes: ['projects:read'], projectIds: ['same'] });
    const ui = await client(context); const page = await ui.request('/einstellungen');
    assert.equal(page.status, 200); assert.equal(page.headers.get('cache-control'), 'no-store');
    const dialogs = dialogsIn(page.text); assert.ok(dialogs.some(dialog => dialog.includes('data-integration-diagnosis')), 'Serverdiagnose gehört in einen nativen Dialog.');
    assert.ok(dialogs.some(dialog => dialog.includes('data-api-key-form')), 'Neue Schlüssel werden in einem nativen Dialog angelegt.');
    assert.ok(dialogs.some(dialog => dialog.includes(own.name)), 'Eigene Schlüsselmetadaten bleiben im Dialog erreichbar.');
    assert.ok(!page.text.includes(own.token), 'Ein vorhandener Schlüssel darf nicht erneut im HTML stehen.');
    assert.ok(!page.text.includes(foreign.token) && !page.text.includes(foreign.name), 'Fremde Kontozugänge bleiben unsichtbar.');
    for (const name of ['connection', 'setup', 'keys', 'tools', 'advanced']) assert.ok(page.text.includes('data-integration-pane="' + name + '"'));
    for (const step of ['0', '1', '2']) assert.ok(page.text.includes('data-mcp-step="' + step + '"'));
    assert.match(page.text, /data-tool-list/); assert.match(page.text, /data-mcp-config/);
  } finally { await context.cleanup(); }
});

test('Öffnen und GET-Diagnose verändern weder Zugänge noch Freigaben; bewusst angelegter Schlüssel erscheint nur einmal', async () => {
  const context = await fixture();
  try {
    const ui = await client(context);
    const readSettings = () => fs.readFile(path.join(context.root, 'config/integrationen.json'), 'utf8').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
    const settings = await readSettings();
    const snapshot = () => hash({ keys: context.db.prepare('SELECT * FROM api_tokens ORDER BY id').all(), proposals: context.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='document_proposals'").get() ? context.db.prepare('SELECT * FROM document_proposals ORDER BY id').all() : null });
    const before = snapshot(), beforeCount = context.tokens.list('alice').length;
    assert.equal((await ui.request('/einstellungen')).status, 200);
    assert.equal((await ui.request('/integrationen/diagnose?profile=full')).status, 200);
    assert.equal((await ui.request('/integrationen/werkzeuge?mode=read&limit=12')).status, 200);
    assert.equal(snapshot(), before); assert.equal(await readSettings(), settings);
    const created = await ui.post('/integrationen/schluessel#api', [['name', 'Bewusst angelegter künstlicher GUI-Zugang'], ['days', '30'], ['projectMode', 'selected'], ['projectIds', 'same'], ['scopes', 'projects:read']]);
    assert.equal(created.status, 200);
    const secret = created.text.match(/<textarea\b[^>]*data-created-key\b[^>]*>([\s\S]*?)<\/textarea>/)?.[1];
    assert.ok(secret && /^edoku_[a-f0-9]{24}\.[a-f0-9]{64}$/.test(secret), 'Die ausdrücklich angelegte Testverbindung wird einmal angezeigt.');
    assert.equal(context.tokens.list('alice').length, beforeCount + 1);
    const next = await ui.request('/einstellungen'); assert.ok(!next.text.includes(secret), 'Einmalige Schlüsselanzeige darf nicht durch GET wiederhergestellt werden.');
    assert.equal(context.tokens.list('alice').length, beforeCount + 1);
    const key = context.tokens.list('alice').find(item => item.name === 'Bewusst angelegter künstlicher GUI-Zugang');
    assert.deepEqual(key.scopes, ['projects:read']); assert.deepEqual(key.projectIds, ['same']);
  } finally { await context.cleanup(); }
});

test('Viewer behält lesende Diagnose, aber keine versteckten Schreibdialoge oder direkten Schlüsseländerungen', async () => {
  const context = await fixture();
  try {
    const ui = await client(context, 'viewer'), before = hash(context.db.prepare('SELECT * FROM api_tokens ORDER BY id').all());
    const page = await ui.request('/einstellungen'); assert.equal(page.status, 200); assert.match(page.text, /data-integration-diagnosis/); assert.doesNotMatch(page.text, /data-api-key-form|action="\/einstellungen\/integrationen/);
    assert.equal((await ui.request('/integrationen/diagnose?profile=full')).status, 200);
    assert.equal((await ui.post('/integrationen/schluessel', [['name', 'Nicht erlaubt'], ['days', '30'], ['projectMode', 'all'], ['scopes', 'projects:read']])).status, 403);
    assert.equal((await ui.post('/einstellungen/integrationen', [['apiEnabled', 'on'], ['remoteMcpEnabled', 'on']])).status, 403);
    assert.equal(hash(context.db.prepare('SELECT * FROM api_tokens ORDER BY id').all()), before);
  } finally { await context.cleanup(); }
});
