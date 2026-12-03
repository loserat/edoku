// Read-only advice. A failed lookup/check never silently writes a search record.
const {createDatasheetCoverageService}=require('./datasheetCoverageService');
const {searchInput}=require('../src/api/datasheetSchemas');
const {encodedBytes}=require('./statusQueryService');
const POLICY='datasheet_recovery_v1';
const normalize=v=>String(v||'').normalize('NFKC').trim().toLocaleLowerCase('de');

async function recoveryForFailure(root,userId,projectId,{category,targets=[],sources=[],reason,resolution,outcome='blocked'}) {
 if(category!=='Datenblätter'||!targets.length)return null;
 const coverage=await createDatasheetCoverageService(root).inspect(userId,projectId);
 const articles=coverage.items.filter(article=>targets.some(target=>article.references.some(ref=>
  ref.listId===target.listId&&ref.position===target.position&&normalize(ref.manufacturer)===normalize(target.manufacturer)&&
  normalize(ref.model)===normalize(target.model)&&(target.variant===undefined||normalize(ref.variant)===normalize(target.variant)))));
 // Do not suppress successful/pending/reusable work, conflate variants or invent
 // an article when a reference changed during the network request.
 if(articles.length!==1||!['research','rejected','blocked','not_found'].includes(articles[0].status))return null;
 const article=articles[0];
 if(!targets.every(target=>article.references.some(ref=>ref.listId===target.listId&&ref.position===target.position&&
  normalize(ref.manufacturer)===normalize(target.manufacturer)&&normalize(ref.model)===normalize(target.model)&&
  (target.variant===undefined||normalize(ref.variant)===normalize(target.variant)))))return null;
 const urls=[...new Set(sources.filter(Boolean))];
 resolution ||= require('./workflowBlockerService').classify({outcome,reason});
 const input=searchInput.safeParse({articleId:article.id,outcome,
  ...(outcome==='blocked'?{blockerCode:resolution?.code||'VERIFICATION_BLOCKED'}:{}),
  reason:('Herstellerprüfung: '+String(reason||'Unterlage nicht eindeutig bestätigt')).slice(0,1000),sources:urls,
  evidence:{sourceLabel:'Serverseitiger Quellen-/Produktprüfbefund',sourceQuote:('Befund '+String(reason||'unclear')+'; keine Datei übernommen.').slice(0,1000)}});
 if(!input.success||!coverage.revision)return null;
 const result={policy:POLICY,state:'record_required',writesPerformed:false,
  requiredScopes:['projects:write','devices:read','documents:read','assistant:read'],
  call:{tool:'edoku_record_datasheet_search',arguments:{projectId,etag:'"'+coverage.revision+'"',input:input.data}},
  after:'use_returned_continuation',onConflict:'refresh_compact_plan',fileApproval:'manual_gui_per_file'};
 return encodedBytes(result)<=2600?result:null;
}
module.exports={POLICY,recoveryForFailure};
