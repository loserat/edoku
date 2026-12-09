// Supplemental identifiers aid discovery; they never replace model/variant or file approval.
const { z } = require('zod');
const fields = ['gtin', 'gtinArt', 'bestellnummer', 'kennungsQuelle'];
function digits(value) { return typeof value === 'string' && /^[0-9\s-]*$/.test(value) ? value.replace(/[\s-]/g, '') : ''; }
function validGtin(value) {
  const code = digits(value);
  if (![8,12,13,14].includes(code.length) || /^0+$/.test(code)) return false;
  let sum = 0;
  for (let i = code.length - 2, weight = 3; i >= 0; i--, weight = 4 - weight) sum += Number(code[i]) * weight;
  return (10 - sum % 10) % 10 === Number(code.at(-1));
}
const canonicalGtin = value => validGtin(value) ? digits(value).padStart(14, '0') : null;
const schemas = {
  gtin: z.string().max(64).refine(value => !value.trim() || validGtin(value), 'EAN/GTIN benötigt 8, 12, 13 oder 14 Ziffern mit gültiger Prüfziffer.'),
  gtinArt: z.enum(['', 'unknown', 'product', 'packaging']),
  bestellnummer: z.string().max(200),
  kennungsQuelle: z.string().max(300)
};
function retained(row) { return Object.fromEntries(fields.filter(key => Object.hasOwn(row, key)).map(key => [key, row[key]])); }
function validatePatch(row) {
  const result = z.object(schemas).partial().safeParse(retained(row));
  if (!result.success) throw Object.assign(new Error('EAN/GTIN oder Kennungsart ist ungültig. Prüfziffer, Länge und die Auswahl Produkt/Verpackung prüfen.'), { status: 400, apiCode: 'INVALID_ARTICLE_IDENTIFIER' });
  return result.data;
}
function changed(next, old = {}) { const values = retained(next); validatePatch(Object.fromEntries(Object.entries(values).filter(([key,value]) => value !== old[key]))); return values; }
function compatible(candidate, row) {
  if (typeof candidate.gtin === 'string' && candidate.gtin.trim() && canonicalGtin(candidate.gtin) !== canonicalGtin(row?.gtin)) return false;
  if (candidate.gtinArt && candidate.gtinArt !== (row?.gtinArt || 'unknown')) return false;
  return typeof candidate.bestellnummer !== 'string' || !candidate.bestellnummer.trim() || candidate.bestellnummer.normalize('NFKC').trim().toLowerCase() === String(row?.bestellnummer || '').normalize('NFKC').trim().toLowerCase();
}
function discovery(manufacturer, model, rows) {
  const gtins = new Map(), orders = new Map(); let invalid = false;
  for (const row of rows) {
    if (row.gtin !== undefined && row.gtin !== null && typeof row.gtin !== 'string') invalid = true;
    if (typeof row.gtin === 'string' && row.gtin.trim()) {
      const canonical = canonicalGtin(row.gtin), role = ['product','packaging'].includes(row.gtinArt) ? row.gtinArt : 'unknown';
      if (!canonical) invalid = true;
      else if (!gtins.has(canonical + ':' + role)) gtins.set(canonical + ':' + role, { value: row.gtin, canonical, role, source: String(row.kennungsQuelle || '').slice(0,300) });
    }
    if (typeof row.bestellnummer === 'string' && row.bestellnummer.trim()) {
      const value = row.bestellnummer.trim();
      if (!orders.has(value)) orders.set(value, { value, source: String(row.kennungsQuelle || '').slice(0,300) });
    }
  }
  const productGtins = [...gtins.values()].filter(item => item.role === 'product');
  const conflict = productGtins.length > 1 || orders.size > 1 || new Set([...gtins.values()].map(item => item.canonical)).size < gtins.size;
  // Public product identifiers only: no project name, file path, source quote or description in external searches.
  const quote = value => '"' + String(value || '').normalize('NFKC').replace(/["\r\n]/g, ' ').trim().slice(0,200) + '"';
  const queries = [];
  if (!conflict) {
    for (const item of [...orders.values()].slice(0,1)) queries.push({ kind:'order_number', query:quote(manufacturer)+' '+quote(item.value) });
    for (const item of productGtins.slice(0,1)) queries.push({ kind:'product_gtin', query:quote(manufacturer)+' '+quote(digits(item.value)) });
  }
  if (manufacturer && model) queries.push({ kind:'model', query:quote(manufacturer)+' '+quote(model) });
  const query = queries[0]?.query;
  return { policy:'article_identifier_search_v1', gtins:[...gtins.values()].slice(0,3), orderNumbers:[...orders.values()].slice(0,3),
    moreIdentifiers:gtins.size > 3 || orders.size > 3, conflict, invalid, queries,
    ...(query ? { alternative:{ label:'Websuche · Reichelt + ausschreiben.de', url:'https://www.google.com/search?q='+encodeURIComponent('(site:ausschreiben.de OR site:reichelt.de OR site:cdn-reichelt.de) '+query), trust:'discovery_only' } } : {}) };
}
const discoverySchema = z.object({ policy:z.literal('article_identifier_search_v1'),
  gtins:z.array(z.object({value:z.string(),canonical:z.string(),role:z.enum(['product','packaging','unknown']),source:z.string()})).max(3),
  orderNumbers:z.array(z.object({value:z.string(),source:z.string()})).max(3), moreIdentifiers:z.boolean(),conflict:z.boolean(),invalid:z.boolean(),
  queries:z.array(z.object({kind:z.enum(['order_number','product_gtin','model']),query:z.string()})).max(3),
  alternative:z.object({label:z.string(),url:z.url(),trust:z.literal('discovery_only')}).optional()
});
module.exports = { fields, schemas, discoverySchema, changed, digits, validGtin, canonicalGtin, retained, validatePatch, compatible, discovery };
