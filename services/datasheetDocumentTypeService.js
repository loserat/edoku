const POLICY = 'manufacturer_datasheet_only_v3';
const catalogueWord = /\b(?:(?:(?:produkt|gesamt|haupt|system|liefer|hersteller|technischer)[ -]*)?katalog(?:e|ausz(?:ug|üge)|seiten)?|(?:(?:product|technical)[ -]*)?catalog(?:ue)?s?(?:\s+(?:extract|pages))?)(?=\b|\d{4}(?:\b|_))(?!\s*(?:no\.?|number|nummer|description|beschreibung)\b)/i;
const sheetWord = /\b(?:(?:produkt|technisches?)\s*[- ]?)?datenblatt\b|\b(?:product\s+|technical\s+)?data[ -]*sheet\b|\b(?:technische\s+daten|technical\s+data)\b/i;
const normalize = value => String(value || '').normalize('NFKC').replace(/[‐‑‒–—−]/g, '-').replace(/\s+/g, ' ').trim();
function catalogueLabel(value) { return catalogueWord.test(normalize(value)); }
function filename(url) { try { return decodeURIComponent(new URL(url).pathname.split('/').pop()); } catch { return ''; } }
function linkType(label, url) {
  if (catalogueLabel(label) || catalogueLabel(filename(url).replace(/[_-]/g, ' '))) return 'catalogue';
  if (sheetWord.test(normalize(label)) || /\/api\/datasheet\/getPDF\//i.test(url || '')) return 'datasheet';
  return 'unconfirmed';
}
function catalogueRecord(record = {}) {
  const provenance = record.assistantProvenance || record;
  const verification = provenance.reviewProductVerification || provenance.productVerification || record.productVerification;
  return Boolean(record.catalogueId || provenance.catalogueId || verification?.catalogue
    || verification?.inspectionScope === 'catalogue_article_rows' || catalogueLabel(record.title));
}
function inspect({ pages = [], linkLabel = '', sourceUrl = '', documentTitle = '', libraryPublication = null } = {}) {
  const headers = pages.slice(0, 2).flatMap(page => (() => {const lines=String(page.text || '').split('\n').map(normalize).filter(Boolean);return [...lines.slice(0,16),...lines.slice(-6)];})());
  const address = line => /^(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/\S*)?$/i.test(line) && !/\.(?:pdf|docx?)$/i.test(line);
  const catalogueHeader = headers.some(line => line.length <= 180 && !address(line) && catalogueLabel(line)
    && !/\b(?:siehe|see|weitere|further|refer|www\.)/i.test(line));
  if (catalogueHeader || catalogueLabel(documentTitle) || linkType(linkLabel, sourceUrl) === 'catalogue') {
    return { policy: POLICY, state: 'rejected', kind: 'catalogue', reason: 'CATALOGUE_NOT_ALLOWED' };
  }
  const otherDocument = /\b(?:brochure|broschüre|produktübersicht|product overview|selection guide|bedienungsanleitung|montageanleitung|operating instructions|installation instructions|user manual)\b/i;
  if (otherDocument.test(linkLabel) || headers.some(line => line.length <= 180 && otherDocument.test(line))) return {policy:POLICY,state:'unconfirmed',kind:'other',reason:'DATASHEET_TYPE_UNCONFIRMED'};
  const header = sheetWord.test(documentTitle) || headers.some(line => line.length <= 180 && sheetWord.test(line));
  if (header || libraryPublication || linkType(linkLabel, sourceUrl) === 'datasheet') {
    return { policy: POLICY, state: 'confirmed', kind: 'datasheet', via: header ? 'pdf_heading' : libraryPublication ? 'own_library_card' : 'own_download_label' };
  }
  return { policy: POLICY, state: 'unconfirmed', kind: 'unknown', reason: 'DATASHEET_TYPE_UNCONFIRMED' };
}
module.exports = { POLICY, inspect, catalogueLabel, catalogueRecord, linkType };
