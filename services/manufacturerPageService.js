// Static published evidence only; never execute publisher scripts or follow arbitrary endpoints.
const {hasIdentifier,hasProductIdentifier,labeledIds,labeledGtins,primaryArticle}=require('./productDocumentMatchingService');
const manualLabel=value=>/anleitung|manual|instruction|instruc[țţt]iuni|montage|install(?:ation|are)|operating|assembly/i.test(String(value||''));
function decode(s){return String(s).replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&nbsp;/gi,' ').replace(/&#(x[0-9a-f]+|[0-9]+);/gi,(_,v)=>{const n=v[0].toLowerCase()==='x'?parseInt(v.slice(1),16):Number(v);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';});}
function cleanHtml(html){return html.replace(/<!--[\s\S]*?(?:-->|$)|<script\b[\s\S]*?(?:<\/script\s*>|$)|<style\b[\s\S]*?(?:<\/style\s*>|$)/gi,' ');}
function projectPageHtml(html){
 const clean=cleanHtml(html),main=clean.match(/<main\b[\s\S]*?<\/main\s*>/i);
 const body=main?(clean.match(/<base\b[^>]*>/i)?.[0]||'')+main[0]:clean;
 // Navigation/icons and large client-side view-model attributes are not product
 // evidence. Keep text, table structure and all attributes used by the verifier.
 const evidence=body.replace(/<(nav|footer|svg)\b[\s\S]*?<\/\1\s*>/gi,' ');
 return evidence.replace(/<(?:[^<>"']|"[^"]*"|'[^']*')*>/g,tag=>{
  const name=tag.match(/^<\s*(\/?[\w:-]+)/)?.[1];if(!name)return '';
  if(name.startsWith('/'))return `<${name}>`;
  if(/^(?:img|picture|source)$/i.test(name))return '';
  const data=attrs(tag),kept=Object.entries(data).flatMap(([key,value])=>{
   if(key==='class'){const tokens=value.split(/\s+/).filter(t=>/^(?:active|table-product-item|cms-col-ds-orderno|cart-variant__[a-z-]+)$/.test(t));return tokens.length?[[key,tokens.join(' ')]]:[];}
   if(key==='id')return value==='leafletProductContainer'?[[key,value]]:[];
   if(key==='data-mage-init')return data.id==='leafletProductContainer'?[[key,value]]:[];
   return ['href','download','download-link','title','name','data-dlcat-name','data-dl-title','data-download-type','data-file-name'].includes(key)?[[key,value]]:[];
  });
  const escape=value=>value.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return `<${name}${kept.map(([key,value])=>` ${key}="${escape(value)}"`).join('')}>`;
 });
}
function pageContent(html){
 const clean=cleanHtml(html),start=clean.search(/<h1\b/i);
 return decode((start>=0?clean.slice(start):clean).replace(/<\/(?:p|div|tr|li|h[1-6]|td|th)\s*>/gi,'\n').replace(/<(?:[^>\"']|\"[^\"]*\"|'[^']*')*>/g,' ')).replace(/[ \t]+/g,' ').replace(/\n\s*\n/g,'\n').slice(0,50000);
}
function unavailablePage(html){
 const heading=pageContent(cleanHtml(html).match(/<h1\b[^>]*>[\s\S]*?<\/h1\s*>/i)?.[0]||'').trim();
 return /^(?:temporarily unavailable|service unavailable|vorübergehend nicht verfügbar)$/i.test(heading);
}
// An observed, standalone product-detail loading placeholder near download
// labels proves only that static extraction is incomplete, never that no PDF
// exists. Keep this deliberately narrower than a generic "loading" detector.
function dynamicProductPage(html){
 const clean=cleanHtml(html).replace(/<(nav|footer|svg)\b[\s\S]*?<\/\1\s*>/gi,' ');
 for(const match of clean.matchAll(/(?:^|>)\s*Fetching(?:\s|&nbsp;)+Details\s*(?=<|$)/gi)){
  const context=pageContent(clean.slice(Math.max(0,match.index-4096),match.index+match[0].length+4096));
  if(/\b(?:downloads?|datenblatt|datasheets?)\b/i.test(context))return true;
 }
 return false;
}
function attrs(tag){const d=Object.create(null);for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+))/g)){const key=m[1].toLowerCase();if(!Object.hasOwn(d,key))d[key]=decode(m[2]??m[3]??m[4]);}return d;}
function canonical(value){const u=new URL(value);u.hash='';u.searchParams.delete('attachment');u.searchParams.sort();return u.href;}
const schneiderArticleCode=value=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value)&&value.length>=4&&value.length<=40;
function schneiderPdfArticle(url){
 const u=new URL(url);
 if(u.protocol!=='https:'||!['se.com','www.se.com'].includes(u.hostname)||u.username||u.password||u.port)return null;
 const article=u.pathname.match(/^\/[a-z]{2}\/[a-z]{2}\/product\/download-pdf\/([a-z0-9-]{4,40})\/?$/i)?.[1];
 return article&&schneiderArticleCode(article)?article:null;
}
function schneiderProductUrls(pageUrl,sourceUrl,model){
 try{
  const page=new URL(pageUrl),pdf=new URL(sourceUrl),article=schneiderPdfArticle(pdf.href);
  const selected=page.pathname.match(/^(\/[a-z]{2}\/[a-z]{2})\/product\/([a-z0-9-]{4,40})(?:\/[^/]+)?\/?$/i);
  return Boolean(article&&selected&&schneiderArticleCode(selected[2])&&!page.username&&!page.password&&!page.port&&page.origin===pdf.origin&&pdf.pathname.startsWith(selected[1]+'/product/download-pdf/')
   &&selected[2].toUpperCase()===model.toUpperCase()&&article.toUpperCase()===model.toUpperCase());
 }catch{return false;}
}
// Published ABB Library links can return PDFs without a .pdf path. Recognize
// only the observed HTTPS wrapper and bounded document parameters; this is a
// discovery route, not proof that the document exists or covers an article.
function abbLibraryPdfEndpoint(u){
 if(u.protocol!=='https:'||u.hostname!=='search.abb.com'||u.username||u.password||(u.port&&u.port!=='443')||!/^\/library\/Download\.aspx$/i.test(u.pathname))return false;
 const values=new Map(),allowed=new Set(['action','documentid','documentpartid','languagecode','launchparam']);
 for(const [name,value] of u.searchParams){const key=name.toLowerCase();if(!allowed.has(key)||values.has(key))return false;values.set(key,value);}
 const document=values.get('documentid')||'';
 return values.get('action')==='Launch'&&/^[a-z0-9][a-z0-9_-]{4,63}$/i.test(document)&&/[a-z]/i.test(document)&&/\d/.test(document)
  &&(!values.has('documentpartid')||/^[a-z0-9_-]{0,16}$/i.test(values.get('documentpartid')))
  &&(!values.has('languagecode')||/^[a-z]{2}(?:[-_][a-z]{2})?$/i.test(values.get('languagecode')))
  &&(!values.has('launchparam')||values.get('launchparam')===''||/^#page=[1-9]\d{0,4}$/.test(values.get('launchparam')));
}
// Only published anchors are considered. These endpoints return original PDFs
// despite lacking a .pdf suffix; never synthesize or execute a download URL.
function pdfEndpoint(u){
 if(u.pathname.toLowerCase().endsWith('.pdf'))return true;
 if(abbLibraryPdfEndpoint(u))return true;
 if(schneiderPdfArticle(u.href))return true;
 if(u.hostname==='api.katalog.gira.de')return /^\/api\/datasheet\/getPDF\/[a-z]{2}_[A-Z]{2}\/\d{6,7}$/.test(u.pathname)&&!u.search;
 if(/(^|\.)fraenkische\.com$/i.test(u.hostname))return /^\/(?:index\.php\/)?(?:[a-z]{2}(?:-[A-Z]{2})?)\/download\/(?:pro-doc-dat|produktdatenblatt)-[a-z0-9-]+$/i.test(u.pathname)&&u.searchParams.get('mode')==='file';
 if(/(^|\.)ledvance\.com$/i.test(u.hostname))return /^\/[a-z]{2}(?:-[a-z]{2})?\/product-datasheet\/\d+\/\d+$/i.test(u.pathname);
 if(/(^|\.)eltropa\.de$/i.test(u.hostname))return /^\/Produkt\/\d+\/export-to-pdf\/\d+$/.test(u.pathname);
 if(/(^|\.)hensel-electric\.(?:de|com)$/i.test(u.hostname))return /^\/[a-z]{2}-[a-z]{2}\/produkt\/\d+\/datasheet$/i.test(u.pathname);
 if(/(^|\.)rittal\.com$/i.test(u.hostname))return /^\/pdf-creator\/variant\/[a-z]{2}-[a-z]{2}\/\d+\/?$/i.test(u.pathname);
 if(/(^|\.)striebelundjohn\.com$/i.test(u.hostname))return /^\/voltimum_product_catalog\/pdf\/\d+$/.test(u.pathname)&&/^[a-z0-9_.-]+\.pdf$/i.test(u.searchParams.get('name')||'');
 if(u.hostname==='support.industry.siemens.com')return u.pathname==='/teddatasheet/'&&u.searchParams.get('format')==='pdf'&&/^[\w.-]{5,40}$/.test(u.searchParams.get('mlfbs')||'');
 if(/(^|\.)phoenixcontact\.com$/i.test(u.hostname))return /\/[^/]+-\d{6,10}$/.test(u.pathname)&&u.searchParams.get('type')==='pdf';
 if(u.hostname==='datasheet.weidmueller.com')return /^\/pdf\/[a-z]{2}(?:-[a-z]{2})?\/\d{10}\/scope\/\d+\/$/i.test(u.pathname);
 if(/(^|\.)xtralis\.com$/i.test(u.hostname))return /^\/file\/\d+$/.test(u.pathname)&&!u.search;
 return false;
}
function originalPdfUrl(raw,base){
 let u=new URL(raw,base);const uri=u.searchParams.get('uri'),file=u.searchParams.get('file');
 if(u.hostname==='search.abb.com'&&/^\/library\/Download\.aspx$/i.test(u.pathname)&&!abbLibraryPdfEndpoint(u))throw Error('Unsupported ABB library download');
 if(u.pathname.endsWith('.download')&&/^\/p\/\d+\.pdf$/.test(uri||'')&&file===uri.split('/').at(-1))u=new URL(uri,u.origin);
 // Only this observed, same-origin PDF.js wrapper may expose its original.
 if(/(^|\.)striebelundjohn\.com$/i.test(new URL(base).hostname)&&u.origin===new URL(base).origin&&u.pathname==='/libraries/pdf.js/web/viewer.html'&&file){
  const pdf=new URL(file,u);if(pdf.origin===u.origin&&pdfEndpoint(pdf))u=pdf;
 }
 return u;
}
function downloadLabel(values,limit=200){
 const labels=values.filter(Boolean).map(value=>decode(value).replace(/\s+/g,' ').trim()).filter(Boolean);
 const type=require('./datasheetDocumentTypeService');
 return (labels.find(value=>type.catalogueLabel(value))||labels.find(value=>/datenblatt|data[ _-]*sheet/i.test(value))||labels[0]||'').slice(0,limit);
}
function anchorLabel(data,anchor){return downloadLabel([data.title,data['data-dlcat-name'],data['data-download-type']?.replace(/_/g,' '),data.name,anchor.replace(/<(?:[^>"']|"[^"]*"|'[^']*')*>/g,' ')]);}
function linkedPdf(html,pageUrl,sourceUrl){
 const clean=cleanHtml(html),baseTag=clean.match(/<base\b[^>]*>/i);let base=pageUrl;
 try{if(baseTag)base=new URL(attrs(baseTag[0]).href,pageUrl).href;}catch{}
 const wanted=canonical(sourceUrl),labels=[];
 for(const m of clean.matchAll(/<a\b(?:[^<>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/a\s*>|<warema-download-list-item\b(?:[^<>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/warema-download-list-item\s*>/gi)){
  const d=attrs(m[0].match(/^<(?:[^<>"']|"[^"]*"|'[^']*')*>/)?.[0]||''),raw=d.href||d['download-link'];
  try{
   if(!raw)continue;
   const u=originalPdfUrl(raw,base);
   if(canonical(u.href)===wanted)labels.push(anchorLabel(d,m[0]));
  }catch{}
 }
 return {linked:labels.length>0,label:downloadLabel(labels)};
}
function pdfLinks(html,pageUrl) {
 const clean=cleanHtml(html),baseTag=clean.match(/<base\b[^>]*>/i);let base=pageUrl;
 try { if(baseTag) base=new URL(attrs(baseTag[0]).href,pageUrl).href; } catch {}
 const links=new Map();
 for(const m of clean.matchAll(/<a\b(?:[^<>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/a\s*>|<warema-download-list-item\b(?:[^<>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/warema-download-list-item\s*>/gi)) {
  const d=attrs(m[0].match(/^<(?:[^<>"']|"[^"]*"|'[^']*')*>/)?.[0]||''),raw=d.href||d['download-link'];
  try {
   if(!raw)continue;
   const u=originalPdfUrl(raw,base);
   if(u.protocol!=='https:'||u.username||u.password||(u.port&&u.port!=='443')||!(pdfEndpoint(u)||/^[^/\\]{1,180}\.pdf$/i.test(d.download||''))||u.href.length>2000)continue;
   const label=downloadLabel([links.get(canonical(u.href))?.label,anchorLabel(d,m[0])],120)||(/\/api\/datasheet\/getPDF\//.test(u.pathname)?'Hersteller-Datenblatt':'');
   links.set(canonical(u.href),{sourceUrl:u.href,label});
   if(links.size>=100)break;
  } catch {}
 }
 return [...links.values()];
}
function productPageLinks(html,pageUrl,model){
 const result=new Map(),base=new URL(pageUrl);
 for(const match of cleanHtml(html).matchAll(/<a\b(?:[^<>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/a\s*>/gi)){
  const d=attrs(match[0].match(/^<(?:[^<>"']|"[^"]*"|'[^']*')*>/)?.[0]||'');
  const label=pageContent(match[0]).trim();
  if(!hasIdentifier(label,model)||label.length>160)continue;
  try{
   const url=new URL(d.href,base);url.hash='';
   if(url.origin!==base.origin||url.protocol!=='https:'||url.username||url.password||url.href===base.href||url.href.length>2000||pdfEndpoint(url)||!hasIdentifier(decode(url.pathname).replace(/[_.\/]/g,' '),model.replace(/[_.\/]/g,' ')))continue;
   result.set(url.href,{manufacturerPageUrl:url.href,label});if(result.size===2)break;
  }catch{}
 }
 return [...result.values()];
}
function productFragment(html,pageUrl){
 for(const tag of cleanHtml(html).matchAll(/<div\b[^>]*>/gi)){
  const d=attrs(tag[0]);if(d.id!=='leafletProductContainer'||!d['data-mage-init'])continue;
  try{const u=new URL(JSON.parse(d['data-mage-init']).leafletProduct.ajaxUrl,pageUrl),p=new URL(pageUrl);
   if(u.origin===p.origin&&/^\/[a-z_]+\/leafletproduct\/catalog\/leafletproduct\/product_id\/\d+\/$/i.test(u.pathname)&&!u.search&&!u.hash)return u.href;
  }catch{}
 }
 return null;
}
function pageEvidence({html,pageUrl,sourceUrl,model,documentModel,manufacturer,storedArticleNumber,storedProductGtin}){
 const clean=cleanHtml(html),text=pageContent(html),wanted=documentModel||model;
 const compound=!documentModel&&require('./compoundProductHeaderService').identify({html:clean,pageUrl,sourceUrl,model,manufacturer,storedArticleNumber,storedProductGtin},{text:pageContent,linked:linkedPdf});
 if(compound)return {...compound,text};
 const retained=!documentModel&&require('./articlePageIdentityService').identify({html:clean,pageUrl,sourceUrl,model,manufacturer,storedArticleNumber,storedProductGtin},{text:pageContent,linked:linkedPdf});
 if(retained)return {...retained,text};
 const ownHeader=require('./selectedProductHeaderService').identify({html:clean,pageUrl,sourceUrl,model:wanted,manufacturer,storedArticleNumber,storedProductGtin},{text:pageContent,linked:linkedPdf});
 if(ownHeader)return {...ownHeader,text};
 const generic=require('./genericProductEvidenceService').htmlArticleEvidence(clean,wanted,pageContent,row=>linkedPdf(row,pageUrl,sourceUrl).linked);
 if(generic.state==='ambiguous')return {matched:false,text,sourceGtins:[],reason:'ambiguous_article_table',via:'labeled_product_table'};
 if(generic.state==='limited')return {matched:false,text,sourceGtins:[],reason:'product_table_layout_limit',via:'labeled_product_table'};
 if(generic.state==='unbound')return {matched:false,text,sourceGtins:[],reason:'article_row_pdf_not_linked',via:'labeled_product_table'};
 const selectedProperties=selectedPropertyArticle(clean,pageUrl,sourceUrl,wanted);
 if(selectedProperties?.state==='matched')return {matched:true,text,sourceGtins:selectedProperties.sourceGtins,pageModel:selectedProperties.model,...(selectedProperties.sku!==wanted?{documentModel:selectedProperties.sku}:{}),via:'selected_product_properties'};
 if(selectedProperties)return {matched:false,text,sourceGtins:[],reason:selectedProperties.state==='ambiguous'?'ambiguous_article_table':selectedProperties.state==='unbound'?'article_row_pdf_not_linked':'manufacturer_page_article_not_confirmed',via:'selected_product_properties'};
 if(generic.state==='matched')return {matched:true,text,sourceGtins:/^\d{13,14}$/.test(generic.evidence.identity.gtin||'')?[generic.evidence.identity.gtin]:[],...(generic.evidence.identity.model?{pageModel:generic.evidence.identity.model}:{}),...(generic.evidence.identity.sku&&generic.evidence.identity.sku!==wanted?{documentModel:generic.evidence.identity.sku}:{}),via:'labeled_product_table'};
 const lead=selectedHeadingArticle(clean,pageUrl,sourceUrl,wanted);
 if(lead?.state==='matched')return {matched:true,text,sourceGtins:[],...(lead.sku!==wanted?{documentModel:lead.sku}:{}),via:'selected_heading_article'};
 if(lead)return {matched:false,text,sourceGtins:[],reason:lead.state==='ambiguous'?'ambiguous_article_table':'manufacturer_page_article_not_confirmed',via:'selected_heading_article'};
 const ownHeading=clean.match(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/i)||clean.match(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]\s*>/i);
 const heading=decode(ownHeading?.[1]?.replace(/<(?:[^>\"']|\"[^\"]*\"|'[^']*')*>/g,' ')||'');
 const primary=primaryArticle(text.slice(0,3000));
 const inHeading=hasProductIdentifier(heading,wanted);
 // Systemzubehör nur mit eigenem Artikelabschnitt und exakt gebundenem Original-Link.
 const accessoryHeadings=[...clean.matchAll(/<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]\s*>/gi)]
  .map(match=>pageContent(match[1])).filter(label=>label.length<=200&&hasProductIdentifier(label,wanted));
 const accessoryLink=linkedPdf(clean,pageUrl,sourceUrl);
 const accessory=accessoryHeadings.length===1&&accessoryLink.linked&&hasIdentifier(accessoryLink.label,wanted)
  &&hasIdentifier(decode(new URL(sourceUrl).pathname.split('/').pop()),wanted);
 const direct=hasProductIdentifier(primary?.text||'',wanted);
 // OBO publishes the type first and its distinct order number immediately
 // afterwards. Bind only that own header, exact product URL and exact PDF path.
 const headerNumber=/^\d{6,10}$/.test(wanted)&&/(^|\.)obo\.(?:de|global)$/i.test(new URL(pageUrl).hostname)
  &&new RegExp('(?:^|[-/])'+wanted+'(?:\\.html|/|$)').test(new URL(pageUrl).pathname)
  &&hasIdentifier(decode(new URL(sourceUrl).pathname).replace(/[_.\/]/g,' '),wanted)
  &&new RegExp('^\\s*Typ\\s+[^\\n]{1,80}\\n[|\\s]*Art[.]?\\s*(?:Nr[.]?|nummer)\\s*'+wanted+'(?=\\s|$)','i').test(pageContent(clean.match(/<\/h1\s*>([\s\S]{0,2000})/i)?.[1]||'').trim().slice(0,400))
  &&accessoryLink.linked;
 const articleRow=publishedArticleRow(clean,pageUrl,sourceUrl,wanted);
 // Schneider publishes the selected article in the first H2 directly below
 // its product title. Require that header AND both exact, published URLs.
 const productTitle=clean.match(/<h1\b[^>]*>[\s\S]*?<\/h1\s*>/i);
 const afterTitle=productTitle?clean.slice(productTitle.index+productTitle[0].length,productTitle.index+productTitle[0].length+1200):'';
 const productCode=afterTitle.match(/<h2\b[^>]*>([\s\S]*?)<\/h2\s*>/i);
 const schneiderHeader=Boolean(productCode&&schneiderProductUrls(pageUrl,sourceUrl,wanted)&&accessoryLink.linked
  &&!pageContent(afterTitle.slice(0,productCode.index)).trim()
  &&pageContent(productCode[1]).trim().toUpperCase()===wanted.toUpperCase());
 const labeledHeader=inHeading&&selectedLabeledHeader(clean,pageUrl,sourceUrl,wanted);
 if(labeledHeader)return {matched:true,text,sourceGtins:[labeledHeader.gtin],pageModel:wanted,documentModel:labeledHeader.sku,via:'selected_labeled_header'};
 // A variants page is selected by BOTH its product URL and its own exact PDF endpoint.
 // An accessory link or a matching row on an unrelated product page cannot select a product.
 const urlId=(value,id)=>hasIdentifier(decode(value).replace(/[./_-]/g,' '),id.replace(/[./_-]/g,' '));
 const selectedRow=[...clean.matchAll(/<div\b[^>]*class=[\"'][^\"']*\bactive\b[^\"']*\btable-product-item\b[^\"']*[\"'][^>]*>/gi)].some(m=>{const row=clean.slice(m.index,m.index+5000),value=row.match(/class=[\"'][^\"']*\bcms-col-ds-orderno\b[^\"']*[\"'][^>]*>([^<]+)/i)?.[1];return value&&hasProductIdentifier(decode(value),wanted);});
 const headerLines=text.split('\n').map(line=>line.trim()).filter(Boolean).slice(0,40);
 const ownHeaders=headerLines.flatMap((line,index)=>require('./productDocumentMatchingService').plain(line)===require('./productDocumentMatchingService').plain(wanted)&&/^(?:EAN|GTIN):\s*\d{13,14}\s*$/i.test(headerLines[index+1]||'')?[{line,gtin:labeledGtins(headerLines[index+1])[0]}]:[]);
 const fragmentArticle=productFragment(html,pageUrl)&&(labeledIds(text).some(x=>hasProductIdentifier(x.text,wanted))||ownHeaders.length===1);
 const aliasedArticle=documentModel&&labeledIds(text).some(x=>hasProductIdentifier(x.text,wanted));
 const selected=urlId(new URL(pageUrl).pathname,wanted)&&urlId(new URL(sourceUrl).pathname,wanted)&&(selectedRow||fragmentArticle||aliasedArticle);
 const gtinAlias=documentModel&&/^\d{13,14}$/.test(documentModel)&&(hasIdentifier(decode(new URL(pageUrl).pathname),documentModel)&&new RegExp('\\b(?:GTIN|EAN|Product code)\\b[\\s\\S]{0,180}\\b'+documentModel+'\\b','i').test(text)||selectedGtinDownload(clean,pageUrl,sourceUrl,documentModel));
 const selectedDownload=selectedDownloadArticle(clean,pageUrl,sourceUrl,wanted);
 const family=model.match(/^(.{4,})\s+\d+(?:[.,]\d+)?$/)?.[1];
 const familyAlias=documentModel&&family&&hasIdentifier(heading,family)&&labeledIds(text).some(x=>hasProductIdentifier(x.text,documentModel)&&hasProductIdentifier(text.slice(Math.max(0,x.index-120),x.index),model));
 const familyRow=!documentModel&&familyRowEvidence(clean,pageUrl,sourceUrl,model,heading);
 const matched=direct||inHeading||selected||accessory||headerNumber||articleRow||schneiderHeader||selectedDownload||Boolean(gtinAlias)||Boolean(familyAlias)||Boolean(familyRow);
 let sourceGtins=[];
 if(matched){
  // Keep GTIN evidence in the target's own labeled block, never a neighbour's row.
  const ids=labeledIds(text),at=ids.find(x=>hasProductIdentifier(x.text,wanted));
  if(at){const next=ids.find(x=>x.index>at.index);sourceGtins=labeledGtins(text.slice(at.index,Math.min(at.index+230,next?.index??Infinity)));}
  if(gtinAlias)sourceGtins=[documentModel];
  if(selected&&fragmentArticle&&ownHeaders.length===1)sourceGtins=[ownHeaders[0].gtin];
 }
 if(familyRow)sourceGtins=familyRow.gtins;
 return {matched:matched&&!familyRow?.familyTarget,text,sourceGtins,...(familyRow?.article?{documentModel:familyRow.article}:{}),...(familyRow?.familyTarget?{familyTarget:familyRow.familyTarget}:{}),via:familyRow?'manufacturer_family_row':inHeading?'product_heading':selected||selectedDownload?'selected_product_download':accessory?'accessory_document':headerNumber||schneiderHeader?'product_header_article':articleRow?'manufacturer_article_table':gtinAlias?'confirmed_gtin_alias':'primary_article'};
}
// A visible article number directly preceding its own product heading may be
// outside pageContent's first H1. Bind it to BOTH exact published URL paths;
// metadata, hidden inputs, navigation and accessory headings are not evidence.
function selectedLabeledHeader(html,pageUrl,sourceUrl,model){
 try{
  const heading=html.match(/<h1\b[^>]*>[\s\S]*?<\/h1\s*>/i);if(!heading)return null;
  const exact=s=>String(s).normalize('NFKC').toUpperCase().replace(/\s/g,'');
  if(exact(pageContent(heading[0]))!==exact(model))return null;
  const after=html.slice(heading.index+heading[0].length,heading.index+heading[0].length+1000).replace(/^\s*(?:<\/div\s*>\s*)+/i,'');
  const pair=after.match(/^<div\b[^>]*>\s*<span\b[^>]*>\s*<span\b[^>]*>\s*(?:Item number|Article number|Artikelnummer)\s*<\/span>\s*([a-z0-9][a-z0-9._/-]{3,39})\s*<\/span>\s*<span\b[^>]*>\s*<span\b[^>]*>\s*(?:GTIN|EAN)\s*<\/span>\s*(\d{13,14})\s*<\/span>\s*<\/div>/i);
  if(!pair)return null;const [,sku,gtin]=pair,page=new URL(pageUrl),pdf=new URL(sourceUrl);
  if(page.origin!==pdf.origin||page.protocol!=='https:'||[page,pdf].some(u=>u.username||u.password||u.port)||page.pathname.split('/').filter(Boolean).at(-1).toUpperCase()!==sku.toUpperCase()||pdf.pathname.split('/').at(-1).toUpperCase()!==sku.toUpperCase()+'_DS.PDF'||!linkedPdf(html,pageUrl,sourceUrl).linked||!require('./articleIdentifierService').canonicalGtin(gtin))return null;
  return {sku,gtin};
 }catch{return null;}
}
function selectedHeadingArticle(html,pageUrl,sourceUrl,wanted){
 try{
  const page=new URL(pageUrl),pdf=new URL(sourceUrl);
  if(page.origin!==pdf.origin||page.protocol!=='https:'||[page,pdf].some(u=>u.username||u.password||u.port))return null;
  const records=[];
  for(const m of html.matchAll(/<p\b[^>]*>([^<]{1,160})<\/p\s*>\s*(?:<p\b[^>]*>[^<]{0,100}<\/p\s*>\s*)?<h1\b[^>]*>([^<]{1,160})<\/h1\s*>/gi)){
   const sku=decode(m[1]).trim().match(/^#(\d{6,10})(?:\s*\|\s*Maße:[^\n]{1,100})?$/)?.[1];if(!sku)continue;
   if(!page.pathname.split('/').includes(sku)||pdf.pathname.split('/').at(-1)!==sku+'.pdf'||!linkedPdf(html,pageUrl,sourceUrl).linked)continue;
   records.push({sku,title:decode(m[2]).trim()});
  }
  if(!records.length)return null;if(records.length!==1)return {state:'ambiguous'};
  const r=records[0],exact=s=>String(s).normalize('NFKC').toUpperCase().replace(/\s/g,'');
  return exact(wanted)===r.sku||exact(wanted)===exact(r.title)?{state:'matched',sku:r.sku}:{state:'mismatch'};
 }catch{return null;}
}
function selectedPropertyArticle(html,pageUrl,sourceUrl,wanted){
 // A selected product's explicit two-cell type field also occurs as a genuine
 // standalone TR browser excerpt. Never flatten its label into a free mention.
 const selections=[...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p\s*>/gi)]
  .map(m=>pageContent(m[1]).trim().match(/^(?:Selected\s+Article|Ausgewählter\s+Artikel)\s*:\s*(\d{4,16})$/i)?.[1]).filter(Boolean);
 if(!selections.length)return null;
 const allRows=[...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi)]
  .map(m=>({start:m.index,end:m.index+m[0].length,cells:[...m[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]\s*>/gi)].map(c=>pageContent(c[1]).trim())}));
 const rows=allRows.filter(r=>r.cells.length===2&&/^(?:Typ(?:e)?\s+description|Typbeschreibung|Typbezeichnung|Type\s+designation)$/i.test(r.cells[0]));
 if(!rows.length)return null;
 if(selections.length!==1||rows.length!==1)return {state:'ambiguous'};
 const exact=value=>String(value).normalize('NFKC').toUpperCase().replace(/[ \t]/g,'');
 if(!wanted||exact(rows[0].cells[1])!==exact(wanted))return {state:'mismatch'};
 try{
  const page=new URL(pageUrl),pdf=new URL(sourceUrl);
  if([page,pdf].some(u=>u.protocol!=='https:'||u.username||u.password||u.port)||page.origin!==pdf.origin||!pdf.pathname.toLowerCase().endsWith('.pdf'))return {state:'unbound'};
  const filename=decodeURIComponent(pdf.pathname.split('/').pop());
  // An underscore/dot separates filename fields; a hyphen may belong to a
  // different SKU and must not turn its prefix/suffix into the selected SKU.
  if(filename.length>180||filename.split(/[_.]/).filter(token=>token===selections[0]).length!==1||!linkedPdf(html,pageUrl,sourceUrl).linked)return {state:'unbound'};
  // Only an immediately adjacent property row belongs to this selected type;
  // a GTIN elsewhere/on a neighbouring product never supplies provenance.
  const at=allRows.indexOf(rows[0]),gtin=allRows[at+1],gtinLabel=row=>row?.cells.length===2&&/^(?:EAN\s*\/\s*GTIN|EAN|GTIN)\s*:?$/i.test(row.cells[0]);
  const adjacent=(a,b)=>a&&b&&/^\s*$/.test(html.slice(a.end,b.start));
  const sourceGtins=[];
  if(gtinLabel(gtin)&&adjacent(rows[0],gtin)){
   if(gtinLabel(allRows[at+2])&&adjacent(gtin,allRows[at+2]))return {state:'ambiguous'};
   const value=gtin.cells[1];
   if(!/^\d{13,14}$/.test(value))return {state:'mismatch'};
   const digits=[...value].map(Number),check=digits.pop(),sum=digits.reverse().reduce((n,d,i)=>n+d*(i%2===0?3:1),0);
   if((10-sum%10)%10!==check)return {state:'mismatch'};
   sourceGtins.push(value);
  }
  return {state:'matched',model:rows[0].cells[1],sku:selections[0],sourceGtins};
 }catch{return {state:'unbound'};}
}
// A family page is only a route to its own published family datasheet, never
// proof of a variant. The PDF must still supply one exact labeled article row.
function familyDocumentEvidence({html,pageUrl,sourceUrl,model,manufacturer}){
 const {plain}=require('./productDocumentMatchingService'),page=new URL(pageUrl),pdf=new URL(sourceUrl);
 if(page.origin!==pdf.origin||!pdfEndpoint(pdf)||!linkedPdf(html,pageUrl,sourceUrl).linked)return null;
 const title=pageContent(cleanHtml(html).match(/<h1\b[^>]*>[\s\S]*?<\/h1\s*>/i)?.[0]||'');
 const strip=value=>plain(value.replace(/\bsystem\b/gi,'')).replace(plain(manufacturer),'');
 const family=strip(title),target=plain(model),file=strip(decode(pdf.pathname.split('/').pop()).replace(/_/g,' '));
 if(family.length<8||family.length>60||!/[0-9]/.test(family)||!/[a-z]/i.test(family)||!target.startsWith(family)||target===family||!file.includes(family))return null;
 return {family,manufacturer};
}
function selectedDownloadArticle(html,pageUrl,sourceUrl,model){
 const page=new URL(pageUrl),pdf=new URL(sourceUrl),selected=page.searchParams.get('product');
 if(!selected||!hasIdentifier(selected,model)||require('./productDocumentMatchingService').plain(selected)!==require('./productDocumentMatchingService').plain(model))return false;
 const segments=pdf.pathname.split('/').map(decode);if(!segments.some(s=>require('./productDocumentMatchingService').plain(s)===require('./productDocumentMatchingService').plain(model)))return false;
 const anchors=[...html.matchAll(/<a\b(?:[^<>"']|"[^"]*"|'[^']*')*>/gi)].map(m=>attrs(m[0]));
 return anchors.some(d=>{try{return /\.pdf$/i.test(d.download||'')&&hasIdentifier(d.download,model)&&canonical(new URL(d.href,pageUrl).href)===canonical(sourceUrl);}catch{return false;}});
}
function selectedGtinDownload(html,pageUrl,sourceUrl,gtin){
 const page=new URL(pageUrl),pdf=new URL(sourceUrl);
 if(!/(^|\.)ledvance\.com$/i.test(page.hostname)||page.origin!==pdf.origin||!pdfEndpoint(pdf))return false;
 const endpoint=pdf.pathname.match(/\/product-datasheet\/(\d+)\/(\d+)$/i),family=page.pathname.match(/-c(\d+)$/);
 if(!endpoint||!family||endpoint[1]!==family[1]||endpoint[2]!==page.searchParams.get('productId')||!linkedPdf(html,pageUrl,sourceUrl).linked)return false;
 const own=[...html.matchAll(/<(?:b|strong)\b[^>]*>\s*GTIN:\s*(\d{13,14})\s*<\/(?:b|strong)\s*>/gi)];
 return own.length===1&&own[0][1]===gtin;
}
function publishedArticleRow(html,pageUrl,sourceUrl,model){
 if(!/^\d{4,10}$/.test(model)||!hasIdentifier(decode(new URL(sourceUrl).pathname.split('/').pop()).replace(/[_.]/g,' '),model))return false;
 const hits=[];
 // Leaf tables only: an outer layout table must never join neighbouring rows.
 for(const table of html.matchAll(/<table\b[^>]*>((?:(?!<table\b|<\/table\s*>)[\s\S])*)<\/table\s*>/gi)){
  const rows=[...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi)].map(r=>[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]\s*>/gi)].map(c=>c[1]));
  for(let i=0;i<rows.length;i++){
   const column=rows[i].findIndex(c=>/^Art(?:ikel)?[.\s-]*(?:Nr[.]?|nummer)$/i.test(pageContent(c).trim()));
   if(column<0)continue;
   for(const cells of rows.slice(i+1))if(cells.length===rows[i].length&&pageContent(cells[column]).trim()===model&&linkedPdf(cells.join(' '),pageUrl,sourceUrl).linked)hits.push(cells);
   break;
  }
 }
 return hits.length===1;
}
function familyRowEvidence(html,pageUrl,sourceUrl,model,heading){
 const page=new URL(pageUrl),pdf=new URL(sourceUrl);
 if(!/(^|\.)fraenkische\.com$/i.test(page.hostname)||pdf.origin!==page.origin||!pdfEndpoint(pdf)||!linkedPdf(html,pageUrl,sourceUrl).linked)return null;
 const code=String(model).match(/^(.+?)\s*(\d{2,3})(?:\s+(gr|grau))?$/i);if(!code)return null;
 const family=code[1].trim(),plain=require('./productDocumentMatchingService').plain;
 if(plain(heading.replace(/\bgrau\b/gi,''))!==plain(family))return null;
 if(!pdf.pathname.toLowerCase().endsWith('/pro-doc-dat-'+family.toLowerCase().replace(/\s+/g,'-'))&&!pdf.pathname.toLowerCase().endsWith('/pro-doc-dat-'+family.toLowerCase().replace(/\s+/g,'-')+'-grau'))return null;
 const hits=[];
 for(const m of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr\s*>/gi)){
  const cells=[...m[0].matchAll(/<td\b[^>]*>[\s\S]*?<\/td\s*>/gi)].map(x=>x[0]);
  const ids=cells.filter(x=>/class=["'][^"']*\bcart-variant__articlenumber\b/i.test(x));
  const descriptions=cells.filter(x=>/class=["'][^"']*\bcart-variant__description\b/i.test(x));
  if(ids.length!==1||descriptions.length!==1||!hasIdentifier(pageContent(descriptions[0]),model.replace(/\s+(?:gr|grau)$/i,'')))continue;
  const article=ids[0].match(/class=["'][^"']*\bcart-variant__external-id\b[^"']*["'][^>]*>\s*(\d{8})\s*</i)?.[1];
  const gtin=ids[0].match(/class=["'][^"']*\bcart-variant__international-id\b[^"']*["'][^>]*>\s*(\d{13,14})\s*</i)?.[1];
  if(!article||!gtin)continue;
  if(code[3]&&!/grau/i.test(pageContent(m[0])))continue;
  hits.push({article,gtins:[gtin]});
 }
 // An archived family may no longer publish individual variant rows. In that
 // case only the PDF's own exact family heading + unique Type/SKU row may finish
 // the binding. A published variant table missing this type is NOT a fallback.
 if(!hits.length&&!/cart-variant__articlenumber/i.test(html))return {familyTarget:{model:family,nominalSize:Number(code[2])},gtins:[]};
 return hits.length===1?hits[0]:null;
}
// A system manual can cover a named component without being that component's
// datasheet. Bind the exact system heading and manual link to its component section.
function systemManualEvidence({html,pageUrl,sourceUrl,model}){
 const clean=cleanHtml(html),heading=pageContent(clean.match(/<h1\b[^>]*>[\s\S]*?<\/h1\s*>/i)?.[0]||'').trim();
 const section=clean.match(/<h2\b[^>]*>\s*Systemkomponenten\s*<\/h2\s*>([\s\S]*?)(?=<h2\b|$)/i)?.[1];
 const link=linkedPdf(clean,pageUrl,sourceUrl);
 if(!heading||heading.length>100||!section||!hasIdentifier(pageContent(section),model)||!link.linked
  ||!/montageanleitung|installation\s+(?:manual|instructions)/i.test(link.label)||!hasIdentifier(link.label,heading))return null;
 return {systemModel:heading,pageArticleConfirmed:true};
}
module.exports={productPageLinks,pdfLinks,decode,cleanHtml,projectPageHtml,pageContent,unavailablePage,dynamicProductPage,linkedPdf,productFragment,pageEvidence,familyDocumentEvidence,systemManualEvidence,schneiderProductUrls,manualLabel};
