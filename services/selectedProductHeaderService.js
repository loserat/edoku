// An own, adjacent type/SKU/GTIN header can identify a selected product more
// precisely than the word "Typ" in its prose title. Never borrow neighbour
// fields or relax the independently verified PDF identity/variant.
const {canonicalGtin}=require('./articleIdentifierService');
const exact=value=>String(value||'').normalize('NFKC').toUpperCase().replace(/\s/g,'');
function identify(input,{text,linked}){
 const {html,pageUrl,sourceUrl,model,manufacturer,storedArticleNumber,storedProductGtin}=input;
 if(!['obo','obobettermann'].includes(String(manufacturer||'').toLowerCase().replace(/[^a-z]/g,'')))return null;
 const layout=html.replace(/<svg\b[\s\S]*?<\/svg\s*>/gi,'').replace(/<button\b[^>]*>[\s\S]*?<\/button\s*>/gi,tag=>text(tag).trim()?tag:'').replace(/<\/?div\b[^>]*>/gi,'');
 const headings=[...layout.matchAll(/<h1\b[^>]*>[\s\S]*?<\/h1\s*>/gi)];
 if(headings.length!==1)return null;
 const after=layout.slice(headings[0].index+headings[0][0].length,headings[0].index+headings[0][0].length+2400);
 const span='<span\\b[^>]*>([^<>]{1,120})<\\/span\\s*>';
 const fields=after.match(new RegExp('^\\s*'+span+'\\s*'+span+'\\s*'+span,'i'));
 if(!fields)return null;
 const type=text(fields[1]).trim().match(/^Typ\s+(.{1,80})$/i)?.[1];
 const sku=text(fields[2]).trim().match(/^Art[.]?\s*(?:Nr[.]?|nummer)\s*:?\s*(\d{6,10})$/i)?.[1];
 const gtin=text(fields[3]).trim().match(/^(?:EAN|GTIN)\s*:?\s*(\d{13,14})$/i)?.[1];
 if(!type||!sku||!gtin)return null;
 const fail=reason=>({matched:false,reason,sourceGtins:[],via:'selected_type_header'});
 // Generic prose "Typ B" is not an article code. A distinct explicit code
 // in the heading, however, must not be hidden by preferring later fields.
 const identityLabel='(?:art(?:ikel)?[.\\s-]*(?:nr[.]?|nummer|no[.]?)|bestell[.\\s-]*(?:nr[.]?|nummer)|order\\s*(?:number|no[.]?)|article\\s*(?:number|no[.]?)|model(?:l)?(?:code)?|typ(?:e)?|sku|mpn|ean|gtin)';
 const heading=text(headings[0][0]).replace(new RegExp('(?<![\\p{L}])(?='+identityLabel+'(?![\\p{L}]))','giu'),'\n');
 const headingIds=require('./productDocumentMatchingService').labeledIds(heading);
 for(const identity of headingIds){
  if(/^typ(?:e)?\b/i.test(heading.slice(identity.index))&&/\bfür\b[^\n]*\n$/i.test(heading.slice(0,identity.index)))continue;
  const code=identity.text.trim().match(/^([a-z0-9._/-]+)(?:\s+(\d[a-z0-9._/-]*))?/i);
  const value=code?.[1]&&code[1]+(code[2]||'');
  if(value&&value.length>=4&&/\d/.test(value)&&exact(value)!==exact(type)&&exact(value)!==sku)return fail('stored_article_model_conflict');
 }
 const headingGtins=[...heading.matchAll(/\b(?:EAN|GTIN)\s*[:#-]?\s*(\d{8,14})\b/gi)].map(match=>match[1]);
 if(headingGtins.some(value=>canonicalGtin(value)!==canonicalGtin(gtin)))return fail('stored_product_gtin_conflict');
 if(!canonicalGtin(gtin))return fail('stored_product_gtin_conflict');
 const remainder=after.slice(fields[0].length);
 // Another identity span before the own download is not an unambiguous header.
 const beforeLink=remainder.split(/<a\b/i)[0];
 if(/<span\b[^>]*>\s*(?:Typ\b|Art[.]?\s*(?:Nr|nummer)|EAN\b|GTIN\b)/i.test(beforeLink))return fail('ambiguous_article_table');
 const dimensionFormat=storedArticleNumber&&storedProductGtin&&/(?<=\d)\/(?=\d)/.test(model)&&exact(model.replace(/(?<=\d)\/(?=\d)/g,''))===exact(type);
 if(exact(type)!==exact(model)&&!dimensionFormat)return fail('stored_article_model_conflict');
 if(storedArticleNumber&&exact(storedArticleNumber)!==sku)return fail('stored_article_number_conflict');
 if(storedProductGtin&&canonicalGtin(storedProductGtin)!==canonicalGtin(gtin))return fail('stored_product_gtin_conflict');
 try{
  const page=new URL(pageUrl),pdf=new URL(sourceUrl);
  if([page,pdf].some(url=>url.protocol!=='https:'||url.username||url.password||url.port||url.search||url.hash)
    ||!/(^|\.)obo\.(?:de|global)$/.test(page.hostname)||page.origin!==pdf.origin
    ||!new RegExp('-'+sku+'\\.html$').test(page.pathname))return fail('article_row_pdf_not_linked');
  const route=decodeURIComponent(pdf.pathname).match(/^\/datasheet\/([a-z]{2}-[a-z]{2})\/(\d{6,10})\/([^/]+)-(\d{6,10})-([a-z]{2}_[A-Z]{2})\.pdf$/);
  if(!route||route[2]!==sku||route[4]!==sku||exact(route[3].replace(/_/g,' '))!==exact(type)
    ||route[1].toLowerCase()!==route[5].replace('_','-').toLowerCase()||!linked(html,pageUrl,sourceUrl).linked)return fail('article_row_pdf_not_linked');
 }catch{return fail('article_row_pdf_not_linked');}
 // Do not turn the page SKU into a model alias: the PDF must independently
 // retain and confirm the original full type, including every suffix.
 return {matched:true,sourceGtins:[gtin],pageModel:type,...(dimensionFormat?{documentModel:type}:{}),via:'selected_type_header'};
}
module.exports={identify};
