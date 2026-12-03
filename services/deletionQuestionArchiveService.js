const {isDeepStrictEqual:equal}=require('node:util');
const text=value=>typeof value==='string'&&value.trim().length>0;
function archivable(question,target){
  return target.kind==='device'&&!question.obsolete&&text(question.answer)&&question.targets?.length>0
    &&question.targets.every(ref=>ref.kind==='device'&&ref.listId===target.listId&&ref.position===target.position);
}
function reference(job,question,target){
  return {kind:'question',jobId:job.id,id:question.id,answered:Boolean(text(question.answer)),archivable:archivable(question,target)};
}
function prepare(jobs,target,selections,deletionId,fault){
  const patches=[],seen=new Set();
  for(const selection of selections||[]){
    const key=JSON.stringify([selection.jobId,selection.questionId]);
    if(seen.has(key))throw fault('Rückfrage mehrfach ausgewählt.',400,'VALIDATION_ERROR');seen.add(key);
    const job=jobs.find(row=>row.id===selection.jobId),question=job&&JSON.parse(job.questions).find(row=>row.id===selection.questionId);
    if(!question||!archivable(question,target))throw fault('Nur beantwortete Rückfragen ausschließlich zu dieser Geräteposition können mitarchiviert werden.',409,'DELETE_QUESTION_NOT_RESOLVED');
    const quote=selection.evidence.sourceQuote;
    if(quote!==question.answer&&quote!==question.evidence?.sourceQuote)throw fault('Originalbeleg stimmt nicht mit der gespeicherten Antwort überein.',409,'DELETE_QUESTION_EVIDENCE_CHANGED');
    patches.push({jobId:job.id,questionId:question.id,before:structuredClone(question),after:{...question,obsolete:true,obsoleteReason:'Mit der ausdrücklich entfernten Geräteposition archiviert.',archivedByDeletion:deletionId},evidence:selection.evidence});
  }
  return patches;
}
function updatedJobs(jobs,patches,direction,fault){
  const result=new Map();
  for(const patch of patches||[]){
    const job=jobs.find(row=>row.id===patch.jobId);
    if(!job)throw fault('Zugehöriger Auftrag ist nicht mehr vorhanden.',409,'RESTORE_CONFLICT');
    const questions=result.get(job.id)||JSON.parse(job.questions),index=questions.findIndex(row=>row.id===patch.questionId);
    const before=direction==='restore'?patch.after:patch.before,after=direction==='restore'?patch.before:patch.after;
    if(index<0||!equal(questions[index],before))throw fault('Rückfrage wurde inzwischen geändert; keine Historie überschreiben.',409,'RESTORE_CONFLICT');
    questions[index]=structuredClone(after);result.set(job.id,questions);
  }
  return [...result].map(([jobId,questions])=>({jobId,questions:JSON.stringify(questions)}));
}
module.exports={reference,prepare,updatedJobs};
