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
// Some publishers use an unlabeled model heading followed by a technical
// section on the next page. Both headings must identify the same whole model.
function technicalInformation(pages,model){
 const first=pages[0];if(!first||first.page!==1||pages.some(p=>p.tableLayoutTruncated))return null;
 const lead=(first.tableLines||[]).slice(0,3);
 const codes=lead.flatMap(r=>r.cells.length===1&&token(r.cells[0].text.trim())?[r.cells[0].text.trim()]:[]);
 if(codes.length!==1||key(codes[0])!==key(model)||!(first.tableLines||[]).some(r=>r.cells.length===1&&/^Technical Information$/i.test(r.cells[0].text.trim())))return null;
 const records=pages.slice(1,3).filter(p=>{
  const rows=p.tableLines||[],titles=rows.filter(r=>r.cells.length===2&&/^Title$/i.test(r.cells[0].text.trim()));
  return titles.length===1&&rows.indexOf(titles[0])<=2&&key(titles[0].cells[1].text)===key(model);
 });
 if(records.length!==1)return null;
 const rows=records[0].tableLines||[],details=rows.filter(r=>r.cells.length===2&&/^(?:Connection Type|Gender|Insulation Resistance|Contact Resistance|Rated Current)$/i.test(r.cells[0].text.trim()));
 if(details.length<3||new Set(details.map(r=>key(r.cells[0].text))).size!==details.length)return null;
 const firstRows=first.tableLines||[],start=firstRows.findIndex(r=>r.cells.length>=2&&/^Article Name$/i.test(r.cells[0].text.trim())&&/^Details$/i.test(r.cells[1].text.trim()));
 const end=firstRows.findIndex((r,i)=>i>start&&r.cells.length===1&&/^Technical Information$/i.test(r.cells[0].text.trim()));
 if(start>=0&&end<=start)return null;
 const ownVariants=start>=0?firstRows.slice(start+1,end).filter(r=>r.cells.length>=2&&key(r.cells[0].text)===key(model)):[];
 if(ownVariants.length>1)return null;
 const variantText=[...lead.filter(r=>r.cells.length===1&&!token(r.cells[0].text.trim())).map(r=>r.cells[0].text),...ownVariants.flatMap(r=>r.cells.slice(1).map(c=>c.text)),...details.map(r=>r.cells.map(c=>c.text).join(' '))].join('\n');
 return {page:1,text:[first.text,records[0].text].join('\n'),variantText,identity:{model},strategy:'own_model_technical_information'};
}
function designatedRecord(pages,model){
 const first=pages[0];if(!first||first.page!==1||pages.some(p=>p.tableLayoutTruncated))return null;
 const rows=first.tableLines||[],lead=rows.slice(0,12),values={};
 for(const r of lead){
  if(r.cells.length!==1)continue;
  const m=r.cells[0].text.trim().match(/^(Type designation|Article number)\s*:\s*(\S.{2,79})$/i);
  if(!m)continue;const k=/^Type/i.test(m[1])?'model':'sku';if(values[k])return null;values[k]=m[2].trim();
 }
 if(!token(values.model||'')||!token(values.sku||''))return null;
 const ownType=rows.filter(r=>r.cells.length===2&&/^Type\s*:?$/i.test(r.cells[0].text.trim()));
 if(ownType.length!==1||key(ownType[0].cells[1].text)!==key(values.model))return null;
 const details=rows.filter(r=>r.cells.length===2&&/^(?:Rated operating (?:current|voltage)(?:\s+I|\s+U)?|Size|Rated frequency|Product standard)\s*:?$/i.test(r.cells[0].text.trim()));
 if(details.length<3)return null;
 const own=key(model)===key(values.model)||key(model)===key(values.sku);
 // A legacy type may include explicitly written ratings. Bind every suffix to
 // its own labeled value; never discard suffixes or alter the saved device.
 if(!own){
  const m=String(model).match(/^([^,]{4,80}),\s*(\d{1,2})\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*A,\s*Gr[.:\s]+(\d{1,2})$/i);
  if(!m||key(m[1])!==key(values.model))return null;
  const numeric=v=>String(v).replace(',','.');
  const current=details.filter(r=>/^Rated operating current/i.test(r.cells[0].text));
  const size=details.filter(r=>/^Size/i.test(r.cells[0].text));
  const next=pages[1],sameTitle=next&&(next.tableLines||[]).slice(0,3).some(r=>r.cells.some(c=>require('./productDocumentMatchingService').hasProductIdentifier(c.text,values.model)));
  const poles=sameTitle?(next.tableLines||[]).filter(r=>r.cells.length===2&&/^Poles\s*:?$/i.test(r.cells[0].text.trim())):[];
  if(current.length!==1||size.length!==1||poles.length!==1||numeric(current[0].cells[1].text.trim().replace(/\s*A$/i,''))!==numeric(m[3])||size[0].cells[1].text.trim()!=='NH'+m[4]||poles[0].cells[1].text.trim()!==m[2])return null;
 }
 return {page:1,text:first.text,variantText:details.map(r=>r.cells.map(c=>c.text).join(' ')).join('\n'),identity:values,strategy:'own_designated_technical_record'};
}
function technicalRecord(pages,model){return technicalInformation(pages,model)||designatedRecord(pages,model);}
module.exports={heading,labeledSku,skuRecord,articleNameHeader,properties,technicalRecord};
