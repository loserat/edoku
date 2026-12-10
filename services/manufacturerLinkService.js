const path=require('node:path');
const {parse,fault}=require('../src/api/validation');
const {query}=require('../src/api/manufacturerLinkSchemas');
const {readJson}=require('./jsonService');
const {downloadResource}=require('./mcpDocumentSourceService');
const {trustedPage,aliasFor}=require('./manufacturerSourcePolicy');
const {productPageLinks,pdfLinks,productFragment,pageEvidence,familyDocumentEvidence,systemManualEvidence,manualLabel,dynamicProductPage}=require('./manufacturerPageService');
const {loadProjectWorkspace}=require('./projectWorkspaceService');
const {createDocumentAssistantService}=require('./documentAssistantService');
const store=require('./projectDataStoreService');
const {encodedBytes}=require('./statusQueryService');
function compact(result) {
 while(result.candidates.length&&encodedBytes(result)>6144){result.candidates.pop();result.moreCandidates=true;}
 if(encodedBytes(result)>6144||result.state==='found'&&!result.candidates.length)throw fault('Rechercheantwort zu groß; kürzere Produktadresse verwenden.',413,'RESPONSE_LIMIT');
 return result;
}
const POLICY='manufacturer_link_discovery_v11';
function blocked(base,reason,error){
 return compact({...base,state:'blocked',reason,candidates:[],resolution:require('./workflowBlockerService').verificationResolution({state:'unclear',reason}),
  ...(Number.isInteger(error?.httpStatus)?{sourceFailure:{code:error.code,httpStatus:error.httpStatus}}:{})});
}
function createManufacturerLinkService(root,{sourceLoader=downloadResource}={}) {
 const assistant=createDocumentAssistantService(root);
 async function inspect(userId,projectId,jobId,input) {
  return store.withProjectDataTransaction(async()=>{
   const args=parse(query,input);assistant.project(userId,projectId);
   const job=assistant.get(userId,jobId);if(job.projectId!==projectId)throw fault('Auftrag wurde nicht gefunden.',404,'NOT_FOUND');
   const data=await loadProjectWorkspace(root,userId,projectId);
   const lists=data.geraetelisten.filter(l=>l.id===args.listId&&l.aktiv!==false&&data.leistungsbereiche.aktiv.includes(l.leistungsbereich));
   const rows=lists.length===1?lists[0].positionen.filter((r,i)=>Number(r.pos||i+1)===args.position):[];
   if(rows.length!==1)throw fault('Aktive Geräteposition wurde nicht eindeutig gefunden.',404,'NOT_FOUND');
   const row=rows[0];
   if(!row.hersteller||!row.typ)throw fault('Hersteller und Artikel zuerst klären.',409,'DEVICE_IDENTITY_REQUIRED');
   const base={policy:POLICY,projectId,jobId,jobVersion:job.version,category:args.category,manufacturerPageUrl:args.manufacturerPageUrl,
    deviceReference:{listId:args.listId,position:args.position,manufacturer:row.hersteller,model:row.typ},
    identifiers:require('./articleIdentifierService').discovery(row.hersteller,row.typ,[row]),fileApproval:'manual_gui_per_file',proposalCreated:false,pdfDownloaded:false,fullTextReturned:false,htmlRequests:0};
   const respond=async result=>{
    if(['blocked','not_found'].includes(result.state)){
     try {
      const recovery=await require('./datasheetRecoveryService').recoveryForFailure(root,userId,projectId,{
       category:args.category,targets:[{...base.deviceReference,variant:[row.abmessung,row.farbe].filter(Boolean).join(' · ')}],sources:[args.manufacturerPageUrl],reason:result.reason,
       resolution:result.resolution,outcome:result.state==='not_found'?'not_found':'blocked'});
      if(recovery)result.recovery=recovery;
     }catch{/* Read-only follow-up is optional; the original source finding remains authoritative. */}
    }
    return compact(result);
   };
   const material=require('./documentationMaterialPolicy'),excluded=material.manualExcluded(row)||material.explicit(data.projekt)&&material.excluded(row,data.projekt);
   if(excluded)return compact({...base,state:'excluded',reason:excluded,candidates:[]});
   const extra=await readJson(path.join(root,'config/manufacturerSources.json'),{});
   const aliases=await readJson(path.join(root,'config/manufacturerArticleAliases.json'),{});
   if(!trustedPage(row.hersteller,args.manufacturerPageUrl,extra))return respond({...blocked(base,'manufacturer_source_unconfirmed'),sourceRegistration:{manufacturer:row.hersteller,proposedOrigin:new URL(args.manufacturerPageUrl).origin,owner:'administrator',required:'verified_publisher_profile',automaticTrust:false,instructions:'Offizielle Herkunft einmal verifizieren und als Herstellerprofil konfigurieren; keine Artikel-Sonderregel oder Freigabe erfinden.'}});
   try {
    base.htmlRequests++;const page=await sourceLoader(args.manufacturerPageUrl,{kind:'html',projectHtml:true,maxBytes:768*1024});
    if(!trustedPage(row.hersteller,page.finalUrl,extra))return respond(blocked(base,'manufacturer_redirect_unconfirmed'));
    let html=page.bytes.toString('utf8');
    if(require('./manufacturerPageService').unavailablePage(html))return respond(blocked(base,'SOURCE_TEMPORARILY_UNAVAILABLE'));
    const fragment=productFragment(html,page.finalUrl);
    if(fragment){
     base.htmlRequests++;const part=await sourceLoader(fragment,{kind:'html',projectHtml:true,maxBytes:768*1024});
     if(new URL(part.finalUrl).origin!==new URL(page.finalUrl).origin)return respond(blocked(base,'manufacturer_fragment_redirect_unconfirmed'));
     html+='\n'+part.bytes.toString('utf8');
    }
    const documentModel=aliasFor(row.hersteller,row.typ,aliases);
    const links=pdfLinks(html,page.finalUrl);
    const bindingFailures=[];
    const candidates=links.map(link=>{
     if(args.category==='Datenblätter'&&require('./datasheetDocumentTypeService').linkType(link.label,link.sourceUrl)==='catalogue')return null;
     const direct=pageEvidence({html,pageUrl:page.finalUrl,sourceUrl:link.sourceUrl,model:row.typ,manufacturer:row.hersteller,storedArticleNumber:row.bestellnummer,storedProductGtin:row.gtinArt==='product'?row.gtin:undefined});
     if(direct.reason)bindingFailures.push(direct.reason);
     if(/^stored_/.test(direct.reason||''))return null;
     const alias=!direct.matched&&documentModel?pageEvidence({html,pageUrl:page.finalUrl,sourceUrl:link.sourceUrl,model:row.typ,documentModel}):null;
     const system=lists[0].leistungsbereich==='Brandschutzabschottungen'&&args.category==='Bedienungsanleitungen'?systemManualEvidence({html,pageUrl:page.finalUrl,sourceUrl:link.sourceUrl,model:row.typ}):null;
     const family=args.category==='Datenblätter'&&familyDocumentEvidence({html,pageUrl:page.finalUrl,sourceUrl:link.sourceUrl,model:row.typ,manufacturer:row.hersteller});
     if(!direct.matched&&!direct.familyTarget&&!alias?.matched&&!system&&!family)return null;
     const manual=manualLabel(link.label);
     const sheet=/datenblatt|datasheet|data.sheet|pdf_datasheets|pro-doc-dat|produktinfo|product.info/i.test(link.label+' '+link.sourceUrl);
     // Guides can be general product attachments; the existing verifier remains binding.
     if(args.category==='Bedienungsanleitungen'&&!manual||args.category==='Datenblätter'&&manual)return null;
     return {...link,kind:manual?'manual':sheet?'datasheet':'unclassified',binding:system?'system_component':family?'family_pdf_requires_article':direct.familyTarget||direct.matched&&!direct.documentModel?'product_article':'confirmed_article_alias',rank:args.category==='Datenblätter'?(sheet?0:manual?2:1):0};
    }).filter(Boolean).sort((a,b)=>a.rank-b.rank||a.sourceUrl.localeCompare(b.sourceUrl));
    // Product-owned resources must not disappear behind accessory data sheets
    // merely because their own download anchor has no visible text. Ranking
    // is only discovery: the existing article/PDF verifier remains mandatory.
    const productPage=new URL(page.finalUrl),productPath=productPage.pathname.replace(/\/$/,'');
    const ownResource=link=>{
     const pdf=new URL(link.sourceUrl);
     return productPath.split('/').filter(Boolean).length>=2&&pdf.origin===productPage.origin&&pdf.pathname.startsWith(productPath+'/');
    };
    candidates.sort((a,b)=>Number(ownResource(b)&&b.kind!=='manual')-Number(ownResource(a)&&a.kind!=='manual')||a.rank-b.rank||a.sourceUrl.localeCompare(b.sourceUrl));
    const selected=args.category==='Datenblätter'&&candidates.some(c=>c.kind==='datasheet')?candidates.filter(c=>c.kind==='datasheet'||c.kind==='unclassified'&&!c.label.trim()&&ownResource(c)):candidates;
    if(!selected.length){const issue=bindingFailures.find(reason=>['stored_article_model_conflict','stored_article_number_conflict','stored_product_gtin_conflict','product_table_layout_limit','ambiguous_article_table','article_row_pdf_not_linked'].includes(reason));if(issue)return respond(blocked(base,issue));}
    if(!selected.length&&links.some(link=>require('./datasheetDocumentTypeService').linkType(link.label,link.sourceUrl)==='catalogue'))return respond({...base,state:'not_found',reason:'CATALOGUE_NOT_ALLOWED',candidates:[],candidateCount:0,resolution:{code:'DATASHEET_REQUIRED',owner:'agent',askUser:false,continueIndependent:true,nextAction:'locate_manufacturer_datasheet'},nextStep:'Echtes Herstellerdatenblatt suchen. Kataloge und Katalogseiten sind kein Ersatz; bei Nichtfund offenlassen.'});
    if(!selected.length&&dynamicProductPage(html))return respond(blocked(base,'SOURCE_DYNAMIC_CONTENT'));
    return respond({...base,state:selected.length?'found':'not_found',reason:selected.length?null:'no_bound_pdf_link',productPages:selected.length?[]:productPageLinks(html,page.finalUrl,row.typ),candidateCount:selected.length,moreCandidates:selected.length>3,candidates:selected.slice(0,3).map(({rank,...link})=>link),
      ...(selected.length?{}:{resolution:{code:links.length?'ARTICLE_SOURCE_UNCONFIRMED':'PDF_NOT_PUBLISHED',owner:'agent',askUser:false,continueIndependent:true,nextAction:links.length?'inspect_article_binding':'locate_product_page'}}),
      nextStep:selected.length?'Exakten Kandidaten mit dieser Herstellerseite an edoku_propose_document übergeben; bestehende Artikel-/Variantenprüfung und manuelle Einzelfreigabe bleiben erforderlich.':links.length?'PDF-Links vorhanden, aber keine passende Artikel-/Unterlagenbindung bestätigt. Einzelbefund und alternative offizielle Produktseite prüfen; keinen leeren Kandidaten vorschlagen.':'Kein veröffentlichter PDF-Link gefunden. Andere offizielle Produktquelle prüfen; unabhängige Aufgaben fortsetzen.'});
   } catch(error) {
    if(error.apiCode)throw error;
    return respond(blocked(base,error.code?.startsWith('SOURCE_')?error.code:'manufacturer_link_fetch_failed',error));
   }
  });
 }
 return {inspect};
}
module.exports={createManufacturerLinkService,POLICY};
