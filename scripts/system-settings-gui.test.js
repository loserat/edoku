const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), crypto = require('node:crypto'), ejs = require('ejs');
const { fixture } = require('./helpers/integrationFixture');
const { createSystemPolicyService } = require('../services/systemPolicyService');
const hash = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
async function client(context, user = 'alice', password = context.password) {
  const cookies = new Map(); let csrf = '';
  async function request(route, options = {}) {
    const response = await fetch(context.base + route, { redirect: 'manual', ...options, headers: { Cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; '), ...(options.headers || {}) } });
    for (const raw of response.headers.getSetCookie()) { const pair = raw.split(';')[0], index = pair.indexOf('='); cookies.set(pair.slice(0, index), pair.slice(index + 1)); }
    const text = await response.text(); csrf = text.match(/name="csrf-token" content="([a-f0-9]+)"/)?.[1] || csrf;
    return { status: response.status, text, headers: response.headers };
  }
  const post = (route, fields = {}, security = true) => request(route, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: new URLSearchParams({ ...(security ? { _csrf: csrf } : {}), ...fields }) });
  await request('/login'); assert.equal((await post('/login', { email: user, password })).status, 302);
  return { request, post, cookies };
}
function snapshot(db) {
  return hash(Object.fromEntries(['users', 'projects', 'project_documents', 'api_tokens', 'sessions'].map(table => [table, db.prepare('SELECT * FROM ' + table + ' ORDER BY 1').all()])));
}
async function setup({ db }) {
  db.prepare("UPDATE users SET role='user' WHERE id='bob'").run();
  db.prepare("UPDATE users SET password_hash=?,password_salt=? WHERE id='bob'").run(crypto.scryptSync('kept-old-12x', 'synthetic-old-salt', 64).toString('hex'), 'synthetic-old-salt');
}
const chosen = revision => ({ _policyRevision: revision, strongPasswords: 'on', minPasswordLength: '18', sessionHours: '8', intervalHours: '24' });

test('Systemrichtlinien sind ein getrenntes bewusstes POST-Formular ohne Auto-Save oder verschachtelte Formulare', async () => {
  const file = path.join(__dirname, '../views/partials/systemControls.ejs');
  const html = ejs.render(await fs.readFile(file, 'utf8'), { isSystemAdmin: true, policyRevision: 'synthetic-revision', runtimePolicy: { security: { strongPasswords: false, minPasswordLength: 15, sessionHours: 336 }, updates: { autoCheck: false, intervalHours: 24 } }, updateState: { status: 'unchecked', checkedAt: null } }, { filename: file, includer: () => ({ template: '' }) });
  assert.equal((html.match(/<form\b/g) || []).length, 1); assert.match(html, /action="\/einstellungen\/system-policy" method="post"/); assert.doesNotMatch(html, /data-autosave/); assert.match(html, /Vorgaben speichern/);
  for (const name of ['_policyRevision','strongPasswords','minPasswordLength','sessionHours','autoCheck','intervalHours']) assert.match(html, new RegExp('name="' + name + '"'));
  const user = ejs.render(await fs.readFile(file, 'utf8'), { isSystemAdmin: false }, { filename: file }); assert.doesNotMatch(user, /form|strongPasswords/);
});

test('Rendern ist lesend; bewusste Vorgaben erhalten Konten, alte Sitzungen, Schlüssel und Projektbestand', async () => {
  const f = await fixture({ setup });
  try {
    const ui = await client(f), before = snapshot(f.db), file = path.join(f.root, 'config/systemPolicy.json');
    const page = await ui.request('/einstellungen'); assert.equal(page.status, 200); assert.equal(page.headers.get('cache-control'), 'no-store');
    const advanced=page.text.match(/<details class="system-advanced-settings">[\s\S]*?<\/details>/)?.[0];assert.ok(advanced);assert.match(advanced,/href="\/einstellungen\/werkseinstellungen"/);assert.doesNotMatch(advanced,/<details[^>]*\bopen\b/);assert.doesNotMatch(page.text.match(/<form id="system-defaults"[\s\S]*?<\/form>/)[0],/werkseinstellungen/);
    assert.equal(snapshot(f.db), before); assert.equal((await ui.request('/export')).status, 200); assert.equal(await fs.stat(file).then(() => true, error => { if (error.code === 'ENOENT') return false; throw error; }), false);
    let depth = 0; for (const token of page.text.match(/<\/?form\b[^>]*>/g) || []) { if (token.startsWith('</')) depth--; else { assert.equal(depth, 0, 'Formulare dürfen nicht ineinander liegen'); depth++; } } assert.equal(depth, 0);
    const revision = page.text.match(/name="_policyRevision" value="([a-f0-9]+)"/)[1], policy = createSystemPolicyService(f.root); assert.deepEqual((await policy.read()).updates, { autoCheck: false, intervalHours: 24 });
    const badCsrf = await ui.post('/einstellungen/system-policy', chosen(revision), false); assert.equal(badCsrf.status, 403); assert.equal(snapshot(f.db), before);
    const saved = await ui.post('/einstellungen/system-policy', chosen(revision)); assert.equal(saved.status, 200); assert.equal(snapshot(f.db), before); assert.deepEqual((await policy.read()).security, { strongPasswords: true, minPasswordLength: 18, sessionHours: 8 }); assert.equal((await policy.read()).updates.autoCheck, false);
    const stored = await fs.readFile(file, 'utf8'), stale = await ui.post('/einstellungen/system-policy', { ...chosen(revision), minPasswordLength: '20' }); assert.equal(stale.status, 409); assert.equal(await fs.readFile(file, 'utf8'), stored);
    const weak = await ui.post('/einstellungen/benutzer', { email: 'synthetic-weak', name: 'Synthetic weak', password: 'short-but-12x', role: 'user' }); assert.equal(weak.status, 400); assert.equal(f.db.prepare("SELECT count(*) n FROM users WHERE email='synthetic-weak'").get().n, 0);
    const old = await client(f, 'bob', 'kept-old-12x'); assert.equal((await old.request('/dashboard')).status, 200);
    const token = old.cookies.get('dm_session'), session = f.db.prepare('SELECT * FROM sessions WHERE token=?').get(token); assert.ok(session); assert.ok(Math.abs((Date.parse(session.expires_at)-Date.parse(session.created_at))/3600000-8) < .001);
    for (const role of ['bob','viewer']) { const other = role === 'bob' ? old : await client(f, role); assert.doesNotMatch((await other.request('/einstellungen')).text, /data-system-policy-form/); const state = await fs.readFile(file,'utf8'); assert.equal((await other.post('/einstellungen/system-policy', chosen(revision))).status, 403); assert.equal(await fs.readFile(file,'utf8'), state); }
  } finally { await f.cleanup(); }
});
