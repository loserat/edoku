// A downloaded manufacturer copy has weaker provenance than a publisher link.
// This verifier never invents that link; approval requires an explicit source review.
const {hasIdentifier}=require('./productDocumentMatchingService');
const {publisherNames,domainsFor}=require('./manufacturerSourcePolicy');
const {canonicalGtin}=require('./articleIdentifierService');
const code=value=>String(value||'').normalize('NFKC').replace(/[‐‑‒–—−]/g,'-').replace(/\s/g,'').toUpperCase();
function issuer(pages,target,profiles){
 const names=publisherNames(target.manufacturer,profiles),domains=domainsFor(target.manufacturer,profiles);
 return pages.some(page=>String(page.text||'').split('\n').some(line=>{
  const legal=/(?:©|copyright|\b(?:gmbh|aktiengesellschaft|limited|ltd\.?|inc\.?|s[.]?a[.]?)\b)/i.test(line);
  return legal&&names.some(name=>hasIdentifier(line,name))||domains.some(domain=>new RegExp('(?:^|[^a-z0-9.-])(?:www\\.)?'+domain.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:[/:\\s]|$)','i').test(line));
 }));
}
function productHeader(pages,model){
 const first=pages[0];if(!first||first.tableLayoutTruncated)return null;
 const keys={model:/^(?:typ|type|modell|model|extended product type)\s*:?$/i,sku:/^(?:bestellnummer|artikelnummer|product id|order number|part number)\s*:?$/i,gtin:/^(?:ean|gtin)\s*:?$/i};
 const values={};let conflict=false;
 for(const row of (first.tableLines||[]).slice(0,30)){
  if(row.cells.length!==2)continue;
  const [label,value]=row.cells.map(c=>c.text.trim());
  const key=Object.keys(keys).find(k=>keys[k].test(label));if(!key)continue;
  if(values[key]&&values[key]!==value)conflict=true;values[key]=value;
 }
 if(conflict||!values.model||code(values.model)!==code(model)||!values.sku||!canonicalGtin(values.gtin))return null;
 const property=/^(?:farbe|colou?r|breite|width|höhe|height|länge|length|spannung|voltage|leistung|power|rated (?:current|voltage)|nennstrom|bemessungsstrom|schutzart|degree of protection|product net (?:width|height|depth))\b/i;
 const variantText=(first.tableLines||[]).flatMap(row=>{if(row.cells.length!==2)return [];const [a,b]=row.cells.map(c=>c.text.trim());return property.test(a)?[a+': '+b]:property.test(b)?[b+': '+a]:[];}).join('\n');
 return {page:first.page,text:first.text,variantText,identity:values,strategy:'own_pdf_type_order_gtin'};
}
function inspect(extracted,targets,profiles){
 if(extracted.error||extracted.truncated||extracted.extraction&&!extracted.extraction.complete)return {reason:extracted.error||'PDF_FULL_READ_INCOMPLETE'};
 const type=require('./datasheetDocumentTypeService').inspect({pages:extracted.pages,sourceUrl:'',documentTitle:''});
 const first=extracted.pages[0]?.text||'';
 // Product-detail sheets are individual technical records, not catalogue pages.
 // Require their independently labeled type/order/GTIN tuple in the PDF itself.
 const headers=targets.map(t=>productHeader(extracted.pages,t.model));
 if(type.state!=='confirmed'&&type.reason!=='CATALOGUE_NOT_ALLOWED'&&headers.every(Boolean)&&/\b(?:PRODUCT[ -]DETAILS|Produktdetails)\b/i.test(first)&&/\b(?:Technical|Technische\s+Daten)\b/i.test(extracted.pages.map(p=>p.text).join('\n'))){Object.assign(type,{state:'confirmed',kind:'datasheet',via:'pdf_product_record'});delete type.reason;}
 if(type.state!=='confirmed')return {reason:type.reason,documentType:type};
 if(/\b(?:add to cart|in den warenkorb|inkl[.]?\s*(?:mwst|ust)|shopping cart|shopausdruck)\b/i.test(first))return {reason:'MERCHANT_PRINT_NOT_ALLOWED',documentType:type};
 if(!targets.every(t=>issuer(extracted.pages,t,profiles)))return {reason:'COPY_PUBLISHER_UNCONFIRMED',documentType:type};
 const conflict=targets.some(t=>{const names=publisherNames(t.manufacturer,profiles);return extracted.pages.some(p=>[...p.text.matchAll(/(?:^|\n)\s*(?:Hersteller|Manufacturer)\s*:\s*([^\n]+)/gi)].some(m=>!names.some(name=>hasIdentifier(m[1],name))));});
 if(conflict)return {reason:'manufacturer_conflict',documentType:type};
 const bound=targets.map((t,i)=>({...t,publisherNames:publisherNames(t.manufacturer,profiles),pdfOwnIdentity:true,...(headers[i]?{pdfIdentityEvidence:headers[i]}:{})}));
 const match=require('./productDocumentMatchingService').matchDocument({...extracted,pageText:'',sourceLinked:false,manual:false,targets:bound});
 for(let i=0;i<match.targets.length;i++){
  const target=targets[i],own=headers[i]||require('./genericProductEvidenceService').findArticleEvidence(extracted.pages,target.model).evidence;
  const ids=own?.identity;
  const skuConflict=target.storedArticleNumber&&(!ids?.sku||code(ids.sku)!==code(target.storedArticleNumber));
  const gtinConflict=target.storedProductGtin&&canonicalGtin(ids?.gtin)!==target.storedProductGtin;
  if(skuConflict||gtinConflict)Object.assign(match.targets[i],{state:'unclear',reason:gtinConflict?'document_product_gtin_conflict':'document_order_number_unconfirmed'});
 }
 match.state=match.targets.every(t=>t.state==='matched')?'matched':'unclear';
 return {match,documentType:type};
}
module.exports={inspect,issuer,productHeader};
