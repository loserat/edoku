// Split a retained type + order number only when the publisher independently
// labels that exact pair. Never infer a missing suffix or rewrite a device.
const key=s=>String(s||'').normalize('NFKC').toUpperCase().replace(/\s/g,'');
function identify({html,pageUrl,sourceUrl,model,manufacturer,storedArticleNumber,storedProductGtin},{text,linked}){
 if(key(manufacturer)!=='DEHN')return null;
 const compound=String(model).match(/^(.+?)(?:\s+-\s*|\s+)(\d(?:\s*\d){5})$/);
 const wantedModel=compound?compound[1].trim():String(model).trim();
 const pairs=[...html.matchAll(/<div\b[^>]*>\s*Art[.]?[-\s]*Nr[.]?\s*:?\s*(\d{6})\s*<\/div\s*>\s*<div\b[^>]*>([^<>]{1,80})<\/div\s*>/gi)];
 const selected=compound?pairs.filter(m=>m[1]===key(compound[2])):pairs.filter(m=>key(text(m[2]).trim())===key(wantedModel));
 if(!selected.length)return null;
 const sku=compound?key(compound[2]):selected[0][1];
 const fail=reason=>({matched:false,reason,sourceGtins:[],via:'compound_order_header'});
 if(storedProductGtin)return fail('stored_product_gtin_conflict');
 if(storedArticleNumber&&key(storedArticleNumber)!==sku)return fail('stored_article_number_conflict');
 let page,pdf;try{page=new URL(pageUrl);pdf=new URL(sourceUrl);}catch{return null;}
 if(page.protocol!=='https:'||pdf.protocol!=='https:'||!/(^|\.)dehn\.de$/.test(page.hostname)||!/^\/[a-z]{2}-[a-z]{2}\/store\/f\/\d+\/[^/]+$/i.test(page.pathname)
  ||[page,pdf].some(u=>u.username||u.password||u.port)||!new RegExp('/'+sku+'_[A-Z]{2}-[a-z]{2}\\.pdf$').test(pdf.pathname)||!linked(html,pageUrl,sourceUrl).linked)return null;
 if(selected.length!==1)return fail('ambiguous_article_table');
 const ownModel=text(selected[0][2]).trim();
 if(key(ownModel)!==key(wantedModel))return fail('stored_article_model_conflict');
 return {matched:true,sourceGtins:[],pageModel:ownModel,documentModel:ownModel,pageArticleNumber:sku,via:'compound_order_header'};
}
function originalEvidence(pages,target){
 const hits=[];let conflict=false,limited=false;
 for(const p of pages){
  if(p.tableLayoutTruncated){limited=true;continue;}
  const rows=p.tableLines||[];
  for(let i=0;i<rows.length-1;i++){
   const a=rows[i].cells,b=rows[i+1].cells;
   if(a.length!==2||b.length!==2||! /^(?:Typ|Type|Model|Modell)\s*:?$/i.test(a[0].text.trim())||! /^(?:Art[.]?[-\s]*Nr[.]?|Artikelnummer|Order number|Part No[.]?)\s*:?$/i.test(b[0].text.trim()))continue;
   if(Math.abs(a[0].x-b[0].x)>2||Math.abs(a[1].x-b[1].x)>2)continue;
   if(key(a[1].text)!==key(target.pageModel)||key(b[1].text)!==key(target.pageArticleNumber)){conflict=true;continue;}
   hits.push({page:p.page,text:p.text,variantText:p.text,identity:{model:a[1].text.trim(),sku:b[1].text.trim()},strategy:'paired_type_order_fields'});
  }
 }
 return limited?{state:'limited',reason:'product_table_layout_limit'}:conflict?{state:'ambiguous',reason:'document_article_conflict'}:hits.length>1?{state:'ambiguous',reason:'ambiguous_article_table'}:hits.length?{state:'matched',evidence:hits[0]}:{state:'limited',reason:'document_order_number_unconfirmed'};
}
module.exports={identify,originalEvidence};
