const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const run=promisify(execFile);
const {downloadResource}=require('./mcpDocumentSourceService');
const {trustedPage,trustedDocument,aliasFor,publisherNames,domainsFor,documentHostsFor}=require('./manufacturerSourcePolicy');
const {matchDocument,zz330TradeNameTarget,hasIdentifier}=require('./productDocumentMatchingService');
const {dataFilesForProject}=require('./projectArchiveService');
const {readJson,writeJson}=require('./jsonService');
const {assertSafePath}=require('./pathService');
const {resolveDeviceReferences,referenceKey}=require('./deviceDocumentService');
const store=require('./projectDataStoreService');
const {fault}=require('../src/api/validation');
const POLICY='manufacturer_pdf_article_variant_v34';
function retryCompatibilityAfterPolicyChange(record,target){
 const v=String(record.verificationPolicy||'').match(/^manufacturer_pdf_article_variant_v(\d+)$/)?.[1];
 return record.outcome==='blocked'&&(!v||Number(v)<17)&&/^OBO(?: Bettermann)?$/i.test(target.manufacturer)&&target.model==='GK-OTGRW'&&/^passend für GK-\d{5}(?:RW|CW|LGR)$/.test(target.variant||'')
  &&/Variantenbezug|variant_not_confirmed/.test(record.reason||'')&&(record.sources||[]).some(url=>trustedPage(target.manufacturer,url));
}
function correctedIsoledSource(record,target){
 const v=String(record.verificationPolicy||'').match(/^manufacturer_pdf_article_variant_v(\d+)$/)?.[1];
 return record.outcome==='blocked'&&(!v||Number(v)<17)&&/^ISOLED$/i.test(target.manufacturer)&&/MANUFACTURER_SOURCE_UNCONFIRMED|manufacturer_source_unconfirmed/.test([record.reason,record.blockerCode].join(' '))
  &&(record.sources||[]).some(url=>{try{return new URL(url).hostname==='www.isoled.shop'||new URL(url).hostname==='isoled.shop';}catch{return false;}});
}
function correctedTelegaertnerCheck(record,target){
 const brand=String(target.manufacturer||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z]/g,'');
 if(record.outcome!=='blocked'||record.verificationPolicy!=='manufacturer_pdf_article_variant_v15'||!['telegartner','telegaertner'].includes(brand)||! /^(?:\d{9}|J\d{5}[A-Z]\d{4})$/i.test(target.model||''))return false;
 const issue=[record.reason,record.blockerCode].join(' ');
 if(!/\b(?:article_not_confirmed|ARTICLE_UNCONFIRMED)\b/.test(issue)||/variant_not_confirmed|dimension_(?:mismatch|table_conflict)|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL)|manufacturer_page_article_not_confirmed/.test(issue))return false;
 return (record.sources||[]).some(page=>(record.sources||[]).some(pdf=>{
  try{
   const p=new URL(page),f=new URL(pdf);
   return trustedPage(target.manufacturer,page)&&trustedPage(target.manufacturer,pdf)&&p.origin===f.origin&&!p.pathname.endsWith('.pdf')&&hasIdentifier(decodeURIComponent(p.pathname),target.model)&&/^\/fileadmin\/pdms_files\/[^/]+\.pdf$/i.test(f.pathname);
  }catch{return false;}
 }));
}
function correctedSchneiderCheck(record,target){
 const version=String(record.verificationPolicy||'').match(/^manufacturer_pdf_article_variant_v(\d+)$/)?.[1];
 if(record.outcome!=='blocked'||version&&Number(version)>=14||record.verificationPolicy&&!version)return false;
 if(String(target.manufacturer||'').toLowerCase().replace(/[^a-z]/g,'')!=='schneiderelectric')return false;
 const issue=[record.reason,record.blockerCode].join(' ');
 if(!/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED|no_bound_pdf_link/.test(issue)
  ||/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL)/i.test(issue))return false;
 const sources=record.sources||[];
 return sources.some(page=>sources.some(pdf=>require('./manufacturerPageService').schneiderProductUrls(page,pdf,String(target.model||''))));
}
function correctedLegacyCheck(record,target){
 const version=String(record.verificationPolicy||'').match(/^manufacturer_pdf_article_variant_v(\d+)$/)?.[1];
 if(!version||Number(version)<5||Number(version)>=13||record.outcome!=='blocked')return false;
 const text=[record.reason,record.blockerCode].join(' ');
 const name=String(target.manufacturer).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 if(/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL)/i.test(text))return false;
 if(!(record.sources||[]).some(url=>trustedPage(target.manufacturer,url)))return false;
 return /MANUFACTURER_SOURCE_UNCONFIRMED|manufacturer_source_unconfirmed/i.test(text)&&['esser','notifier','srb','xtralis'].includes(name)
  || /ARTICLE_SOURCE_UNCONFIRMED|manufacturer_page_article_not_confirmed|no_bound_pdf_link/i.test(text)&&(['obo','obobettermann'].includes(name)&&/^\d{6,10}$/.test(target.model)||name==='indexa'&&/^\d{4,10}$/.test(target.model))
  || /VERIFICATION_BLOCKED/.test(text)
  || name==='eaton'&&/ARTICLE_UNCONFIRMED|article_not_confirmed/.test(text);
}
function retrySourceAfterPolicyChange(record,target){
 if(correctedSchneiderCheck(record,target))return true;
 if(correctedLegacyCheck(record,target))return true;
 if(['blocked','not_found'].includes(record.outcome)&&record.verificationPolicy==='manufacturer_pdf_article_variant_v11') {
  const issue=[record.reason,record.blockerCode].join(' '),model=String(target.model||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  return model.length>=4&&/ARTICLE_SOURCE_UNCONFIRMED|manufacturer_page_article_not_confirmed|no_bound_pdf_link/.test(issue)
   && !/\bSOURCE_(?:HTTP|FILE|DOWNLOAD|TIMEOUT)|dimension|variant_not_confirmed|PROPOSAL_/i.test(String(record.reason||''))
   && (record.sources||[]).some(url=>{try{return trustedPage(target.manufacturer,url)&&/\.pdf$/i.test(new URL(url).pathname)&&decodeURIComponent(new URL(url).pathname.split('/').pop()).toLowerCase().replace(/[^a-z0-9]/g,'').includes(model);}catch{return false;}});
 }
 if(record.outcome!=='blocked'||record.verificationPolicy!=='manufacturer_pdf_article_variant_v10')return false;
 const reason=String(record.reason||'');
 const link=record.blockerCode==='PDF_LINK_UNCONFIRMED'||/pdf_not_linked_by_manufacturer|PDF-Link ließ sich in der Herstellerseite nicht bestätigen|Originaldatei konnte der Produktseite nicht als verlinktes PDF zugeordnet/i.test(reason);
 const legacyRead=record.blockerCode==='VERIFICATION_BLOCKED'&&/Quelle bzw[.] (?:den|der) PDF-Text (?:nicht abschließend prüfen|konnte nicht bestätigt)/i.test(reason);
 return (link||legacyRead)&&! /variant|Variantenbezug|PROPOSAL_CONFLICT|dimension|Maßkonflikt/i.test(reason)
  && (record.sources||[]).some(url=>trustedPage(target.manufacturer,url)&&!new URL(url).pathname.toLowerCase().endsWith('.pdf'));
}
function retryManufacturerCopy(record,target){
 const v=String(record.verificationPolicy||'').match(/^manufacturer_pdf_article_variant_v(\d+)$/)?.[1];
 const issue=[record.reason,record.blockerCode].join(' ');
 return Boolean(v&&Number(v)<30&&record.outcome==='blocked'&&/pdf_not_linked_by_manufacturer|PDF_LINK_UNCONFIRMED/.test(issue)&&! /variant|dimension|conflict|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)
  &&(record.sources||[]).some(url=>trustedPage(target.manufacturer,url))&&(record.sources||[]).some(url=>{try{const u=new URL(url);return u.protocol==='https:'&&/\.pdf$/i.test(u.pathname)&&!trustedPage(target.manufacturer,url);}catch{return false;}}));
}
function retryAfterPolicyChange(record,target){
 if(retryManufacturerCopy(record,target))return true;
 const previous=String(record.verificationPolicy||'').match(/^manufacturer_pdf_article_variant_v(\d+)$/)?.[1];
 const issue=[record.reason,record.blockerCode].join(' ');
 if(previous&&Number(previous)>=30&&Number(previous)<34&&record.outcome==='blocked'
  &&/article_not_confirmed|ARTICLE_UNCONFIRMED|DATASHEET_TYPE_UNCONFIRMED|COPY_PUBLISHER_UNCONFIRMED|CATALOGUE_NOT_ALLOWED/.test(issue)
  &&!/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)
  &&(record.sources||[]).some(url=>trustedPage(target.manufacturer,url))
  &&(record.sources||[]).some(url=>{try{return new URL(url).protocol==='https:'&&/\.pdf$/i.test(new URL(url).pathname);}catch{return false;}}))return true;
 if(Number(previous)===31&&record.outcome==='blocked'&&/COPY_PUBLISHER_UNCONFIRMED/.test(issue)&&!/variant|dimension|conflict|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)
  &&(record.sources||[]).some(url=>{try{return /\.pdf$/i.test(new URL(url).pathname)&&trustedPage(target.manufacturer,url);}catch{return false;}}))return true;
 if(Number(previous)===30&&record.outcome==='blocked'&&/article_not_confirmed|ARTICLE_UNCONFIRMED|document_order_number_unconfirmed|DATASHEET_TYPE_UNCONFIRMED|COPY_PUBLISHER_UNCONFIRMED|manufacturer_page_article_not_confirmed/.test(issue)
  &&!/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)
  &&(record.sources||[]).some(url=>trustedPage(target.manufacturer,url))
  &&(record.sources||[]).some(url=>{try{const u=new URL(url);return u.protocol==='https:'&&/\.pdf$/i.test(u.pathname);}catch{return false;}}))return true;
 if(previous&&Number(previous)<29&&['blocked','not_found'].includes(record.outcome)&&!/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)){
  const sources=record.sources||[],brand=String(target.manufacturer||'').toLowerCase().replace(/[^a-z]/g,'');
  const own=sources.some(url=>trustedPage(target.manufacturer,url));
  if(own&&brand==='abb'&&/LIBRARY_PUBLICATION_UNCONFIRMED|LIBRARY_PDF_PUBLICATION_UNCONFIRMED|PDF_FULL_READ_INCOMPLETE/.test(issue)&&sources.some(url=>{try{return new URL(url).hostname==='library.abb.com';}catch{return false;}}))return true;
  if(own&&['obo','obobettermann'].includes(brand)&&/[a-z]/i.test(target.model)&&/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED|no_bound_pdf_link/.test(issue)&&sources.some(url=>{try{return /^\/datasheet\/[a-z]{2}-[a-z]{2}\/\d{6,10}\/[^/]+\.pdf$/.test(new URL(url).pathname)&&trustedPage(target.manufacturer,url);}catch{return false;}}))return true;
  if(own&&brand==='dehn'&&/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED/.test(issue)&&/^.+(?:\s+-\s*|\s+)\d(?:\s*\d){5}$/.test(target.model)&&sources.some(url=>sources.some(page=>trustedDocument(target.manufacturer,page,url))))return true;
 }
 // Only the corrected selected-header/number-format/publisher-binding paths
 // reopen once. Transport, variant and identity conflicts remain untouched.
 if(previous&&Number(previous)<28&&record.outcome==='blocked'&&!/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)){
  const sources=record.sources||[],brand=String(target.manufacturer||'').toLowerCase().replace(/[^a-z]/g,'');
  const own=sources.some(url=>trustedPage(target.manufacturer,url));
  if(own&&['obo','obobettermann'].includes(brand)&&/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED|no_bound_pdf_link/.test(issue)
    &&sources.some(url=>{try{return /^\/datasheet\/[a-z]{2}-[a-z]{2}\/\d{6,10}\/[^/]+\.pdf$/.test(new URL(url).pathname)&&trustedPage(target.manufacturer,url);}catch{return false;}}))return true;
  if(own&&brand==='gira'&&/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED|article_not_confirmed|ARTICLE_UNCONFIRMED|no_bound_pdf_link|CATALOGUE_NOT_ALLOWED/.test(issue)
    &&sources.some(url=>/^https:\/\/api\.katalog\.gira\.de\/api\/datasheet\/getPDF\/[a-z]{2}_[A-Z]{2}\/\d{7}$/.test(url)))return true;
  if(brand==='dehn'&&/BROWSER_SOURCE_PUBLISHER_UNCONFIRMED/.test(issue)&&sources.some(page=>sources.some(pdf=>trustedDocument(target.manufacturer,page,pdf)&&!trustedPage(target.manufacturer,pdf))))return true;
 }
 if(previous&&Number(previous)<27&&['blocked','not_found'].includes(record.outcome)&&!/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)){
  const identifiers=target.identifiers||require('./articleIdentifierService').discovery(target.manufacturer,target.model,target.rows||[]);
  const boundIdentifier=!identifiers.invalid&&!identifiers.conflict&&(identifiers.orderNumbers.length===1||identifiers.gtins.some(row=>row.role==='product'));
  if(boundIdentifier&&/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED|no_bound_pdf_link/.test(issue)&&(record.sources||[]).some(url=>trustedPage(target.manufacturer,url)))return true;
  if(/^gira$/i.test(target.manufacturer)&&/CATALOGUE_NOT_ALLOWED/.test(issue)&&(record.sources||[]).some(url=>/^https:\/\/api\.katalog\.gira\.de\/api\/datasheet\/getPDF\/[a-z]{2}_[A-Z]{2}\/\d{6}$/.test(url)))return true;
 }
 if(record.outcome==='blocked'&&previous&&Number(previous)<25&&(record.sources||[]).some(url=>trustedPage(target.manufacturer,url))&&!/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)){
  const brand=String(target.manufacturer).toLowerCase();
  if(/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED/.test(issue)&&(/^rittal$/.test(brand)&&/^(?:SK|VX)\s+\d{4}\.\d{3}$/.test(target.model)||/^spelsberg$/.test(brand)))return true;
  if(/manufacturer_not_in_pdf|MANUFACTURER_UNCONFIRMED/.test(issue)&&/^(?:esylux|rean)$/.test(brand))return true;
  if(/product_table_layout_limit|PDF_TABLE_LAYOUT_LIMIT/.test(issue)&&/^niedax$/.test(brand))return true;
 }
 if(['blocked','not_found'].includes(record.outcome)&&previous&&Number(previous)<20
  &&!/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)
  &&/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED|no_bound_pdf_link|pdf_not_linked_by_manufacturer|BROWSER_SOURCE_PUBLISHER_UNCONFIRMED/.test(issue)
  &&(record.sources||[]).some(url=>trustedPage(target.manufacturer,url))){
  if(/^LEDVANCE$/i.test(target.manufacturer))return true;
  if(/^BEGA$/i.test(target.manufacturer)&&/^25\s+04[01]\s+A$/.test(target.model))return true;
  if(/^SRB$/i.test(target.manufacturer)&&/^LPS ELiT 24-230-4-26Ah$/.test(target.model))return true;
  if(/^NIEDAX$/i.test(target.manufacturer)&&/^2970\/300-2 SL$/.test(target.model))return true;
 }
 if(record.outcome==='blocked'&&previous&&Number(previous)===18&&(record.sources||[]).some(url=>trustedPage(target.manufacturer,url))
  &&!/variant|dimension|conflict|PROPOSAL_|SOURCE_(?:HTTP|TIMEOUT|DOWNLOAD|FILE|ADDRESS|URL|ACCESS)/i.test(issue)){
  if(/source_or_text_check_failed/.test(issue))return true;
  if(/^NIEDAX$/i.test(target.manufacturer)&&/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED|product_table_layout_limit/.test(issue))return true;
  if(/^INDEXA$/i.test(target.manufacturer)&&/manufacturer_page_article_not_confirmed|ARTICLE_SOURCE_UNCONFIRMED/.test(issue))return true;
  if(/^Eaton$/i.test(target.manufacturer)&&/manual_link_not_confirmed/.test(issue))return true;
  if(/^Gira$/i.test(target.manufacturer)&&/^\d{6}$/.test(target.model)&&/article_not_confirmed|ARTICLE_UNCONFIRMED/.test(issue))return true;
  if(/manufacturer_not_in_pdf/.test(issue)&&(record.sources||[]).some(url=>{try{return new URL(url).hostname.split('.').some(label=>label.replace(/[^a-z0-9]/gi,'').toLowerCase()===target.manufacturer.toLowerCase().replace(/[^a-z0-9]/g,''));}catch{return false;}}))return true;
  if(/fr[aä]nkische/i.test(target.manufacturer)&&/^(?:AKS-E|ASG-E) \d{2,3}$/.test(target.model)&&/article_not_confirmed|ARTICLE_UNCONFIRMED/.test(issue))return true;
 }
 if(correctedIsoledSource(record,target)||retryCompatibilityAfterPolicyChange(record,target))return true;
 if(correctedTelegaertnerCheck(record,target))return true;
 if(retrySourceAfterPolicyChange(record,target))return true;
 if(record.outcome==='blocked'&&record.verificationPolicy==='manufacturer_pdf_article_variant_v10'){
  const brand=String(target.manufacturer||'').toLowerCase().replace(/[^a-z]/g,'');
  return ['eaton','mersen'].includes(brand)&&/article_not_confirmed|Artikelidentität nicht|ARTICLE_UNCONFIRMED/i.test([record.reason,record.blockerCode].join(' '))&&! /variant|dimension|conflict|SOURCE_|manufacturer_|pdf_not_linked/i.test(record.reason||'');
 }

 if(record.outcome==='blocked'&&record.verificationPolicy==='manufacturer_pdf_article_variant_v9'){
  const brand=String(target.manufacturer||'').toLowerCase().replace(/[^a-z]/g,'');
  const issue=[record.reason,record.blockerCode,record.evidence?.sourceQuote].filter(Boolean).join(' ');
  return brand==='obobettermann'&&/^PLM D \d{4} FS$/i.test(target.model||'')&&/^[\d.,]+\s*[×x]\s*[\d.,]+\s*[×x]\s*[\d.,]+\s*mm$/i.test(target.variant||'')
   && /PDF_DIMENSION_LAYOUT_UNSUPPORTED|variant_not_confirmed/.test(issue)
   && !/SOURCE_|manufacturer_(?:source|page_article)_|pdf_not_linked|PROPOSAL_/.test(issue);
 }

 if(record.outcome==='blocked'&&record.verificationPolicy==='manufacturer_pdf_article_variant_v8'){
  const issue=[record.reason,record.evidence?.sourceQuote,record.blockerCode].filter(Boolean).join(' ');
  return zz330TradeNameTarget(target)&&/PRODUCT_DOCUMENT_UNCONFIRMED|article_not_confirmed/.test(issue)
   && !/SOURCE_|manufacturer_(?:source|page_article)_|pdf_not_linked|variant_not_confirmed|PROPOSAL_/.test(issue);
 }
 if(record.outcome!=='blocked'||!['manufacturer_pdf_article_variant_v5','manufacturer_pdf_article_variant_v6','manufacturer_pdf_article_variant_v7'].includes(record.verificationPolicy))return false;
 const reason=record.reason+' '+(record.evidence?.sourceQuote||'');
 const brand=String(target.manufacturer).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
 const sourceGap=/manufacturer_source_unconfirmed|Herstellerquelle[^.]*nicht bestätig/i.test(reason);
 const linkGap=/pdf_not_linked_by_manufacturer|manufacturer_page_article_not_confirmed|no_bound_pdf_link|PDF-Link[^.]*nicht bestätig/i.test(reason);
 if(record.verificationPolicy==='manufacturer_pdf_article_variant_v7'){
  return sourceGap&&['bega','sikora','siteco'].includes(brand)
   ||linkGap&&['abbstriebeljohn','striebeljohn','rittal'].includes(brand)
   ||/SOURCE_FILE_LIMIT/.test(reason)&&['berker','niedax'].includes(brand)
   ||/PROPOSAL_CONFLICT/.test(reason)&&brand==='obobettermann'&&target.model==='V-TEC VM32 LGR';
 }
 const publishers=['abbstotz','abbstriebeljohn','bachmann','berker','buschjaeger','cellpack','eaton','eltropa','esser','hegler','hensel','indexa','klauke','mersen','phoenixcontact','rittal','siemens','siteco','weidmuller'];
 if(sourceGap&&publishers.includes(brand))return true;
 if(linkGap&&(brand==='gira'&&/^\d{6}$/.test(target.model)||brand==='frankische'&&/^(?:AES-E|ALU Steck-ES|AMS-E|E-Ku-E|FPKu-EM-F|SMS-E-V|Staro Steck-ES-V)\s*\d{2,3}(?:\s+gr)?$/i.test(target.model)||brand==='ledvance'&&['PL625SUR.MOUNTKITH75','HBP75W84070DEGIP66PS'].includes(target.model)))return true;
 if(/variant_not_confirmed/.test(reason)){
  const shape=String(target.variant||'');
  if(brand==='niedax'&&/^KSL\s+\d+\.\d+\/\d+\s+S$/i.test(target.model)&&/^[\d.,]+\s*[×x]\s*[\d.,]+\s*[×x]\s*[\d.,]+\s*mm$/i.test(shape))return true;
  if(brand==='obobettermann'&&['GS-OTRW','GS-TW70'].includes(target.model)&&/^[\d.,]+\s*[×x]\s*[\d.,]+(?:\s*[×x]\s*[\d.,]+)?\s*mm$/i.test(shape))return true;
  if(brand==='niedax'&&/^(?:RBA|RGV|RLVC|RW|STL)\s/.test(target.model)&&(/\(\s*H\s*[×x]\s*(?:lichte\s+B|B|Umkantung)\s*\)/i.test(shape)||/^Höhe\s+[\d.,]+\s*mm,\s*für Rinnen mit/i.test(shape)))return true;
  if(brand==='obobettermann'&&['71GD6','GS-S70130RW'].includes(target.model)&&/\(\s*L\s*[×x]\s*B\s*[×x]\s*H\s*\)/i.test(shape))return true;
 }

 return brand==='niedax'&&/^RAW\s+\d+\.\d+$/i.test(target.model)&&/\(\s*H\s*[×x]\s*B\s+innen\s*\)\s*,\s*Gesamtbreite\s+\d+(?:[.,]\d+)?\s*mm$/i.test(target.variant||'')&&/variant_not_confirmed/.test(reason)
  ||brand==='obobettermann'&&target.model==='GS-KUP70 (VE2)'&&/manufacturer_page_article_not_confirmed|no_bound_pdf_link|pdf_not_linked_by_manufacturer/.test(reason);
}
const {pageContent,linkedPdf,productFragment,pageEvidence,familyDocumentEvidence,systemManualEvidence,manualLabel}=require('./manufacturerPageService');
const digest=x=>crypto.createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const technical=category=>['Datenblätter','Bedienungsanleitungen'].includes(category);
function compactVerification(report){
 if(!report)return undefined;
 const {policy,state,reason,sha256,checkedAt,pagesChecked,totalPages,truncated,cacheHit,sourceFailure}=report,targets=report.targets||[];
 const assurance=report.source?.assurance??report.sourceAssurance,compatibility=report.source?.compatibility??report.compatibilitySource;
 return {policy,state,reason,...(report.documentType?{documentType:report.documentType}:{}),resolution:require('./workflowBlockerService').verificationResolution(report),sha256,checkedAt,pagesChecked,totalPages,truncated,cacheHit,...(report.catalogue?{catalogue:report.catalogue,inspectionScope:report.inspectionScope}:{}),...(report.libraryDocument?{libraryDocument:report.libraryDocument}:{}),...(report.extraction?{extraction:report.extraction}:{}),...(assurance?{sourceAssurance:assurance,manualSourceReviewRequired:report.source?.manualSourceReviewRequired??report.manualSourceReviewRequired,browserReceipt:report.source?.receipt??report.browserReceipt}:{}),targetCount:report.targetCount??targets.length,matchedTargets:report.matchedTargets??targets.filter(x=>x.state==='matched').length,
  ...(report.source?.assurance==='external_manufacturer_copy'?{sourceOrigin:report.source.finalUrl,sourceLinkConfirmed:false}:report.sourceOrigin?{sourceOrigin:report.sourceOrigin,sourceLinkConfirmed:report.sourceLinkConfirmed}:{}),...(sourceFailure?{sourceFailure}:{}),...(compatibility?{compatibilitySource:compatibility}:{}),targets:targets.slice(0,3).map(({listId,position,manufacturer,model,documentModel,variant,variantRequired,variantMatched,state,reason,via,page,manufacturerEvidence,gtin,variantEvidence,evidenceStrategy})=>({listId,position,manufacturer,model,documentModel,variant,variantRequired,variantMatched,state,reason,via,page,manufacturerEvidence,gtin,...(variantEvidence?{variantEvidence}:{}),...(evidenceStrategy?{evidenceStrategy}:{})})),fullTextReturned:false,fileApproval:'manual_gui_per_file'};
}
async function extractCataloguePdf(file,targets){
 try{
  const {stdout}=await run(process.execPath,['--max-old-space-size=160',path.join(__dirname,'workers/catalogueTextWorker.mjs'),file,JSON.stringify(targets.map(({model,manufacturer,publisherNames})=>({model,manufacturer,publisherNames})))],{timeout:10000,maxBuffer:400000,windowsHide:true});
  const result=JSON.parse(stdout);if(!Array.isArray(result.pages))throw Error();return result;
 }catch(error){return {pages:[],totalPages:0,truncated:true,error:error.killed?'CATALOGUE_INDEX_TIMEOUT':error.code==='ERR_CHILD_PROCESS_STDIO_MAXBUFFER'?'CATALOGUE_OUTPUT_LIMIT':'CATALOGUE_INDEX_FAILED'};}
}
async function extractExtendedPdf(file){return extractPdf(file,{extended:true});}
async function extractPdf(file,{extended=false}={}){
 try{
  const {stdout}=await run(process.execPath,['--max-old-space-size=160',path.join(__dirname,'workers/pdfTextWorker.mjs'),file,...(extended?['bounded_full_pdf_v1']:[])],{timeout:10000,maxBuffer:400000,windowsHide:true});
  const result=JSON.parse(stdout);if(!Array.isArray(result.pages))throw Error();return result;
 }catch(error){
  const code=error.killed&&error.signal==='SIGTERM'?'PDF_TEXT_TIMEOUT':error.code==='ERR_CHILD_PROCESS_STDIO_MAXBUFFER'?'PDF_TEXT_OUTPUT_LIMIT':error.signal?'PDF_TEXT_PROCESS_FAILED':'PDF_TEXT_UNAVAILABLE';
  return {pages:[],totalPages:0,truncated:false,error:code};
 }
}
function createProductDocumentVerificationService(root,{sourceLoader=downloadResource,extract=extractPdf,extractExtended=extractExtendedPdf,clock=Date.now,checkStorage=require('./storageBudgetService').createStorageBudget(root)}={}){
 const inFlight=new Map();
 async function targets(userId,projectId,data){
  const files=dataFilesForProject(root,userId,projectId),lists=await readJson(files.geraetelisten,[]),refs=data.deviceReferences||[];
  if(!refs.length)return [];
  const resolved=resolveDeviceReferences(lists,refs,data.category,'application/pdf');
  return resolved.map(({list,position,reference})=>({listId:list.id,position:reference.position,manufacturer:String(position.hersteller).trim(),model:String(position.typ).trim(),variant:[position.abmessung,position.farbe].filter(Boolean).join(' · '),systemDocumentEligible:list.leistungsbereich==='Brandschutzabschottungen',...(typeof position.bestellnummer==='string'&&position.bestellnummer.trim()?{storedArticleNumber:position.bestellnummer.trim()}:{}),...(position.gtinArt==='product'&&require('./articleIdentifierService').canonicalGtin(position.gtin)?{storedProductGtin:require('./articleIdentifierService').canonicalGtin(position.gtin)}:{})}));
 }
 const fail=(state,reason,extra={})=>({policy:POLICY,state,reason,fileApproval:'manual_gui_per_file',fullTextReturned:false,...extra});
 function blocked(report){const message=report.reason==='CATALOGUE_NOT_ALLOWED'?'Kataloge und Katalogseiten sind nicht als Datenblatt zulässig. Ein echtes Herstellerdatenblatt suchen.':report.reason==='DATASHEET_TYPE_UNCONFIRMED'?'Die Unterlage ist nicht als Herstellerdatenblatt belegt. Ein ausdrücklich veröffentlichtes Datenblatt suchen.':report.reason==='uploaded_file_differs_from_manufacturer'
  ?'Die gespeicherte Datei unterscheidet sich vom aktuellen Herstellerdownload. Ohne passenden ursprünglichen Prüfnachweis muss sie erneut als Dateivorschlag geprüft werden.'
  :'Hersteller-PDF und Artikel-/Variantenpassung sind noch nicht eindeutig bestätigt.';
  const error=fault(message,422,'PRODUCT_DOCUMENT_UNCONFIRMED');error.verification=report;return error;}
 async function checkManufacturerCopy(userId,projectId,jobId,data,bytes,expected,extra,revision,storedOriginal,storedSource){
  if(data.category!=='Datenblätter'||data.browserSource||data.libraryDocumentId||data.compatibilitySource)return {report:fail('unclear','COPY_INPUT_UNSUPPORTED'),bytes:null,revision};
  try{
   const assertUrl=url=>{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port&&u.port!=='443')throw Object.assign(Error(),{code:'SOURCE_URL_INVALID'});};
   assertUrl(data.sourceUrl);
   const pdf=storedOriginal?{bytes,finalUrl:storedSource?.finalUrl||data.sourceUrl}:await sourceLoader(data.sourceUrl,{kind:'pdf',assertUrl});
   assertUrl(pdf.finalUrl);
   if(bytes&&digest(bytes)!==digest(pdf.bytes))return {report:fail('unclear','uploaded_file_differs_from_manufacturer'),bytes:null,revision};
   const sha=digest(pdf.bytes),folder=path.join(root,'storage/users',userId,'assistant',jobId,'product-checks'),file=path.join(folder,sha+'.pdf');
   await checkStorage(userId,pdf.bytes.length+16384);await assertSafePath(root,folder,{allowMissing:true});await fs.mkdir(folder,{recursive:true,mode:0o700});await assertSafePath(root,file,{allowMissing:true});
   try{await fs.writeFile(file,pdf.bytes,{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;if(digest(await fs.readFile(file))!==sha)throw Error('CACHE_FILE_CHANGED');}
   let extracted=await extract(file);
   if(extracted.truncated&&extracted.totalPages>12&&extracted.totalPages<=64)extracted=await extractExtended(file);
   const publisherOrigin={sourceUrl:data.sourceUrl,finalUrl:pdf.finalUrl};
   let checked=require('./manufacturerCopyVerificationService').inspect(extracted,expected,extra,publisherOrigin);
   // Only the issuer may be recovered visually, after document type is known.
   // Article, SKU, GTIN and variants always remain text/geometry checks.
   if(checked.reason==='COPY_PUBLISHER_UNCONFIRMED'&&checked.documentType?.state==='confirmed'){
    const text=await require('./pdfPublisherOcrService').extract(file,{publisherNames:expected.flatMap(t=>publisherNames(t.manufacturer,extra))});
    if(text&&extracted.pages[0]){extracted.pages[0].publisherOcrText=text;checked=require('./manufacturerCopyVerificationService').inspect(extracted,expected,extra,publisherOrigin);}
   }
   store.assertProjectRevision(root,userId,projectId,revision);
   if(checked.reason)return {report:fail('unclear',checked.reason,{sha256:sha,documentType:checked.documentType}),bytes:null,revision};
   const match=checked.match;
   if(match.state==='matched'){const acceptance=await require('./pdfAcceptanceService').inspectPdf(pdf.bytes);if(!acceptance.ok)return {report:fail('unclear',acceptance.reason,{sha256:sha}),bytes:null,revision};}
   const report={policy:POLICY,...match,documentType:checked.documentType,reason:match.targets.find(t=>t.state!=='matched')?.reason||null,sha256:sha,
    source:{manufacturerPageUrl:data.manufacturerPageUrl,pdfUrl:data.sourceUrl,finalUrl:pdf.finalUrl,linked:false,assurance:'external_manufacturer_copy',manualSourceReviewRequired:true,...(storedOriginal?{original:'stored_verified_proposal'}:{})},
    checkedAt:new Date(clock()).toISOString(),fileApproval:'manual_gui_per_file',cacheHit:false};
   report.targets=report.targets.map(({excerpt,...t})=>({...t,excerpt:String(excerpt||'').slice(0,140)}));
   return {report,bytes:pdf.bytes,revision};
  }catch(error){if(error.apiCode||error.status)throw error;return {report:fail('unclear',/^(?:SOURCE_|BROWSER_)/.test(error.code||'')?error.code:'product_verification_failed'),bytes:null,revision};}
 }
 async function perform(userId,projectId,jobId,data,bytes,storedOriginal=false,storedCompatibility=null,storedSource=null){
  const expected=await targets(userId,projectId,data),revision=store.projectDataRevision(root,userId,projectId);
  if(!expected.length)return {report:fail('unclear','device_targets_required'),bytes:null,revision};
  if(expected.length>20)return {report:fail('unclear','too_many_targets',{limit:20}),bytes:null,revision};
  if(data.libraryDocumentId&&(data.category!=='Datenblätter'||data.compatibilitySource||data.catalogueId))return {report:fail('unclear','LIBRARY_INPUT_UNSUPPORTED'),bytes:null,revision};
  if(data.catalogueId)return {report:fail('unclear','CATALOGUE_NOT_ALLOWED'),bytes:null,revision};
  if(!data.manufacturerPageUrl||!data.sourceUrl)return {report:fail('unclear','manufacturer_page_and_pdf_url_required'),bytes:null,revision};
  let extra,aliases,publisherProfiles;
  try{extra=await readJson(path.join(root,'config/manufacturerSources.json'),{});aliases=await readJson(path.join(root,'config/manufacturerArticleAliases.json'),{});publisherProfiles=expected.map(t=>[domainsFor(t.manufacturer,extra),publisherNames(t.manufacturer,extra),documentHostsFor(t.manufacturer,extra)]);}catch{return {report:fail('unclear','publisher_configuration_invalid'),bytes:null,revision};}
  if(!expected.every(t=>trustedPage(t.manufacturer,data.manufacturerPageUrl,extra)))return {report:fail('unclear','manufacturer_source_unconfirmed'),bytes:null,revision};
  if(data.sourceKind==='manufacturer_copy')return checkManufacturerCopy(userId,projectId,jobId,data,bytes,expected,extra,revision,storedOriginal,storedSource);
  // Browser observations are an explicitly weaker provenance class, never a
  // substitute for a fresh server fetch in the normal path or its cache.
  const key=digest([POLICY,expected,data.category,data.manufacturerPageUrl,data.sourceUrl,aliases,publisherProfiles,data.compatibilitySource||null,data.catalogueId||null,data.libraryDocumentId||null,...(data.browserSource?[data.browserSource]:[])]),folder=path.join(root,'storage/users',userId,'assistant',jobId,'product-checks'),reportFile=path.join(folder,key+'.json');
  await assertSafePath(root,folder,{allowMissing:true});
  try{
   const saved=await readJson(reportFile);const file=path.join(folder,saved.sha256+'.pdf');await assertSafePath(root,file,{type:'file'});const cached=await fs.readFile(file);
   if(!data.browserSource&&!(storedOriginal&&data.compatibilitySource)&&saved.binding===key&&saved.checkedAt>clock()-3600000&&digest(cached)===saved.sha256&&(!bytes||digest(bytes)===saved.sha256))return {report:{...saved.report,cacheHit:true},bytes:cached,revision};
  }catch(error){if(error.apiCode||error.status===403)throw error;}
  let page,pdf,browser;
  try{
   if(data.browserSource){
    if(!bytes){
     // Remote clients send no server path or arbitrary file upload. Download
     // only a registered publisher's original, then bind its actual bytes to
     // the browser receipt; the observed page remains a weaker source class.
     if(!expected.every(t=>trustedDocument(t.manufacturer,data.manufacturerPageUrl,data.sourceUrl,extra)))return {report:fail('unclear','BROWSER_SOURCE_PUBLISHER_UNCONFIRMED'),bytes:null,revision};
     const assertUrl=url=>{
      if(!expected.every(t=>trustedDocument(t.manufacturer,data.manufacturerPageUrl,url,extra)))throw Object.assign(Error('Browser-Original benötigt eine registrierte Herstellerwurzel oder einen exakt bestätigten Dokumenthost.'),{code:'SOURCE_PUBLISHER_UNCONFIRMED'});
     };
     const original=await sourceLoader(data.sourceUrl,{kind:'pdf',assertUrl});
     if(!expected.every(t=>trustedDocument(t.manufacturer,data.manufacturerPageUrl,original.finalUrl,extra)))return {report:fail('unclear','BROWSER_SOURCE_PUBLISHER_UNCONFIRMED'),bytes:null,revision};
     bytes=original.bytes;
    }
    browser=await require('./browserSourceService').validateBrowserSource(data.browserSource,data,bytes,expected,extra,clock(),{allowExpired:storedOriginal});
    page={finalUrl:data.manufacturerPageUrl,bytes:Buffer.from(browser.html)};
   }else page=await sourceLoader(data.manufacturerPageUrl,{kind:'html',maxBytes:768*1024,projectHtml:true});
   if(!expected.every(t=>trustedPage(t.manufacturer,page.finalUrl,extra)))return {report:fail('unclear','manufacturer_redirect_unconfirmed'),bytes:null,revision};
   let html=page.bytes.toString('utf8');
   if(require('./manufacturerPageService').unavailablePage(html))return {report:fail('unclear','SOURCE_TEMPORARILY_UNAVAILABLE'),bytes:null,revision};
   let link=linkedPdf(html,page.finalUrl,data.sourceUrl);
   const fragment=productFragment(html,page.finalUrl);
   if(!link.linked&&fragment&&!browser){
    const part=await sourceLoader(fragment,{kind:'html',maxBytes:768*1024,projectHtml:true});
    if(new URL(part.finalUrl).origin!==new URL(page.finalUrl).origin)return {report:fail('unclear','manufacturer_fragment_redirect_unconfirmed'),bytes:null,revision};
    html+='\n'+part.bytes.toString('utf8');link=linkedPdf(html,page.finalUrl,data.sourceUrl);
   }
   const text=pageContent(html);
   if(!link.linked)return {report:fail('unclear','pdf_not_linked_by_manufacturer'),bytes:null,revision};
   if(data.category==='Datenblätter'&&require('./datasheetDocumentTypeService').linkType(link.label,data.sourceUrl)==='catalogue')return {report:fail('unclear','CATALOGUE_NOT_ALLOWED'),bytes:null,revision};
   const library=require('./libraryDocumentVerificationService');
   const libraryPublication=data.libraryDocumentId?library.publication(html,page.finalUrl,data.sourceUrl,data.libraryDocumentId,expected):null;
   if(data.libraryDocumentId&&!libraryPublication)return {report:fail('unclear','LIBRARY_PUBLICATION_UNCONFIRMED'),bytes:null,revision};
   const bindingFailures=[];
   const bound=data.libraryDocumentId?expected.map(t=>({...t,pageArticleConfirmed:true,sourceGtins:[]})):expected.map(t=>{
    const direct=pageEvidence({html,pageUrl:page.finalUrl,sourceUrl:data.sourceUrl,model:t.model,manufacturer:t.manufacturer,storedArticleNumber:t.storedArticleNumber,storedProductGtin:t.storedProductGtin});
    if(direct.reason)bindingFailures.push(direct.reason);
    if(t.storedProductGtin && direct.sourceGtins?.length && !direct.sourceGtins.some(value=>require('./articleIdentifierService').canonicalGtin(value)===t.storedProductGtin)){bindingFailures.push('stored_product_gtin_conflict');return null;}
    if(direct.matched)return {...t,publisherNames:publisherNames(t.manufacturer,extra),...(direct.pageModel?{pageModel:direct.pageModel}:{}),...(direct.pageArticleNumber?{pageArticleNumber:direct.pageArticleNumber}:{}),...(direct.documentModel?{documentModel:direct.documentModel}:{}),...(direct.via==='selected_type_header'?{pageProductGtin:direct.sourceGtins[0]}:{}),sourceGtins:direct.sourceGtins,pageArticleConfirmed:true,accessoryDocument:direct.via==='accessory_document'};
    if(/^stored_/.test(direct.reason||''))return null;
    if(direct.familyTarget&&data.category==='Datenblätter')return {...t,familyTarget:direct.familyTarget,pageArticleConfirmed:false,sourceGtins:[]};
    const family=data.category==='Datenblätter'&&familyDocumentEvidence({html,pageUrl:page.finalUrl,sourceUrl:data.sourceUrl,model:t.model,manufacturer:t.manufacturer});
    if(family)return {...t,familyDocument:family,pageArticleConfirmed:false,sourceGtins:[]};
    if(t.systemDocumentEligible&&data.category==='Bedienungsanleitungen'){
     const system=systemManualEvidence({html,pageUrl:page.finalUrl,sourceUrl:data.sourceUrl,model:t.model});
     if(system)return {...t,...system};
    }
    const alias=aliasFor(t.manufacturer,t.model,aliases);
    if(!alias)return null;
    const evidence=pageEvidence({html,pageUrl:page.finalUrl,sourceUrl:data.sourceUrl,model:t.model,documentModel:alias});
    if(t.storedProductGtin && evidence.sourceGtins?.length && !evidence.sourceGtins.some(value=>require('./articleIdentifierService').canonicalGtin(value)===t.storedProductGtin)){bindingFailures.push('stored_product_gtin_conflict');return null;}
    // Rittal's page omits the catalogue dot; its PDF keeps the original notation.
    const pageOnlyFormatting=/^rittal$/i.test(t.manufacturer)&&alias===t.model.replace('.','');
    return evidence.matched?{...t,publisherNames:publisherNames(t.manufacturer,extra),...(pageOnlyFormatting?{}:{documentModel:alias}),sourceGtins:evidence.sourceGtins,pageArticleConfirmed:true,accessoryDocument:evidence.via==='accessory_document'}:null;
   });
   if(bound.some(x=>!x))return {report:fail('unclear',bindingFailures.find(reason=>['stored_product_gtin_conflict','stored_article_model_conflict','stored_article_number_conflict','product_table_layout_limit','ambiguous_article_table','article_row_pdf_not_linked'].includes(reason))||'manufacturer_page_article_not_confirmed'),bytes:null,revision};
   if(data.category==='Bedienungsanleitungen'&&!manualLabel(link.label))return {report:fail('unclear','manual_link_not_confirmed'),bytes:null,revision};
   // During GUI approval, re-evaluate the exact reviewed historical original,
   // provided its server-side proof still binds these unchanged targets/URLs.
   // A changing PDF generator must never replace that reviewed file silently.
   pdf=storedOriginal||browser?{bytes,finalUrl:data.sourceUrl}:await sourceLoader(data.sourceUrl,{kind:'pdf'});
   if(bytes&&digest(bytes)!==digest(pdf.bytes))return {report:fail('unclear','uploaded_file_differs_from_manufacturer'),bytes:null,revision};
   const sha=digest(pdf.bytes);await checkStorage(userId,pdf.bytes.length+16384);await fs.mkdir(folder,{recursive:true,mode:0o700});const file=path.join(folder,sha+'.pdf');await assertSafePath(root,file,{allowMissing:true});
   try{await fs.writeFile(file,pdf.bytes,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;if(digest(await fs.readFile(file))!==sha)throw Error('CACHE_FILE_CHANGED');}
   let extracted=data.libraryDocumentId?await extractExtended(file):await extract(file);
   if(!data.libraryDocumentId&&!data.compatibilitySource&&data.category==='Datenblätter'&&bound.every(t=>t.pageArticleConfirmed)&&extracted.truncated&&extracted.totalPages>12){
    if(extracted.totalPages>64)return {report:fail('unclear','PDF_FULL_PAGE_LIMIT',{sha256:sha,totalPages:extracted.totalPages,truncated:true}),bytes:null,revision};
    extracted=await extractExtended(file);
   }
   if(extracted.extraction&&!extracted.extraction.complete)return {report:fail('unclear',extracted.error||'PDF_FULL_READ_INCOMPLETE',{sha256:sha,pagesChecked:extracted.pages.length,totalPages:extracted.totalPages,truncated:true,extraction:extracted.extraction}),bytes:null,revision};
   const libraryProof=data.libraryDocumentId?library.originalEvidence(extracted,bound,libraryPublication):null;
   if(libraryProof&&!libraryProof.matched)return {report:fail('unclear',libraryProof.reason,{sha256:sha,pagesChecked:extracted.pages.length,totalPages:extracted.totalPages,truncated:extracted.truncated,extraction:extracted.extraction}),bytes:null,revision};
   const documentType=data.category==='Datenblätter'?require('./datasheetDocumentTypeService').inspect({pages:extracted.pages,documentTitle:extracted.documentTitle,linkLabel:link.label,sourceUrl:data.sourceUrl,libraryPublication}):null;
   if(documentType&&documentType.state!=='confirmed')return {report:fail('unclear',documentType.reason,{sha256:sha,documentType,pagesChecked:extracted.pages.length,totalPages:extracted.totalPages}),bytes:null,revision};
   if(data.category==='Bedienungsanleitungen'&&!extracted.pages.some(p=>manualLabel(p.text)))return {report:fail('unclear','manual_content_not_confirmed',{sha256:sha}),bytes:null,revision};
   const checkedTargets=bound.map(t=>{
    const brand=t.manufacturer.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
    const originBound=t.accessoryDocument&&brand.length>=4&&typeof pdf.finalUrl==='string'&&new URL(page.finalUrl).origin===new URL(pdf.finalUrl).origin
      &&new URL(page.finalUrl).hostname.toLowerCase().split('.').some(label=>label.replace(/[^a-z0-9]/g,'')===brand);
    return {...t,publisherNames:publisherNames(t.manufacturer,extra),accessoryOriginBound:Boolean(originBound)};
   });
   let compatibility,compatibilityProof;
   if(data.compatibilitySource){
    const c=data.compatibilitySource;
    if(data.category!=='Datenblätter'||data.browserSource||!expected.every(t=>['passend für '+c.model,'compatible with '+c.model].includes(t.variant)))return {report:fail('unclear','compatibility_target_unsupported'),bytes:null,revision};
    if(!expected.every(t=>trustedPage(t.manufacturer,c.manufacturerPageUrl,extra)&&trustedPage(t.manufacturer,c.sourceUrl,extra)))return {report:fail('unclear','compatibility_manufacturer_source_unconfirmed'),bytes:null,revision};
    const cp=await sourceLoader(c.manufacturerPageUrl,{kind:'html',maxBytes:768*1024,projectHtml:true});
    if(!trustedPage(expected[0].manufacturer,cp.finalUrl,extra))return {report:fail('unclear','compatibility_manufacturer_redirect_unconfirmed'),bytes:null,revision};
    const ch=cp.bytes.toString('utf8'),bound=pageEvidence({html:ch,pageUrl:cp.finalUrl,sourceUrl:c.sourceUrl,model:c.model});
    if(!bound.matched||!linkedPdf(ch,cp.finalUrl,c.sourceUrl).linked)return {report:fail('unclear','compatibility_page_article_not_confirmed'),bytes:null,revision};
    const original=await sourceLoader(c.sourceUrl,{kind:'pdf'});
    if(!trustedPage(expected[0].manufacturer,original.finalUrl,extra))return {report:fail('unclear','compatibility_manufacturer_redirect_unconfirmed'),bytes:null,revision};
    const hash=digest(original.bytes);
    if(storedOriginal&&(!storedCompatibility||storedCompatibility.sha256!==hash||storedCompatibility.manufacturerPageUrl!==c.manufacturerPageUrl||storedCompatibility.sourceUrl!==c.sourceUrl||storedCompatibility.model!==c.model))return {report:fail('unclear','compatibility_original_changed'),bytes:null,revision};
    await checkStorage(userId,original.bytes.length+16384);
    const cf=path.join(folder,hash+'.pdf');await assertSafePath(root,cf,{allowMissing:true});
    try{await fs.writeFile(cf,original.bytes,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;if(digest(await fs.readFile(cf))!==hash)throw Error('CACHE_FILE_CHANGED');}
    const ce=await extract(cf),ct={...expected[0],publisherNames:publisherNames(expected[0].manufacturer,extra),model:c.model,variant:'',documentModel:bound.documentModel,pageModel:bound.pageModel,pageArticleConfirmed:true,sourceGtins:bound.sourceGtins};
    const cm=matchDocument({...ce,sourceLinked:true,manual:false,targets:[ct]});
    const skus=ce.pages?.flatMap(p=>[...p.text.matchAll(/Artikelnummer\s*:\s*(\d{6,})/gi)].map(m=>m[1]))||[];
    const ownEvidence=require('./genericProductEvidenceService').findArticleEvidence(ce.pages||[],bound.documentModel||c.model);
    if(cm.state!=='matched'||ce.truncated||ownEvidence.state!=='matched'&&(!skus.length||new Set(skus).size!==1))return {report:fail('unclear','compatibility_article_not_confirmed'),bytes:null,revision};
    compatibility={state:'matched',sourceLinked:true,model:c.model,truncated:false,text:ownEvidence.state==='matched'?ownEvidence.evidence.text:ce.pages.map(p=>p.text).join('\n')};
    compatibilityProof={...c,sha256:hash,state:'matched',via:'bound_manufacturer_original'};
   }
   const match=matchDocument({...extracted,pageText:text,sourceLinked:true,manual:data.category==='Bedienungsanleitungen',targets:checkedTargets,compatibility});
   store.assertProjectRevision(root,userId,projectId,revision);
   // Report the same acceptance gate used by proposals. Never call an original
   // usable when the merge/proposal parser cannot read its unchanged bytes.
   if(match.state==='matched'){
    const acceptance=await require('./pdfAcceptanceService').inspectPdf(pdf.bytes);
    if(!acceptance.ok)return {report:fail('unclear',acceptance.reason,{sha256:sha,pagesChecked:match.pagesChecked,totalPages:extracted.totalPages}),bytes:null,revision};
   }
   const report={policy:POLICY,...match,...(documentType?{documentType}:{}),...(libraryProof?{libraryDocument:libraryProof}:{}),...(extracted.extraction?{extraction:extracted.extraction}:{}),reason:extracted.error||(extracted.pages.every(p=>p.text.trim().length<10)?'pdf_text_unreadable':match.targets.find(t=>t.state!=='matched')?.reason||null),sha256:sha,source:{manufacturerPageUrl:data.manufacturerPageUrl,pdfUrl:data.sourceUrl,linked:true,...(data.libraryDocumentId?{libraryDocumentId:data.libraryDocumentId}:{}),...(compatibilityProof?{compatibility:compatibilityProof}:{}),...(browser?{assurance:browser.assurance,independentlyFetched:false,manualSourceReviewRequired:true,receipt:browser.receipt,capturedAt:browser.capturedAt}:{}),...(storedOriginal?{original:'stored_verified_proposal'}:{})},checkedAt:new Date(clock()).toISOString(),fileApproval:'manual_gui_per_file',cacheHit:false};
   // No complete page or PDF text leaves the verifier. Evidence stays short and target-bound.
   report.targets=report.targets.map(({excerpt,...x})=>({...x,excerpt:String(excerpt||'').slice(0,140)}));
   await writeJson(reportFile,{binding:key,sha256:sha,checkedAt:clock(),report});
   store.assertProjectRevision(root,userId,projectId,revision);
   return {report,bytes:pdf.bytes,revision};
  }catch(error){
   // A concurrent project change is not an unreadable PDF. Preserve normal
   // conflict/permission/storage errors for the caller's targeted refresh.
   if(error.apiCode||Number.isInteger(error.status)&&error.status>=400&&error.status<600)throw error;
   return {report:fail('unclear',/^(?:SOURCE_|BROWSER_)/.test(error.code||'')?error.code:'product_verification_failed',Number.isInteger(error.httpStatus)?{sourceFailure:{code:error.code,httpStatus:error.httpStatus}}:{}),bytes:null,revision};
  }
 }
 async function check(userId,projectId,jobId,data,bytes){
  const key=digest([userId,projectId,jobId,data,bytes?digest(bytes):'source']);
  if(inFlight.has(key))return inFlight.get(key);
  const pending=perform(userId,projectId,jobId,data,bytes);inFlight.set(key,pending);try{return await pending}finally{inFlight.delete(key);}
 }
 async function checkStoredOriginal(userId,projectId,jobId,data,bytes,saved){
  if(data.category==='Datenblätter'&&require('./datasheetDocumentTypeService').catalogueRecord({...data,productVerification:saved}))return {report:fail('unclear','CATALOGUE_NOT_ALLOWED'),bytes:null,revision:store.projectDataRevision(root,userId,projectId)};
  const expected=await targets(userId,projectId,data);
  const signature=t=>JSON.stringify([t.listId,t.position,t.manufacturer,t.model,t.variant||'']);
  const sourceProof=saved?.state==='matched'&&/^manufacturer_pdf_article_variant_v\d+$/.test(saved.policy||'')
   &&Buffer.isBuffer(bytes)&&saved.sha256===digest(bytes)
   &&(data.sourceKind==='manufacturer_copy'?saved.source?.linked===false&&saved.source.assurance==='external_manufacturer_copy':saved.source?.linked===true&&saved.source.assurance!=='external_manufacturer_copy')&&saved.source.manufacturerPageUrl===data.manufacturerPageUrl&&saved.source.pdfUrl===data.sourceUrl
   &&(saved.source?.catalogueId||null)===(data.catalogueId||null)
   &&(saved.source?.libraryDocumentId||null)===(data.libraryDocumentId||null)
   &&(!data.browserSource||saved.source?.assurance==='client_browser_observation'&&saved.source.receipt===require('./browserSourceService').receiptFor(data.browserSource))
   ;
  const exactTargets=saved?.targets?.length===expected.length&&expected.length>0&&expected.every(t=>saved.targets.some(old=>old.state==='matched'&&signature(old)===signature(t)));
  const libraryPublication=data.libraryDocumentId&&saved?.libraryDocument?.publicationId===data.libraryDocumentId&&saved.libraryDocument.policy==='library_datasheet_v1'&&saved.extraction?.complete===true;
  const proof=sourceProof&&(exactTargets||libraryPublication);
  if(data.sourceKind==='manufacturer_copy'&&!proof)return {report:fail('unclear','COPY_SOURCE_PROOF_CHANGED'),bytes:null,revision:store.projectDataRevision(root,userId,projectId)};
  if(data.browserSource&&!proof)return {report:fail('unclear','BROWSER_SOURCE_PROOF_CHANGED'),bytes:null,revision:store.projectDataRevision(root,userId,projectId)};
  if(!proof)return check(userId,projectId,jobId,data,bytes);
  // The regular check still binds the current trusted product page, parses the
  // stored PDF under the CURRENT policy and validates every article/variant.
  // Previously stored browser proof is bound to the exact original/targets.
  // Expiry limits new submissions, not the user's later review of that file.
  return perform(userId,projectId,jobId,data,bytes,true,saved.source?.compatibility,saved.source);
 }
 return {check,checkStoredOriginal,targets,blocked,technical};
}
module.exports={createProductDocumentVerificationService,extractPdf,extractCataloguePdf,extractExtendedPdf,pageContent,linkedPdf,compactVerification,POLICY,retryAfterPolicyChange,retryManufacturerCopy,retrySourceAfterPolicyChange,retryCompatibilityAfterPolicyChange,retryCandidateAfterPolicyChange:correctedIsoledSource};
