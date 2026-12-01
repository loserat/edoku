const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const run=promisify(execFile);
const {downloadResource}=require('./mcpDocumentSourceService');
const {trustedPage,aliasFor}=require('./manufacturerSourcePolicy');
const {matchDocument,zz330TradeNameTarget,hasIdentifier}=require('./productDocumentMatchingService');
const {dataFilesForProject}=require('./projectArchiveService');
const {readJson,writeJson}=require('./jsonService');
const {assertSafePath}=require('./pathService');
const {resolveDeviceReferences,referenceKey}=require('./deviceDocumentService');
const store=require('./projectDataStoreService');
const {fault}=require('../src/api/validation');
const POLICY='manufacturer_pdf_article_variant_v16';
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
function retryAfterPolicyChange(record,target){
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
const {pageContent,linkedPdf,productFragment,pageEvidence,systemManualEvidence}=require('./manufacturerPageService');
const digest=x=>crypto.createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const technical=category=>['Datenblätter','Bedienungsanleitungen'].includes(category);
function compactVerification(report){
 if(!report)return undefined;
 const {policy,state,reason,sha256,checkedAt,pagesChecked,totalPages,truncated,cacheHit,sourceFailure}=report,targets=report.targets||[];
 return {policy,state,reason,resolution:require('./workflowBlockerService').verificationResolution(report),sha256,checkedAt,pagesChecked,totalPages,truncated,cacheHit,...(report.source?.assurance?{sourceAssurance:report.source.assurance,manualSourceReviewRequired:report.source.manualSourceReviewRequired,browserReceipt:report.source.receipt}:{}),targetCount:report.targetCount??targets.length,matchedTargets:report.matchedTargets??targets.filter(x=>x.state==='matched').length,
  ...(sourceFailure?{sourceFailure}:{}),targets:targets.slice(0,3).map(({listId,position,manufacturer,model,documentModel,variant,variantRequired,variantMatched,state,reason,via,page,manufacturerEvidence,gtin,variantEvidence})=>({listId,position,manufacturer,model,documentModel,variant,variantRequired,variantMatched,state,reason,via,page,manufacturerEvidence,gtin,...(variantEvidence?{variantEvidence}:{})})),fullTextReturned:false,fileApproval:'manual_gui_per_file'};
}
async function extractPdf(file){
 try{
  const {stdout}=await run(process.execPath,['--max-old-space-size=160',path.join(__dirname,'workers/pdfTextWorker.mjs'),file],{timeout:10000,maxBuffer:400000,windowsHide:true});
  const result=JSON.parse(stdout);if(!Array.isArray(result.pages))throw Error();return result;
 }catch{return {pages:[],totalPages:0,truncated:false,error:'PDF_TEXT_UNAVAILABLE'};}
}
function createProductDocumentVerificationService(root,{sourceLoader=downloadResource,extract=extractPdf,clock=Date.now,checkStorage=require('./storageBudgetService').createStorageBudget(root)}={}){
 const inFlight=new Map();
 async function targets(userId,projectId,data){
  const files=dataFilesForProject(root,userId,projectId),lists=await readJson(files.geraetelisten,[]),refs=data.deviceReferences||[];
  if(!refs.length)return [];
  const resolved=resolveDeviceReferences(lists,refs,data.category,'application/pdf');
  return resolved.map(({list,position,reference})=>({listId:list.id,position:reference.position,manufacturer:String(position.hersteller).trim(),model:String(position.typ).trim(),variant:[position.abmessung,position.farbe].filter(Boolean).join(' · '),systemDocumentEligible:list.leistungsbereich==='Brandschutzabschottungen'}));
 }
 const fail=(state,reason,extra={})=>({policy:POLICY,state,reason,fileApproval:'manual_gui_per_file',fullTextReturned:false,...extra});
 function blocked(report){const message=report.reason==='uploaded_file_differs_from_manufacturer'
  ?'Die gespeicherte Datei unterscheidet sich vom aktuellen Herstellerdownload. Ohne passenden ursprünglichen Prüfnachweis muss sie erneut als Dateivorschlag geprüft werden.'
  :'Hersteller-PDF und Artikel-/Variantenpassung sind noch nicht eindeutig bestätigt.';
  const error=fault(message,422,'PRODUCT_DOCUMENT_UNCONFIRMED');error.verification=report;return error;}
 async function perform(userId,projectId,jobId,data,bytes,storedOriginal=false){
  const expected=await targets(userId,projectId,data),revision=store.projectDataRevision(root,userId,projectId);
  if(!expected.length)return {report:fail('unclear','device_targets_required'),bytes:null,revision};
  if(expected.length>20)return {report:fail('unclear','too_many_targets',{limit:20}),bytes:null,revision};
  if(!data.manufacturerPageUrl||!data.sourceUrl)return {report:fail('unclear','manufacturer_page_and_pdf_url_required'),bytes:null,revision};
  let extra,aliases;
  try{extra=await readJson(path.join(root,'config/manufacturerSources.json'),{});aliases=await readJson(path.join(root,'config/manufacturerArticleAliases.json'),{});}catch{return {report:fail('unclear','publisher_configuration_invalid'),bytes:null,revision};}
  if(!expected.every(t=>trustedPage(t.manufacturer,data.manufacturerPageUrl,extra)))return {report:fail('unclear','manufacturer_source_unconfirmed'),bytes:null,revision};
  // Browser observations are an explicitly weaker provenance class, never a
  // substitute for a fresh server fetch in the normal path or its cache.
  const key=digest([POLICY,expected,data.category,data.manufacturerPageUrl,data.sourceUrl,aliases,...(data.browserSource?[data.browserSource]:[])]),folder=path.join(root,'storage/users',userId,'assistant',jobId,'product-checks'),reportFile=path.join(folder,key+'.json');
  await assertSafePath(root,folder,{allowMissing:true});
  try{
   const saved=await readJson(reportFile);const file=path.join(folder,saved.sha256+'.pdf');await assertSafePath(root,file,{type:'file'});const cached=await fs.readFile(file);
   if(!data.browserSource&&saved.binding===key&&saved.checkedAt>clock()-3600000&&digest(cached)===saved.sha256&&(!bytes||digest(bytes)===saved.sha256))return {report:{...saved.report,cacheHit:true},bytes:cached,revision};
  }catch(error){if(error.apiCode||error.status===403)throw error;}
  let page,pdf,browser;
  try{
   if(data.browserSource){
    browser=await require('./browserSourceService').validateBrowserSource(data.browserSource,data,bytes,expected,extra,clock(),{allowExpired:storedOriginal});
    page={finalUrl:data.manufacturerPageUrl,bytes:Buffer.from(browser.html)};
   }else page=await sourceLoader(data.manufacturerPageUrl,{kind:'html',maxBytes:768*1024,projectHtml:true});
   if(!expected.every(t=>trustedPage(t.manufacturer,page.finalUrl,extra)))return {report:fail('unclear','manufacturer_redirect_unconfirmed'),bytes:null,revision};
   let html=page.bytes.toString('utf8'),link=linkedPdf(html,page.finalUrl,data.sourceUrl);
   const fragment=productFragment(html,page.finalUrl);
   if(!link.linked&&fragment&&!browser){
    const part=await sourceLoader(fragment,{kind:'html',maxBytes:768*1024,projectHtml:true});
    if(new URL(part.finalUrl).origin!==new URL(page.finalUrl).origin)return {report:fail('unclear','manufacturer_fragment_redirect_unconfirmed'),bytes:null,revision};
    html+='\n'+part.bytes.toString('utf8');link=linkedPdf(html,page.finalUrl,data.sourceUrl);
   }
   const text=pageContent(html);
   if(!link.linked)return {report:fail('unclear','pdf_not_linked_by_manufacturer'),bytes:null,revision};
   const bound=expected.map(t=>{
    const direct=pageEvidence({html,pageUrl:page.finalUrl,sourceUrl:data.sourceUrl,model:t.model});
    if(direct.matched)return {...t,...(direct.documentModel?{documentModel:direct.documentModel}:{}),sourceGtins:direct.sourceGtins,pageArticleConfirmed:true,accessoryDocument:direct.via==='accessory_document'};
    if(direct.familyTarget&&data.category==='Datenblätter')return {...t,familyTarget:direct.familyTarget,pageArticleConfirmed:false,sourceGtins:[]};
    if(t.systemDocumentEligible&&data.category==='Bedienungsanleitungen'){
     const system=systemManualEvidence({html,pageUrl:page.finalUrl,sourceUrl:data.sourceUrl,model:t.model});
     if(system)return {...t,...system};
    }
    const alias=aliasFor(t.manufacturer,t.model,aliases);
    if(!alias)return null;
    const evidence=pageEvidence({html,pageUrl:page.finalUrl,sourceUrl:data.sourceUrl,model:t.model,documentModel:alias});
    // Rittal's page omits the catalogue dot; its PDF keeps the original notation.
    const pageOnlyFormatting=/^rittal$/i.test(t.manufacturer)&&alias===t.model.replace('.','');
    return evidence.matched?{...t,...(pageOnlyFormatting?{}:{documentModel:alias}),sourceGtins:evidence.sourceGtins,pageArticleConfirmed:true,accessoryDocument:evidence.via==='accessory_document'}:null;
   });
   if(bound.some(x=>!x))return {report:fail('unclear','manufacturer_page_article_not_confirmed'),bytes:null,revision};
   if(data.category==='Bedienungsanleitungen'&&!/anleitung|manual|instruction|montage|installation|operating/i.test(link.label))return {report:fail('unclear','manual_link_not_confirmed'),bytes:null,revision};
   // During GUI approval, re-evaluate the exact reviewed historical original,
   // provided its server-side proof still binds these unchanged targets/URLs.
   // A changing PDF generator must never replace that reviewed file silently.
   pdf=storedOriginal||browser?{bytes,finalUrl:data.sourceUrl}:await sourceLoader(data.sourceUrl,{kind:'pdf'});
   if(bytes&&digest(bytes)!==digest(pdf.bytes))return {report:fail('unclear','uploaded_file_differs_from_manufacturer'),bytes:null,revision};
   const sha=digest(pdf.bytes);await checkStorage(userId,pdf.bytes.length+16384);await fs.mkdir(folder,{recursive:true,mode:0o700});const file=path.join(folder,sha+'.pdf');await assertSafePath(root,file,{allowMissing:true});
   try{await fs.writeFile(file,pdf.bytes,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;if(digest(await fs.readFile(file))!==sha)throw Error('CACHE_FILE_CHANGED');}
   const extracted=await extract(file);
   if(data.category==='Bedienungsanleitungen'&&!extracted.pages.some(p=>/anleitung|manual|instruction|montage|installation|operating|assembly/i.test(p.text)))return {report:fail('unclear','manual_content_not_confirmed',{sha256:sha}),bytes:null,revision};
   const checkedTargets=bound.map(t=>{
    const brand=t.manufacturer.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
    const originBound=t.accessoryDocument&&brand.length>=4&&typeof pdf.finalUrl==='string'&&new URL(page.finalUrl).origin===new URL(pdf.finalUrl).origin
      &&new URL(page.finalUrl).hostname.toLowerCase().split(/[.-]/).includes(brand);
    return {...t,accessoryOriginBound:Boolean(originBound)};
   });
   const match=matchDocument({...extracted,pageText:text,sourceLinked:true,manual:data.category==='Bedienungsanleitungen',targets:checkedTargets});
   const report={policy:POLICY,...match,reason:extracted.error||(extracted.pages.every(p=>p.text.trim().length<10)?'pdf_text_unreadable':match.targets.find(t=>t.state!=='matched')?.reason||null),sha256:sha,source:{manufacturerPageUrl:data.manufacturerPageUrl,pdfUrl:data.sourceUrl,linked:true,...(browser?{assurance:browser.assurance,independentlyFetched:false,manualSourceReviewRequired:true,receipt:browser.receipt,capturedAt:browser.capturedAt}:{}),...(storedOriginal?{original:'stored_verified_proposal'}:{})},checkedAt:new Date(clock()).toISOString(),fileApproval:'manual_gui_per_file',cacheHit:false};
   // No complete page or PDF text leaves the verifier. Evidence stays short and target-bound.
   report.targets=report.targets.map(({excerpt,...x})=>({...x,excerpt:excerpt.slice(0,140)}));
   await writeJson(reportFile,{binding:key,sha256:sha,checkedAt:clock(),report});
   store.assertProjectRevision(root,userId,projectId,revision);
   return {report,bytes:pdf.bytes,revision};
  }catch(error){
   if(error.apiCode||error.status===507||error.status===403)throw error;
   return {report:fail('unclear',/^(?:SOURCE_|BROWSER_)/.test(error.code||'')?error.code:'source_or_text_check_failed',Number.isInteger(error.httpStatus)?{sourceFailure:{code:error.code,httpStatus:error.httpStatus}}:{}),bytes:null,revision};
  }
 }
 async function check(userId,projectId,jobId,data,bytes){
  const key=digest([userId,projectId,jobId,data,bytes?digest(bytes):'source']);
  if(inFlight.has(key))return inFlight.get(key);
  const pending=perform(userId,projectId,jobId,data,bytes);inFlight.set(key,pending);try{return await pending}finally{inFlight.delete(key);}
 }
 async function checkStoredOriginal(userId,projectId,jobId,data,bytes,saved){
  const expected=await targets(userId,projectId,data);
  const signature=t=>JSON.stringify([t.listId,t.position,t.manufacturer,t.model,t.variant||'']);
  const proof=saved?.state==='matched'&&/^manufacturer_pdf_article_variant_v\d+$/.test(saved.policy||'')
   &&Buffer.isBuffer(bytes)&&saved.sha256===digest(bytes)
   &&saved.source?.linked===true&&saved.source.manufacturerPageUrl===data.manufacturerPageUrl&&saved.source.pdfUrl===data.sourceUrl
   &&(!data.browserSource||saved.source?.assurance==='client_browser_observation'&&saved.source.receipt===require('./browserSourceService').receiptFor(data.browserSource))
   &&saved.targets?.length===expected.length&&expected.length>0&&expected.every(t=>saved.targets.some(old=>old.state==='matched'&&signature(old)===signature(t)));
  if(data.browserSource&&!proof)return {report:fail('unclear','BROWSER_SOURCE_PROOF_CHANGED'),bytes:null,revision:store.projectDataRevision(root,userId,projectId)};
  if(!proof)return check(userId,projectId,jobId,data,bytes);
  // The regular check still binds the current trusted product page, parses the
  // stored PDF under the CURRENT policy and validates every article/variant.
  // Previously stored browser proof is bound to the exact original/targets.
  // Expiry limits new submissions, not the user's later review of that file.
  return perform(userId,projectId,jobId,data,bytes,true);
 }
 return {check,checkStoredOriginal,targets,blocked,technical};
}
module.exports={createProductDocumentVerificationService,extractPdf,pageContent,linkedPdf,compactVerification,POLICY,retryAfterPolicyChange,retrySourceAfterPolicyChange};
