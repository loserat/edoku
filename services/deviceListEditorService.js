const crypto = require('node:crypto');
const { deviceListFieldsForLeistungsbereich } = require('./geraetelistenService');

const navigationLabels = {
  'Niederspannungsschaltanlagen / Verteilungen': 'Verteilungen',
  'Elektroinstallation / DIN VDE 0100': 'Elektroinstallation',
  'Kabeltragsysteme / Verlegesysteme': 'Kabeltragsysteme',
  'Kabeltragsysteme mit Funktionserhalt': 'Funktionserhalt',
  'Datentechnik / Kommunikationsverkabelung': 'Datentechnik'
};
const PAGE_SIZE = 50;
const LARGE_LIST_THRESHOLD = 100;
const rowToken = (listId, row) => crypto.createHash('sha256').update(JSON.stringify([listId, row])).digest('hex');
const invalid = message => Object.assign(new Error(message), { status: 400 });
function pageView(lists, query = {}) {
  const q = String(query.q || '').trim().slice(0, 200);
  const selected = lists.find(list => list.id === query.liste) || lists.find(list => list.aktiv) || lists[0] || null;
  const needle = q.toLocaleLowerCase('de');
  const rows = selected?.positionen || [];
  const matches = needle ? rows.filter(row => Object.values(row).some(value => typeof value !== 'object' && String(value ?? '').toLocaleLowerCase('de').includes(needle))) : rows;
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const target = query.bearbeiten || query.position;
  const targetIndex = target ? matches.findIndex(row => String(row.pos) === String(target)) : -1;
  const requested = targetIndex >= 0 ? Math.floor(targetIndex / PAGE_SIZE) + 1 : Number(query.seite);
  const page = Math.min(pages, Number.isSafeInteger(requested) && requested > 0 ? requested : 1);
  const fields = selected ? deviceListFieldsForLeistungsbereich(selected.leistungsbereich).filter(field => field.guiVisible !== false) : [];
  const showAllLists = query.listen === 'alle' || selected?.aktiv === false || !lists.some(list => list.aktiv);
  const href = (number = page, listId = selected?.id || '', search = q, all = showAllLists) => '/geraetelisten?' + new URLSearchParams({ ansicht: 'seiten', liste: listId, q: search, seite: String(number), listen: all ? 'alle' : 'aktiv' });
  const areaCounts = new Map();
  lists.forEach(list => areaCounts.set(list.leistungsbereich, (areaCounts.get(list.leistungsbereich) || 0) + 1));
  return { selected, q, page, pages, total: matches.length, allRows: rows.length, size: PAGE_SIZE, fields,
    rows: matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(row => ({ ...row, token: rowToken(selected.id, row) })),
    editPosition: matches.some(row => String(row.pos) === String(query.bearbeiten)) ? Number(query.bearbeiten) : null, showAllLists,
    lists: lists.map(list => ({ id: list.id, titel: list.titel, leistungsbereich: list.leistungsbereich, kapitel: list.kapitel, navigationLabel: navigationLabels[list.leistungsbereich] || list.leistungsbereich || list.titel, aktiv: list.aktiv, count: list.positionen?.length || 0, duplicateArea: areaCounts.get(list.leistungsbereich) > 1 })), href };
}
function patchForValidation(fields, row) { return Object.fromEntries(Object.entries(fields).filter(([key,value]) => String(row[key] ?? '') !== value)); }
function validateEdit(lists, body) {
  if (typeof body.listId !== 'string' || typeof body.rowToken !== 'string') throw invalid('Geräteposition fehlt. Bitte die Liste neu laden.');
  const listMatches = lists.filter(list => list.id === body.listId);
  const position = Number(body.position);
  if (listMatches.length !== 1 || !Number.isSafeInteger(position) || position < 1) throw invalid('Geräteposition ist nicht eindeutig.');
  const list = listMatches[0], matches = (list.positionen || []).filter(row => Number(row.pos) === position);
  if (matches.length !== 1 || rowToken(list.id, matches[0]) !== body.rowToken) throw Object.assign(new Error('Diese Position wurde inzwischen geändert. Eingaben sichern und die Liste neu laden.'), { status: 409 });
  const allowed = new Set(deviceListFieldsForLeistungsbereich(list.leistungsbereich).filter(field => field.guiVisible !== false).map(field => field.name));
  if (!body.fields || typeof body.fields !== 'object' || Array.isArray(body.fields) || !Object.keys(body.fields).length || Object.keys(body.fields).some(key => !allowed.has(key) || typeof body.fields[key] !== 'string' || body.fields[key].length > 2000)) throw invalid('Die übermittelten Felder passen nicht zu dieser Geräteliste.');
  require('./articleIdentifierService').validatePatch(patchForValidation(body.fields, matches[0]));
  // Dokumentbezüge, Positionsnummern und nicht übermittelte Felder bleiben unverändert.
  const patch = Object.fromEntries(Object.entries(body.fields).filter(([key,value]) => String(matches[0][key] ?? '') !== value));
  return { listId: list.id, position, patch, original: matches[0] };
}
module.exports = { PAGE_SIZE, LARGE_LIST_THRESHOLD, pageView, validateEdit, rowToken };
