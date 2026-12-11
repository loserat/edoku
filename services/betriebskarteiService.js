const crypto = require('node:crypto');
const { z } = require('zod');

const CATEGORY = 'Betriebskarteien';
const COMMON_FIELDS = [
  ['dienststelle', 'Hausverwaltende Dienststelle'], ['verwaltung', 'Nutzende Verwaltung'],
  ['telefon', 'Telefonnummer'], ['liegenschaft', 'Liegenschaft / Bauwerk'],
  ['emis', 'EMIS-Nr.'], ['linfos', 'LINFOS-Nr.'], ['stand', 'Stand']
];
const ASSET_FIELDS = [
  ['nummer', 'Anlagen-Nr.'], ['name', 'Anlage / Anlagenteil'], ['anzahl', 'Anzahl'],
  ['bauart', 'Bauart'], ['hersteller', 'Herstellerfirma, Adresse'], ['fabrikat', 'Fabrikat / Fabrik-Nr.'],
  ['baujahr', 'Baujahr'], ['inbetriebnahme', 'Inbetriebnahme'], ['montagefirma', 'Montagefirma, Adresse'],
  ['einsatzort', 'Einsatzort, Nutzung'], ['anschlusswerte', 'Anschlusswerte'],
  ['betriebswerte', 'Betriebswerte, Auslegungsdaten, Leistung'], ['betriebsenergie', 'Betriebsstoffe, Betriebsenergie'],
  ['ausstattung', 'Spezielle Ausstattung'], ['merkmale', 'Zusätzliche Merkmale'],
  ['vorschriften', 'Öffentlich-rechtliche Vorschriften'], ['bemerkungen', 'Bemerkungen']
];
const TASK_FIELDS = [
  ['bezeichnung', 'Aufgabe / Anlagenteil'], ['prueffrist', 'Prüfung: Frist'], ['pruefstelle', 'Prüfung: ausführende Stelle'],
  ['wartungsfrist', 'Wartung: Frist'], ['wartungsstelle', 'Wartung: ausführende Stelle'], ['grundlage', 'Grundlage / Hinweis']
];
const text = z.string().trim().max(2000).default('');
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const fields = list => Object.fromEntries(list.map(([name]) => [name, text]));
const taskSchema = z.object({ id, ...fields(TASK_FIELDS), gesetzlich: z.boolean().default(false) }).strict();
const assetSchema = z.object({ id, ...fields(ASSET_FIELDS), nummer: z.string().trim().max(40).default(''), name: z.string().trim().max(200).default(''), anzahl: z.string().trim().max(40).default(''), aufgaben: z.array(taskSchema).max(30).default([]) }).strict();
const schema = z.object({ version: z.literal(1).default(1), gemeinsam: z.object(Object.fromEntries(COMMON_FIELDS.map(([key]) => [key, z.string().trim().max(300).default('')]))).strict().default({}), anlagen: z.array(assetSchema).max(50).default([]) }).strict();
const invalid = message => Object.assign(new Error(message), { status: 400, code: 'BK_INPUT_INVALID' });

function parseBetriebskarteien(value) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw invalid('Bitte die Betriebskarteien prüfen: Texte höchstens 2.000 Zeichen, bis zu 50 Anlagen und 30 Aufgaben je Anlage.');
  const data = parsed.data;
  if (JSON.stringify(data).length > 150000) throw invalid('Die Betriebskarteien sind zu umfangreich. Bitte Angaben auf mehrere Anlagenunterlagen verteilen.');
  const ids = new Set(), numbers = new Set();
  for (const asset of data.anlagen) {
    if (ids.has(asset.id)) throw invalid('Eine Anlage ist doppelt vorhanden.');
    ids.add(asset.id);
    if (asset.nummer) {
      const number = asset.nummer.toLocaleLowerCase('de');
      if (numbers.has(number)) throw invalid('Jede Anlage benötigt eine eigene Anlagen-Nr.');
      numbers.add(number);
    }
    if (asset.anzahl && (!/^\d+(?:[.,]\d+)?$/.test(asset.anzahl) || Number(asset.anzahl.replace(',', '.')) <= 0)) throw invalid('Die Anzahl muss leer oder eine positive Zahl sein.');
    const tasks = new Set();
    for (const task of asset.aufgaben) {
      if (tasks.has(task.id)) throw invalid('Eine Prüf-/Wartungsaufgabe ist doppelt vorhanden.');
      tasks.add(task.id);
    }
  }
  return data;
}

// Suggestions remain a view until the user saves; reads never migrate project data.
function dataForProject(project = {}) {
  if (project.betriebskarteien !== undefined) return parseBetriebskarteien(project.betriebskarteien);
  return parseBetriebskarteien({ gemeinsam: { liegenschaft: project.liegenschaft || '' }, anlagen: [] });
}

function bkKind(entry = {}) {
  if (entry.dokumenttyp !== 'Betriebskartei') return null;
  if (/^BK\s*0?1\b/i.test(entry.titel || '')) return 'bk01';
  if (/^BK\s*0?2\b/i.test(entry.titel || '')) return 'bk02';
  return null;
}
function targets(matrix = [], plan = matrix) {
  return matrix.filter(entry => entry.aktiv && entry.export && bkKind(entry))
    .map(entry => ({ id: entry.id, kind: bkKind(entry), title: entry.titel, chapter: plan.find(node => node.matrixId === entry.id || node.id === entry.id)?.displayKapitel || entry.displayKapitel || entry.kapitel, category: CATEGORY }));
}
function resolveTarget(matrix, input, required = true) {
  const options = targets(matrix);
  const selected = options.filter(entry => entry.id === input.matrixDocumentId);
  if (selected.length === 1) return selected[0].id;
  if (!required) return '';
  throw Object.assign(new Error('Bitte die aktive BK01- oder BK02-Betriebskartei als Exportziel auswählen.'), { status: 409, code: 'BK_TARGET_REQUIRED' });
}
function configureTargets(matrix = []) {
  const result = structuredClone(matrix);
  const existing = ['bk01', 'bk02'].map(kind => result.filter(entry => bkKind(entry) === kind));
  if (existing.some(entries => entries.length > 1)) throw Object.assign(new Error('Mehrere BK01-/BK02-Ziele vorhanden. Bitte die Dokumentenmatrix zuerst eindeutig zuordnen.'), { status: 409 });
  const roots = result.filter(entry => entry.dokumenttyp === 'Kapitel' && !String(entry.kapitel).includes('.') && /betriebskartei/i.test(entry.titel || ''));
  if (roots.length > 1) throw Object.assign(new Error('Mehrere Betriebskarteien-Kapitel vorhanden. Bitte die Dokumentenmatrix prüfen.'), { status: 409 });
  const makeId = () => 'bk_' + crypto.randomBytes(12).toString('hex');
  let parent = roots[0];
  if (!parent && existing.some(entries => !entries.length)) {
    const rootNumbers = result.map(entry => Number(String(entry.kapitel || '').split('.')[0])).filter(Number.isFinite);
    const chapter = String(Math.max(0, ...rootNumbers) + 1);
    parent = { id: makeId(), kapitel: chapter, titel: 'Betriebskarteien', dokumenttyp: 'Kapitel', formularart: 'Struktur', ebene: 1, aktiv: true, export: true, pflicht: true, sortierung: Number(chapter) * 1000, quelle: 'System', leistungsbereich: 'Allgemein' };
    result.push(parent);
  }
  if (parent) { parent.aktiv = true; parent.export = true; }
  for (const [index, kind] of ['bk01', 'bk02'].entries()) {
    if (existing[index].length) { existing[index][0].aktiv = true; existing[index][0].export = true; continue; }
    let slot = 1;
    while (result.some(entry => String(entry.kapitel) === `${parent.kapitel}.${slot}`)) slot++;
    result.push({ id: makeId(), kapitel: `${parent.kapitel}.${slot}`, titel: kind === 'bk01' ? 'BK01 – Bestandsliste betriebstechnischer Anlagen' : 'BK02 – Anlagenbeschreibung', dokumenttyp: 'Betriebskartei', formularart: 'Tabelle', ebene: 2, aktiv: true, export: true, pflicht: true, sortierung: Number(parent.sortierung || 1000) + slot * 10, quelle: 'manuelle Eingabe', leistungsbereich: 'Allgemein' });
  }
  return result;
}
function assertPrintable(data) {
  if (!data.anlagen.length || data.anlagen.some(asset => !asset.nummer || !asset.name)) throw invalid('Bitte mindestens eine Anlage mit Anlagen-Nr. und Bezeichnung erfassen.');
  if (data.anlagen.some(asset => asset.aufgaben.some(task => task.gesetzlich && !task.grundlage))) throw invalid('Bitte für jede als gesetzlich gekennzeichnete Frist eine Grundlage angeben.');
}
function descriptionReference(plan = [], matrix = plan) {
  const entries = matrix.filter(entry => entry.aktiv && entry.export && entry.dokumenttyp === 'Anlagenbeschreibung' && !bkKind(entry));
  return entries.map(entry => { const node=plan.find(item=>item.matrixId===entry.id||item.id===entry.id); return node ? `Kapitel ${node.displayKapitel || node.kapitel}: ${node.titel}` : ''; }).filter(Boolean).join('\n');
}
function contentVersion(data, kind, target, reference, project = {}) {
  return crypto.createHash('sha256').update(JSON.stringify([data, kind, target, reference, project.projektname, project.projektnummer])).digest('hex');
}
module.exports = { CATEGORY, COMMON_FIELDS, ASSET_FIELDS, TASK_FIELDS, parseBetriebskarteien, dataForProject, bkKind, targets, resolveTarget, configureTargets, assertPrintable, descriptionReference, contentVersion };
