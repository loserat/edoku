const { filterExportGeraetelisten } = require('./documentationPlanService');
const { deviceListFieldsForLeistungsbereich } = require('./geraetelistenService');
const { normalizeBrandschutz, BRANDSCHUTZ_REQUIRED_FIELDS } = require('./brandschutzService');
const materialPolicy = require('./documentationMaterialPolicy');

const POLICY = 'documentation_inputs_v1';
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
  if (material.source !== 'legacy_inventory') {
    add('source', 'Materialquelle', 1, material.recording === 'complete' ? 0 : 1);
    const exempt = ['excluded', 'not_used', 'out_of_scope', 'material_only'].reduce((n, key) => n + (material.counts?.[key] || 0), 0);
    const expected = Math.max(material.total, material.expectedRows || 0);
    add('materials', 'Materialzuordnung', expected - exempt, material.open + expected - material.total);
  }
  let deviceTotal = 0, deviceMissing = 0;
  for (const list of filterExportGeraetelisten(data.geraetelisten || [], areas, project)) {
    const required = deviceListFieldsForLeistungsbereich(list.leistungsbereich).filter(field => field.required);
    const rows = list.positionen.filter(row => !materialPolicy.historicalSample(row));
    if (!rows.length) { deviceTotal++; deviceMissing++; }
    for (const row of rows) for (const field of required) { deviceTotal++; if (!present(row[field.name])) deviceMissing++; }
  }
  add('devices', 'Geräteangaben', deviceTotal, deviceMissing);
  const firestops = areas.aktiv?.includes('Brandschutzabschottungen') ? normalizeBrandschutz(data.brandschutz).filter(row => row.aktiv) : [];
  const fireTotal = firestops.length * BRANDSCHUTZ_REQUIRED_FIELDS.length;
  const fireMissing = firestops.reduce((n, row) => n + BRANDSCHUTZ_REQUIRED_FIELDS.filter(field => !present(row[field])).length, 0);
  add('firestops', 'Brandschutz', fireTotal || (areas.aktiv?.includes('Brandschutzabschottungen') ? 1 : 0), firestops.length ? fireMissing : areas.aktiv?.includes('Brandschutzabschottungen') ? 1 : 0);
  add('facts', 'Einbaudaten und Voraussetzungen', facts.length, facts.filter(fact => fact.state !== 'confirmed').length);
  const answers = issues.filter(issue => issue.code === 'ANSWER_REQUIRED');
  add('answers', 'Offene Rückfragen', answers.length, answers.length);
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
  const complete = inputs.complete && documents.complete && pendingFiles === 0 && issues.length === 0;
  // Equal input/evidence weight prevents many filled device fields masking missing originals.
  const percent = Math.round(documents.total ? (inputs.percent + documents.percent) / 2 : inputs.percent);
  return { policy: POLICY, ...combined, percent: complete ? 100 : Math.min(99, percent), complete,
    data: inputs, documents: { ...documents, pending: coverage.pending || 0 }, review: { pending: pendingFiles, complete: pendingFiles === 0 }, checks };
}
function compactProgress(progress) {
  const { policy, percent, complete, data, documents, review } = progress;
  return { policy, percent, complete, data, documents, review, exportAffectsProgress: false };
}
module.exports = { POLICY, buildProgress, compactProgress };
