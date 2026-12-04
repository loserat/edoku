const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createSystemUpdateService } = require('../services/systemUpdateService');
const URL = 'https://api.github.com/repos/loserat/edoku/releases/latest';
const stable = (version = '0.5.4') => ({ tag_name: 'v' + version, name: 'edoku ' + version, html_url: 'https://github.com/loserat/edoku/releases/tag/v' + version, published_at: '2026-12-03T12:00:00Z', draft: false, prerelease: false });
const response = body => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
const turn = () => new Promise(resolve => setImmediate(resolve));
function fakeClock() {
  let value = Date.parse('2026-12-03T13:00:00Z'), sequence = 0;
  const tasks = new Map();
  return { now: () => value, tasks,
    setTimeoutFn(callback, delay) { const handle = { id: ++sequence, unref() { this.unrefed = true; } }; tasks.set(handle, { callback, due: value + delay, delay }); return handle; },
    clearTimeoutFn(handle) { tasks.delete(handle); },
    advance(ms) { value += ms; const due = [...tasks].filter(([, task]) => task.due <= value); for (const [handle, task] of due) { tasks.delete(handle); task.callback(); } },
    set(ms) { value = ms; }
  };
}
async function fixture(t, options = {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-update-test-'));
  const clock = fakeClock(), config = { updates: { autoCheck: false, intervalHours: 24 } }, calls = [], services = [];
  let fetchImpl = async () => response(stable()), fetchReady;
  const fetchStarted=new Promise(resolve=>{fetchReady=resolve;});
  const create = overrides => {
    const service = createSystemUpdateService(root, { appVersion: '0.5.3', readPolicy: async () => config, ...clock,
      fetchImpl: async (...args) => { calls.push(args); fetchReady(); return fetchImpl(...args); }, ...options, ...overrides });
    services.push(service); return service;
  };
  t.after(async () => { for (const service of services) await service.stop(); await fs.rm(root, { recursive: true, force: true }); });
  return { root, clock, config, calls, create, fetchStarted, setFetch: value => { fetchImpl = value; }, file: path.join(root, 'storage/system/update-status.json') };
}

test('Standardmäßig erzeugen Statuslesen und Start weder Dateien noch Netzwerkverkehr', async t => {
  const f = await fixture(t), service = f.create();
  assert.deepEqual(await fs.readdir(f.root), []);
  for (const value of [await service.readStatus(), await service.start(), await service.reschedule()]) {
    assert.equal(value.ok, null); assert.equal(value.status, 'unchecked'); assert.equal(value.autoCheck, false); assert.equal(value.nextCheckAt, null); assert.equal(value.checkedAt, null);
  }
  assert.equal(f.calls.length, 0); assert.equal(f.clock.tasks.size, 0); assert.deepEqual(await fs.readdir(f.root), []);
});

test('Explizite Prüfung liest nur feste Release-Metadaten und persistiert einen kleinen nachvollziehbaren Status', async t => {
  const f = await fixture(t), service = f.create(), result = await service.check();
  assert.equal(result.ok, true); assert.equal(result.status, 'available'); assert.equal(result.currentVersion, '0.5.3'); assert.equal(result.latestVersion, '0.5.4'); assert.equal(result.hasUpdate, true); assert.equal(result.checking, false);
  assert.equal(result.checkedAt, '2026-12-03T13:00:00.000Z'); assert.equal(result.lastSuccessAt, result.checkedAt);
  assert.equal(f.calls.length, 1); const [url, options] = f.calls[0]; assert.equal(url, URL); assert.equal(options.method, 'GET'); assert.equal(options.redirect, 'error'); assert.equal(options.headers['User-Agent'], 'edoku/0.5.3'); assert.ok(options.signal instanceof AbortSignal);
  const content = await fs.readFile(f.file, 'utf8'); assert.ok(content.length < 2048); assert.equal(JSON.parse(content).lastSuccess.latestVersion, '0.5.4');
  assert.deepEqual((await fs.readdir(path.dirname(f.file))).sort(), ['update-status.json']); assert.equal(f.clock.tasks.size, 0);
});

test('Stable-Vergleich berücksichtigt installierte Beta, ältere Releases und Mehrstellenwerte', async t => {
  for (const [current, latest, expected] of [['0.5.4-beta.2','0.5.4',true],['0.5.4','0.5.4',false],['0.5.5-beta.1','0.5.4',false],['0.5.3','0.5.10',true],['1.0.0','0.99.99',false],['0.5.4+local','0.5.4',false]]) {
    await t.test(current + ' → ' + latest, async sub => { const f = await fixture(sub, { appVersion: current }); f.setFetch(async () => response(stable(latest))); assert.equal((await f.create().check()).hasUpdate, expected); });
  }
});

test('Gleichzeitige Prüfungen teilen einen Versuch; Mehrfachklick und Neustart respektieren mindestens60s Cache', async t => {
  const f = await fixture(t); let resolve;
  f.setFetch(() => new Promise(done => { resolve = done; }));
  const service = f.create(), first = service.check(), second = service.check(); assert.strictEqual(first, second);
  await f.fetchStarted; assert.equal(f.calls.length, 1); assert.equal((await service.readStatus()).checking, true);
  resolve(response(stable())); await first; await service.check(); await f.create().check(); assert.equal(f.calls.length, 1);
  f.clock.advance(59999); await service.check(); assert.equal(f.calls.length, 1);
  f.setFetch(async () => response(stable())); f.clock.advance(1); await service.check(); assert.equal(f.calls.length, 2);
});

test('Fehler ist kein Aktuell-Status; letzte erfolgreiche Information bleibt über Neustart erhalten', async t => {
  const f = await fixture(t), service = f.create(); const before = await service.check();
  f.clock.advance(60000); f.setFetch(async () => { throw new Error('synthetic-secret-must-not-leak'); });
  const result = await service.check(); assert.equal(result.ok, false); assert.equal(result.status, 'error'); assert.equal(result.latestVersion, '0.5.4'); assert.equal(result.lastSuccessAt, before.checkedAt); assert.notEqual(result.checkedAt, before.checkedAt); assert.equal(result.hasUpdate, true); assert.doesNotMatch(result.message, /synthetic-secret/);
  const restarted = await f.create().readStatus(); assert.equal(restarted.status, 'error'); assert.equal(restarted.latestVersion, '0.5.4'); await service.check(); assert.equal(f.calls.length, 2);
});

test('404 bleibt kompatibel als noch nicht veröffentlichte Release erkennbar', async t => {
  const f = await fixture(t); f.setFetch(async () => new Response('', { status: 404 }));
  const value = await f.create().check(); assert.equal(value.ok, true); assert.equal(value.latestVersion, ''); assert.equal(value.hasUpdate, false); assert.match(value.message, /Noch kein GitHub Release/); assert.equal(value.releaseUrl, 'https://github.com/loserat/edoku/releases');
});

test('Umleitungen, fremde Release-URLs, Vorschauen und ungültige Antworten werden sicher abgewiesen', async t => {
  const cases = [
    ['HTTP', () => new Response('', { status: 503 })],
    ['externe URL', () => response({ ...stable(), html_url: 'https://example.test/release' })],
    ['fremdes Repository', () => response({ ...stable(), html_url: 'https://github.com/other/edoku/releases/tag/v0.5.4' })],
    ['falsches Tagziel', () => response({ ...stable(), html_url: 'https://github.com/loserat/edoku/releases/tag/v0.5.5' })],
    ['prerelease', () => response({ ...stable(), prerelease: true })],
    ['draft', () => response({ ...stable(), draft: true })],
    ['Beta-Tag', () => response({ ...stable(), tag_name: 'v0.5.4-beta.1' })],
    ['ungültige Zeit', () => response({ ...stable(), published_at: 'yesterday' })],
    ['HTML', () => new Response('<html>synthetic</html>')],
    ['unbemerkte Umleitung', () => { const value = response(stable()); Object.defineProperty(value, 'redirected', { value: true }); return value; }],
    ['Längenangabe', () => new Response('{}', { headers: { 'content-length': '999999999' } })],
    ['gestreamte Größe', () => new Response(new Uint8Array(256 * 1024 + 1))]
  ];
  for (const [name, get] of cases) await t.test(name, async sub => { const f = await fixture(sub); f.setFetch(async () => get()); const result = await f.create().check(); assert.equal(result.ok, false); assert.equal(result.status, 'error'); assert.equal(result.latestVersion, ''); assert.equal(result.hasUpdate, false); assert.equal(f.calls.length, 1); assert.equal((await fs.readdir(path.dirname(f.file))).length, 1); });
});

test('Opt-in-Zeitplan prüft beim Fälligwerden einmal und wiederholt Fehler erst nach dem Intervall', async t => {
  const f = await fixture(t); f.config.updates = { autoCheck: true, intervalHours: 6 }; f.setFetch(async () => new Response('', { status: 503 }));
  const service = f.create(); await service.start(); assert.equal(f.calls.length, 0); assert.equal(f.clock.tasks.size, 1); assert.ok([...f.clock.tasks.keys()].every(timer => timer.unrefed));
  f.clock.advance(0); await service.check(); assert.equal(f.calls.length, 1); assert.equal(f.clock.tasks.size, 1); assert.equal([...f.clock.tasks.values()][0].delay, 6 * 3600000);
  f.clock.advance(6 * 3600000 - 1); assert.equal(f.calls.length, 1); f.clock.advance(1); await service.check(); assert.equal(f.calls.length, 2);
  f.config.updates.autoCheck = false; await service.reschedule(); assert.equal(f.clock.tasks.size, 0); f.clock.advance(168 * 3600000); assert.equal(f.calls.length, 2);
});

test('Intervalländerung wird neu geplant; zukünftige Zeitstempel verursachen keinen Timerüberlauf', async t => {
  const f = await fixture(t), service = f.create(); await service.check(); f.config.updates.autoCheck = true; await service.start();
  assert.equal([...f.clock.tasks.values()][0].delay, 24 * 3600000); f.config.updates.intervalHours = 168; await service.reschedule(); assert.equal([...f.clock.tasks.values()][0].delay, 168 * 3600000);
  f.clock.set(f.clock.now() - 365 * 86400000); await service.reschedule(); assert.equal([...f.clock.tasks.values()][0].delay, 168 * 3600000); assert.ok([...f.clock.tasks.values()][0].delay < 2 ** 31);
});

test('Timeout begrenzt auch unkooperatives Fetch und hält Fehler von Aktuell getrennt', async t => {
  const f = await fixture(t); let signal; f.setFetch(async (_url, options) => { signal = options.signal; return new Promise(() => {}); });
  const service = f.create(), pending = service.check(); await f.fetchStarted; assert.ok(signal); f.clock.advance(6000);
  const value = await pending; assert.equal(value.ok, false); assert.match(value.message, /Zeitüberschreitung/); assert.equal(signal.aborted, true); assert.equal(f.clock.tasks.size, 0);
});

test('Stop bricht laufende Prüfung ab und verhindert spätes Schreiben nach Shutdown oder Reset', async t => {
  const f = await fixture(t); let complete, signal;
  f.setFetch((_url, options) => { signal = options.signal; return new Promise(resolve => { complete = resolve; }); });
  const service = f.create(), pending = service.check(); await f.fetchStarted;
  await service.stop(); const result = await pending; assert.equal(signal.aborted, true); assert.equal(result.ok, false); assert.match(result.message, /beendet/); assert.deepEqual(await fs.readdir(f.root), []); assert.equal(f.clock.tasks.size, 0);
  complete(response(stable())); await turn(); await turn(); assert.deepEqual(await fs.readdir(f.root), []); await service.check(); assert.equal(f.calls.length, 1); assert.deepEqual(await fs.readdir(f.root), []);
});

test('Stop wartet auch vor Fetch auf gesperrte Policy und lässt danach keine Prüfung anlaufen', async t => {
  const f = await fixture(t); let complete; const service = f.create({ readPolicy: () => new Promise(resolve => { complete = resolve; }) });
  const pending = service.check(); await turn(); const stopped = service.stop(); complete({ updates: { autoCheck: false, intervalHours: 24 } }); await Promise.all([pending, stopped]); assert.equal(f.calls.length, 0); assert.deepEqual(await fs.readdir(f.root), []);
});

test('Statusdateien sind gegen Symlinks und beschädigte Inhalte geschützt, Lesen repariert nichts', async t => {
  const f = await fixture(t); await fs.mkdir(path.dirname(f.file), { recursive: true }); const sentinel = path.join(f.root, 'sentinel.json'); await fs.writeFile(sentinel, 'synthetic keep'); await fs.symlink(sentinel, f.file);
  const service = f.create(); assert.equal((await service.readStatus()).status, 'error'); assert.equal((await service.check()).ok, false); assert.equal(f.calls.length, 0); assert.equal(await fs.readFile(sentinel, 'utf8'), 'synthetic keep');
  await fs.unlink(f.file); await fs.writeFile(f.file, '{broken'); assert.equal((await service.readStatus()).ok, false); await service.check(); assert.equal(await fs.readFile(f.file, 'utf8'), '{broken'); assert.equal(f.calls.length, 0);
});

test('Überholte asynchrone Planung kann eine ausgeschaltete neue Policy nicht wieder aktivieren', async t => {
  const f = await fixture(t); let resolve, first = true;
  const service = f.create({ readPolicy: async () => { if (first) { first = false; return new Promise(done => { resolve = done; }); } return { updates: { autoCheck: false, intervalHours: 24 } }; } });
  const old = service.start(); await turn(); await service.reschedule(); resolve({ updates: { autoCheck: true, intervalHours: 24 } }); await old; assert.equal(f.clock.tasks.size, 0); assert.equal(f.calls.length, 0); assert.deepEqual(await fs.readdir(f.root), []);
});

test('Stop während atomarem Speichern verwirft die temporäre Datei vor Veröffentlichung', async t => {
  const f = await fixture(t), original = fs.open; let entered, resume;
  const waiting = new Promise(resolve => { entered = resolve; }), gate = new Promise(resolve => { resume = resolve; });
  fs.open = async (...args) => {
    const handle = await original(...args);
    if (!String(args[0]).includes('.update-status.')) return handle;
    return { async writeFile(...input) { entered(); await gate; return handle.writeFile(...input); }, sync: handle.sync.bind(handle), close: handle.close.bind(handle) };
  };
  t.after(() => { fs.open = original; });
  const service = f.create(), pending = service.check(); await waiting; const stopped = service.stop(); resume(); await Promise.all([pending, stopped]);
  assert.equal(await fs.stat(f.file).then(() => true, error => { if (error.code === 'ENOENT') return false; throw error; }), false);
  assert.deepEqual(await fs.readdir(path.dirname(f.file)), []);
  fs.open = original;
});

test('Body-Timeout bricht auch einen stockenden Antwortstream ab', async t => {
  const f = await fixture(t); let cancelled = false, bodyReady;
  const bodyStarted=new Promise(resolve=>{bodyReady=resolve;});
  f.setFetch(async () => new Response(new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode('{')); }, pull() { bodyReady(); }, cancel() { cancelled = true; } })));
  const service = f.create(), pending = service.check(); await bodyStarted; f.clock.advance(6000);
  const result = await pending; assert.equal(result.ok, false); assert.match(result.message, /Zeitüberschreitung/); assert.equal(cancelled, true); assert.equal(f.clock.tasks.size, 0);
});
