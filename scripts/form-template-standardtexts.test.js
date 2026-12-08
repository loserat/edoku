const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_FORM_TEMPLATES,
  mergeFormTemplates,
  normalizePostedFormTemplates,
  formEnabledForLeistungsbereiche
} = require('../services/formTemplateService');

const oldDefaults = {
  abnahme: 'Leistungsumfang, Befund, Mängel, Vorbehalte und Einwendungen gemeinsam festhalten. Ergebnis und Unterschriften erst beim tatsächlichen Termin ergänzen.',
  einweisung: 'Die Einweisung ist auf die tatsächlich ausgeführte Anlage und die vereinbarten Bedienungsaufgaben abzustimmen. Behandelte Themen, Teilnehmende und offene Punkte beim Termin dokumentieren.',
  ceBestaetigung: 'Die erforderlichen CE-Kennzeichnungen befinden sich auf den Datenblättern der entsprechenden Unterlagen oder auf dem elektrischen Betriebsmittel selbst.',
  dguv: 'Hiermit wird als Platzhalter bestätigt, dass die erforderlichen Prüfungen und Nachweise gemäß DGUV Vorschrift 3 für die dokumentierten elektrischen Anlagen vorbereitet und in der finalen Dokumentation zu ergänzen sind.',
  errichter: 'Hiermit erklären wir, dass die Anlagen nach DIN VDE 0100 elektrisch angeschlossen und in Betrieb genommen wurden.'
};

test('Standardtexte: Dokumentzweck knapp, offene DGUV-Nachweise und bestehende Normbezüge sichtbar', () => {
  const templates = mergeFormTemplates();
  assert.deepEqual(Object.keys(templates), ['abnahme', 'einweisung', 'konformitaet', 'ceBestaetigung', 'dguv', 'errichter']);
  for (const template of Object.values(templates)) {
    assert.equal(template.fontSizeTitle, 18);
    assert.equal(template.fontSizeBody, 10);
  }
  assert.equal(templates.abnahme.bodyText, 'Leistungsumfang, Befund, Mängel, Vorbehalte, Einwendungen und Abnahmeergebnis.');
  assert.match(templates.einweisung.bodyText, /ausgeführte Anlage.*Bedienungsaufgaben.*Themen, Teilnehmende und offene Punkte/);
  assert.match(templates.ceBestaetigung.bodyText, /CE-Kennzeichnungen.*Unterlagen.*Betriebsmitteln/);
  assert.equal(templates.dguv.bodyText, 'Prüfstatus und Nachweise nach DGUV Vorschrift 3: noch zu ergänzen.');
  assert.equal(templates.dguv.showSignature, false);
  assert.match(templates.errichter.bodyText, /elektrischen Anschluss.*DIN VDE 0100/);
  assert.doesNotMatch(templates.errichter.bodyText, /in Betrieb genommen|geprüft|abgenommen/);
  for (const key of Object.keys(oldDefaults)) assert.doesNotMatch(templates[key].bodyText, /Platzhalter|finalen Dokumentation|beim Termin dokumentieren|Hiermit/);
});

test('Unveränderte frühere Defaults nur berechnet aktualisieren; gespeicherte Größen und Schalter erhalten', () => {
  const stored = Object.fromEntries(Object.entries(oldDefaults).map(([key, bodyText]) => [key, {
    bodyText, fontSizeTitle: 23, fontSizeBody: 11, margin: 67, spacing: 1.7,
    titleAlign: 'right', showProjectHeader: false, showSignature: false, showFooter: false,
    leistungsbereichFormulare: { Elektro: { erzeugen: false, text: `Eigener Bereichstext ${key}` } }
  }]));
  const original = structuredClone(stored);
  const effective = mergeFormTemplates(stored);
  assert.deepEqual(stored, original);
  assert.deepEqual(mergeFormTemplates(effective), effective);
  for (const key of Object.keys(oldDefaults)) {
    assert.equal(effective[key].bodyText, DEFAULT_FORM_TEMPLATES[key].bodyText);
    for (const field of ['fontSizeTitle', 'fontSizeBody', 'margin', 'spacing', 'titleAlign', 'showProjectHeader', 'showSignature', 'showFooter']) {
      assert.equal(effective[key][field], original[key][field], `${key}.${field}`);
    }
    assert.deepEqual(effective[key].leistungsbereichFormulare, original[key].leistungsbereichFormulare);
    assert.equal(formEnabledForLeistungsbereiche(effective[key], ['Elektro']), false);
  }
});

test('Eigene Texte einschließlich bewusster Abwandlungen alter Standards bleiben wortgetreu', () => {
  for (const [key, oldDefault] of Object.entries(oldDefaults)) {
    for (const bodyText of [`  ${oldDefault}\n`, `${oldDefault} Nur Teilanlage A.`, 'Eigener Text:\nProjektbezogener Umfang – keine Änderung.', '']) {
      const input = { [key]: { bodyText } };
      assert.equal(mergeFormTemplates(input)[key].bodyText, bodyText, key);
      assert.deepEqual(input, { [key]: { bodyText } });
    }
  }
});

test('Einstellungsformular erhält eigene Inhalte und bewusst gespeicherte Gestaltung', () => {
  const input = Object.fromEntries(Object.keys(oldDefaults).map((key) => [key, {
    bodyText: `Eigener Text für ${key}`,
    titelPraefix: 'Eigener Titel: ', titelFallback: `Titel ${key}`,
    showProjectHeader: false, showSignature: true, showFooter: false,
    fontSizeTitle: 24, fontSizeBody: 12, margin: 60, spacing: 1.5, titleAlign: 'center',
    leistungsbereichFormulare: { Elektro: { erzeugen: false, text: `Bereich ${key}` } }
  }]));
  const original = structuredClone(input);
  const result = normalizePostedFormTemplates({ templates: input });
  assert.deepEqual(input, original);
  for (const [key, expected] of Object.entries(input)) {
    for (const field of ['bodyText', 'titelFallback', 'showProjectHeader', 'showSignature', 'showFooter', 'fontSizeTitle', 'fontSizeBody', 'margin', 'spacing', 'titleAlign']) {
      assert.equal(result[key][field], expected[field], `${key}.${field}`);
    }
    assert.deepEqual(result[key].leistungsbereichFormulare, expected.leistungsbereichFormulare);
  }
});
