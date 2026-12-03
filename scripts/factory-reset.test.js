const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path'), os = require('node:os');
const { spawnSync } = require('node:child_process');
const vm = require('node:vm');
const Database = require('better-sqlite3');
const { fixture } = require('./helpers/integrationFixture');
const { createFactoryResetService, CONFIRMATION } = require('../services/factoryResetService');

const confirmed = { confirmation: CONFIRMATION, understood: 'yes' };
async function seed() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-factory-'));
  for (const area of ['data', 'config', 'storage', 'output', 'templates']) {
    await fs.mkdir(path.join(root, area), { recursive: true });
    await fs.writeFile(path.join(root, area, 'old.pdf'), 'private old content');
  }
  const db = require('../services/dbService').initDatabase(path.join(root, 'storage'));
  const user = { id: 'keep', email: 'lead', name: 'Lead', role: 'systemadmin', status: 'active', passwordHash: 'oldhash', passwordSalt: 'oldsalt', currentProjectId: null, createdAt: '2026-01-01', updatedAt: '2026-01-01' };
  require('../services/dbService').createUser(user);
  require('../services/dbService').createUser({ ...user, id: 'remove', email: 'other' });
  require('../services/dbService').createSession('old-session', 'keep', '2099-01-01');
  db.exec("CREATE TABLE private_history(secret TEXT); INSERT INTO private_history VALUES('old history');");
  db.close();
  await fs.writeFile(path.join(root, '.env'), 'protected');
  await fs.mkdir(path.join(root, 'backups'));
  await fs.writeFile(path.join(root, 'backups/external'), 'keep');
  return { root, user, reset: createFactoryResetService(root), cleanup: () => fs.rm(root, { recursive: true, force: true }) };
}
function runReset(root) {
  return spawnSync(process.execPath, ['-e', `require(${JSON.stringify(path.resolve(__dirname, '../services/factoryResetService'))}).createFactoryResetService(${JSON.stringify(root)}).applyPending()`], { encoding: 'utf8' });
}
test('Werkseinstellungen: explizite Bestätigung und aktive Systemadminrolle erforderlich', async () => {
  const f = await seed();
  try {
    for (const input of [{}, { ...confirmed, confirmation: 'alles löschen' }, { ...confirmed, understood: false }]) assert.throws(() => f.reset.request(f.user, input));
    assert.throws(() => f.reset.request({ ...f.user, role: 'user' }, confirmed), { status: 403 });
    assert.throws(() => f.reset.request({ ...f.user, status: 'disabled' }, confirmed), { status: 403 });
    assert.equal(f.reset.pending(), false);
    f.reset.request(f.user, confirmed);
    assert.throws(() => f.reset.request(f.user, confirmed));
    assert.equal(await fs.readFile(path.join(f.root, 'data/old.pdf'), 'utf8'), 'private old content');
    f.reset.cancel(f.user); assert.equal(f.reset.pending(), false);
  } finally { await f.cleanup(); }
});
test('Kaltreset sichert und restauriert alle Laufzeitbereiche; nur eigener Admin bleibt', async () => {
  const f = await seed();
  try {
    f.reset.request(f.user, confirmed);
    const result = runReset(f.root); assert.equal(result.status, 0, result.stderr);
    const db = new Database(path.join(f.root, 'storage/app.db'));
    try {
      assert.deepEqual(db.prepare('SELECT id,password_hash,password_salt,current_project_id FROM users').all(), [{ id: 'keep', password_hash: 'oldhash', password_salt: 'oldsalt', current_project_id: null }]);
      assert.equal(db.prepare('SELECT count(*) n FROM projects').get().n, 0);
      assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n, 0);
      assert.equal(db.prepare("SELECT count(*) n FROM sqlite_master WHERE name='private_history'").get().n, 0);
      assert.equal(db.pragma('integrity_check', { simple: true }), 'ok');
    } finally { db.close(); }
    for (const area of ['data', 'config', 'storage', 'output', 'templates']) await assert.rejects(fs.stat(path.join(f.root, area, 'old.pdf')), { code: 'ENOENT' });
    assert.equal(await fs.readFile(path.join(f.root, '.env'), 'utf8'), 'protected');
    assert.equal(await fs.readFile(path.join(f.root, 'backups/external'), 'utf8'), 'keep');
    assert.deepEqual(JSON.parse(await fs.readFile(path.join(f.root, 'storage/projects.json'))), []);
    assert.deepEqual(JSON.parse(await fs.readFile(path.join(f.root, 'config/geraetelistenVorlagen.json'))), []);
    const receipt = JSON.parse(await fs.readFile(path.join(f.root, 'storage/.factory-reset/last-reset.json')));
    assert.equal(receipt.restoreVerified, true); assert.equal(receipt.backupVerified, true);
    const backup = path.join(f.root, receipt.backupPath);
    assert.equal(await fs.readFile(path.join(backup, 'templates/old.pdf'), 'utf8'), 'private old content');
    const saved = new Database(path.join(backup, 'storage/app.db'), { readonly: true });
    assert.equal(saved.prepare('SELECT count(*) n FROM users').get().n, 2); saved.close();
    assert.equal(f.reset.pending(), false);
    assert.equal(runReset(f.root).status, 0); // Kein erneutes Löschen beim normalen Start.
  } finally { await f.cleanup(); }
});
test('Verknüpfte Laufzeitdateien sperren den Reset vor jeder Löschung', async () => {
  const f = await seed();
  try {
    await fs.symlink(path.join(f.root, '.env'), path.join(f.root, 'data/link'));
    f.reset.request(f.user, confirmed);
    assert.notEqual(runReset(f.root).status, 0);
    assert.equal(await fs.readFile(path.join(f.root, 'data/old.pdf'), 'utf8'), 'private old content');
    assert.equal(await fs.readFile(path.join(f.root, '.env'), 'utf8'), 'protected');
    assert.equal(f.reset.pending(), true);
    f.reset.cancel(f.user);
    await fs.unlink(path.join(f.root, 'data/link'));
    await fs.symlink('/missing-reset-test-target', path.join(f.root, 'data/broken'));
    f.reset.request(f.user, confirmed);
    assert.notEqual(runReset(f.root).status, 0);
  } finally { await f.cleanup(); }
});
test('Interne Vorschauverknüpfungen werden als Links gesichert; öffentliche Ziele bleiben unverändert', async () => {
  const f = await seed();
  try {
    for (const name of ['css', 'img', 'fonts']) {
      await fs.mkdir(path.join(f.root, 'public', name), { recursive: true });
      await fs.writeFile(path.join(f.root, 'public', name, 'protected.txt'), 'public target stays');
    }
    await fs.mkdir(path.join(f.root, 'output/assistant-preview'));
    for (const name of ['css', 'img', 'fonts']) await fs.symlink('../../public/' + name, path.join(f.root, 'output/assistant-preview', name));
    await fs.symlink('../data/missing-internal-file', path.join(f.root, 'templates/missing'));
    f.reset.request(f.user, confirmed);
    const result = runReset(f.root); assert.equal(result.status, 0, result.stderr);
    const receipt = JSON.parse(await fs.readFile(path.join(f.root, 'storage/.factory-reset/last-reset.json')));
    for (const name of ['css', 'img', 'fonts']) {
      assert.equal(await fs.readFile(path.join(f.root, 'public', name, 'protected.txt'), 'utf8'), 'public target stays');
      const saved = path.join(f.root, receipt.backupPath, 'output/assistant-preview', name);
      assert.equal(await fs.readlink(saved), '../../public/' + name);
      assert.equal((await fs.lstat(saved)).isSymbolicLink(), true);
    }
    assert.equal(await fs.readlink(path.join(f.root, receipt.backupPath, 'templates/missing')), '../data/missing-internal-file');
    assert.equal(receipt.restoreVerified, true);
    await assert.rejects(fs.lstat(path.join(f.root, 'output/assistant-preview')), { code: 'ENOENT' });
  } finally { await f.cleanup(); }
});
test('Relative externe Links und verknüpfte Laufzeit-/Kontrollwurzeln bleiben gesperrt', async () => {
  const f = await seed();
  try {
    await fs.symlink('../../../external-factory-test', path.join(f.root, 'data/outside'));
    f.reset.request(f.user, confirmed); assert.notEqual(runReset(f.root).status, 0);
    assert.equal(await fs.readFile(path.join(f.root, 'data/old.pdf'), 'utf8'), 'private old content');
    f.reset.cancel(f.user); await fs.unlink(path.join(f.root, 'data/outside'));
    await fs.rename(path.join(f.root, 'output'), path.join(f.root, 'held-output'));
    await fs.symlink('held-output', path.join(f.root, 'output'));
    assert.throws(() => f.reset.request(f.user, confirmed));
  } finally { await f.cleanup(); }
});
test('Fehlerhafte Datenbank verhindert Löschen', async () => {
  const f = await seed();
  try {
    f.reset.request(f.user, confirmed);
    await fs.writeFile(path.join(f.root, 'storage/app.db'), 'invalid sqlite');
    assert.notEqual(runReset(f.root).status, 0);
    assert.equal(await fs.readFile(path.join(f.root, 'output/old.pdf'), 'utf8'), 'private old content');
  } finally { await f.cleanup(); }
});
test('Fehlender Systemadmin und zu wenig freier Speicher verhindern Löschung', async () => {
  const f = await seed();
  try {
    f.reset.request(f.user, confirmed);
    const script = `const fs=require('node:fs');fs.statfsSync=()=>({bavail:0,bsize:1});require(${JSON.stringify(path.resolve(__dirname, '../services/factoryResetService'))}).createFactoryResetService(${JSON.stringify(f.root)}).applyPending()`;
    assert.notEqual(spawnSync(process.execPath, ['-e', script], { encoding: 'utf8' }).status, 0);
    assert.equal(await fs.readFile(path.join(f.root, 'data/old.pdf'), 'utf8'), 'private old content');
    const db = new Database(path.join(f.root, 'storage/app.db'));
    db.prepare("UPDATE users SET role='user' WHERE id='keep'").run(); db.close();
    assert.notEqual(runReset(f.root).status, 0);
    assert.equal(f.reset.abortUnstarted(), true);
    const failure = JSON.parse(await fs.readFile(path.join(f.root, 'storage/.factory-reset/last-failure.json')));
    assert.equal(f.reset.status(failure.id), 'failed');
    assert.equal(f.reset.pending(), false);
    assert.equal(f.reset.lastFailure(), true);
  } finally { await f.cleanup(); }
});
test('Prüffehler beim automatischen Neustart lässt die alte Installation wieder erreichbar', async () => {
  const f = await fixture({ supervised: true, setup: async ({ root }) => {
    await fs.symlink('/missing-reset-test-target', path.join(root, 'data/unsupported-link'));
  } });
  try {
    const browser = new Browser(f.base); await browser.login('alice', f.password);
    const before = f.db.prepare('SELECT count(*) n FROM projects').get().n;
    await browser.request('/einstellungen/werkseinstellungen', { ...confirmed, password: f.password });
    for (let attempt = 0; attempt < 150; attempt++) {
      try { if (await fs.stat(path.join(f.root, 'storage/.factory-reset/last-failure.json')) && (await fetch(f.base + '/ready')).ok) break; } catch {}
      assert.ok(attempt < 149, 'Alte Installation nicht wieder erreichbar');
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    assert.equal((await f.request('/projects')).status, 200);
    assert.equal(f.db.prepare('SELECT count(*) n FROM projects').get().n, before);
    assert.match((await browser.request('/einstellungen/werkseinstellungen')).text, /Es wurden keine Daten gelöscht/);
  } finally { await f.cleanup(); }
});
test('Statusseite meldet ausschließlich den tatsächlichen Erfolg und erkennt Prüf-Abbrüche', async () => {
  const script = await fs.readFile(path.resolve(__dirname, '../public/js/factory-reset.js'), 'utf8');
  for (const state of ['pending', 'failed', 'complete']) {
    const element = { dataset: { resetId: 'test-id' } }, timers = [], redirects = [];
    vm.runInNewContext(script, { document: { querySelector: () => element }, AbortSignal: { timeout() {} }, encodeURIComponent,
      fetch: async () => ({ ok: true, json: async () => ({ state }) }),
      window: { setTimeout: fn => timers.push(fn), location: { replace: url => redirects.push(url) } } });
    await timers.shift()();
    assert.equal(redirects.length, state === 'complete' ? 1 : 0);
    if (state === 'failed') assert.match(element.textContent, /keine Daten gelöscht/);
    if (state === 'pending') assert.equal(timers.length, 1);
  }
});
test('Unterbrochene Löschung wird wiederaufgenommen; veränderte Sicherung sperrt Fortsetzung', async () => {
  const f = await seed();
  try {
    f.reset.request(f.user, confirmed); assert.equal(runReset(f.root).status, 0);
    const control = path.join(f.root, 'storage/.factory-reset');
    const state = JSON.parse(await fs.readFile(path.join(control, 'last-reset.json')));
    const marker = path.join(control, 'pending.json');
    await fs.writeFile(path.join(f.root, 'output/partial'), 'partial interrupted output');
    await fs.writeFile(marker, JSON.stringify({ ...state, phase: 'clearing' }));
    assert.equal(runReset(f.root).status, 0);
    await assert.rejects(fs.stat(path.join(f.root, 'output/partial')), { code: 'ENOENT' });
    await fs.writeFile(path.join(f.root, state.backupPath, 'data/old.pdf'), 'tampered');
    await fs.writeFile(path.join(f.root, 'output/keep'), 'do not delete');
    await fs.writeFile(marker, JSON.stringify({ ...state, phase: 'clearing' }));
    assert.notEqual(runReset(f.root).status, 0);
    assert.equal(await fs.readFile(path.join(f.root, 'output/keep'), 'utf8'), 'do not delete');
    assert.throws(() => f.reset.cancel(f.user));
  } finally { await f.cleanup(); }
});
test('Weitere Resets behalten nur die neueste eigene Reset-Sicherung', async () => {
  const f = await seed();
  try {
    for (let i = 0; i < 2; i++) { f.reset.request(f.user, confirmed); assert.equal(runReset(f.root).status, 0); }
    const entries = await fs.readdir(path.join(f.root, 'storage/.factory-reset'));
    assert.equal(entries.filter(name => /^[a-f0-9-]{36}$/.test(name)).length, 1);
    assert.equal(await fs.readFile(path.join(f.root, 'backups/external'), 'utf8'), 'keep');
  } finally { await f.cleanup(); }
});
test('Starter startet nur nach Reset-Exitcode erneut und reicht normale Fehler durch', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-reset-starter-'));
  try {
    await fs.mkdir(path.join(root, 'scripts'));
    await fs.copyFile(path.resolve(__dirname, 'start.js'), path.join(root, 'scripts/start.js'));
    await fs.writeFile(path.join(root, 'server.js'), "const fs=require('node:fs');if(!fs.existsSync('restarted')){fs.writeFileSync('restarted','yes');process.exit(75)}process.exit(7)");
    const result = spawnSync(process.execPath, ['scripts/start.js'], { cwd: root, timeout: 5000 });
    assert.equal(result.status, 7); assert.equal(await fs.readFile(path.join(root, 'restarted'), 'utf8'), 'yes');
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
class Browser {
  constructor(base) { this.base = base; this.cookies = new Map(); this.csrf = ''; }
  async request(route, fields, csrf = true) {
    const response = await fetch(this.base + route, { method: fields ? 'POST' : 'GET', redirect: 'manual', headers: {
      Cookie: [...this.cookies].map(([key, value]) => `${key}=${value}`).join('; '), Accept: fields ? 'application/json' : 'text/html',
      ...(fields ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
      body: fields ? new URLSearchParams({ ...(csrf ? { _csrf: this.csrf } : {}), ...fields }) : undefined });
    for (const raw of response.headers.getSetCookie()) { const pair = raw.split(';')[0], index = pair.indexOf('='); this.cookies.set(pair.slice(0, index), pair.slice(index + 1)); }
    const text = await response.text();
    const token = text.match(/name="csrf-token" content="([a-f0-9]+)"/); if (token) this.csrf = token[1];
    return { status: response.status, text, location: response.headers.get('location') };
  }
  async login(user, password) { await this.request('/login'); assert.equal((await this.request('/login', { email: user, password })).location, '/dashboard'); await this.request('/einstellungen/werkseinstellungen'); }
}
test('GUI: Passwort, Rolle und CSRF schützen Reset; Neustart entzieht alte Tokens und erhält Anmeldung', async () => {
  const f = await fixture({ supervised: true });
  try {
    const admin = new Browser(f.base), viewer = new Browser(f.base), guest = new Browser(f.base);
    await admin.login('alice', f.password); await viewer.login('viewer', f.password);
    assert.equal((await guest.request('/einstellungen/werkseinstellungen')).status, 302);
    assert.equal((await viewer.request('/einstellungen/werkseinstellungen')).status, 403);
    const before = f.db.prepare('SELECT count(*) n FROM projects').get().n;
    const page = await admin.request('/einstellungen/werkseinstellungen');
    assert.match(page.text, /ALLES LÖSCHEN/); assert.doesNotMatch(page.text, /name="password" value=/);
    assert.equal((await admin.request('/einstellungen/werkseinstellungen', { ...confirmed, password: f.password }, false)).status, 403);
    assert.equal((await admin.request('/einstellungen/werkseinstellungen', { ...confirmed, password: 'wrong' })).status, 403);
    assert.equal((await admin.request('/einstellungen/werkseinstellungen', { password: f.password })).status, 409);
    assert.equal(f.db.prepare('SELECT count(*) n FROM projects').get().n, before);
    // Fixture-Vater schließt seinen Prüfzugriff vor dem automatischen Kaltstart.
    f.db.close();
    const response = await admin.request('/einstellungen/werkseinstellungen', { ...confirmed, password: f.password });
    assert.equal(response.status, 200); assert.match(response.text, /edoku wird zurückgesetzt/);
    for (let attempt = 0; attempt < 150; attempt++) {
      try {
        if ((await fetch(f.base + '/ready')).ok && !(await fs.stat(path.join(f.root, 'storage/.factory-reset/pending.json')).catch(() => null))) break;
      } catch { /* Der Starter führt den Reset mit getrennten künstlichen Daten aus. */ }
      assert.ok(attempt < 149, 'Automatischer Neustart nicht abgeschlossen');
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    assert.equal((await f.request('/projects')).status, 401);
    assert.equal((await admin.request('/einstellungen')).status, 302);
    const fresh = new Browser(f.base); await fresh.login('alice', f.password);
    const db = new Database(path.join(f.root, 'storage/app.db'));
    try {
      assert.equal(db.prepare('SELECT count(*) n FROM users').get().n, 1);
      assert.equal(db.prepare('SELECT count(*) n FROM projects').get().n, 0); // Anmeldung erzeugt kein Projekt.
      const rows = db.prepare("SELECT payload FROM project_documents WHERE name='geraetelisten.json'").all();
      assert.ok(rows.every(row => JSON.parse(row.payload).every(list => !list.positionen?.length)));
    } finally { db.close(); }
  } finally { await f.cleanup(); }
});
