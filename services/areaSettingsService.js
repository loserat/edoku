const crypto = require('node:crypto');
const { DEFAULT_FORM_TEMPLATES } = require('./formTemplateService');

const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const clone = value => structuredClone(value);
const fold = value => value.toLocaleLowerCase('de-DE');
function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}
function nameOf(value) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 160) {
    fail(400, 'Bitte einen Leistungsbereich mit 1 bis 160 Zeichen angeben.');
  }
  const name = value.trim();
  if (['__proto__', 'constructor', 'prototype'].includes(fold(name))) fail(400, 'Dieser Bereichsname ist reserviert.');
  return name;
}
function set(value, key, content) {
  Object.defineProperty(value, key, { value: content, enumerable: true, configurable: true, writable: true });
}
function revisionFor(areas, rawTemplates) {
  return crypto.createHash('sha256').update(JSON.stringify([areas, rawTemplates])).digest('hex');
}

// Read individual raw entries, without merging defaults or losing indexed legacy metadata.
function slots(mapping, area, insensitive = false) {
  if (!mapping || typeof mapping !== 'object') return [];
  const equal = name => typeof name === 'string' && (insensitive ? fold(name.trim()) === fold(area) : name.trim() === area);
  return Object.entries(mapping).filter(([key, value]) => {
    if (object(value) && own(value, 'leistungsbereich')) return equal(value.leistungsbereich);
    return !Array.isArray(mapping) && equal(key);
  }).map(([key]) => key);
}
function indexed(mapping) {
  return Array.isArray(mapping) || Object.entries(mapping).some(([key, value]) =>
    (object(value) && own(value, 'leistungsbereich')) || (/^\d+$/.test(key) && (value === null || object(value))));
}
function nextIndex(mapping) {
  return String(Object.keys(mapping).reduce((max, key) => /^\d+$/.test(key) ? Math.max(max, Number(key)) : max, -1) + 1);
}
function append(mapping, area, content, legacy) {
  if (Array.isArray(mapping)) {
    mapping.push({ leistungsbereich: area, ...(legacy ? { text: content } : content) });
  } else if (indexed(mapping)) {
    set(mapping, nextIndex(mapping), { leistungsbereich: area, ...(legacy ? { text: content } : content) });
  } else set(mapping, area, content);
}
function mappingFor(template, key) {
  if (!own(template, key) || template[key] == null) {
    set(template, key, {});
  }
  if (typeof template[key] !== 'object') fail(409, 'Die gespeicherte Bereichsvorlage ist nicht bearbeitbar.');
  return template[key];
}
function patchForm(template, area, change) {
  const nonemptyText = change.textChanged && change.text !== '';
  const existing = template.leistungsbereichFormulare;
  const keys = slots(existing, area);
  if (!keys.length && !change.enabledChanged && !nonemptyText) return;
  const mapping = mappingFor(template, 'leistungsbereichFormulare');
  if (!keys.length) {
    const entry = {};
    if (change.enabledChanged) entry.erzeugen = change.enabled;
    if (nonemptyText) entry.text = change.text;
    append(mapping, area, entry, false);
    return;
  }
  for (const key of keys) {
    const entry = mapping[key];
    if (!object(entry)) fail(409, 'Die gespeicherte Formularzuordnung ist nicht bearbeitbar.');
    if (change.enabledChanged) entry.erzeugen = change.enabled;
    if (change.textChanged) {
      if (change.text === '') delete entry.text;
      else entry.text = change.text;
    }
  }
}
function patchLegacyText(template, area, text) {
  const mapping = template.leistungsbereichTexte;
  for (const key of slots(mapping, area)) {
    if (object(mapping[key])) {
      if (text === '') delete mapping[key].text;
      else mapping[key].text = text;
    } else if (text === '') delete mapping[key];
    else set(mapping, key, text);
  }
}
function copyOverrides(templates, oldName, newName) {
  for (const template of Object.values(templates)) {
    if (!object(template)) continue;
    for (const field of ['leistungsbereichTexte', 'leistungsbereichFormulare']) {
      if (slots(template[field], newName, true).length) fail(409, 'Für den neuen Bereichsnamen sind bereits globale Formularzuordnungen gespeichert.');
    }
  }
  for (const key of Object.keys(DEFAULT_FORM_TEMPLATES)) {
    const template = templates[key];
    if (!object(template)) continue;
    for (const field of ['leistungsbereichTexte', 'leistungsbereichFormulare']) {
      const mapping = template[field];
      for (const slot of slots(mapping, oldName)) {
        const entry = clone(mapping[slot]);
        if (object(entry) && own(entry, 'leistungsbereich')) {
          entry.leistungsbereich = newName;
          if (Array.isArray(mapping)) mapping.push(entry);
          else {
            set(mapping, nextIndex(mapping), entry);
          }
        } else set(mapping, newName, entry);
      }
    }
  }
}
function applyAreaEdit({ areas, rawTemplates, input, defaults = [], referencedAreas = [] }) {
  if (!object(areas) || !object(rawTemplates) || !object(input)) fail(400, 'Ungültige Bereichseinstellungen.');
  if (!Array.isArray(defaults) || !Array.isArray(referencedAreas)) fail(400, 'Ungültige Bereichsreferenzen.');
  const next = clone(areas), templates = clone(rawTemplates);
  const options = Array.isArray(next.optionen) ? next.optionen : [];
  const active = Array.isArray(next.aktiv) ? next.aktiv : [];
  const oldRevision = revisionFor({}, rawTemplates);
  let message;
  if (input.operation === 'defaults') {
    const names = defaults.map(nameOf);
    const missing = names.filter((name, index) => !options.some(entry => typeof entry === 'string' && fold(entry) === fold(name)) &&
      names.findIndex(entry => fold(entry) === fold(name)) === index);
    if (missing.length) next.optionen = [...options, ...missing];
    message = missing.length ? 'Fehlende Standardbereiche wurden ergänzt.' : 'Alle Standardbereiche sind bereits vorhanden.';
  } else if (input.operation === 'remove') {
    const name = nameOf(input.originalName || input.name);
    if (!options.includes(name)) fail(404, 'Der Leistungsbereich ist nicht mehr vorhanden.');
    next.optionen = options.filter(entry => entry !== name);
    next.aktiv = active.filter(entry => entry !== name);
    if (object(next.systemAuswahl)) delete next.systemAuswahl[name];
    message = 'Leistungsbereich aus diesem Projekt entfernt. Globale Vorlagen bleiben erhalten.';
  } else if (input.operation === 'save') {
    if (typeof input.originalName !== 'string') fail(400, 'Der bisherige Bereichsname fehlt.');
    const original = input.originalName === '' ? '' : nameOf(input.originalName);
    const name = nameOf(input.name);
    if (typeof input.active !== 'boolean') fail(400, 'Die aktive Auswahl muss eindeutig angegeben werden.');
    if (!Array.isArray(input.changes) || input.changes.length > 6) fail(400, 'Ungültige Formularänderungen.');
    const seen = new Set();
    for (const change of input.changes) {
      if (!object(change) || !own(DEFAULT_FORM_TEMPLATES, change.key) || seen.has(change.key) ||
          typeof change.enabled !== 'boolean' || typeof change.enabledChanged !== 'boolean' ||
          typeof change.textChanged !== 'boolean' || typeof change.text !== 'string' || change.text.length > 20000) {
        fail(400, 'Ungültige Formularänderung.');
      }
      seen.add(change.key);
    }
    if (original && !options.includes(original)) fail(404, 'Der Leistungsbereich ist nicht mehr vorhanden.');
    if (options.some(entry => entry !== original && typeof entry === 'string' && fold(entry) === fold(name))) {
      fail(409, 'Ein Leistungsbereich mit diesem Namen ist bereits vorhanden.');
    }
    if (original && original !== name) {
      if (referencedAreas.includes(original) || object(next.systemAuswahl) && own(next.systemAuswahl, original)) {
        fail(409, 'Dieser Leistungsbereich wird bereits verwendet und kann nicht umbenannt werden.');
      }
      copyOverrides(templates, original, name);
    }
    next.optionen = original ? options.map(entry => entry === original ? name : entry) : [...options, name];
    const renamedActive = original ? active.map(entry => entry === original ? name : entry) : active;
    next.aktiv = input.active ? (renamedActive.includes(name) ? renamedActive : [...renamedActive, name]) : renamedActive.filter(entry => entry !== name);
    for (const change of input.changes) {
      if (!change.enabledChanged && !change.textChanged) continue;
      const text = change.text.trim() === '' ? '' : change.text;
      if (!own(templates, change.key)) {
        if (!change.enabledChanged && text === '') continue;
        set(templates, change.key, {});
      }
      if (!object(templates[change.key])) fail(409, 'Die gespeicherte Formularvorlage ist nicht bearbeitbar.');
      patchForm(templates[change.key], name, { ...change, text });
      if (change.textChanged) patchLegacyText(templates[change.key], name, text);
    }
    message = original ? 'Leistungsbereich gespeichert.' : 'Leistungsbereich hinzugefügt.';
  } else fail(400, 'Unbekannte Bereichsaktion.');
  return { areas: next, templates, templatesChanged: oldRevision !== revisionFor({}, templates), message };
}

module.exports = { revisionFor, applyAreaEdit };
