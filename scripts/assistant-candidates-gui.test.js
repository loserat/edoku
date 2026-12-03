const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), vm = require('node:vm');
const ejs = require('ejs');
const template = path.join(__dirname, '../views/assistantCandidates.ejs');
function group(patch = {}) {
  return { id: 'group_synthetic', kind: 'article', state: 'pending', version: 'a'.repeat(64),
    reason: 'INTERNER_RECHERCHEVERMERK: Nur nach ausdrücklicher Antwort weiterarbeiten.',
    recommendedCandidateId: 'candidate_synthetic', recommendationReason: 'INTERNE_EMPFEHLUNG unverändert erhalten.',
    candidates: [{ id: 'candidate_synthetic', manufacturer: 'Künstlicher Hersteller', model: 'D0RT2B', variant: 'weiß', title: 'Synthetischer Artikel',
      differences: 'INTERNE_DIFFERENZ: Schreibweise D0RT2B statt DORT2B.', manufacturerPageUrl: 'https://manufacturer.example.invalid/product/d0rt2b', sourceUrl: 'https://manufacturer.example.invalid/original.pdf',
      evidence: { sourceLabel: 'Künstliche Herstellerquelle', sourceQuote: 'Originalzitat: D0RT2B <unverändert>.' } }], ...patch };
}
const render = (g, extra = {}) => ejs.renderFile(template, { group: g, projectId: 'synthetic', projectDataRevision: 'synthetic:17', csrfToken: 'synthetic-csrf', user: { role: 'systemadmin' }, panel: true, active: 'assistent', ...extra });
const choice = html => html.split('<section id="candidate-choice-panel"')[1].split('<section id="candidate-evidence-panel"')[0];
const evidence = html => html.split('<section id="candidate-evidence-panel"')[1];

test('Ein Vorschlag zeigt aktuelle Angabe und Herstellerbezeichnung; Recherchetexte stehen nur im Belege-Tab', async () => {
  const g = group(), html = await render(g, { decisionView: { kind: 'article', title: 'Artikelbezeichnung klären', summary: 'Bitte die Schreibweise zuordnen.', current: { manufacturer: 'Künstlicher Hersteller', model: 'DORT2B', variant: 'weiß' }, statusLabel: 'Zuordnung offen', actionLabel: 'Zuordnung bestätigen' } });
  assert.match(html, /<h1>Artikelbezeichnung klären<\/h1>/);
  const main = choice(html); assert.match(main, /Aktuelle Angabe/); assert.match(main, /DORT2B/); assert.match(main, /Hersteller-Vorschlag/); assert.match(main, /D0RT2B/); assert.match(main, /Zuordnung bestätigen/);
  assert.match(main, /Herstellerseite ↗/); assert.match(main, /Original-PDF ↗/);
  assert.doesNotMatch(html.split('<section id="candidate-evidence-panel"')[0], /INTERNER_RECHERCHEVERMERK|INTERNE_DIFFERENZ|INTERNE_EMPFEHLUNG/);
  const proof = evidence(html); for (const marker of ['INTERNER_RECHERCHEVERMERK', 'INTERNE_DIFFERENZ', 'INTERNE_EMPFEHLUNG', 'Künstliche Herstellerquelle']) assert.ok(proof.includes(marker));
  assert.match(proof, /Originalzitat: D0RT2B &lt;unverändert&gt;\./); assert.match(proof, /Recherchevermerke sind keine Anweisung an dich/);
  assert.match(html, /id="candidate-evidence-panel"[^>]* hidden/); assert.match(html, /role="tab"[^>]*data-candidate-tab="evidence"/);
  assert.doesNotMatch(html, /<details|<summary|Dieser Artikel wurde verbaut/);
});

test('Alte isolierte Renders und mehrere Kandidaten erhalten verständliche Titel und alle Formularschutzfelder', async () => {
  assert.match(await render(group()), /<h1>Artikelbezeichnung klären<\/h1>/);
  const g = group(); g.candidates.push({ ...g.candidates[0], id: 'candidate_second', model: 'D0RW2B', sourceUrl: undefined });
  const html = await render(g); assert.match(html, /<h1>Passenden Artikel auswählen<\/h1>/); assert.match(html, /Aktuelle Angabe nicht verfügbar/);
  const forms = html.match(/<form\b[\s\S]*?<\/form>/g); assert.equal(forms.length, 4);
  for (const form of forms) {
    assert.match(form, /method="post"/); assert.match(form, /action="\/assistent\/kandidaten\/group_synthetic\/entscheidung"/);
    assert.match(form, /name="_csrf" value="synthetic-csrf"/); assert.match(form, /name="_projectRevision" value="synthetic:17"/);
    assert.match(form, /name="projectId" value="synthetic"/); assert.match(form, new RegExp('name="version" value="' + g.version + '"'));
  }
  for (const outcome of ['select', 'none', 'unknown']) assert.match(html, new RegExp('name="outcome" value="' + outcome + '"'));
  assert.match(html, /Keiner passt/); assert.match(html, /Weiß ich nicht/);
  assert.match(await render(group({ kind: 'document' })), /<h1>Unterlage auswählen<\/h1>/);
});

test('Viewer, veraltete Ziele und geschützte Bezüge behalten ihre Zustände und sämtliche Belege', async () => {
  for (const state of ['stale', 'superseded']) {
    const html = await render(group({ state })); assert.doesNotMatch(html, /data-candidate-form/); assert.match(evidence(html), /INTERNER_RECHERCHEVERMERK/);
  }
  assert.doesNotMatch(await render(group(), { user: { role: 'viewer' } }), /data-candidate-form/);
  for (const [state, label] of [['selected', 'Zuordnung bestätigt.'], ['none', 'Gespeichert: Keiner passt.'], ['unknown', 'Gespeichert: Zuordnung unklar.']]) {
    const html = await render(group({ state })); assert.ok(html.includes(label)); assert.doesNotMatch(html, /data-candidate-saved hidden/);
  }
  const protectedGroup = group({ state: 'selected', application: { state: 'blocked', reason: 'GESCHUETZTER_ORIGINALBEZUG' }, attempt: { state: 'blocked', reason: 'TECHNISCHER_ORIGINALBEFUND' } });
  const html = await render(protectedGroup); assert.match(html, /Bestehende Dateibezüge müssen noch geklärt werden/); assert.match(html, /technische Prüfung ist noch offen/);
  assert.doesNotMatch(choice(html), /GESCHUETZTER_ORIGINALBEZUG|TECHNISCHER_ORIGINALBEFUND/);
  assert.match(evidence(html), /GESCHUETZTER_ORIGINALBEZUG/); assert.match(evidence(html), /TECHNISCHER_ORIGINALBEFUND/);
});

function element(dataset = {}) {
  return { dataset, hidden: false, disabled: false, attributes: {}, events: {}, focused: false,
    addEventListener(name, callback) { this.events[name] = callback; },
    setAttribute(name, value) { this.attributes[name] = value; }, focus() { this.focused = true; } };
}
async function scriptFixture({ outcome = 'select', ok = true, blocked = false } = {}) {
  const tabs = [element({ candidateTab: 'choice' }), element({ candidateTab: 'evidence' })];
  const panels = [element({ candidatePanel: 'choice' }), element({ candidatePanel: 'evidence' })]; panels[1].hidden = true;
  const forms = ['select', 'none', 'unknown'].map(value => ({ ...element(), action: 'https://synthetic.invalid/entscheidung', fields: new Map(Object.entries({ _csrf: 'synthetic-csrf', _projectRevision: 'synthetic:17', projectId: 'synthetic', version: 'a'.repeat(64), outcome: value, ...(value === 'select' ? { candidateId: 'candidate_synthetic' } : {}) })) }));
  const buttons = forms.map(() => element()), error = element(), saved = element(), savedTitle = element(), savedDetail = element(); error.hidden = saved.hidden = true;
  saved.querySelector = selector => selector === '[data-candidate-saved-title]' ? savedTitle : savedDetail;
  const host = { dataset: { candidateProject: 'synthetic', candidateGroup: 'group_synthetic', candidateKind: 'article' },
    querySelectorAll: selector => ({ '[data-candidate-tab]': tabs, '[data-candidate-panel]': panels, '[data-candidate-form]': forms, '[data-candidate-form] button': buttons })[selector] || [],
    querySelector: selector => ({ '[data-candidate-error]': error, '[data-candidate-saved]': saved })[selector] };
  const calls = [], messages = []; let start;
  class FormFields { constructor(form) { this.fields = form.fields; } get(key) { return this.fields.get(key); } [Symbol.iterator]() { return this.fields[Symbol.iterator](); } }
  vm.runInNewContext(await fs.readFile(path.join(__dirname, '../public/js/assistant-candidates.js'), 'utf8'), {
    document: { addEventListener: (name, callback) => { if (name === 'DOMContentLoaded') start = callback; }, querySelector: () => host },
    window: { parent: { postMessage: (message, origin) => messages.push({ message, origin }) } }, location: { origin: 'https://synthetic.invalid' }, FormData: FormFields, URLSearchParams,
    fetch: async (url, options) => { calls.push({ url, options }); return { ok, json: async () => ({ ok, message: ok ? undefined : 'Aktueller Stand erforderlich.', group: blocked ? { application: { state: 'blocked' } } : {} }) }; }
  });
  start(); return { tabs, panels, forms, buttons, error, saved, savedTitle, savedDetail, calls, messages, submit: () => forms[['select', 'none', 'unknown'].indexOf(outcome)].events.submit({ preventDefault() {} }) };
}

test('Belege sind echte bedienbare Tabs; Tabwechsel entscheidet und speichert nichts', async () => {
  const f = await scriptFixture(); assert.equal(f.calls.length, 0); assert.equal(f.messages.length, 0);
  f.tabs[1].events.click(); assert.equal(f.panels[0].hidden, true); assert.equal(f.panels[1].hidden, false); assert.equal(f.tabs[1].attributes['aria-selected'], 'true');
  f.tabs[1].events.keydown({ key: 'ArrowLeft', preventDefault() {} }); assert.equal(f.panels[0].hidden, false); assert.equal(f.tabs[0].focused, true);
  assert.equal(f.calls.length, 0); assert.equal(f.messages.length, 0);
});

test('Nur ausdrückliches Absenden speichert alle drei Antworten und meldet Abschluss plus nächsten Punkt an den Parent', async () => {
  for (const outcome of ['select', 'none', 'unknown']) {
    const f = await scriptFixture({ outcome }); assert.equal(f.calls.length, 0); await f.submit(); assert.equal(f.calls.length, 1);
    const request = f.calls[0].options; assert.equal(request.method, 'POST'); assert.equal(request.credentials, 'same-origin'); assert.equal(request.body.get('_csrf'), 'synthetic-csrf'); assert.equal(request.body.get('_projectRevision'), 'synthetic:17'); assert.equal(request.body.get('outcome'), outcome);
    assert.ok(f.forms.every(form => form.hidden)); assert.equal(f.saved.hidden, false); assert.equal(f.saved.focused, true); assert.equal(f.error.hidden, true);
    const { message, origin } = f.messages[0]; assert.equal(origin, 'https://synthetic.invalid'); assert.equal(message.type, 'edoku-candidate-saved'); assert.equal(message.projectId, 'synthetic'); assert.equal(message.groupId, 'group_synthetic'); assert.equal(message.outcome, outcome); assert.equal(message.requestNext, true);
    assert.ok(f.savedTitle.textContent.includes(outcome === 'select' ? 'bestätigt' : outcome === 'none' ? 'Keiner passt' : 'unklar'));
    assert.equal(f.tabs[1].disabled, false); assert.doesNotMatch(JSON.stringify(message), /fileApproved|approveDocument|freigegeben/);
  }
});

test('Abgelehntes Speichern erhält Antworten; bestätigte, aber geschützte Dateibezüge bleiben ausdrücklich offen', async () => {
  const failed = await scriptFixture({ ok: false }); await failed.submit(); assert.equal(failed.messages.length, 0); assert.equal(failed.saved.hidden, true); assert.equal(failed.error.hidden, false); assert.equal(failed.error.focused, true); assert.ok(failed.forms.every(form => !form.hidden)); assert.ok(failed.buttons.every(button => !button.disabled));
  const protectedResult = await scriptFixture({ blocked: true }); await protectedResult.submit(); assert.equal(protectedResult.savedDetail.textContent, 'Bestehende Dateibezüge müssen noch geklärt werden.');assert.equal(protectedResult.messages[0].message.applicationBlocked,true);
});
