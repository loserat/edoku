// Supplemental identifiers bind only a publisher's own visible product row.
// Never treat arbitrary leading zeroes, neighbouring rows or packaging GTINs
// as equivalent products. The original model and all stored values stay intact.
const { canonicalGtin } = require('./articleIdentifierService');
const compact = value => String(value || '').normalize('NFKC').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9äöü]/g, '');
const orderCode = value => String(value || '').normalize('NFKC').toUpperCase().replace(/\s/g, '');
function modelParts(value) {
  const text = String(value || '').normalize('NFKC').toLowerCase().replace(/ß/g, 'ss').trim();
  const match = text.match(/^(.*\d)\s+([^\d]+)$/);
  if (!match) return { base: compact(text), features: [] };
  const names = { sw: 'schwarz', schwarz: 'schwarz', gr: 'grau', grau: 'grau', ws: 'weiss', weiss: 'weiss', weiß: 'weiss', uv: 'uv' };
  const tokens = match[2].trim().split(/\s+/);
  if (tokens.some(token => !names[token]) || new Set(tokens.map(token => names[token])).size !== tokens.length) return { base: compact(text), features: [] };
  return { base: compact(match[1]), features: tokens.map(token => names[token]).sort() };
}
function sameModel(a, b) { return JSON.stringify(modelParts(a)) === JSON.stringify(modelParts(b)); }
function element(html, start, tag = 'div') {
  const text = html.slice(start, start + 16000), tags = new RegExp('<\\/?' + tag + '\\b[^>]*>', 'gi'); let depth = 0;
  for (const match of text.matchAll(tags)) {
    depth += /^<\//.test(match[0]) ? -1 : 1;
    if (depth === 0) return text.slice(0, match.index + match[0].length);
  }
  return null;
}
function identify(input, { text, linked }) {
  const { html, pageUrl, sourceUrl, model, manufacturer, storedArticleNumber, storedProductGtin } = input;
  const order = String(storedArticleNumber || '').trim(), gtin = canonicalGtin(storedProductGtin);
  if ((!order && !gtin) || !linked(html, pageUrl, sourceUrl).linked) return null;
  const mismatch = reason => ({ matched: false, reason, sourceGtins: [], via: 'retained_article_identity' });
  // Gira publishes six-/seven-digit order numbers, including a leading zero. Only
  // its selected row AND exact published product/PDF endpoints prove this
  // formatting. No numeric equivalence is introduced for other publishers.
  if (compact(manufacturer) === 'gira' && /^\d{4,6}$/.test(model) && order === model) {
    const page = new URL(pageUrl), pdf = new URL(sourceUrl), full = model.length === 6 ? '0' + model : model.padStart(6, '0');
    if (page.protocol !== 'https:' || page.hostname !== 'katalog.gira.de' || pdf.hostname !== 'api.katalog.gira.de'
      || pdf.protocol !== 'https:' || [page, pdf].some(url => url.username || url.password || url.port || url.search || url.hash)
      || !/^\/[a-z]{2}-[A-Z]{2}\/datenblatt\//.test(page.pathname) || page.pathname.split('/').at(-1) !== full
      || pdf.pathname !== '/api/datasheet/getPDF/' + page.pathname.split('/')[1].replace('-', '_') + '/' + full) return null;
    const rows = [...html.matchAll(/<div\b[^>]*class=["']([^"']*)["'][^>]*>/gi)].filter(match => {
      const classes = match[1].split(/\s+/); return classes.includes('active') && classes.includes('table-product-item');
    });
    if (rows.length !== 1) return mismatch('ambiguous_article_table');
    const row = element(html, rows[0].index); if (!row) return mismatch('product_table_layout_limit');
    const code = [...row.matchAll(/<div\b[^>]*class=["'][^"']*\bcms-col-ds-orderno\b[^"']*["'][^>]*>([^<]*)<\/div>/gi)];
    const ids = [...new Set(text(row).match(/\b\d{13,14}\b/g) || [])];
    if (code.length !== 1 || code[0][1].replace(/\s/g, '') !== full || ids.length !== 1 || !canonicalGtin(ids[0]) || !/\bEAN\b/.test(text(html))) return mismatch('stored_article_model_conflict');
    if (gtin && canonicalGtin(ids[0]) !== gtin) return mismatch('stored_product_gtin_conflict');
    return { matched: true, documentModel: full, sourceGtins: ids, via: 'selected_numeric_article_format' };
  }
  const hits = []; let limited = false;
  // Bounded leaf tables with explicitly labelled identity/description columns.
  for (const table of html.matchAll(/<table\b[^>]*>((?:(?!<table\b|<\/table\s*>)[\s\S])*)<\/table\s*>/gi)) {
    const raw = [...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi)];
    if (raw.length > 61) { if (text(table[0]).includes(order || storedProductGtin)) limited = true; continue; }
    const rows = raw.map(row => [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]\s*>/gi)].map(cell => cell[1]));
    const header = rows[0]?.map(cell => text(cell).trim()) || [];
    const idColumn = header.findIndex(label => /^(?:Art[.]?[-\s]*(?:Nr[.]?|nummer)|Artikelnummer|Article number|Order number|Bestellnummer)(?:\s*\/\s*(?:EAN|GTIN))?$/i.test(label));
    const modelColumn = header.findIndex(label => /^(?:Typ|Type|Modell|Model|Beschreibung|Description|Bezeichnung)$/i.test(label));
    if (idColumn < 0 || modelColumn < 0 || idColumn === modelColumn || header.length > 16) continue;
    for (const cells of rows.slice(1)) {
      if (cells.length !== header.length) continue;
      const identity = text(cells[idColumn]).trim().split(/\s+/), sourceOrder = identity[0];
      const gtins = [...new Set(identity.slice(1).filter(value => canonicalGtin(value)))];
      if (!(order && orderCode(sourceOrder) === orderCode(order) || gtin && gtins.some(value => canonicalGtin(value) === gtin))) continue;
      if (identity.slice(1).some(value => /^\d{13,14}$/.test(value) && !canonicalGtin(value))) return mismatch('stored_product_gtin_conflict');
      const label = text(cells[modelColumn].split(/<(?:a|div|ul)\b/i)[0]).trim();
      if (!sameModel(label, model)) return mismatch('stored_article_model_conflict');
      if (order && orderCode(sourceOrder) !== orderCode(order)) return mismatch('stored_article_number_conflict');
      if (gtins.length > 1 || gtin && !gtins.some(value => canonicalGtin(value) === gtin)) return mismatch('stored_product_gtin_conflict');
      // A family sheet can be shared by its visible variant table; the final
      // PDF must independently confirm this exact SKU/GTIN, never the heading alone.
      hits.push({ documentModel: sourceOrder, pageModel: label, sourceGtins: gtins });
    }
  }
  if (limited) return mismatch('product_table_layout_limit');
  if (hits.length > 1) return mismatch('ambiguous_article_table');
  return hits.length === 1 ? { matched: true, ...hits[0], via: 'retained_article_row' } : null;
}
module.exports = { identify, sameModel };
