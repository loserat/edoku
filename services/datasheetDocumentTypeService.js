const POLICY = 'manufacturer_datasheet_only_v5';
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
function inspect({ pages = [], linkLabel = '', sourceUrl = '', documentTitle = '', libraryPublication = null, ownProductRecord = false } = {}) {
  const headers = pages.slice(0, 2).flatMap(page => (() => {const lines=String(page.text || '').split('\n').map(normalize).filter(Boolean);return [...lines.slice(0,16),...lines.slice(-6)];})());
  const address = line => /^(?:https?:\/\/|www[.])\S+(?:\s+\d+\s*\/\s*\d+)?$/i.test(line)
    ||/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/\S*)?(?:\s+\d+\s*\/\s*\d+)?$/i.test(line) && !/\.(?:pdf|docx?)$/i.test(line);
  // An explicit documents list is a set of references, not this PDF's title.
  // Require the independent own technical record before ignoring such labels.
  const reference = line => ownProductRecord && pages.slice(0,2).some(page=>{
    const rows=page.tableLines||[],start=rows.findIndex(r=>r.cells.length===1&&/^Documents$/i.test(r.cells[0].text.trim()));
    const label=normalize(line.replace(/[\uE000-\uF8FF]/g,''));
    return start>=0&&/[\uE000-\uF8FF]/.test(line)&&/^(?:Catalogue(?: Appendix)?|Operating manual|Dimensions|3D-STEP)$/i.test(label)
      &&rows.slice(start+1).some(r=>r.cells.length===2&&normalize(r.cells[0].text)===label&&/^[\uE000-\uF8FF]$/.test(r.cells[1].text.trim()));
  });
  const catalogueHeader = headers.some(line => line.length <= 180 && !address(line) && !reference(line) && catalogueLabel(line)
    && !/\b(?:siehe|see|weitere|further|refer|www\.)/i.test(line));
  if (catalogueHeader || catalogueLabel(documentTitle) || linkType(linkLabel, sourceUrl) === 'catalogue') {
    return { policy: POLICY, state: 'rejected', kind: 'catalogue', reason: 'CATALOGUE_NOT_ALLOWED' };
  }
  const otherDocument = /\b(?:brochure|broschüre|produktübersicht|product overview|selection guide|bedienungsanleitung|montageanleitung|operating instructions|installation instructions|user manual)\b/i;
  // An instructions leaflet listed in the scope of supply is not the title of
  // an independently bound technical product record. Actual manual headings stay blocked.
  const rows=pages[0]?.tableLines||[],technical=rows.findIndex(r=>r.cells.length===1&&/^Technical Data$/i.test(r.cells[0].text.trim()));
  const bundledManual=line=>ownProductRecord&&/^Installation instructions$/i.test(line)&&/^Product information$/i.test(rows[0]?.cells[0]?.text?.trim()||'')&&technical>4&&rows.slice(4,technical).some(r=>r.cells.length===1&&normalize(r.cells[0].text)===line);
  if (otherDocument.test(linkLabel) || otherDocument.test(documentTitle) || headers.some(line => line.length <= 180 && otherDocument.test(line)&&!bundledManual(line))) return {policy:POLICY,state:'unconfirmed',kind:'other',reason:'DATASHEET_TYPE_UNCONFIRMED'};
  const header = sheetWord.test(documentTitle) || headers.some(line => line.length <= 180 && !address(line) && !reference(line) && sheetWord.test(line));
  if (header || libraryPublication || linkType(linkLabel, sourceUrl) === 'datasheet') {
    return { policy: POLICY, state: 'confirmed', kind: 'datasheet', via: header ? 'pdf_heading' : libraryPublication ? 'own_library_card' : 'own_download_label' };
  }
  return { policy: POLICY, state: 'unconfirmed', kind: 'unknown', reason: 'DATASHEET_TYPE_UNCONFIRMED' };
}
module.exports = { POLICY, inspect, catalogueLabel, catalogueRecord, linkType };
