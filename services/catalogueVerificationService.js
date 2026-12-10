// A publication link is provenance, never an article decision. Article rows are
// evaluated independently after a bounded complete index of the original PDF.
const {pageContent,linkedPdf}=require('./manufacturerPageService');
const {variantProperties}=require('./genericProductEvidenceService');
const {variantFound,hasProductIdentifier}=require('./productDocumentMatchingService');
const CATALOGUE_POLICY='catalogue_article_rows_v1';
const INDEX_LIMITS=Object.freeze({pages:128,chars:2000000,evidencePages:12,evidenceChars:90000,pageChars:12000,cells:1200,cellChars:12000});
const modelKey=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/[\s\u2010-\u2015-]/g,'').replace(/,/g,'.');
const skuKey=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/\s/g,'');
const escaped=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function urlReference(raw,id){
 try{
  const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port&&u.port!=='443')return false;
  const keys=[...u.searchParams].filter(([key])=>/^(?:documentid|document|id|ref)$/i.test(key));
  if(keys.length)return keys.length===1&&skuKey(keys[0][1])===skuKey(id);
  return u.pathname.split('/').map(decodeURIComponent).some(segment=>skuKey(segment.replace(/\.pdf$/i,''))===skuKey(id));
 }catch{return false;}
}
function publicationEvidence(html,pageUrl,sourceUrl,id,options={}){
 if(!id||!urlReference(sourceUrl,id)||!linkedPdf(html,pageUrl,sourceUrl).linked)return null;
 const source=new URL(sourceUrl),part=[...source.searchParams].find(([key])=>key.toLowerCase()==='documentpartid')?.[1]||'';
 const blocks=[],stack=[];let tags=0;
 // Projected HTML has no scripts. Balanced bounded card/section scopes prevent
 // a different result card from lending its publication ID or catalogue label.
 for(const match of String(html).matchAll(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi)){
  if(++tags>10000)return null;
  const name=match[1].toLowerCase();if(!['div','article','li','section'].includes(name))continue;
  if(match[0][1]!=='/'){stack.push({name,start:match.index});continue;}
  if(stack.at(-1)?.name!==name)return null;
  const block=stack.pop(),end=match.index+match[0].length;
  if(end-block.start<=16000)blocks.push({html:String(html).slice(block.start,end),start:block.start,end});
 }
 const valid=blocks.flatMap(record=>{
  const block=record.html;
  if(!linkedPdf(block,pageUrl,sourceUrl).linked)return [];
  const visible=pageContent(block),text=visible.replace(/\s+/g,' ');
  const ids=[...text.matchAll(/\b(?:ID|Dokument(?:nummer|\s*ID)|Document\s*(?:ID|number)|Reference)\s*:\s*([a-z0-9][a-z0-9._/-]{1,79})\b/gi)].map(m=>m[1]);
  if(ids.length!==1||skuKey(ids[0])!==skuKey(id))return [];
  let title;
  if(options.kind==='datasheet'){
   const before=visible.split(/\b(?:ID|Dokument(?:nummer|\s*ID)|Document\s*(?:ID|number)|Reference)\s*:/i)[0];
   const lines=before.split('\n').map(s=>s.trim()).filter(s=>s&&!/^(?:PUBLIC|ÖFFENTLICH)$/i.test(s));
   if(lines.length!==1||lines[0].length>240||!hasProductIdentifier(lines[0],options.model)||! /\b(?:data\s*sheet|technical\s+data|datenblatt|technische\s+daten)\b/i.test(lines[0]))return [];
   const metadata=visible.slice(before.length).split('\n').map(s=>s.trim());
   if(!metadata.some(s=>/^(?:(?:technical|product)\s+)?data\s*sheet$|^(?:Technische Daten|(?:Produkt)?datenblatt)$/i.test(s)))return [];
   title=lines[0];
  }else if(! /\b(?:Katalog|Catalogue|Catalog|Catalogo)\b/i.test(text))return [];
  if(part&&!new RegExp('\\b(?:PART|Teil|Part\\s*ID)\\s*:\\s*'+escaped(part)+'(?=\\s|[,;]|$)','i').test(text))return [];
  return [{text,title,bytes:Buffer.byteLength(block),start:record.start,end:record.end}];
 }).sort((a,b)=>a.bytes-b.bytes);
 if(!valid.length)return null;
 // Nested wrappers share the same visible record. Distinct records with the
 // same ID are not made unique by choosing the first hit.
 const leaves=valid.filter(v=>!valid.some(other=>other!==v&&other.start>=v.start&&other.end<=v.end));
 if(leaves.length!==1)return null;
 return options.kind==='datasheet'?{id,part:part||null,title:leaves[0].title,policy:'library_datasheet_v1',kind:'manufacturer_library_datasheet'}:{id,part:part||null,policy:CATALOGUE_POLICY,kind:'manufacturer_catalogue_publication'};
}
const modelLabels=/^(?:Typ|Type|Modell|Model)$/i,skuLabels=/^(?:Bestell(?:nummer|\s*Nr\.?)|Artikel(?:nummer|\s*Nr\.?)|Article\s*(?:number|no\.?)|Order\s*(?:number|no\.?)|SKU|MPN|Part\s*(?:number|no\.?))$/i;
const explicitLabel=text=>({farbe:'color',colour:'color',color:'color',breite:'width',width:'width',höhe:'height',height:'height',länge:'length',length:'length',spannung:'voltage',voltage:'voltage',leistung:'power',power:'power','ip rating':'ip',schutzart:'ip',gtin:'gtin',ean:'gtin',hersteller:'manufacturer',manufacturer:'manufacturer',brand:'manufacturer'})[text.toLocaleLowerCase('de').trim()];
function sparseRows(pages,target){
 const hits=[];let limited=false,numberConflict=false,modelSeen=false;
 for(const page of pages){
  if(page.tableLayoutTruncated||page.textTruncated){limited=true;continue;}
  if((page.tableLines||[]).length>100){limited=true;continue;}
  let header=null;
  for(const row of page.tableLines||[]){
   const types=row.cells.filter(c=>modelLabels.test(c.text.trim())),skus=row.cells.filter(c=>skuLabels.test(c.text.trim()));
   if(types.length||skus.length){
    header=types.length===1&&skus.length===1&&skus[0].x>types[0].x+25?{model:types[0].x,sku:skus[0].x,attributes:row.cells.flatMap(c=>{const key=explicitLabel(c.text);return key?[{key,x:c.x}]:[]})}:null;continue;
   }
   if(!header)continue;
   const aligned=row.cells.filter(c=>Math.abs(c.x-header.model)<=4);
   const own=aligned.filter(c=>modelKey(c.text)===modelKey(target.model));
   if(!own.length)continue;modelSeen=true;
   const codes=row.cells.filter(c=>Math.abs(c.x-header.sku)<=4&&/^(?=.*\d)[a-z0-9][a-z0-9._/-]{2,79}$/i.test(c.text.trim()));
   if(own.length!==1||codes.length!==1){limited=true;continue;}
   if(target.storedArticleNumber&&skuKey(codes[0].text)!==skuKey(target.storedArticleNumber)){numberConflict=true;continue;}
   const attributes={};let conflicting=false;
   for(const label of header.attributes){
    const values=row.cells.filter(c=>Math.abs(c.x-label.x)<=4);
    if(values.length>1){conflicting=true;break;}
    if(values.length===1){if(Object.hasOwn(attributes,label.key)){conflicting=true;break;}attributes[label.key]=values[0].text;}
   }
   if(conflicting){limited=true;continue;}
   hits.push({page:page.page,model:own[0].text,sku:codes[0].text,attributes,
    // Only explicit own-row attributes supply variant values. No inherited
    // cells, neighboring descriptions or barcode/order-number digits.
    variantText:Object.entries(attributes).filter(([key])=>!['gtin','manufacturer'].includes(key)).map(([key,value])=>key+': '+value).join('\n')});
  }
 }
 return limited?{state:'limited',reason:'product_table_layout_limit'}:hits.length>1?{state:'ambiguous',reason:'ambiguous_article_table'}:hits.length?{state:'matched',evidence:hits[0]}:{state:'not_found',reason:numberConflict&&modelSeen?'catalogue_article_number_conflict':'article_not_confirmed'};
}
function matchCatalogue(extracted,targets,publication){
 const index=extracted.catalogue;
 const complete=publication?.id&&Array.isArray(index?.selectedPages)&&Array.isArray(extracted.pages)&&Number.isInteger(extracted.totalPages)&&extracted.totalPages>0&&Number.isInteger(index.charsIndexed)&&index.charsIndexed<=INDEX_LIMITS.chars&&new Set(index.selectedPages).size===index.selectedPages.length&&index.selectedPages.every(n=>Number.isInteger(n)&&n>=1&&n<=extracted.totalPages)&&index?.policy===CATALOGUE_POLICY&&index.indexComplete===true&&index.pagesIndexed===extracted.totalPages&&extracted.totalPages<=INDEX_LIMITS.pages&&index.selectedTextComplete===true&&index.selectedPages.length<=INDEX_LIMITS.evidencePages&&extracted.pages.length===index.selectedPages.length&&extracted.pages.every(p=>index.selectedPages.includes(p.page));
 const results=targets.map((target,i)=>{
  const found=complete?sparseRows(extracted.pages,target):{state:'limited',reason:extracted.error||index?.reason||'CATALOGUE_INDEX_INCOMPLETE'};
  const own=found.evidence,brand=index?.manufacturerMatched?.[i]===true;
  const manufacturerConflict=own?.attributes.manufacturer&&!target.publisherNames.some(name=>modelKey(name)===modelKey(own.attributes.manufacturer));
  const expectedGtin=target.storedProductGtin,actualGtin=own?.attributes.gtin;
  const gtinConflict=expectedGtin&&actualGtin&&require('./articleIdentifierService').canonicalGtin(actualGtin)!==expectedGtin;
  const properties=own&&variantProperties(target.variant,own.attributes);
  const variant=Boolean(own)&&(!target.variant||properties===true||properties!==false&&String(target.variant).split(/\s*[·;]\s*/).every(part=>variantFound(own.variantText,part)));
  const reason=found.state!=='matched'?found.reason:manufacturerConflict?'manufacturer_conflict':!brand?'manufacturer_not_in_pdf':gtinConflict?'stored_product_gtin_conflict':!variant?'variant_not_confirmed':null;
  return {listId:target.listId,position:target.position,manufacturer:target.manufacturer,model:target.model,variant:target.variant||'',
   ...(own?{documentModel:own.sku,evidenceStrategy:'positioned_catalogue_row'}:{}),state:reason?'unclear':'matched',reason,
   manufacturerMatched:brand&&!manufacturerConflict,manufacturerEvidence:brand?'catalogue_pdf_text':null,articleMatched:found.state==='matched',variantMatched:variant,variantRequired:Boolean(target.variant),via:own?'catalogue_article_table':null,page:own?.page||null,
   excerpt:own?('Typ: '+own.model+'; Bestellnummer: '+own.sku).slice(0,140):''};
 });
 return {state:results.length&&results.every(t=>t.state==='matched')?'matched':'unclear',targets:results,totalPages:extracted.totalPages,pagesChecked:extracted.pages.length,
  // The article scope is explicit; selected pages are never represented as a
  // complete extraction/review of the whole publication.
  truncated:Boolean(extracted.truncated),inspectionScope:'catalogue_article_rows',catalogue:{...index,publicationId:publication.id,part:publication.part,manufacturerMatched:undefined},fullTextReturned:false};
}
module.exports={CATALOGUE_POLICY,INDEX_LIMITS,modelKey,publicationEvidence,sparseRows,matchCatalogue};
