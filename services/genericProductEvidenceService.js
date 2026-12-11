// Manufacturer-independent, deterministic table readers. Only explicit labeled
// cells count; identifiers, neighboring rows and packaging are not variants.
const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[:.()_-]/g,' ').replace(/\s+/g,' ').trim();
const code=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/\s/g,'');
const labels={
 sku:['artikelnummer','artikel nr','art nr','art no','artikel','article number','article no','item number','item no','order number','order no','bestellnummer','bestell nr','product no','product number','sku','mpn','part number','part no'],
 model:['typ','type','modell','model','model number','model no','modellcode'],
 gtin:['gtin','ean','ean 13','barcode'],manufacturer:['hersteller','manufacturer','brand','marke'],
 description:['beschreibung','bezeichnung','bezeichnung 1','description','product description','produktbeschreibung'],moduleWidth:['mb'],packing:['verp einh','verp einh.','pu'],weight:['gew inkl verp','weight'],documentLink:['download','downloads','document','dokument'],compatibility:['kompatibilität','compatibility','compatible with','passend für'],accessory:['compatible accessory','passendes zubehör','accessory'],incompatibility:['not compatible with','nicht kompatibel mit'],incompatibleAccessory:['incompatible accessory','nicht geeignetes zubehör'],
 color:['farbe','colour','color'],width:['breite','width'],height:['höhe','height'],length:['länge','length'],
 voltage:['spannung','voltage','rated voltage','nennspannung'],power:['leistung','power','rated power'],
 ip:['schutzart','ip rating','degree of protection'],temperature:['farbtemperatur','colour temperature','color temperature']
};
const names=new Map(Object.entries(labels).flatMap(([field,values])=>values.map(value=>[normalize(value),field])));
const identity=new Set(['sku','model','gtin']);
const field=s=>names.get(normalize(s));
const section=s=>/^(?:technical data|technische daten|abmessungen|dimensions|zubehör|accessories|packaging|verpackung|installation|montage|drawing|zeichnung)\s*:?$/i.test(s.trim());
function evidence(values,page,strategy){
 const attributes=Object.fromEntries(Object.entries(values).filter(([k])=>!identity.has(k)&&!['manufacturer','documentLink','packing','weight'].includes(k)));
 return {page,strategy,manufacturerValue:values.manufacturer||null,identity:Object.fromEntries(Object.entries(values).filter(([k])=>identity.has(k))),attributes,
  text:Object.entries(values).map(([k,v])=>`${k}: ${v}`).join('\n'),variantText:Object.entries(attributes).map(([k,v])=>`${k}: ${v}`).join('\n')};
}
function findArticleEvidence(pages,wanted,{allowIdentityOnly=false}={}){
 const selected=[],expected=code(wanted);let ambiguous=false,limited=false;
 const collect=(values,page,strategy)=>{if((allowIdentityOnly||Object.keys(values).some(k=>!identity.has(k)&&!['manufacturer','documentLink'].includes(k)))&&Object.entries(values).some(([k,v])=>identity.has(k)&&code(v)===expected))selected.push(evidence(values,page,strategy));};
 for(const page of pages){
  if(page.tableLayoutTruncated&&code(page.text).includes(expected))limited=true;
  // Positioned cells are bounded by the extractor. Stop rather than claim
  // uniqueness if part of the geometric table has been omitted.
  if(!page.tableLayoutTruncated){
   const rows=page.tableLines||String(page.text||'').split('\n').map(line=>({cells:line.trim().split(/\s{2,}|\t+/).map((text,index)=>({text,x:index*100}))}));
   // PDF reading order often lists every value before every label. Keep the
   // original positional label/value pairs; never zip independent text lists.
   let properties={},columns=null;
   const flushProperties=()=>{collect(properties,page.page,'labeled_geometric_properties');properties={};columns=null;};
   for(const row of rows){
    const cells=row.cells;
    if(cells.length!==2||!field(cells[0].text)||cells[1].x<=cells[0].x){flushProperties();continue;}
    const k=field(cells[0].text);
    if(columns&&(Math.abs(cells[0].x-columns[0])>3||Math.abs(cells[1].x-columns[1])>3)||Object.hasOwn(properties,k))flushProperties();
    columns=[cells[0].x,cells[1].x];properties[k]=cells[1].text.trim();
   }
   flushProperties();
   // A two-line order table may place the barcode suffix into the order-number
   // cell. Keep its explicit model/description/SKU columns, but never invent a
   // full GTIN from the abbreviated barcode or borrow a neighbouring row.
   for(let i=0;i<rows.length-2;i++){
    const h=rows[i].cells,sub=rows[i+1].cells;
    if(h.length!==5||normalize(h[0].text)!=='kurzbezeichnung'||normalize(h[1].text)!=='bezeichnung'||normalize(h[2].text)!=='erzeugnis nr'||!sub.some(c=>normalize(c.text)==='ean'&&c.x>h[2].x))continue;
    const matches=[];let started=false;
    for(let j=i+2;j<Math.min(rows.length,i+62);j++){
     const c=rows[j].cells;
     if(c.length!==5||c.slice(0,3).some((cell,n)=>Math.abs(cell.x-h[n].x)>3)){if(started)break;continue;}
     started=true;
     const sku=c[2].text.trim().match(/^([a-z0-9][a-z0-9._/-]{2,79})\s+\d{4,6}\s+\d$/i)?.[1];
     if(code(c[0].text)!==expected)continue;
     if(!sku){limited=true;continue;}
     matches.push({model:c[0].text.trim(),sku,description:c[1].text.trim()});
    }
    if(matches.length>1)ambiguous=true;
    if(matches.length===1)collect(matches[0],page.page,'labeled_order_barcode_row');
   }
   for(let i=0;i<rows.length;i++){
    const header=rows[i].cells,keys=header.map(c=>field(c.text));
    if(keys.length<2||keys.length>16||keys.some(k=>!k)||new Set(keys).size!==keys.length||!keys.some(k=>identity.has(k)))continue;
    if(rows.length-i-1>60){limited=true;continue;}
    const matches=[];
    let start=i+1;
    const units=rows[start]?.cells||[];
    if(units.length&&units.length<keys.length&&units.every(c=>/^\[(?:St[.]?|kg|pcs[.]?)\]$/i.test(c.text.trim())&&header.some((h,n)=>['packing','weight'].includes(keys[n])&&Math.abs(h.x-c.x)<=3)))start++;
    for(let j=start;j<Math.min(rows.length,i+61);j++){
     const cells=rows[j].cells;if(!cells.length)continue;
     if(cells.length!==keys.length||cells.some((c,index)=>Math.abs(c.x-header[index].x)>Math.max(8,((header[index+1]?.x??header[index].x+100)-header[index].x)/2))||cells.every(c=>field(c.text)))break;
     const values=Object.fromEntries(keys.map((k,index)=>[k,cells[index].text.trim()]));
     if(Object.entries(values).some(([k,v])=>identity.has(k)&&code(v)===expected))matches.push(values);
    }
    if(matches.length>1)ambiguous=true;
    if(matches.length===1)collect(matches[0],page.page,'labeled_row_table');
   }
  }
  // Transposed product columns: explicit labels followed by complete value
  // groups, terminated by a section, blank line or the end of the document.
  const lines=String(page.text||'').split(/\r?\n/).map(x=>x.trim());
  for(let i=0;i<lines.length;i++){
   if(!identity.has(field(lines[i])))continue;
   const keys=[];let j=i;
   while(j<lines.length&&field(lines[j])&&keys.length<16){keys.push(field(lines[j]));j++;}
   if(keys.length<3||new Set(keys).size!==keys.length||!keys.some(k=>!identity.has(k)))continue;
   const values=[];while(j<lines.length&&lines[j]&&!section(lines[j])&&values.length<160){if(lines[j].length>300||field(lines[j]))break;values.push(lines[j++]);}
   if(j<lines.length&&lines[j]&&!section(lines[j])||!values.length||values.length%keys.length)continue;
   const matches=[];
   for(let n=0;n<values.length;n+=keys.length){const row=Object.fromEntries(keys.map((k,index)=>[k,values[n+index]]));if(Object.entries(row).some(([k,v])=>identity.has(k)&&code(v)===expected))matches.push(row);}
   if(matches.length>1)ambiguous=true;
   if(matches.length===1)collect(matches[0],page.page,'labeled_product_column');
   i=Math.max(i,j-1);
  }
  let block={};
  const flush=()=>{if(Object.keys(block).length>=3&&Object.keys(block).some(k=>identity.has(k))&&Object.keys(block).some(k=>!identity.has(k)&&k!=='manufacturer'))collect(block,page.page,'labeled_property_block');block={};};
  for(const line of lines){
   if(!line||section(line)){flush();continue;}
   const pair=line.match(/^([^:]{2,40}):\s*(.{1,300})$/),key=pair&&field(pair[1]);
   if(!key)continue;
   if(Object.hasOwn(block,key)){if(identity.has(key))flush();else {if(Object.entries(block).some(([k,v])=>identity.has(k)&&code(v)===expected))ambiguous=true;block={};continue;}}
   block[key]=pair[2].trim();
  }
  flush();
 }
 const unique=[...new Map(selected.map(row=>[JSON.stringify([row.identity,row.attributes,row.manufacturerValue]),row])).values()];
 if(ambiguous||unique.length>1)return {state:'ambiguous',reason:'ambiguous_article_table'};
 if(limited)return {state:'limited',reason:'product_table_layout_limit'};
 return unique.length?{state:'matched',evidence:unique[0]}:{state:'not_found'};
}
function variantProperties(variant,attributes){
 const parts=String(variant||'').split(/\s*[·;]\s*|,\s*(?=(?:width|breite|height|höhe|length|länge|voltage|spannung|power|leistung)\b)/i).filter(Boolean);if(!parts.length)return true;
 const states=parts.map(part=>{
  const pair=part.match(/^(width|breite|height|höhe|length|länge|voltage|spannung|power|leistung)\s*:?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m|v|w)$/i);
  if(pair){const key=field(pair[1]);if(!Object.hasOwn(attributes,key))return null;const actual=String(attributes[key]||'').match(/^(\d+(?:[.,]\d+)?)\s*(mm|cm|m|v|w)$/i);if(!actual)return false;
   const factors={mm:1,cm:10,m:1000,v:1,w:1},a=pair[3].toLowerCase(),b=actual[2].toLowerCase();
   const wanted=Number(pair[2].replace(',','.'))*factors[a],found=Number(actual[1].replace(',','.'))*factors[b];
   return Number.isFinite(wanted)&&Number.isFinite(found)&&(a===b||['mm','cm','m'].includes(a)&&['mm','cm','m'].includes(b))&&wanted===found;
  }
  const quantity=part.match(/^(\d+(?:[.,]\d+)?)\s*(V|W|K)$/i);
  if(quantity){const key={v:'voltage',w:'power',k:'temperature'}[quantity[2].toLowerCase()];if(!Object.hasOwn(attributes,key))return null;return normalize(attributes[key])===normalize(quantity[1].replace(',','.')+' '+quantity[2])||normalize(attributes[key]).replace(',','.')===normalize(quantity[1].replace(',','.')+quantity[2]);}
  if(/^IP\s*\d{2}[A-Z]?$/i.test(part))return Object.hasOwn(attributes,'ip')?normalize(attributes.ip).replace(/ /g,'')===normalize(part).replace(/ /g,''):null;
  const colors=[['weiß','weiss','white'],['schwarz','black'],['grau','grey','gray'],['rot','red'],['blau','blue']];
  const color=colors.find(group=>group.includes(normalize(part)));if(color)return Object.hasOwn(attributes,'color')?color.includes(normalize(attributes.color)):null;
  return null;
 });
 return states.includes(false)?false:states.every(x=>x===true)?true:null;
}
function htmlArticleEvidence(html,wanted,text,linked){
 const matches=[];let ambiguous=false,unbound=false;
 for(const table of String(html).matchAll(/<table\b[^>]*>([\s\S]*?)<\/table\s*>/gi)){
  const raw=[...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi)];
  // Large ETIM/navigation tables without the requested identity cannot hide a
  // second matching product. Keep the strict limit for relevant tables.
  if(raw.length>60){if(raw.some(row=>[...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]\s*>/gi)].some(cell=>code(text(cell[1]).trim())===code(wanted))))return {state:'limited'};continue;}
  const rows=raw.map(row=>({html:row[0],cells:[...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]\s*>/gi)].map((c,index)=>({text:text(c[1]).trim(),x:index*100}))}));
  // Catalogue tables may label the model "Bezeichnung" and include a picture
  // column. Require both the distinct description AND order-number columns;
  // a descriptive mention or a neighbouring row can never supply the model.
  const header=rows[0]?.cells.map(c=>normalize(c.text))||[];
  if(header.includes('bezeichnung')&&header.includes('beschreibung')&&header.some(x=>field(x)==='sku')){
   const keys=header.map(x=>x==='bezeichnung'?'model':x==='abbildung'?'image':field(x));
   if(keys.length>=3&&keys.length<=8&&keys.every(Boolean)&&new Set(keys).size===keys.length){
    const own=rows.slice(1).filter(row=>row.cells.length===keys.length&&keys.some((k,i)=>identity.has(k)&&code(row.cells[i].text)===code(wanted)));
    if(own.length>1){ambiguous=true;continue;}
    // Existing numeric article-table binding remains authoritative for SKU
    // lookups. The new path binds an explicitly requested catalogue MODEL.
    if(own.length===1&&code(own[0].cells[keys.indexOf('model')].text)!==code(wanted))continue;
    if(own.length===1&&linked(own[0].html)){
     const values=Object.fromEntries(keys.flatMap((k,i)=>k==='image'?[]:[[k,own[0].cells[i].text]]));
     matches.push(evidence(values,1,'labeled_catalog_row'));
    }else if(own.length===1)unbound=true;
    continue;
   }
  }
  const result=findArticleEvidence([{page:1,text:'',tableLines:rows}],wanted,{allowIdentityOnly:true});
  if(result.state==='ambiguous'){ambiguous=true;continue;}
  if(result.state==='limited')return {state:'limited'};
  if(result.state!=='matched')continue;
  const own=rows.filter(row=>row.cells.some(c=>code(c.text)===code(wanted)));
  if(own.length===1&&linked(own[0].html))matches.push(result.evidence);
  else if(own.length===1)unbound=true;
 }
 if(ambiguous||matches.length>1||matches.length&&unbound)return {state:'ambiguous'};
 return matches.length?{state:'matched',evidence:matches[0]}:{state:unbound?'unbound':'not_found'};
}
module.exports={findArticleEvidence,variantProperties,htmlArticleEvidence};
