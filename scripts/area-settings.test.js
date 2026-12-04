const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { applyAreaEdit, revisionFor } = require('../services/areaSettingsService');
const { mergeFormTemplates } = require('../services/formTemplateService');

const areas = () => ({ optionen: ['Elektro', 'Licht'], aktiv: ['Elektro'], systemAuswahl: { Licht: ['LED'] }, extra: { untouched: true } });
const change = (extra = {}) => ({ key: 'konformitaet', enabled: true, enabledChanged: false, text: '', textChanged: false, ...extra });
const save = (extra = {}) => ({ operation: 'save', originalName: 'Elektro', name: 'Elektro', active: true, changes: [], ...extra });
function edit(input, rawTemplates = {}, source = areas(), extra = {}) {
  return applyAreaEdit({ areas: source, rawTemplates, input, ...extra });
}
function freeze(value) {
  if (value && typeof value === 'object') { Object.freeze(value); Object.values(value).forEach(freeze); }
  return value;
}

test('Revision erfasst beide Rohbestände ohne Defaults oder Änderungen', () => {
  const a = areas(), t = { custom: { meta: 17 } };
  assert.equal(revisionFor(a, t), crypto.createHash('sha256').update(JSON.stringify([a, t])).digest('hex'));
  assert.match(revisionFor(a, t), /^[a-f0-9]{64}$/);
  assert.notEqual(revisionFor(a, t), revisionFor({ ...a, aktiv: [] }, t));
  assert.notEqual(revisionFor(a, t), revisionFor(a, { custom: { meta: 18 } }));
});

test('Unverändertes Speichern klont alles und materialisiert keine effektiven Fallbacktexte', () => {
  const a = freeze(areas()), t = freeze({ konformitaet: { metadata: { version: 3 } }, unknown: { anything: ['ok'] } });
  const effective = mergeFormTemplates(t).konformitaet.bodyText;
  const result = edit(save({ changes: [change({ text: effective })] }), t, a);
  assert.deepEqual(result.areas, a); assert.deepEqual(result.templates, t); assert.equal(result.templatesChanged, false);
  assert.notEqual(result.areas, a); assert.notEqual(result.areas.extra, a.extra); assert.notEqual(result.templates.unknown, t.unknown);
  assert.deepEqual(edit(save({ changes: [change({ textChanged: true })] })).templates, {});
});

test('Benannte Zuordnung ändert genau die angeforderten Felder und bewahrt fremde Projekte', () => {
  const t = freeze({ konformitaet: { bodyText: 'Default', meta: 4, leistungsbereichFormulare: {
    Elektro: { erzeugen: true, text: 'alt', other: { preserve: 7 } }, Fremdprojekt: { erzeugen: false, text: 'fremd' }
  } }, unknown: { leistungsbereichFormulare: { Elektro: { text: 'nicht anfassen' } } } });
  const result = edit(save({ active: false, changes: [change({ enabled: false, enabledChanged: true, text: 'Fallback, nicht speichern' })] }), t);
  assert.deepEqual(result.templates.konformitaet.leistungsbereichFormulare.Elektro, { erzeugen: false, text: 'alt', other: { preserve: 7 } });
  assert.deepEqual(result.templates.konformitaet.leistungsbereichFormulare.Fremdprojekt, t.konformitaet.leistungsbereichFormulare.Fremdprojekt);
  assert.deepEqual(result.templates.unknown, t.unknown); assert.deepEqual(result.areas.aktiv, []); assert.equal(result.templatesChanged, true);
});

test('Explizite Leerung entfernt benannte Formular- und Legacytexte, behält Metadaten und erzeugen', () => {
  const t = { konformitaet: { leistungsbereichFormulare: { Elektro: { erzeugen: false, text: 'form', meta: 4 }, Licht: { text: 'keep' } },
    leistungsbereichTexte: { Elektro: 'legacy', Fremd: 'fremd' } } };
  const result = edit(save({ changes: [change({ textChanged: true, text: '  ' })] }), freeze(t));
  assert.deepEqual(result.templates.konformitaet.leistungsbereichFormulare, { Elektro: { erzeugen: false, meta: 4 }, Licht: { text: 'keep' } });
  assert.deepEqual(result.templates.konformitaet.leistungsbereichTexte, { Fremd: 'fremd' });
  assert.equal(mergeFormTemplates(result.templates).konformitaet.leistungsbereichTexte.Elektro, undefined);
});

for (const shape of ['array', 'indexed']) {
  test(`${shape}: gezieltes Aktualisieren und Leeren erhält Lücken, Reihenfolge und unbekannte Metadaten`, () => {
    const entries = [];
    entries[1] = { leistungsbereich: 'Elektro', text: 'old', erzeugen: true, meta: { keep: 3 } };
    entries[4] = { leistungsbereich: 'Fremd', text: 'other', erzeugen: false, meta: 'keep' };
    const mapping = shape === 'array' ? entries : { 1: entries[1], 4: entries[4], metadata: 'unchanged' };
    const source = freeze({ konformitaet: { leistungsbereichFormulare: mapping, leistungsbereichTexte: structuredClone(mapping) } });
    const result = edit(save({ changes: [change({ textChanged: true, text: ' neuer Text ', enabledChanged: true, enabled: false })] }), source);
    for (const field of ['leistungsbereichFormulare', 'leistungsbereichTexte']) {
      assert.equal(result.templates.konformitaet[field][1].text, ' neuer Text ');
      assert.deepEqual(result.templates.konformitaet[field][1].meta, { keep: 3 });
      assert.deepEqual(result.templates.konformitaet[field][4], source.konformitaet[field][4]);
      assert.equal(own(result.templates.konformitaet[field], 0), false);
    }
    assert.equal(result.templates.konformitaet.leistungsbereichFormulare[1].erzeugen, false);
    const cleared = edit(save({ changes: [change({ textChanged: true })] }), result.templates);
    for (const field of ['leistungsbereichFormulare', 'leistungsbereichTexte']) assert.equal(own(cleared.templates.konformitaet[field][1], 'text'), false);
  });
}
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

test('Neue gezielte Overrides passen zum vorhandenen indizierten/Arrayformat', () => {
  for (const mapping of [[{ leistungsbereich: 'Fremd', text: 'keep' }], { 4: { leistungsbereich: 'Fremd', text: 'keep' }, metadata: 'keep' }]) {
    const result = edit(save({ changes: [change({ enabledChanged: true, enabled: false })] }), { konformitaet: { leistungsbereichFormulare: mapping } });
    const normalized = mergeFormTemplates(result.templates).konformitaet.leistungsbereichFormulare;
    assert.deepEqual(normalized.Elektro, { erzeugen: false, text: '' });
    assert.equal(normalized.Fremd.text, 'keep');
    assert.equal(JSON.stringify(result.templates).includes('bodyText'), false);
  }
});

test('Umbenennen kopiert Rohüberschreibungen und bewahrt alte globale Einträge', () => {
  const t = freeze({ konformitaet: { leistungsbereichFormulare: { Elektro: { text: 'copy', custom: 3 }, Fremd: { erzeugen: false } }, leistungsbereichTexte: { Elektro: 'legacy' } },
    dguv: { leistungsbereichFormulare: { 3: { leistungsbereich: 'Elektro', erzeugen: false, text: 'indexed', extra: true } } },
    errichter: { leistungsbereichTexte: [{ leistungsbereich: 'Elektro', text: 'array', extra: true }] }, unknown: { Elektro: 'keep' } });
  const result = edit(save({ name: 'Installation' }), t);
  assert.deepEqual(result.areas.optionen, ['Installation', 'Licht']); assert.deepEqual(result.areas.aktiv, ['Installation']);
  assert.deepEqual(result.templates.konformitaet.leistungsbereichFormulare.Installation, t.konformitaet.leistungsbereichFormulare.Elektro);
  assert.deepEqual(result.templates.konformitaet.leistungsbereichFormulare.Elektro, t.konformitaet.leistungsbereichFormulare.Elektro);
  assert.equal(result.templates.konformitaet.leistungsbereichTexte.Installation, 'legacy');
  assert.deepEqual(result.templates.dguv.leistungsbereichFormulare[4], { ...t.dguv.leistungsbereichFormulare[3], leistungsbereich: 'Installation' });
  assert.deepEqual(result.templates.errichter.leistungsbereichTexte[1], { leistungsbereich: 'Installation', text: 'array', extra: true });
  assert.deepEqual(result.templates.unknown, t.unknown);
});

test('Umbenennen blockiert tatsächliche Referenzen, Systemauswahl und globale Zielkollisionen', () => {
  assert.throws(() => edit(save({ name: 'Neu' }), {}, areas(), { referencedAreas: ['Elektro'] }), { status: 409 });
  assert.throws(() => edit(save({ originalName: 'Licht', name: 'Neu' })), { status: 409 });
  assert.throws(() => edit(save({ name: 'Neu' }), { unknown: { leistungsbereichTexte: { Neu: 'belegt' } } }), { status: 409 });
  for (const field of ['leistungsbereichTexte', 'leistungsbereichFormulare']) {
    for (const mapping of [{ Neu: field === 'leistungsbereichTexte' ? '' : {} }, { 7: { leistungsbereich: 'NEU', text: 'belegt' } }, [{ leistungsbereich: 'Neu', erzeugen: false }]]) {
      assert.throws(() => edit(save({ name: 'Neu' }), { konformitaet: { [field]: mapping } }), { status: 409 });
    }
  }
});

test('Entfernen betrifft nur Projektoption, Aktivierung und zugehörige Systemauswahl', () => {
  const a = areas(), t = freeze({ konformitaet: { leistungsbereichTexte: { Licht: 'global' } } });
  const result = edit({ operation: 'remove', originalName: 'Licht' }, t, freeze(a));
  assert.deepEqual(result.areas.optionen, ['Elektro']); assert.deepEqual(result.areas.aktiv, ['Elektro']);
  assert.deepEqual(result.areas.systemAuswahl, {}); assert.deepEqual(result.areas.extra, a.extra);
  assert.deepEqual(result.templates, t); assert.equal(result.templatesChanged, false);
  assert.throws(() => edit({ operation: 'remove', name: 'Nicht vorhanden' }), { status: 404 });
});

test('Standardbereiche werden nur ergänzt; aktive/custom/system Daten bleiben unverändert', () => {
  const a = freeze(areas());
  const result = edit({ operation: 'defaults' }, {}, a, { defaults: ['elektro', 'Standard', 'Standard', 'Weiter'] });
  assert.deepEqual(result.areas, { ...a, optionen: ['Elektro', 'Licht', 'Standard', 'Weiter'] });
  assert.equal(result.templatesChanged, false);
  assert.deepEqual(edit({ operation: 'defaults' }, {}, a, { defaults: ['Elektro', 'Licht'] }).areas, a);
});

test('Neue Bereiche werden gezielt ergänzt und reservierte Objektschlüssel abgewiesen', () => {
  const result = edit(save({ originalName: '', name: '  Neu  ', active: false }));
  assert.deepEqual(result.areas.optionen, ['Elektro', 'Licht', 'Neu']); assert.deepEqual(result.areas.aktiv, ['Elektro']);
  for (const name of ['__proto__', 'constructor', 'prototype', 'CONSTRUCTOR']) {
    assert.throws(() => edit(save({ originalName: '', name, changes: [change({ text: 'Text', textChanged: true })] })), { status: 400 });
  }
  assert.equal({}.text, undefined);
});

test('Ungültige Eingaben und doppelte Namen/Formulare werden vor einer Änderung abgewiesen', () => {
  for (const input of [save({ name: '' }), save({ name: 'x'.repeat(161) }), save({ name: 7 }), save({ active: 'true' }), save({ originalName: null }),
    save({ changes: [change({ key: 'unknown' })] }), save({ changes: [change({ key: '__proto__' })] }), save({ changes: [change({ key: 'constructor' })] }), save({ changes: [change({ key: 'prototype' })] }), save({ changes: [change({ enabled: 'on' })] }), save({ changes: [change({ enabledChanged: 1 })] }),
    save({ changes: [change({ textChanged: 'false' })] }), save({ changes: [change({ text: null })] }), save({ changes: [change({ text: 'x'.repeat(20001) })] }),
    save({ changes: [change(), change()] }), save({ changes: Array(7).fill(change()) }), { operation: 'unknown' }]) {
    assert.throws(() => edit(input), { status: 400 });
  }
  assert.throws(() => edit(save({ name: 'LICHT' })), { status: 409 });
  assert.throws(() => edit(save({ originalName: '', name: 'elektro' })), { status: 409 });
  assert.throws(() => edit(save({ originalName: 'Missing' })), { status: 404 });
  const t = freeze({ konformitaet: { leistungsbereichFormulare: 'invalid' } });
  assert.throws(() => edit(save({ changes: [change({ enabledChanged: true })] }), t), { status: 409 });
  assert.deepEqual(t, { konformitaet: { leistungsbereichFormulare: 'invalid' } });
});

test('Legacy-only Leerung entfernt keinen fremden Text und erzeugt keine neue Formularzuordnung', () => {
  const t = freeze({ konformitaet: { leistungsbereichTexte: { 2: { leistungsbereich: 'Elektro', text: 'legacy', note: 'keep' }, 8: { leistungsbereich: 'Fremd', text: 'other' } } } });
  const result = edit(save({ changes: [change({ textChanged: true })] }), t);
  assert.deepEqual(result.templates.konformitaet.leistungsbereichTexte[2], { leistungsbereich: 'Elektro', note: 'keep' });
  assert.deepEqual(result.templates.konformitaet.leistungsbereichTexte[8], t.konformitaet.leistungsbereichTexte[8]);
  assert.equal(own(result.templates.konformitaet, 'leistungsbereichFormulare'), false);
});

test('Gespeicherte null-Lücken bleiben bei Arraypatch und Rename unverändert erhalten', () => {
  const t = freeze({ konformitaet: { leistungsbereichFormulare: [null, { leistungsbereich: 'Elektro', text: 'old', erzeugen: false }, null] } });
  const result = edit(save({ changes: [change({ textChanged: true, text: 'new' })] }), t);
  assert.deepEqual(result.templates.konformitaet.leistungsbereichFormulare, [null, { leistungsbereich: 'Elektro', text: 'new', erzeugen: false }, null]);
  const renamed = edit(save({ name: 'Neu' }), t);
  assert.deepEqual(renamed.templates.konformitaet.leistungsbereichFormulare.slice(0, 3), t.konformitaet.leistungsbereichFormulare);
  assert.deepEqual(renamed.templates.konformitaet.leistungsbereichFormulare[3], { leistungsbereich: 'Neu', text: 'old', erzeugen: false });
});
