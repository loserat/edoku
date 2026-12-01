const crypto=require('node:crypto'),path=require('node:path');
const {readJson,writeJson}=require('./jsonService');
const {parse,fault}=require('../src/api/validation');
const schema=require('../src/api/candidateSchemas');
const store=require('./projectDataStoreService');
const {dataFilesForProject}=require('./projectArchiveService');
const {createIntegrationService}=require('./integrationService');
const {trustedPage}=require('./manufacturerSourcePolicy');
const POLICY='article_candidate_decisions_v1';
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const norm=v=>String(v||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('de');
const same=(a,b)=>a.listId===b.listId&&a.position===b.position;
const fingerprint=(target,row)=>hash([target.listId,target.position,row.hersteller||'',row.typ||'',row.abmessung||'',row.farbe||'']);
const version=g=>hash(g);
function summary(g){return {id:g.id,kind:g.kind,category:g.category,state:g.state,target:g.target,version:version(g),candidateCount:g.candidates.length,...(g.application?{application:g.application}:{}),...(g.decision?{decision:{outcome:g.decision.outcome,candidateId:g.decision.candidateId||null}}:{}),...(g.attempt?{attempt:g.attempt}:{})};}
function relevant(groups,refs){
 const latest=new Map();for(const g of groups||[])if(g.state!=='superseded'&&refs.some(r=>same(r,g.target)))latest.set(JSON.stringify([g.target,g.kind,g.category]),g);
 return [...latest.values()];
}
async function targetRow(files,target){
 const lists=await readJson(files.geraetelisten,[]),list=lists.find(l=>l.id===target.listId),rows=list?.positionen.filter((r,i)=>Number(r.pos||i+1)===target.position)||[];
 const areas=await readJson(files.leistungsbereiche,{}),project=await readJson(files.projekt,{});
 if(!list||list.aktiv===false||!areas.aktiv?.includes(list.leistungsbereich)||rows.length!==1)throw fault('Aktive Geräteposition nicht eindeutig gefunden.',409,'CANDIDATE_TARGET_CHANGED');
 require('./documentationMaterialPolicy').assertIncluded(rows[0],project);
 if(require('./documentationMaterialPolicy').historicalSample(rows[0])||require('./deviceDocumentService').isTypeReference(rows[0]))throw fault('Historische Muster und Typreferenzen sind keine bestätigten Geräte.',409,'CANDIDATE_TARGET_EXCLUDED');
 return {lists,row:rows[0],project};
}
function stateAt(g,row){return g.state==='superseded'?'superseded':fingerprint(g.target,row)===(g.resolvedFingerprint||g.fingerprint)?g.state:'stale';}
function protectedIdentity(root,userId,projectId,target,row){
 const assistant=require('./documentAssistantService').createDocumentAssistantService(root);
 return Boolean(row.datenblattId||row.bedienungsanleitungId)||assistant.list(userId,projectId).some(j=>{const job=assistant.get(userId,j.id);return job.documents.some(d=>['pending','approved'].includes(d.state)&&d.deviceReferences.some(r=>same(r,target)))||job.requirements.some(r=>(r.devices||(r.device?[r.device]:[])).some(ref=>same(ref,target)));});
}
async function canApplyConfirmedIdentity(root,userId,projectId,group){
 if(group.state!=='selected'||group.application?.state!=='blocked')return false;
 const {row}=await targetRow(dataFilesForProject(root,userId,projectId),group.target);
 return stateAt(group,row)==='selected'&&!protectedIdentity(root,userId,projectId,group.target,row);
}
async function save(files,project){if(Buffer.byteLength(JSON.stringify(project))>2*1024*1024)throw fault('Kandidatenhistorie zu groß.',413,'CANDIDATE_HISTORY_LIMIT');await writeJson(files.projekt,project);}
function createArticleCandidateService(root){
 const integration=createIntegrationService(root);
 async function list(auth,projectId,input={}){
  integration.project(auth,projectId);const q=parse(schema.query,input),files=dataFilesForProject(root,auth.user.id,projectId),project=await readJson(files.projekt,{}),lists=await readJson(files.geraetelisten,[]);
  let groups=(project.assistantCandidateGroups||[]).filter(g=>(!q.groupId||g.id===q.groupId)&&(!q.listId||same(g.target,q))).map(g=>{
   const list=lists.find(l=>l.id===g.target.listId),rows=list?.positionen.filter((r,i)=>Number(r.pos||i+1)===g.target.position)||[];
      const state=rows.length===1&&list.aktiv!==false?stateAt(g,rows[0]):'stale';
   return {...summary(g),state,...(q.groupId?{reason:g.reason,candidates:g.candidates,recommendedCandidateId:g.recommendedCandidateId||null,recommendationReason:g.recommendationReason||null,decision:g.decision||null,decisionHistory:(g.decisionHistory||[]).slice(q.historyOffset,q.historyOffset+q.historyLimit),decisionHistoryCount:(g.decisionHistory||[]).length,nextHistoryOffset:q.historyOffset+q.historyLimit<(g.decisionHistory||[]).length?q.historyOffset+q.historyLimit:null}: {})};
  }).filter(g=>q.status==='all'||g.state===q.status).reverse();
  return {policy:POLICY,projectId,items:groups.slice(q.offset,q.offset+q.limit),total:groups.length,limit:q.limit,offset:q.offset,fileApproval:'manual_gui_per_file'};
 }
 async function propose(auth,projectId,etag,input){
  const v=parse(schema.propose,input);
  return integration.mutate(auth,projectId,etag,async files=>{
   const {row,project}=await targetRow(files,v.target),extra=await readJson(path.join(root,'config/manufacturerSources.json'),{});
   const candidates=v.candidates.map(c=>{
    if(!trustedPage(c.manufacturer,c.manufacturerPageUrl,extra))throw fault('Kandidat benötigt eine freigeschaltete Hersteller-Produktquelle.',422,'CANDIDATE_MANUFACTURER_SOURCE_UNCONFIRMED');
    if(v.kind==='article'&&c.variant&&norm(c.variant)!==norm([row.abmessung,row.farbe].filter(Boolean).join(' · ')))throw fault('Vorhandene Variantenangaben erhalten; zusätzliche Produktunterschiede unter differences beschreiben.',422,'CANDIDATE_VARIANT_CONFLICT');
    if(v.kind==='document'&&(norm(c.manufacturer)!==norm(row.hersteller)||norm(c.model)!==norm(row.typ)||norm(c.variant)!==norm([row.abmessung,row.farbe].filter(Boolean).join(' · '))))throw fault('Dokumentkandidat muss zum unveränderten Artikel und seiner Variante gehören.',422,'CANDIDATE_ARTICLE_CONFLICT');
    const id='candidate_'+hash([norm(c.manufacturer),norm(c.model),norm(c.variant),c.manufacturerPageUrl,c.sourceUrl||'']).slice(0,24);
    return {...c,id};
   });
   const ids=candidates.map(c=>c.id).sort();if(new Set(ids).size!==ids.length)throw fault('Doppelte Kandidaten sind nicht zulässig.',400,'DUPLICATE_CANDIDATE');
   const groups=[...(project.assistantCandidateGroups||[])],prior=relevant(groups,[v.target]).find(g=>g.kind===v.kind&&g.category===v.category);
   if(prior&&stateAt(prior,row)!=='stale'&&JSON.stringify(prior.candidates.map(c=>c.id).sort())===JSON.stringify(ids))return {...summary(prior),changed:false};
   if(prior&&stateAt(prior,row)!=='stale'){
    if(v.supersedes!==prior.id)throw fault('Vorhandene Auswahl zuerst gezielt lesen und als supersedes benennen. Antworten werden nicht überschrieben.',409,'CANDIDATE_GROUP_EXISTS');
    if(ids.every(id=>prior.candidates.some(c=>c.id===id)))throw fault('Erneute Auswahl benötigt einen neuen belegten Kandidaten oder eine neue Quelle.',409,'NEW_CANDIDATE_EVIDENCE_REQUIRED');
    prior.state='superseded';
   }
   if(groups.length>=1000)throw fault('Kandidatenhistorie ist voll.',409,'CANDIDATE_HISTORY_LIMIT');
   const g={id:'choice_'+crypto.randomBytes(12).toString('hex'),policy:POLICY,kind:v.kind,category:v.category,target:v.target,fingerprint:fingerprint(v.target,row),state:'pending',reason:v.reason,candidates,createdAt:new Date().toISOString(),createdBy:auth.user.id,...(v.recommendedIndex!==undefined?{recommendedCandidateId:candidates[v.recommendedIndex].id,recommendationReason:v.recommendationReason}:{})};
   groups.push(g);project.assistantCandidateGroups=groups;await save(files,project);return {...summary(g),changed:true};
  },{skipUnchanged:true});
 }
 async function decide(auth,projectId,groupId,etag,input,origin='api'){
  const v=parse(schema.decision,input);
  return integration.mutate(auth,projectId,etag,async files=>{
   const project=await readJson(files.projekt,{}),g=(project.assistantCandidateGroups||[]).find(x=>x.id===groupId);
   if(!g)throw fault('Auswahl nicht gefunden.',404,'NOT_FOUND');
   const {lists,row}=await targetRow(files,g.target);
   if(version(g)!==v.version||stateAt(g,row)==='stale')throw fault('Auswahl oder Geräteposition geändert. Bitte neu laden.',409,'CANDIDATE_CHANGED');
   const identical=g.decision?.outcome===v.outcome&&g.decision?.candidateId===v.candidateId;
   if(!identical&&(g.kind==='document'||g.state!=='pending')){
    const assistant=require('./documentAssistantService').createDocumentAssistantService(root);
    if(assistant.list(auth.user.id,projectId).some(j=>assistant.get(auth.user.id,j.id).documents.some(d=>['pending','approved'].includes(d.state)&&d.category===g.category&&d.deviceReferences.some(r=>same(r,g.target)))))throw fault('Zugehörigen Dateivorschlag zuerst zurückziehen bzw. geschützten Dateibezug klären.',409,'CANDIDATE_FILE_DECISION_PROTECTED');
   }
   if(g.state!=='pending'){
    if(identical&&!(g.application?.state==='blocked'&&!protectedIdentity(root,auth.user.id,projectId,g.target,row)))return {...summary(g),changed:false};
    if(g.state==='superseded')throw fault('Diese Auswahl wurde ersetzt.',409,'CANDIDATE_ALREADY_DECIDED');
    if(g.attempt?.proposalId){
     const assistant=require('./documentAssistantService').createDocumentAssistantService(root);
     if(assistant.list(auth.user.id,projectId).some(j=>assistant.get(auth.user.id,j.id).documents.some(d=>d.id===g.attempt.proposalId&&['pending','approved'].includes(d.state))))throw fault('Zugehörigen Dateivorschlag zuerst zurückziehen bzw. geschützten Dateibezug klären. Keine Freigaben ändern.',409,'CANDIDATE_FILE_DECISION_PROTECTED');
    }
    const history=[...(g.decisionHistory||[])];if(history.length>=20)throw fault('Entscheidungshistorie ist voll.',409,'CANDIDATE_HISTORY_LIMIT');
    history.push({decision:g.decision,application:g.application||null,attempt:g.attempt||null});g.decisionHistory=history;delete g.attempt;delete g.application;
   }
   const selected=g.candidates.find(c=>c.id===v.candidateId);if(v.outcome==='select'&&!selected)throw fault('Kandidat gehört nicht zu dieser Auswahl.',400,'CANDIDATE_NOT_FOUND');
   if(v.outcome==='select'&&g.kind==='article'){
    if(selected.variant&&norm(selected.variant)!==norm([row.abmessung,row.farbe].filter(Boolean).join(' · ')))throw fault('Abweichende Variante muss getrennt anhand des tatsächlichen Bestands geklärt werden.',409,'CANDIDATE_VARIANT_CONFLICT');
    if(norm(row.hersteller)!==norm(selected.manufacturer)||norm(row.typ)!==norm(selected.model)){
     const protectedRef=protectedIdentity(root,auth.user.id,projectId,g.target,row);
     if(protectedRef)g.application={state:'blocked',code:'CANDIDATE_REFERENCES_PROTECTED',reason:'Artikelwahl gespeichert. Bestehende Geräte-/Anforderungsbezüge zuerst im geschützten Korrekturablauf klären; keine Freigaben überschreiben.'};
     else {g.originalIdentity||={manufacturer:row.hersteller||'',model:row.typ||''};row.hersteller=selected.manufacturer;row.typ=selected.model;await writeJson(files.geraetelisten,lists);}
    }
   }
   g.state=v.outcome==='select'?'selected':v.outcome;g.resolvedFingerprint=fingerprint(g.target,row);
   g.decision={origin,outcome:v.outcome,...(v.candidateId?{candidateId:v.candidateId}:{}),evidence:v.evidence,by:auth.user.id,at:new Date().toISOString()};
   await save(files,project);return {...summary(g),changed:true,fileApproval:'manual_gui_per_file',fileApproved:false};
  },{skipUnchanged:true});
 }
 return {list,propose,decide};
}
async function assertDocumentChoice(root,userId,projectId,metadata){
 const files=dataFilesForProject(root,userId,projectId),project=await readJson(files.projekt,{});
 for(const g of relevant(project.assistantCandidateGroups,metadata.deviceReferences||[])){
  if(g.kind==='document'&&g.category!==metadata.category)continue;
  const {row}=await targetRow(files,g.target);
  if(stateAt(g,row)==='stale')throw fault('Kandidatenentscheidung passt nicht mehr zum Gerät.',409,'CANDIDATE_CHANGED');
  if(g.state!=='selected')throw fault('Benutzer muss zuerst den Artikel bzw. die Unterlage auswählen.',409,'CANDIDATE_DECISION_REQUIRED');
  if(g.application?.state==='blocked')throw fault(g.application.reason,409,g.application.code);
  const chosen=g.candidates.find(c=>c.id===g.decision.candidateId);
  if(g.kind==='document'&&(chosen.sourceUrl!==metadata.sourceUrl||chosen.manufacturerPageUrl!==metadata.manufacturerPageUrl))throw fault('Unterlage entspricht nicht der gespeicherten Auswahl.',409,'CANDIDATE_DOCUMENT_NOT_SELECTED');
 }
}
async function recordAttempt(root,userId,projectId,metadata,report,proposalId){
 return store.withProjectDataTransaction(async()=>{
  const files=dataFilesForProject(root,userId,projectId),project=await readJson(files.projekt,{});let changed=false;
  for(const g of relevant(project.assistantCandidateGroups,metadata.deviceReferences||[])){
   if(g.state!=='selected'||g.category!==metadata.category)continue;
   const c=g.candidates.find(c=>c.id===g.decision.candidateId);
   if(c?.manufacturerPageUrl!==metadata.manufacturerPageUrl||c?.sourceUrl&&c.sourceUrl!==metadata.sourceUrl)continue;
   const {row}=await targetRow(files,g.target);if(stateAt(g,row)==='stale')continue;
   const resolution=require('./workflowBlockerService').verificationResolution(report);
   g.attempt={policy:report.policy,state:proposalId?'proposed':report.state==='matched'?'checked':'blocked',reason:report.reason||null,sourceUrl:metadata.sourceUrl,checkedAt:report.checkedAt||new Date().toISOString(),...(proposalId?{proposalId}:{})};changed=true;
   if(report.state!=='matched'&&metadata.category==='Datenblätter'){
    const articleId='article_'+hash([row.hersteller,row.typ,row.abmessung,row.farbe].map(norm)).slice(0,24),records=[...(project.datenblattRecherche||[])];
    const sources=[metadata.manufacturerPageUrl,metadata.sourceUrl],last=records.findLast(r=>r.articleId===articleId);
    if(records.length<1000&&(!last||last.reason!==report.reason||JSON.stringify(last.sources)!==JSON.stringify(sources)||last.verificationPolicy!==report.policy)){
     records.push({articleId,outcome:'blocked',blockerCode:resolution.code,reason:report.reason||'PRODUCT_DOCUMENT_UNCONFIRMED',sources,verificationPolicy:report.policy,evidence:{sourceLabel:'Serverseitige Originalprüfung nach Kandidatenauswahl',sourceQuote:report.reason||'PRODUCT_DOCUMENT_UNCONFIRMED'},recordedAt:new Date().toISOString(),recordedBy:userId});project.datenblattRecherche=records;
    }
   }
  }
  if(changed)await save(files,project);
 });
}
module.exports={POLICY,createArticleCandidateService,summary,relevant,stateAt,assertDocumentChoice,recordAttempt,canApplyConfirmedIdentity};
