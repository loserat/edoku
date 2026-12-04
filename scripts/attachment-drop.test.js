const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), vm = require('node:vm');
const { selectionError } = require('../public/js/attachment-drop');
const pdf = { name: 'Künstliches Protokoll.pdf', type: 'application/pdf', size: 1024 };
const image = { name: 'Künstliches Bild.png', type: 'image/png', size: 2048 };

test('Dateiauswahl entspricht PDF-/Bildkategorien und bestehendem gemeinsamen Uploadlimit', () => {
  assert.equal(selectionError([pdf, image], 'image/png,image/jpeg,image/webp,application/pdf'), '');
  assert.match(selectionError([image], 'application/pdf'), /ausschließlich PDF/);
  assert.match(selectionError([pdf], 'image/png,image/jpeg,image/webp'), /Bilder/);
  assert.match(selectionError([], 'application/pdf'), /Ordner/);
  assert.match(selectionError([{ ...pdf, size: 0 }], 'application/pdf'), /Leere Dateien/);
  assert.match(selectionError([{ ...pdf, size: 8 * 1024 ** 2 }, { ...pdf, size: 8 * 1024 ** 2 }], 'application/pdf'), /zusammen unter 15 MB/);
  assert.match(selectionError([{ ...pdf, type: 'text/html' }], 'application/pdf'), /ausschließlich PDF/);
});

async function browserFixture() {
  const events = new Map(), zoneEvents = new Map(), inputEvents = new Map();
  const classes = new Set();
  const zone = { classList: { add: name => classes.add(name), remove: name => classes.delete(name), toggle: (name, value) => value ? classes.add(name) : classes.delete(name) }, contains: element => element === zone, addEventListener: (name, fn) => zoneEvents.set(name, fn) };
  const status = {}, error = {}, summary = {};
  const input = { files: [], disabled: false, accept: 'image/png,image/jpeg,image/webp,application/pdf', addEventListener: (name, fn) => inputEvents.set(name, fn), dispatchEvent: event => inputEvents.get(event.type)?.(event) };
  Object.defineProperty(input, 'value', { set: () => { input.files = []; } });
  const form = { querySelector: selector => ({ '[data-attachment-drop-zone]': zone, 'input[type="file"][name="anhang"]': input, '[data-attachment-drop-status]': status, '[data-attachment-drop-error]': error, '[data-attachment-upload-selection]': summary })[selector], submit: () => { throw Error('A drop must not upload'); }, requestSubmit: () => { throw Error('A drop must not upload'); } };
  const document = { querySelector: () => form, addEventListener: (name, fn) => events.set(name, fn) };
  vm.runInNewContext(await fs.readFile(path.join(__dirname, '../public/js/attachment-drop.js'), 'utf8'), { document, Event: class { constructor(type) { this.type = type; } } });
  events.get('DOMContentLoaded')();
  const drop = (files, items = []) => { let prevented = false; const event = { target: zone, dataTransfer: { types: ['Files'], files, items }, preventDefault: () => { prevented = true; } }; zoneEvents.get('drop')(event); return prevented; };
  return { input, status, error, summary, drop, events, zoneEvents, zone, classes };
}

test('Ablegen wählt mehrere Dateien ohne Upload; unzulässiger Nachfolger erhält die vorherige Auswahl', async () => {
  const browser = await browserFixture();
  assert.equal(browser.drop([pdf, image]), true); assert.equal(browser.input.files.length, 2);
  assert.match(browser.summary.textContent, /Künstliches Protokoll/); assert.match(browser.status.textContent, /2 Dateien/); assert.equal(browser.error.hidden, true);
  browser.drop([{ ...pdf, type: 'text/html' }]); assert.equal(browser.input.files.length, 2); assert.equal(browser.error.hidden, false); assert.match(browser.error.textContent, /bisherige Auswahl bleibt/);
  browser.drop([pdf], [{ webkitGetAsEntry: () => ({ isDirectory: true }) }]); assert.match(browser.error.textContent, /Ordner/); assert.equal(browser.input.files.length, 2);
  browser.zoneEvents.get('dragenter')({ dataTransfer: { types: ['Files'] }, preventDefault() {} }); assert.ok(browser.classes.has('is-dragging'));
  browser.zoneEvents.get('dragleave')({}); assert.equal(browser.classes.has('is-dragging'), false);
});

test('Gesperrtes Eingabefeld und versehentliches Ablegen außerhalb verändern keine Dateiauswahl', async () => {
  const browser = await browserFixture(); browser.input.disabled = true; browser.drop([pdf]); assert.equal(browser.input.files.length, 0);
  let blocked = false; browser.events.get('drop')({ target: {}, dataTransfer: { types: ['Files'] }, preventDefault: () => { blocked = true; } }); assert.ok(blocked);
  blocked = false; browser.events.get('drop')({ target: {}, dataTransfer: { types: ['text/plain'] }, preventDefault: () => { blocked = true; } }); assert.equal(blocked, false);
});

test('Bestehender Uploadweg erhält Kategorie, Mehrfachauswahl, CSRF und Projektversionsschutz', async () => {
  const { fixture } = require('./helpers/integrationFixture');
  const { PDFDocument } = require('pdf-lib');
  const context = await fixture();
  const cookies = new Map(); let csrf = '', revision = '';
  async function request(route, options = {}) {
    const response = await fetch(context.base + route, { redirect: 'manual', ...options, headers: { Cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; '), ...(options.headers || {}) } });
    for (const raw of response.headers.getSetCookie()) { const pair = raw.split(';')[0], index = pair.indexOf('='); cookies.set(pair.slice(0, index), pair.slice(index + 1)); }
    const html = await response.text(); csrf = html.match(/name="csrf-token" content="([a-f0-9]+)"/)?.[1] || csrf; revision = html.match(/name="edoku-project-revision" content="([^"]*)"/)?.[1] || revision;
    return { status: response.status, location: response.headers.get('location'), html };
  }
  try {
    await request('/login'); await request('/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ _csrf: csrf, email: 'alice', password: context.password }) });
    const view = await request('/anhaenge?kategorie=Datenbl%C3%A4tter'); assert.equal(view.status, 200); assert.match(view.html, /data-attachment-drop-zone/); assert.match(view.html, /name="anhang"[^>]*multiple/); assert.match(view.html, /name="category" value="Datenblätter"/);
    const document = await PDFDocument.create(); document.addPage().drawText('SYNTHETIC UPLOAD'); const bytes = await document.save();
    const fields = (token, version) => { const body = new FormData(); body.append('_csrf', token); body.append('_projectRevision', version); body.append('category', 'Datenblätter'); body.append('kapitel', '7'); for (const name of ['synthetic-a.pdf', 'synthetic-b.pdf']) body.append('anhang', new Blob([bytes], { type: 'application/pdf' }), name); return body; };
    const initial = await context.request('/projects/same/attachments'); assert.equal(initial.data.data.total, 0);
    assert.equal((await request('/anhaenge/upload?kategorie=Datenbl%C3%A4tter', { method: 'POST', body: fields('invalid-csrf', revision) })).status, 403);
    assert.equal((await context.request('/projects/same/attachments')).data.data.total, 0);
    const saved = await request('/anhaenge/upload?kategorie=Datenbl%C3%A4tter', { method: 'POST', body: fields(csrf, revision) }); assert.equal(saved.status, 302); assert.match(saved.location, /kategorie=Datenbl/);
    const after = await context.request('/projects/same/attachments'); assert.equal(after.data.data.total, 2); assert.ok(after.data.data.items.every(item => item.category === 'Datenblätter'));
    await request('/anhaenge?kategorie=Datenbl%C3%A4tter'); const oldRevision = revision;
    await request('/projekte/second/oeffnen', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ _csrf: csrf, _projectRevision: revision }) });
    const stale = await request('/anhaenge/upload?kategorie=Datenbl%C3%A4tter', { method: 'POST', headers: { Accept: 'application/json' }, body: fields(csrf, oldRevision) }); assert.equal(stale.status, 409);
    assert.equal((await context.request('/projects/same/attachments')).data.data.total, 2); assert.equal((await context.request('/projects/second/attachments')).data.data.total, 0);
  } finally { await context.cleanup(); }
});
