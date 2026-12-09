const {publicationEvidence}=require('./catalogueVerificationService');
const {findArticleEvidence}=require('./genericProductEvidenceService');
const key=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/\s/g,'');
const SHEET_LABEL=/^(?:(?:technical|product)\s+)?data\s*sheet$|^(?:Technical data|Technische Daten|(?:Produkt)?datenblatt)$/i;
function publication(html,pageUrl,sourceUrl,id,targets){
 if(!targets.length||targets.some(t=>key(t.model)!==key(targets[0].model)||key(t.manufacturer)!==key(targets[0].manufacturer)))return null;
 return publicationEvidence(html,pageUrl,sourceUrl,id,{kind:'datasheet',model:targets[0].model});
}
function originalEvidence(extracted,targets,record){
 if(extracted.truncated||extracted.pages.length!==extracted.totalPages||!extracted.pages.length)return {matched:false,reason:extracted.error||'LIBRARY_PDF_INCOMPLETE'};
 const headers=[];
 for(const page of extracted.pages){
  for(const line of page.text.split('\n')){
   const parts=line.trim().split(/\s*\|\s*/);
   if(parts.length<4||!SHEET_LABEL.test(parts[0])||!/^\S{2,12}$/.test(parts[1]))continue;
   const id=parts[3].match(/^([a-z0-9][a-z0-9._/-]{1,79})(?=\s|$)/i)?.[1];
   headers.push({page:page.page,model:parts[2],id});
  }
  // Alternative explicit document/model metadata in a bounded header/footer.
  const lines=page.text.split('\n').map(s=>s.trim()).filter(Boolean),edge=lines.filter((_,i)=>i<8||i>=lines.length-6);
  const ids=edge.flatMap(s=>s.match(/^(?:Document\s*(?:ID|number)|Dokument(?:nummer|\s*ID))\s*:\s*([a-z0-9][a-z0-9._/-]{1,79})\s*$/i)?.[1]||[]);
  const models=edge.flatMap(s=>s.match(/^(?:Model|Modell|Type|Typ)\s*:\s*(.{1,100})$/i)?.[1]||[]);
  if(edge.some(s=>{const m=s.match(/^(?:Model|Modell|Model code|Modellcode)\s*:\s*(.{1,100})$/i);return m&&targets.some(t=>key(m[1])!==key(t.model));}))return {matched:false,reason:'LIBRARY_PDF_PUBLICATION_CONFLICT'};
  if(ids.length&&models.length){if(ids.length!==1||models.length!==1)return {matched:false,reason:'LIBRARY_PDF_PUBLICATION_AMBIGUOUS'};headers.push({page:page.page,model:models[0],id:ids[0]});}
 }
 if(!headers.length)return {matched:false,reason:'LIBRARY_PDF_PUBLICATION_UNCONFIRMED'};
 if(headers.some(h=>key(h.id)!==key(record.id)||targets.some(t=>key(h.model)!==key(t.model))))return {matched:false,reason:'LIBRARY_PDF_PUBLICATION_CONFLICT'};
 for(const t of targets){
  if(!t.storedArticleNumber&&!t.storedProductGtin)continue;
  const found=findArticleEvidence(extracted.pages,t.model),identity=found.evidence?.identity;
  if(t.storedArticleNumber&&(!identity?.sku||key(identity.sku)!==key(t.storedArticleNumber)))return {matched:false,reason:'library_order_number_unconfirmed'};
  if(t.storedProductGtin&&(!identity?.gtin||require('./articleIdentifierService').canonicalGtin(identity.gtin)!==t.storedProductGtin))return {matched:false,reason:'stored_product_gtin_conflict'};
 }
 return {matched:true,policy:'library_datasheet_v1',publicationId:record.id,part:record.part,headerPages:[...new Set(headers.map(h=>h.page))]};
}
module.exports={publication,originalEvidence};
