// Own first-page product records only. Never search accessory pages for a title.
const key=s=>String(s||'').normalize('NFKC').replace(/[‐‑‒–—−]/g,'-').replace(/\s/g,'').toUpperCase();
const token=s=>/^[a-z0-9][a-z0-9._/-]{3,49}$/i.test(s)&&/\d/.test(s);
const property=/^(?:farbe|colou?r|breite|width|höhe|height|länge|length|spannung|voltage|leistung|power|rated (?:(?:operational|insulation|impulse withstand) )?(?:current|voltage)|nennstrom|bemessungsstrom|schutzart|degree of protection|product net (?:width|height|depth(?: \/ length)?)|(?:höhe|tiefe|breite) des produkts|nettogewicht|connector class|connector type(?: \(a\))?|standardisation|standard|assembly|poe|capacity \(ports\)|outlet type|gehäusefarbe|gehäusematerial|gewicht|garantie in jahren|bemessungsleistung|nennspannung|durchmesser)\s*:?$/i;
function properties(rows){return rows.flatMap(r=>r.cells.length===2&&property.test(r.cells[0].text.trim().replace(/\s*\([^)]*\)\s*:?(?=$)/,''))?[r.cells.map(c=>c.text.trim()).join(': ')]:[]);}
function heading(page,model){
 if(!page||page.page!==1||page.tableLayoutTruncated)return null;
 const rows=page.tableLines||[],technical=rows.findIndex(r=>r.cells.length===1&&/^(?:Technical Data|Technische Daten|Produktspezifikation:)$/i.test(r.cells[0].text.trim()));
 if(technical<1||technical>30)return null;
 const lead=rows.slice(0,Math.min(technical,8)),codes=lead.flatMap(r=>r.cells.map(c=>c.text.trim()).filter(s=>token(s)&&(/[a-z]/i.test(s)||/^\d{4,}$/.test(s))));
 if(codes.length!==1||key(codes[0])!==key(model))return null;
 const own=lead.findIndex(r=>r.cells.some(c=>key(c.text)===key(model)));
 if(own<0)return null;
 const title=lead.slice(0,own+2).flatMap(r=>r.cells.map(c=>c.text.trim())).filter(s=>!token(s)&&!/^Product information$|^\d+ Pcs[.]?$|^[A-Z]$/.test(s)).join(' ');
 if(title.length<8||title.length>300)return null;
 const details=properties(rows.slice(technical+1));if(details.length<2)return null;
 return {page:1,text:[title,...details].join('\n'),variantText:[title,...details].join('\n'),identity:{model:codes[0],sku:codes[0]},strategy:'own_first_page_product_record'};
}
function labeledSku(page,model){
 if(!page||page.page!==1||page.tableLayoutTruncated)return null;
 const rows=page.tableLines||[],lead=rows.slice(0,12),hits=lead.filter(r=>r.cells.length===1&&/^(?:Artikel|Article)\s*:?\s*\S+$/i.test(r.cells[0].text.trim())).map(r=>r.cells[0].text.trim().replace(/^(?:Artikel|Article)\s*:?\s*/i,''));
 for(let i=0;i<Math.min(lead.length,6);i++){
  if(lead[i].cells.length!==1||! /^(?:Artikel|Article)\s*:?$/i.test(lead[i].cells[0].text.trim()))continue;
  const following=lead.slice(i+1,i+4).filter(r=>r.cells.length===1&&token(r.cells[0].text.trim()));
  if(following.length===1&&Math.abs(following[0].cells[0].x-lead[i].cells[0].x)<=25)hits.push(following[0].cells[0].text.trim());
 }
 if(hits.length!==1||key(hits[0])!==key(model))return null;
 const details=properties(rows),sections=rows.filter(r=>r.cells.some(c=>/^(?:Steckdosen|Sockets|Anschluss|Connection|Profil|Profile)\s*:$/i.test(c.text.trim())));
 if(details.length<2&&sections.length<2)return null;
 return {page:1,text:page.text,variantText:page.text,identity:{sku:hits[0]},strategy:'own_labeled_article_header'};
}
function skuRecord(page,model){
 if(!page||page.page!==1||page.tableLayoutTruncated)return null;
 const rows=page.tableLines||[],lead=rows.slice(0,12),values={};let conflict=false;
 for(const r of lead){if(r.cells.length!==2)continue;const [a,b]=r.cells.map(c=>c.text.trim());const k=/^(?:Artikelnummer|Article number|Product No[.]?)\s*:?$/i.test(a)?'sku':/^(?:EAN|GTIN)\s*:?$/i.test(a)?'gtin':null;if(!k)continue;if(values[k]&&values[k]!==b)conflict=true;values[k]=b;}
 if(conflict||key(values.sku)!==key(model)||!require('./articleIdentifierService').canonicalGtin(values.gtin))return null;
 const details=properties(rows);if(details.length<2||!rows.some(r=>r.cells.length===1&&/^Produktspezifikation:|^Technical Data$|^Technische Daten$/i.test(r.cells[0].text)))return null;
 return {page:1,text:page.text,variantText:details.join('\n'),identity:values,strategy:'own_sku_gtin_technical_record'};
}
function articleNameHeader(page){
 if(!page||page.page!==1||page.tableLayoutTruncated)return null;
 const rows=(page.tableLines||[]).slice(0,16),hits=[];
 for(let i=0;i<rows.length-1;i++){
  const a=rows[i].cells,b=rows[i+1].cells;
  if(a.length!==2||b.length!==2||!/^Article name\s*:?$/i.test(a[0].text.trim())||!/^Article number\s*:?$/i.test(b[0].text.trim()))continue;
  if(Math.abs(a[0].x-b[0].x)>3||Math.abs(a[1].x-b[1].x)>3||!token(b[1].text.trim())||a[1].text.length>100)continue;
  hits.push({page:1,text:page.text,variantText:page.text,identity:{model:a[1].text.trim(),sku:b[1].text.trim()},strategy:'own_article_name_number'});
 }
 return hits.length===1?hits[0]:null;
}
module.exports={heading,labeledSku,skuRecord,articleNameHeader,properties};
