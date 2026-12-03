// Resolve historical routing requests, never their factual/documentary content.
// Recomputed from the current project; no historical answer is rewritten.
const { deviceListFieldsForLeistungsbereich } = require('./geraetelistenService');
const { AREA } = require('./firestopDocumentationService');
function assess(data, question) {
 const targets=(question.targets||[]).filter(t=>t.kind==='structure');
 if(!question.answer?.trim()||question.obsolete||!targets.length)return null;
 const routes=targets.map(target=>{
  const lists=(data.geraetelisten||[]).filter(l=>l.id===target.listId);
  if(lists.length!==1)return null;
  const list=lists[0];
  if(target.resource==='device_list')return {resource:'device_list',listId:list.id,via:'current_inventory_and_material_workflow'};
  if(target.resource==='device_field'){
   const direct=deviceListFieldsForLeistungsbereich(list.leistungsbereich).find(f=>[f.name,f.label].some(v=>String(v).toLowerCase()===target.requested.toLowerCase()));
   if(direct)return {resource:'device_field',listId:list.id,field:direct.name,via:'current_device_schema'};
   // Older firestop questions attached physical execution data to a material
   // row. The real firestop model now owns those fields. Require an actual
   // firestop, not merely a product or a similarly named device list.
   if(list.leistungsbereich===AREA&&(data.brandschutz||[]).filter(s=>s.aktiv!==false).length===1&&(data.brandschutz||[]).find(s=>s.aktiv!==false)?.id&&/^Wandbauart\b/i.test(target.requested))
    return {resource:'firestop_field',entryId:data.brandschutz.filter(s=>s.aktiv!==false)[0].id,field:'wallType',via:'current_firestop_schema'};
  }
  return null;
 });
 return {policy:'historical_structure_routing_v1',state:routes.every(Boolean)?'routed':'unsupported',
  routes:routes.filter(Boolean),contentFulfilled:false,historyChanged:false};
}
module.exports={assess};
