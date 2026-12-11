const {dimensionEvidence,oboPlmDimensions}=require('./productDimensionEvidenceService');
const normal=value=>String(value||'').normalize('NFKC').toLocaleLowerCase('de').replace(/[®™]/g,'').replace(/ß/g,'ss');
const plain=value=>normal(value).replace(/[^a-z0-9äöü]/g,'');
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const millimetres=value=>Number(String(value).replace(/(?<=\d)\.(?=\d{3}(?:[.,]|$))/g,'').replace(',','.'));
function identifierPattern(id){
 const code=normal(id).trim();
 return [...code].map((c,i)=>/\s|-/.test(c)?'[ \\t-]*':escape(c)+(/[\p{L}\p{N}]/u.test(c)&&/[\p{L}\p{N}]/u.test(code[i+1]||'')?'[ \\t]*':'')).join('');
}
function hasIdentifier(text,id){
 if(!id)return false;
 return new RegExp('(?<![\\p{L}\\p{N}])'+identifierPattern(id)+'(?![\\p{L}\\p{N}])','iu').test(normal(text));
}
// Attached product components belong to the identifier, unlike a separated
// brand/label or ordinary prose. Keep the general text matcher unchanged.
function hasProductIdentifier(text,id){
 if(!id)return false;
 return new RegExp('(?<![\\p{L}\\p{N}])(?<![\\p{L}\\p{N}][-/_.\\u2010-\\u2015][ \\t]*)'+identifierPattern(id)+'(?![\\p{L}\\p{N}]|[-/_.\\u2010-\\u2015][ \\t]*[\\p{L}\\p{N}])','iu').test(normal(text));
}
const label=/(?<![\p{L}])(?:art(?:ikel)?[.\s-]*(?:nr\.?|nummer|no\.?)|best(?:ell|\.)[.\s-]*(?:nr\.?|nummer|code)|order\s*(?:no\.?|number)|article\s*(?:no\.?|number)|catalog(?:ue)?\s*(?:no\.?|number)|katalognummer|item\s*(?:no\.?|number)|r[eé]f[eé]rence|modellcode|model\s+code|modell(?:[.\s-]*(?:nr\.?|nummer))?|model|typ(?:e)?|produktname|product\s*(?:name|code)|codul\s+modelului|cod\s+de\s+catalog|12nc|sku|mpn)(?![\p{L}])\s*\)?\s*[:#-]?\s*([^\n]{1,100})/giu;
function labeledIds(text){return [...String(text).matchAll(label)].map(m=>{
 let value=m[1];
 // Common PDF layout: Item number | GTIN, then article | GTIN on the next row.
 if(/^\s*(?:GTIN|EAN)\s*$/i.test(value))value+=' '+(String(text).slice(m.index+m[0].length).match(/^[ \t]*\n[ \t]*([^\n]{1,120})/)?.[1]||'');
 const strict=/^(?:modellcode|model\s+code|codul\s+modelului|cod\s+de\s+catalog|katalognummer|best\.)/i.test(m[0]);
 return {text:value,index:m.index,...(strict?{strict:true}:{} )};
});}
function labeledGtins(text){
 const result=[];
 for(const m of String(text).matchAll(/\b(?:GTIN|EAN)\b[^\n]{0,100}(?:\n[^\n]{0,120})?/gi))
  for(const n of m[0].matchAll(/(?<![\p{L}\p{N}])\d{13,14}(?![\p{L}\p{N}])/gu))result.push(n[0]);
 return [...new Set(result)];
}
function equivalentSkuGtinEvidence(pages,target,current,publishers){
 const sku=target.documentModel||target.model,expected=target.sourceGtins?.length===1?target.sourceGtins[0]:null;
 if(!current||!/^\d{4,12}$/.test(sku)||!/^\d{13,14}$/.test(expected||''))return null;
 const candidates=[];
 for(const page of pages){
  // "Packaging type" is a different property, not an identity label "Type".
  // Only an explicitly headed identity field can bind/contradict this block.
  const ids=labeledIds(page.text).filter(id=>/^[ \t]*$/.test(page.text.slice(page.text.lastIndexOf('\n',id.index-1)+1,id.index))),own=ids.some(id=>plain(id.text)===sku&&hasProductIdentifier(id.text,sku));
  if(!own)continue;
  // Only another unequivocal block for the SAME complete SKU is equivalent.
  // A different model/SKU or named manufacturer cannot be skipped to borrow GTIN.
  if(ids.some(id=>plain(id.text)!==sku||!hasProductIdentifier(id.text,sku))||[...page.text.matchAll(/\b(?:Hersteller|Manufacturer)\s*:\s*([^\n]{1,100})/gi)].some(m=>!publishers.some(name=>hasIdentifier(m[1],name))))return null;
  const gtins=labeledGtins(page.text);
  if(!gtins.length)continue;
  if(gtins.length!==1||gtins[0]!==expected)return null;
  if(target.variant&&!String(target.variant).split(/\s*[·;]\s*/).every(part=>variantFound(page.text,part)||dimensionEvidence(page.text,part,target)))return null;
  candidates.push(page);
 }
 // Keep the original article's variant evidence as an additional constraint.
 // The selected page itself binds both its SKU and the source-confirmed GTIN.
 return candidates.length?{...current,page:candidates[0].page,text:candidates[0].text,variantText:current.variantText??current.text}:null;
}
function primaryArticle(text){
 return labeledIds(text).find(x=>!/^\s*(?:EUR\b|Preis\b|Price\b|Raum\b|Room\b|Anzahl\b|Quantity\b|GTIN\s*$|EAN\s*$)/i.test(x.text));
}
function tableArticle(text,id){
 const lines=String(text).split('\n');
 for(let i=0;i<lines.length;i++){
  const columns=lines[i].trim().split(/\s{2,}/);
  const index=columns.findIndex(c=>/^(?:Bestell[.\s-]*(?:Nr\.?|nummer)|Art(?:ikel)?[.\s-]*(?:Nr\.?|nummer|No\.?)|Item\s*(?:number|No\.?)|Article\s*(?:number|No\.?))$/i.test(c));
  if(columns.length<2||columns.length>32||index<0)continue;
  const rows=[];
  for(let j=i+1;j<Math.min(lines.length,i+51);j++){
   if(!lines[j].trim())continue;
   const cells=lines[j].trim().split(/\s{2,}/);
   if(cells.length!==columns.length)break;
   rows.push({cells,line:lines[j]});
  }
  const selected=rows.find(x=>plain(x.cells[index])===plain(id)&&hasIdentifier(x.cells[index],id));
  if(selected)return {text:[lines[i],selected.line].join('\n'),single:rows.length===1};
 }
 return null;
}
function giraOrderRow(text,target){
 const model=target.documentModel||target.model;
 if(plain(target.manufacturer)!=='gira'||!/^\d{6,7}$/.test(model)||!target.pageArticleConfirmed)return null;
 if(/Specification\s+Order No\.\s+Packing unit[^\n]*[\s\S]{0,80}?\bEAN\b/.test(text)){
  const rows=[...String(text).matchAll(/^(.{1,100}?)[ \t]+(\d{4})[ \t]+(\d{2,3})[ \t]+\d+(?:\/\d+){0,3}[ \t]+\d+(?:[.,]\d+)?[ \t]+\d{2}[ \t]+(\d{13})[ \t]*$/gm)].filter(m=>m[2]+m[3]===model);
  return rows.length===1?{text:rows[0][0]+'\nEAN: '+rows[0][4],variantText:rows[0][1]}:null;
 }
 if(!/Bestell-Nr\.[^\n]*EAN/.test(text))return null;
 const rows=[...String(text).matchAll(/^(\d{4})[ \t]+(\d{2,3})[ \t]+[^\n]*?\b(\d{13})\b[^\n]*$/gm)]
  .filter(m=>m[1]+m[2]===model);
 return rows.length===1?{text:rows[0][0]+'\nEAN: '+rows[0][3]}:null;
}
function telegaertnerOrderRow(text,target){
 const brand=plain(target.manufacturer).normalize('NFKD').replace(/\p{M}/gu,'');
 const id=String(target.documentModel||target.model||'');
 if(!['telegartner','telegaertner'].includes(brand)||!target.pageArticleConfirmed||! /^(?:\d{9}|J\d{5}[A-Z]\d{4})$/i.test(id))return null;
 // The bilingual product table stacks current and legacy order numbers in
 // one cell. Packaging tables and free mentions cannot establish this binding.
 const header=/\bBestell-Nr\.\s+Order\s+no\s+Bezeichnung\s+Description\s+Barcode\s+EAN\s+13\s+Farbe\s+Colour\s+VPE\s+PU[ \t]*\r?\n/gi;
 const rows=[],currentIds=[],legacyIds=[];
 for(const h of String(text).matchAll(header)){
  const tail=String(text).slice(h.index+h[0].length);
  const end=tail.search(/\bBestell-Nr\.|Telegärtner\s+Karl/i);
  const block=tail.slice(0,Math.min(end<0?tail.length:end,6000));
  const starts=[...block.matchAll(/^(\d{9})[ \t]*\r?$/gm)];
  if(starts.length>50)return null;
  for(let i=0;i<starts.length;i++){
   const lines=block.slice(starts[i].index,starts[i+1]?.index??block.length).trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   currentIds.push(starts[i][1]);
   const legacy=lines[1]?.match(/^(J\d{5}[A-Z]\d{4})\b/i)?.[1];
   if(legacy)legacyIds.push(legacy.toUpperCase());
   if(lines.length<2||lines.length>3)continue;
   const cells=lines[1].match(/^(J\d{5}[A-Z]\d{4})[ \t]{2,}([^\n]{1,160}?)[ \t]{2,}(\d{13})[ \t]{2,}([^\n]{1,60})$/i);
   if(!cells)continue;
   const quantity=/^[1-9]\d{0,3}$/.test(cells[4]);
   if(quantity?lines.length!==2:lines.length!==3||! /^[\p{L} .-]+$/u.test(cells[4])||! /^[\p{L} .-]+[ \t]{2,}[1-9]\d{0,3}$/u.test(lines[2]))continue;
   const variantText=[cells[2],...(quantity?[]:[cells[4],lines[2].replace(/[ \t]{2,}\d+$/,'')])].join('\n');
   rows.push({current:starts[i][1],legacy:cells[1].toUpperCase(),text:h[0].trim()+'\n'+lines.join('\n'),variantText});
  }
 }
 const selected=rows.filter(row=>row.current===id||row.legacy===id.toUpperCase());
 if(selected.length!==1)return null;
 const row=selected[0];
 return currentIds.filter(x=>x===row.current).length===1&&legacyIds.filter(x=>x===row.legacy).length===1?{text:row.text,variantText:row.variantText}:null;
}
function conduitTable(text,id,family){
 // The same explicitly labeled split-SKU layout is used for mounting parts.
 // Packaging/weight values are not diameters or dimensions.
 if(id&&/^\d{8}$/.test(id)&&/Art[.-]*Nr\.?\s*:[^\n]*Type\s+Inhalt\s+VPE\s+Gewicht/i.test(text)){
  const rows=[...String(text).matchAll(/^(\d{3})[ \t]+(\d{2})[ \t]+(\d{3})[ \t]+(\d{2,3})[ \t]+\d+[ \t]+STK[ \t]+\d+(?:[.,]\d+)?[^\n]*/gm)].filter(m=>m[1]+m[2]+m[3]===id);
  if(rows.length===1)return {article:id,nominalSize:Number(rows[0][4]),text:rows[0][0]};
  if(rows.length>1)return null;
 }
 const inner=/Art[.-]*Nr\.?\s*:[^\n]*Type[^\n]*Innen\s*Ø\s*Außen\s*Ø/i.test(text);
 const outer=/Art[.-]*Nr\.?\s*:[^\n]*Type[^\n]*Außen\s*Ø[^\n]*Inhalt/i.test(text);
 if(!inner&&!outer)return null;
 const rows=[];
 for(const m of String(text).matchAll(/^(\d{3})[ \t]+(\d{2})[ \t]+(\d{3})[ \t]+(\d+)[ \t]+(\d+(?:[.,]\d+)?)[ \t]+(\d+(?:[.,]\d+)?)[^\n]*/gm)){
  const article=m[1]+m[2]+m[3];
  if(id?article===id:Number(m[4])===family?.nominalSize)rows.push({article,nominalSize:Number(m[4]),text:m[0]+(inner?'\nAußen × Innen '+m[6]+' × '+m[5]+' mm':'\nAußen Ø '+m[5]+' mm')});
 }
 return rows.length===1?rows[0]:null;
}
function verticalProductTable(text,id){
 const lines=String(text).split('\n').map(x=>x.trim()).filter(Boolean);
 const sku=String(text).match(/Artikelnummer\s*:\s*(\d{6,})/i)?.[1];
 if(!sku||new Set([...String(text).matchAll(/Artikelnummer\s*:\s*(\d{6,})/gi)].map(x=>x[1])).size!==1)return null;
 for(let i=0;i<lines.length-2;i++)if(/^Artikelnummer$/i.test(lines[i])&&/^Typ$/i.test(lines[i+1])){
  const at=lines.findIndex((x,j)=>j>i+1&&j<i+25&&x===sku);
  if(at>i&&hasIdentifier(lines[at+1],id)&&plain(lines[at+1])===plain(id))return text;
 }
 return null;
}
function verticalDimensions(text){
 const lines=String(text).split('\n').map(x=>x.trim()).filter(Boolean);
 for(let i=0;i<lines.length-4;i++)if(/^Abmessungen$/i.test(lines[i])&&/^Länge$/i.test(lines[i+1])&&/^Breite$/i.test(lines[i+2])&&!/^Höhe$/i.test(lines[i+3])){
  const l=lines[i+3].match(/^(\d+(?:[.,]\d+)?)\s*mm$/i)?.[1],b=lines[i+4].match(/^(\d+(?:[.,]\d+)?)\s*mm$/i)?.[1];
  if(l&&b)return `Länge: ${l} mm\nBreite: ${b} mm`;
 }
 for(let i=0;i<lines.length-6;i++)if(/^Abmessungen$/i.test(lines[i])&&/^Länge$/i.test(lines[i+1])&&/^Breite$/i.test(lines[i+2])&&/^Höhe$/i.test(lines[i+3])){
  const numbers=lines.slice(i+4,i+7).map(x=>x.match(/^(\d[\d.,]*)\s*mm$/i)?.[1]);
  if(numbers.every(Boolean)){
   const n=x=>x.replace(/(?<=\d)\.(?=\d{3}(?:[.,]|$))/g,'').replace(',','.');
   const [l,b,h]=numbers.map(n);return 'Länge × Breite × Höhe '+l+' × '+b+' × '+h+' mm\nHöhe × Breite '+h+' × '+b+' mm';
  }
 }
 return '';
}
const colorGroups=[['weiß','weiss','white','blanc','wit'],['schwarz','black','noir','zwart'],['grau','grey','gray','gris','grijs'],['rot','red','rouge','rood'],['blau','blue','bleu','blauw']];
function variantFound(text,variant){
 if(!variant)return true;
 const planarLabels=String(variant).match(/^(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)\s*mm\s*\(\s*L\s*[×x]\s*B\s*\)$/i);
 if(planarLabels){
  const values=label=>[...String(text).matchAll(new RegExp('(?:^|\\n)\\s*'+label+'\\s*:?\\s*(\\d+(?:[.,]\\d+)?)\\s*mm\\b','gi'))].map(m=>millimetres(m[1]));
  const l=values('Länge'),b=values('Breite');return l.length>0&&b.length>0&&l.every(n=>n===millimetres(planarLabels[1]))&&b.every(n=>n===millimetres(planarLabels[2]));
 }
 const pair=String(variant).match(/^Höhe\s+(\d+(?:[.,]\d+)?)\s*mm,\s*Breite\s+(\d+(?:[.,]\d+)?)\s*mm$/i);
 if(pair){const n=x=>x.replace(',','.').replace(/\.0+$/,'');const pattern='Höhe\\s+H\\s*x\\s*Breite\\s+B\\s*:\\s*'+escape(n(pair[1]))+'(?:[.,]0+)?\\s*x\\s*'+escape(n(pair[2]))+'(?:[.,]0+)?\\s*mm\\b';return new RegExp(pattern,'i').test(text);}
 const parts=String(variant).split(/\s*[·;]\s*/).filter(Boolean);
 if(!parts.length||parts.some(x=>!plain(x)))return false;
 return parts.every(part=>{
  const group=colorGroups.find(g=>g.map(normal).includes(normal(part)));
  if(group)return group.some(x=>new RegExp('(?<![\\p{L}])'+escape(normal(x))+'(?![\\p{L}])','iu').test(normal(text)));
  const dimension=value=>normal(value).replace(/[×✕]/g,'x').replace(/(\d),(?=\d)/g,'$1.').replace(/(\d+)\.0+(?![0-9])/g,'$1').replace(/[^a-z0-9äöü.]/g,'');
  const needle=dimension(part),haystack=dimension(text);
  const planar=needle.match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)mm$/);
  if(planar&&new RegExp('(?<![0-9.])'+escape(planar[1])+'x'+escape(planar[2])+'x[0-9]+(?:\\.[0-9]+)?mm(?![a-z0-9])').test(haystack))return true;
  // Numeric dimensions must not match a larger conductor count/size (1x16 vs 11x16).
  return new RegExp((/^\d/.test(needle)?'(?<![0-9.])':'')+escape(needle)+(/\d$/.test(needle)?'(?![0-9.])':'')).test(haystack);
 });
}
// NIEDAX describes the usable width of KTUM arms as their support length.
// Only that named family/label may resolve the legacy project wording "mm breit".
function cantileverVariantFound(text, variant, target) {
 if (plain(target.manufacturer) !== 'niedax' || !/^KTUM\s+\d+(?:\s+(?:F|E3|E5))?$/i.test(target.model)) return false;
 const expected=String(variant).match(/^(\d+(?:[.,]\d+)?)\s*mm\s+breit$/i);
 if (!expected || !hasIdentifier(text,target.documentModel||target.model)) return false;
 const values=[...String(text).matchAll(/Auflagelänge\s+L\s*:\s*(\d+(?:[.,]\d+)?)\s*mm\b/gi)].map(m=>Number(m[1].replace(',','.')));
 return values.length>0 && values.every(n=>n===Number(expected[1].replace(',','.')));
}
function rawVariantFound(text,variant,target){
 if(plain(target.manufacturer)!=='niedax'||!/^RAW\s+\d+\.\d+$/i.test(target.model)||!hasIdentifier(text,target.model))return false;
 const expected=String(variant).match(/^(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)\s*mm\s*\(\s*H\s*[×x]\s*B\s+innen\s*\)\s*,\s*Gesamtbreite\s+(\d+(?:[.,]\d+)?)\s*mm$/i);
 if(!expected)return false;
 const inner=[...String(text).matchAll(/Höhe\s+H\s*[×x]\s*Breite\s+B\s*\(innen\)\s*:\s*(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)\s*mm\b/gi)];
 const total=[...String(text).matchAll(/Gesamtbreite\s+B1\s*:\s*(\d+(?:[.,]\d+)?)\s*mm\b/gi)];
 const n=millimetres;
 return inner.length>0&&total.length>0&&inner.every(m=>n(m[1])===n(expected[1])&&n(m[2])===n(expected[2]))&&total.every(m=>n(m[1])===n(expected[3]));
}
function zz330TradeNameTarget(target) {
 return /^zappzimmermann(?:gmbh)?$/.test(plain(target.manufacturer))
  && normal(target.model).replace(/[ \t]/g,'')==='zz330'
  && !target.documentModel && !target.systemModel && !String(target.variant||'').trim();
}
function zz330TradeNameEvidence(pages,target) {
 if(!zz330TradeNameTarget(target))return null;
 const expected='zz330brandschutzschaum',names=[];
 for(const page of pages)for(const match of page.text.matchAll(/(?:^|\n)[ \t]*Handelsname[ \t]*:[ \t]*([^\n]{1,200})/gi))names.push({page,match});
 // A matching mention in a different product's sheet is not a product identity.
 if(!names.length||names.some(({match})=>plain(match[1])!==expected))return null;
 for(const {page,match} of names){
  const heading=page.text.split('\n').map(line=>line.trim()).filter(Boolean).slice(0,8);
  if(heading.some(line=>plain(line)===expected)&&heading.some(line=>/^Technisches\s+Datenblatt$/i.test(line))&&hasIdentifier(match[1],target.model)){
   return {page:page.page,text:match[0]};
  }
 }
 return null;
}
function labeledProductHeadingEvidence(pages,target) {
 const id=target.documentModel||target.model;
 if(plain(id).length<4)return null;
 const headings=[];
 for(const page of pages)for(const line of page.text.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,3)){
  const value=line.match(/^(?:Produktdatenblatt|Product\s+data\s*sheet)\s*[|:]\s*(.{1,100})$/i)?.[1]?.trim();
  if(value)headings.push({page:page.page,text:line,value});
 }
 // Only an exact, explicitly labeled page header identifies this product.
 // A mixed-product document or attached prefix/suffix must not establish it.
 if(!headings.length||headings.some(x=>plain(x.value)!==plain(id)||!hasProductIdentifier(x.value,id)))return null;
 // Do not borrow variant attributes from unrelated tables or recommendations.
 return {page:headings[0].page,text:headings[0].text};
}
function familyTableEvidence(pages,target){
 const hits=[];let limited=false;
 for(const p of pages){
  if(p.tableLayoutTruncated){limited=true;continue;}
  const rows=p.tableLines||p.text.split('\n').map(line=>({cells:line.trim().split(/\s{2,}|\t+/).map((text,index)=>({text,x:index*100}))}));
  for(let i=0;i<rows.length;i++){
   const head=rows[i].cells;if(head.length<2||! /^(?:typ|type|modell|model)$/i.test(head[0].text.trim()))continue;
   let started=false;
   for(let j=i+1;j<Math.min(rows.length,i+61);j++){
    const cells=rows[j].cells,first=cells[0];
    const ownFamily=first&&plain(first.text).startsWith(target.familyDocument.family)&&Math.abs(first.x-head[0].x)<=8;
    if(!ownFamily){if(started)break;continue;}
    started=true;
    if(plain(first.text)===plain(target.model)&&cells.length>=2)hits.push({page:p.page,text:'Typ: '+first.text+'\n'+cells.slice(1).map(c=>c.text).join(' · ')});
    if(j===i+60)limited=true;
   }
  }
 }
 return hits.length>1?{state:'ambiguous',reason:'ambiguous_article_table'}:limited?{state:'limited',reason:'product_table_layout_limit'}:hits.length===1?{state:'matched',evidence:hits[0]}:{state:'not_found'};
}
function matchDocument({pages,totalPages,truncated,pageText,sourceLinked,manual,targets,compatibility}){
 const results=targets.map(t=>{
  const brand=plain(t.manufacturer),publishers=t.publisherNames||require('./manufacturerSourcePolicy').publisherNames(t.manufacturer),brandInPdf=pages.some(p=>publishers.some(name=>hasIdentifier(p.text,name))||(brand==='obobettermann'&&hasIdentifier(p.text,'OBO')));
  const modelCodes=pages.flatMap(p=>[...p.text.matchAll(/\b(?:MODELLCODE|MODEL\s+CODE|CODUL\s+MODELULUI)\s*[:#-]?\s*([^\n]{1,100})/gi)].map(m=>m[1].trim()));
  const modelCodeConflict=modelCodes.length>0&&!/^\d+$/.test(t.documentModel||t.model)&&!modelCodes.some(value=>plain(value)===plain(t.documentModel||t.model));
  let evidence,via='pdf_article';
  const familyHeader=t.familyDocument&&pages.some(p=>[...p.text.split('\n'),...(p.tableLines||[]).filter(row=>row.cells.length===1).map(row=>row.cells[0].text)].some(line=>plain(line.replace(/\bsystem\b/gi,'')).replaceAll(plain(t.familyDocument.manufacturer),'')===t.familyDocument.family));
  const generic=t.pdfIdentityEvidence?{state:'not_found'}:((t.pageArticleConfirmed||familyHeader)&&sourceLinked||t.pdfOwnIdentity)&&!manual&&!truncated?(t.pageArticleNumber?require('./compoundProductHeaderService').originalEvidence(pages,t):t.familyDocument?familyTableEvidence(pages,t):require('./genericProductEvidenceService').findArticleEvidence(pages,t.documentModel||t.model)):{state:'not_found'};
  if(t.pdfIdentityEvidence){evidence=t.pdfIdentityEvidence;via='pdf_own_product_header';}
  if(!evidence&&generic.state==='matched'){evidence=generic.evidence;via=evidence.strategy==='labeled_property_block'?'pdf_article':evidence.strategy==='labeled_product_column'?'pdf_product_column':'pdf_article_table';}
  for(const p of pages){
   if(evidence||['ambiguous','limited'].includes(generic.state))break;
   if(t.familyDocument)continue;
   if(t.familyTarget){
    const brandMatches=String(t.manufacturer).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()==='frankische';
    // Older conduit sheets append the five-digit EN classification to the
    // family heading. It is not the variant/SKU (the table must still bind it).
    const ownHeading=p.text.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,8).some(line=>plain(line.replace(/\s+\d{5}\s*$/,''))===plain(t.familyTarget.model));
    const row=brandMatches&&ownHeading&&conduitTable(p.text,null,t.familyTarget);
    if(row){evidence={page:p.page,...row};t={...t,documentModel:row.article};via='pdf_article_table';break;}
    continue;
   }
   if(brand==='niedax'){
    const blocks=[...p.text.matchAll(/Ausschreibungstext([\s\S]{0,6500}?)NIEDAX\s+Modell-Nr\.\s*:\s*([^\n]+)/gi)];
    const own=blocks.filter(row=>hasIdentifier(row[2],t.documentModel||t.model)&&plain(row[2])===plain(t.documentModel||t.model));
    if(own.length===1){evidence={page:p.page,text:own[0][0]};break;}
   }
   const row=tableArticle(p.text,t.documentModel||t.model);
   if(row){
    const own=labeledIds(p.text).every(x=>hasProductIdentifier(x.text,t.documentModel||t.model)||/^(?:GTIN|EAN)\b/i.test(x.text));
    evidence={page:p.page,text:row.single&&own?p.text:row.text};via='pdf_article_table';break;}
   const gira=giraOrderRow(p.text,t);
   if(gira&&sourceLinked){evidence={page:p.page,...gira};via='pdf_article_table';break;}
   const telegaertner=!manual&&sourceLinked&&telegaertnerOrderRow(p.text,t);
   if(telegaertner){evidence={page:p.page,...telegaertner};via='pdf_article_table';break;}
   const conduit=conduitTable(p.text,t.documentModel||t.model);
   if(conduit){evidence={page:p.page,...conduit};via='pdf_article_table';break;}
   const vertical=verticalProductTable(p.text,t.documentModel||t.model);
   if(vertical){evidence={page:p.page,text:vertical};via='pdf_product_column';break;}
   const candidates=labeledIds(p.text).filter(x=>hasProductIdentifier(x.text,t.documentModel||t.model)&&(!x.strict||plain(x.text)===plain(t.documentModel||t.model)));
   if(candidates.length){const at=candidates[0].index;let window=p.text.slice(at,at+500);
    const identifiers=labeledIds(p.text).filter(x=>x.index>at);if(identifiers.length)window=p.text.slice(at,Math.min(at+500,identifiers[0].index));
    const unique=labeledIds(p.text).every(x=>hasProductIdentifier(x.text,t.documentModel||t.model));
    if(unique)window=p.text;
    evidence={page:p.page,text:window};break;
   }
  }
  if(['ambiguous','limited'].includes(generic.state))return {listId:t.listId,position:t.position,manufacturer:t.manufacturer,model:t.model,variant:t.variant||'',state:'unclear',reason:generic.reason,manufacturerMatched:brandInPdf,articleMatched:false,variantMatched:false,variantRequired:Boolean(t.variant),via:null,page:null};
  if(!evidence&&generic.state!=='ambiguous'&&!manual&&t.pageArticleConfirmed&&sourceLinked&&brandInPdf){
   const tradeName=zz330TradeNameEvidence(pages,t);
   if(tradeName){evidence=tradeName;via='pdf_trade_name';}
   if(!evidence&&brand==='eltropa')for(const p of pages){
    const heading=p.text.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,4).find(line=>{
     const own=line.match(/^.{1,80}\s[-–]\s+Eltropa\s+(.+)$/i)?.[1];return own&&plain(own)===plain(t.documentModel||t.model);
    });
    if(heading){evidence={page:p.page,text:p.text};via='pdf_manufacturer_heading';break;}
   }
  }
  if(!evidence&&!manual&&!truncated&&t.pageArticleConfirmed&&sourceLinked&&brandInPdf){
   const heading=labeledProductHeadingEvidence(pages,t);
   if(heading){evidence=heading;via='pdf_product_heading';}
  }
  if(!evidence&&generic.state!=='ambiguous'&&t.pageArticleConfirmed&&sourceLinked&&plain(t.documentModel||t.model).length>=4)for(const p of pages){const heading=p.text.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,8).find(x=>plain(x)===plain(t.documentModel||t.model));if(heading){const at=p.text.indexOf(heading),next=labeledIds(p.text).find(x=>x.index>at&&!hasProductIdentifier(x.text,t.documentModel||t.model));evidence={page:p.page,text:p.text.slice(at,next?.index)};via='pdf_product_heading';break;}}
  if(!evidence&&t.documentModel&&/^\d{13,14}$/.test(t.documentModel))for(const p of pages){if(labeledGtins(p.text).includes(t.documentModel)){evidence={page:p.page,text:p.text};via='pdf_article';break;}}
  const onPage=t.pageArticleConfirmed||labeledIds(pageText).some(x=>hasProductIdentifier(x.text,t.documentModel||t.model));
  if(!evidence&&manual&&sourceLinked&&onPage&&brandInPdf&&!t.accessoryDocument&&!modelCodeConflict){
   // Explicit product-specific manufacturer link is stronger than a fuzzy family name.
   evidence={page:pages[0]?.page||1,text:pageText+'\n'+pages.map(p=>p.text).join('\n')};via='manufacturer_product_manual_link';
  }
  if(t.systemModel){
   // Never let the generic manual fallback accept a different system or a
   // component named only on the website. The original PDF must confirm both.
   evidence=undefined;
   if(manual&&sourceLinked&&onPage&&hasIdentifier(pages[0]?.text||'',t.systemModel)){
    for(const p of pages){
     if(!/systemkomponenten/i.test(p.text))continue;
     const line=p.text.split('\n').find(x=>hasIdentifier(x,t.model));
     if(line){evidence={page:p.page,text:line};via='manufacturer_system_manual_link';break;}
    }
   }
  }
  const variant=t.variant||'';
  const genericModelConflict=Boolean(evidence?.identity?.model&&t.pageModel&&normal(evidence.identity.model).replace(/\s/g,'')!==normal(t.pageModel).replace(/\s/g,''));
  if(evidence&&!brandInPdf&&!manual&&!truncated&&sourceLinked&&t.pageArticleConfirmed&&!modelCodeConflict&&!genericModelConflict&&['pdf_article','pdf_article_table','pdf_labeled_table'].includes(via)&&!labeledGtins(evidence.text).some(gtin=>t.sourceGtins?.includes(gtin))){
   evidence=equivalentSkuGtinEvidence(pages,t,evidence,publishers)||evidence;
  }
  const originalEvidence=evidence?.text;
  // The new selected type/SKU/GTIN header must not hide an explicit conflicting
  // GTIN in the PDF's own matched article block. Other product rows are never
  // inspected for this comparison; missing PDF GTIN is not invented.
  const ownGtins=evidence?.identity?.gtin?[evidence.identity.gtin]:evidence?labeledGtins(evidence.text):[];
  const pageGtinConflict=Boolean(t.pageProductGtin)&&ownGtins.some(value=>require('./articleIdentifierService').canonicalGtin(value)!==require('./articleIdentifierService').canonicalGtin(t.pageProductGtin));
  if(evidence){const sku=evidence.text.match(/Artikelnummer\s*:\s*(\d{6,})/i)?.[1];if(sku)for(const p of pages){const ids=[...p.text.matchAll(/Artikelnummer\s*:\s*(\d{6,})/gi)].map(m=>m[1]);if(ids.length&&ids.every(id=>id===sku))evidence.text+='\n'+verticalDimensions(p.text);}}
  // A graphical logo is acceptable only with the exact labeled PDF article AND
  // a labeled GTIN also present beside that article on its trusted product page.
  const gtin=evidence&&['pdf_article','pdf_article_table','pdf_labeled_table'].includes(via)&&sourceLinked?labeledGtins(evidence.text).find(x=>t.sourceGtins?.includes(x)):undefined;
  const conflictingPublisher=pages.some(p=>[...p.text.matchAll(/\b(?:Hersteller|Manufacturer)\s*:\s*([^\n]{1,100})/gi)].some(m=>!publishers.some(name=>hasIdentifier(m[1],name))));
  const originProof=t.accessoryDocument&&t.accessoryOriginBound&&sourceLinked&&via==='pdf_product_heading'&&!conflictingPublisher;
  const ownPublisherConflict=evidence?.manufacturerValue&&!publishers.some(name=>hasIdentifier(evidence.manufacturerValue,name));
  const manufacturerFound=(brandInPdf||Boolean(gtin)||originProof||t.pdfOwnIdentity&&t.pdfPublisherConfirmed)&&!(t.accessoryDocument&&conflictingPublisher)&&!ownPublisherConflict;
  const oboDimensions=evidence?oboPlmDimensions({pages,target:t,evidence:originalEvidence,sourceLinked,manual,truncated}):null;
  // Barcode/order-number digits are not variant text. A split-cell table
  // supplies only its own description/colour cells for this comparison.
  const variantText=evidence?.variantText??evidence?.text;
  const explicitCompatibility=Boolean(evidence)&&!truncated&&!manual&&sourceLinked&&require('./productCompatibilityService').explicitCompatibility(variantText,t,compatibility);
  const compatible=explicitCompatibility||Boolean(evidence)&&!truncated&&!manual&&sourceLinked&&require('./productCompatibilityService').oboCoverCompatibility(variantText,t,compatibility);
  const genericVariant=evidence?.attributes&&require('./genericProductEvidenceService').variantProperties(variant,evidence.attributes);
  const variantMatch=oboDimensions?oboDimensions.matched:genericVariant===false?false:genericVariant===true||compatible||Boolean(evidence)&&String(variant).split(/\s*[·;]\s*/).every(part=>variantFound(variantText,part)||dimensionEvidence(variantText,part,t)||(/^Nenngröße\s+(\d+)$/i.test(part)&&/fr[aä]nkische/i.test(t.manufacturer)&&evidence.nominalSize===Number(part.match(/\d+/)[0]))||cantileverVariantFound(variantText,part,t)||rawVariantFound(variantText,part,t)||(/^Typ\s+(.+)$/i.test(part)&&hasIdentifier(t.model,part.match(/^Typ\s+(.+)$/i)[1])&&hasIdentifier(variantText,t.documentModel||t.model)));
  if(evidence&&t.documentModel&&['pdf_article','pdf_article_table'].includes(via))via='manufacturer_link_alias';
  return {listId:t.listId,position:t.position,manufacturer:t.manufacturer,model:t.model,variant,...(t.documentModel?{documentModel:t.documentModel}:{}),
   ...(oboDimensions?.matched?{variantEvidence:oboDimensions.evidence}:{}),
   ...(evidence?.strategy?{evidenceStrategy:evidence.strategy}:{}),
   ...(compatible?{variantEvidence:'obo_rapid80_bound_channel_pdf'}:{}),
   ...(explicitCompatibility?{variantEvidence:'explicit_manufacturer_compatibility'}:{}),
   ...(evidence&&cantileverVariantFound(evidence.text,variant,t)?{variantEvidence:'niedax_ktum_support_length'}:{}),manufacturerMatched:manufacturerFound,manufacturerEvidence:brandInPdf?'pdf_text':gtin?'manufacturer_product_gtin':null,...(gtin?{gtin}:{}),articleMatched:Boolean(evidence),variantMatched:variantMatch,variantRequired:Boolean(variant),via:evidence?via:null,page:evidence?.page||null,
   ...(originProof&&!brandInPdf&&!gtin?{manufacturerEvidence:'manufacturer_accessory_origin'}:{}),
   ...(t.pdfOwnIdentity&&t.pdfPublisherConfirmed&&!brandInPdf?{manufacturerEvidence:t.pdfPublisherEvidence||'pdf_visual_publisher'}:{}),
   ...(evidence&&rawVariantFound(evidence.text,variant,t)?{variantEvidence:'niedax_raw_inside_and_total_width'}:{}),
   state:manufacturerFound&&evidence&&variantMatch&&!modelCodeConflict&&!genericModelConflict&&!pageGtinConflict?'matched':'unclear',
   reason:generic.state==='ambiguous'?'ambiguous_article_table':ownPublisherConflict||t.accessoryDocument&&conflictingPublisher?'manufacturer_conflict':!manufacturerFound?'manufacturer_not_in_pdf':modelCodeConflict||genericModelConflict?'document_article_conflict':pageGtinConflict?'document_product_gtin_conflict':!evidence?'article_not_confirmed':!variantMatch?(oboDimensions?.reason||'variant_not_confirmed'):null,
   excerpt:evidence?evidence.text.replace(/\s+/g,' ').slice(0,160):''};
 });
 return {state:results.length&&results.every(x=>x.state==='matched')?'matched':'unclear',targets:results,totalPages,pagesChecked:pages.length,truncated:Boolean(truncated),fullTextReturned:false};
}
module.exports={matchDocument,hasIdentifier,hasProductIdentifier,labeledIds,labeledGtins,primaryArticle,variantFound,normal,plain,zz330TradeNameTarget};
