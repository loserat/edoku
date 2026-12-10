const {publicationEvidence}=require('./catalogueVerificationService');
const {findArticleEvidence}=require('./genericProductEvidenceService');
const key=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/\s/g,'');
const SHEET_LABEL=/^(?:(?:technical|product)\s+)?data\s*sheet$|^(?:Technical data|Technische Daten|(?:Produkt)?datenblatt)$/i;
function publication(html,pageUrl,sourceUrl,id,targets){
 if(!targets.length||targets.some(t=>key(t.model)!==key(targets[0].model)||key(t.manufacturer)!==key(targets[0].manufacturer)))return null;
 const record=publicationEvidence(html,pageUrl,sourceUrl,id,{kind:'datasheet',model:targets[0].model});
 if(!record)return null;
 const titleModels=record.title.replace(/^(?:(?:technical|product)\s+data(?:\s*sheet)?|data\s*sheet|technische\s+daten|(?:Produkt)?datenblatt)\s*(?:\(\.PDF\))?\s*(?:\[[a-z]{2}\])?\s+/i,'').split(/\s*,\s*/);
 const publishedModels=titleModels.length<=8&&titleModels.every(m=>/^[a-z][a-z0-9 ./_-]{1,79}$/i.test(m)&&/\d/.test(m))?titleModels:null;
 return {...record,...(publishedModels?{publishedModels}:{})};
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
  // Older published sheets put their document ID/revision and model list in
  // a page-numbered header. Bind the ENTIRE list to the same Library card,
  // rather than accepting a model mentioned elsewhere in a family document.
  const edgeLines=page.text.split('\n').map(s=>s.trim()).filter(Boolean);
  for(const line of [...edgeLines.slice(0,4),...edgeLines.slice(-6)]){
   let m=line.match(/^(\d{1,2})\s+([a-z0-9][a-z0-9._/-]{1,79})\s+Rev[.]\s+[a-z0-9]+\s*\|\s*(.{1,240})$/i);
   const reverse=!m&&line.match(/^(.{1,240})\s*\|\s*([a-z0-9][a-z0-9._/-]{1,79})\s+Rev[.]\s+[a-z0-9]+\s+(\d{1,2})$/i);
   if(reverse)m=[reverse[0],reverse[3],reverse[2],reverse[1]];
   if(!m)continue;
   const models=m[3].split(/\s*,\s*/);
   if(Number(m[1])!==page.page||!record.publishedModels||models.length!==record.publishedModels.length||models.map(key).sort().join('|')!==record.publishedModels.map(key).sort().join('|'))return {matched:false,reason:'LIBRARY_PDF_PUBLICATION_CONFLICT'};
   headers.push({page:page.page,model:targets[0].model,id:m[2]});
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
