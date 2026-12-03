const { filterExportGeraetelisten } = require('./documentationPlanService');
const { deviceListFieldsForLeistungsbereich } = require('./geraetelistenService');
const { normalizeBrandschutz, BRANDSCHUTZ_REQUIRED_FIELDS } = require('./brandschutzService');
const materialPolicy = require('./documentationMaterialPolicy');
const targetKey = require('./questionResolutionService').key;

const POLICY = 'documentation_inputs_v3';
const present = value => String(value ?? '').trim().length > 0;
function count(total, missing) {
  missing = Math.min(total, Math.max(0, missing));
  return { total, done: total - missing, missing, complete: missing === 0,
    percent: !total ? 100 : missing ? Math.min(99, Math.round((total - missing) / total * 100)) : 100 };
}
// Input/evidence only. Generated PDFs, covers, TOC and export timestamps never earn points.
function buildProgress(data, { coverage = { articles: 0, approved: 0, pending: 0 }, issues = [], requirements = [], pendingFiles = 0, facts = [] } = {}) {
  const project = data.projekt || {}, areas = data.leistungsbereiche || { aktiv: [] };
  const checks = [];
  const add = (id, label, total, missing, kind = 'data') => {
    const value = count(total, missing);
    checks.push({ id, label, kind, ...value, applicable: total > 0, hint: total ? `${value.done}/${total} vollständig` : 'Nicht erforderlich' });
  };
  const fields = ['projektname', 'projektnummer', 'auftraggeber', 'liegenschaft', 'baumassnahme'];
  add('project', 'Projektstammdaten', fields.length, fields.filter(field => !present(project[field])).length);
  add('areas', 'Leistungsbereiche', 1, areas.aktiv?.length ? 0 : 1);
  const material = require('./materialImportService').summary({ ...data, projekt: project, geraetelisten: data.geraetelisten || [], leistungsbereiche: areas });
  const activeLists = filterExportGeraetelisten(data.geraetelisten || [], areas, project);
  const firestops = areas.aktiv?.includes('Brandschutzabschottungen') ? normalizeBrandschutz(data.brandschutz).filter(row => row.aktiv) : [];
  // Ein leerer Startbestand ist noch kein bekannter Dokumentationsumfang.
  // Manuell erfasste Positionen zählen ebenso wie ein vollständig erfasster Import.
  const hasInventory = activeLists.some(list => list.positionen.some(row => !materialPolicy.historicalSample(row) && (present(row.typ) || present(row.beschreibung))))
    || firestops.some(row => BRANDSCHUTZ_REQUIRED_FIELDS.some(field => present(row[field])))
    || coverage.articles > 0;
  const hasSource = material.recording === 'complete' && material.total === material.expectedRows;
  const missingScope = [...(!areas.aktiv?.length ? ['service_areas'] : []), ...(!hasSource && !hasInventory ? ['materials_or_inventory'] : [])];
  const scope = { known: missingScope.length === 0, missing: missingScope,
    label: missingScope.length ? 'Dokumentationsumfang noch offen' : 'Dokumentationsumfang erfasst' };
  if (material.source !== 'legacy_inventory') {
    add('source', 'Materialquelle', 1, material.recording === 'complete' ? 0 : 1);
    const exempt = ['excluded', 'not_used', 'out_of_scope', 'material_only'].reduce((n, key) => n + (material.counts?.[key] || 0), 0);
    const expected = Math.max(material.total, material.expectedRows || 0);
    add('materials', 'Materialzuordnung', expected - exempt, material.open + expected - material.total);
  }
  let deviceTotal = 0, deviceMissing = 0;
  for (const list of activeLists) {
    const required = deviceListFieldsForLeistungsbereich(list.leistungsbereich).filter(field => field.required);
    const rows = list.positionen.filter(row => !materialPolicy.historicalSample(row));
    if (!rows.length) { deviceTotal++; deviceMissing++; }
    for (const row of rows) for (const field of required) { deviceTotal++; if (!present(row[field.name])) deviceMissing++; }
  }
  add('devices', 'Geräteangaben', deviceTotal, deviceMissing);
  const fireTotal = firestops.length * BRANDSCHUTZ_REQUIRED_FIELDS.length;
  const fireMissing = firestops.reduce((n, row) => n + BRANDSCHUTZ_REQUIRED_FIELDS.filter(field => !present(row[field])).length, 0);
  add('firestops', 'Brandschutz', fireTotal || (areas.aktiv?.includes('Brandschutzabschottungen') ? 1 : 0), firestops.length ? fireMissing : areas.aktiv?.includes('Brandschutzabschottungen') ? 1 : 0);
  add('facts', 'Einbaudaten und Voraussetzungen', facts.length, facts.filter(fact => fact.state !== 'confirmed').length);
  // Fragen zählen nach ihrem fachlichen Ziel, nicht nach der Aufteilung im Chat.
  const answerTargets = new Set();
  for (const issue of issues.filter(issue => issue.code === 'ANSWER_REQUIRED')) {
    for (const target of issue.targets?.length ? issue.targets : [{ kind: 'legacy_question', id: issue.key }]) {
      const represented = ['material', 'material_source'].includes(target.kind) && material.source !== 'legacy_inventory'
        || target.kind === 'project' && fields.includes(target.field)
        || target.kind === 'device' && filterExportGeraetelisten(data.geraetelisten || [], areas, project).some(list => list.id === target.listId && list.positionen.some(row => Number(row.pos) === target.position) && deviceListFieldsForLeistungsbereich(list.leistungsbereich).some(field => field.name === target.field && field.required))
        || target.kind === 'requirement' && requirements.some(row => row.id === target.requirementId && row.applicable !== false)
        || target.kind === 'fact' && facts.some(fact => fact.key === target.key && targetKey(fact.subject) === targetKey(target.subject));
      if (!represented) answerTargets.add(targetKey(target));
    }
  }
  add('answers', 'Weitere offene Angaben', answerTargets.size, answerTargets.size);
  const counted = new Set(['PROJECT_FIELD_MISSING','SERVICE_AREA_MISSING','MATERIAL_IMPORT_INCOMPLETE','MATERIAL_ASSIGNMENT_OPEN','MATERIAL_SOURCE_MISSING','DEVICE_LIST_EMPTY','DEVICE_FIELD_MISSING','FIRESTOPS_MISSING','FIRESTOP_FIELD_MISSING','FACT_DEPENDENCY_MISSING','REQUIRED_DOCUMENT_MISSING','ANSWER_REQUIRED']);
  const other = issues.filter(issue => !counted.has(issue.code));
  add('validation', 'Weitere Prüfungen', other.length, other.length);
  add('datasheets', 'Datenblätter', coverage.articles, coverage.articles - coverage.approved, 'documents');
  const originals = requirements.filter(row => row.applicable !== false && row.scope !== 'internal' && !(row.category === 'Datenblätter' && (row.device || row.devices?.length)));
  add('documents', 'Weitere Pflichtunterlagen', originals.length, originals.filter(row => !row.fulfilled).length, 'documents');
  const summarize = kind => {
    const rows = checks.filter(row => row.kind === kind);
    return count(rows.reduce((n, row) => n + row.total, 0), rows.reduce((n, row) => n + row.missing, 0));
  };
  const inputs = summarize('data'), documents = summarize('documents');
  const combined = count(inputs.total + documents.total, inputs.missing + documents.missing);
  const complete = scope.known && inputs.complete && documents.complete && pendingFiles === 0 && issues.length === 0;
  // Equal input/evidence weight prevents many filled device fields masking missing originals.
  const ratio = part => part.total ? part.done / part.total : 1;
  const percent = Math.round(100 * (documents.total ? (ratio(inputs) + ratio(documents)) / 2 : ratio(inputs)));
  return { policy: POLICY, ...combined, scope, percent: scope.known ? (complete ? 100 : Math.min(99, percent)) : null, complete,
    data: inputs, documents: { ...documents, pending: coverage.pending || 0 }, review: { pending: pendingFiles, complete: pendingFiles === 0 }, checks };
}
function compactProgress(progress) {
  const { policy, scope, percent, complete, data, documents, review } = progress;
  return { policy, scope, percent, complete, data, documents, review, exportAffectsProgress: false };
}
module.exports = { POLICY, buildProgress, compactProgress };
