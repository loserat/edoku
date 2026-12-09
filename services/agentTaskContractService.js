// Add only schema-valid, focused calls. Research URLs and actual user facts remain inputs.
const RESEARCH_DISCOVERY_GUIDANCE='Geeignete Zusatzquellen wie Reichelt (reichelt.de, cdn-reichelt.de) für Original-PDF-Hinweise einbeziehen. Alle relevanten Artikel unabhängig weiterbearbeiten; passende Originale prüfen, nichts erfinden, Doppelvorschläge vermeiden. Jede Datei bleibt zur manuellen Einzelprüfung offen.';
const DISCOVERY_TASK_HINT='Geeignete Zusatzquellen wie Reichelt und cdn-reichelt.de einbeziehen.';
function attach(task,{projectId,jobId,etag}) {
  if (!task) return task;
  if(['RESEARCH_DATASHEET','RETRY_DATASHEET_CHECK','REFRESH_MANUFACTURER_LINKS','DISCOVER_ALTERNATIVE_SOURCE','CHECK_ARTICLE_EVIDENCE','RESEARCH_ORIGINAL_DOCUMENT','FIND_ARTICLE_CANDIDATES'].includes(task.code)&&!String(task.instructions||'').includes(DISCOVERY_TASK_HINT))task.instructions=[task.instructions,DISCOVERY_TASK_HINT].filter(Boolean).join(' ');
  const scope = {projectId,...(jobId?{jobId}:{})};
  if(task.candidateGroupId)task.contextRead={tool:'edoku_article_candidates',arguments:{projectId,groupId:task.candidateGroupId,limit:1}};
  else if (task.tool === 'edoku_repair_document_references') task.call = {tool:task.tool,arguments:{projectId,attachmentId:task.attachmentId,mode:'preview'}};
  else if (task.code === 'LINK_EXISTING_DATASHEET' && task.documents?.length === 1) task.call = {tool:task.tool,arguments:{projectId,etag,input:{attachmentId:task.documents[0].id,devices:task.devices}}};
  else if (task.target?.kind === 'requirement') task.contextRead = {tool:'edoku_documentation_status',arguments:{...scope,section:'requirements',entryId:task.target.requirementId,limit:1}};
  else if (task.target?.kind === 'article') task.contextRead = {tool:'edoku_datasheet_coverage',arguments:{projectId,articleId:task.target.articleId,limit:1}};
  else if (task.target?.kind === 'device') task.contextRead = {tool:'edoku_get_device_list',arguments:{projectId,listId:task.target.listId,position:task.target.position,limit:1}};
  else if (task.questionId) task.contextRead = {tool:'edoku_get_documentation_job',arguments:{...scope,section:'questions',entryId:task.questionId,limit:1}};
  if (['RESEARCH_DATASHEET','RETRY_DATASHEET_CHECK','REFRESH_MANUFACTURER_LINKS'].includes(task.code)) task.requiredInputs = ['manufacturerPageUrl','sourceUrl'];
  return task;
}
function alternatives(tasks) {
  const selected=[];
  for(const task of tasks.filter(task=>task.tool!=='edoku_ask_question'&&task.code!=='ASK_TARGETED_QUESTION').slice(1,3)) {
    const row=Object.fromEntries(['id','code','target','tool','contextRead','requiredInputs'].filter(key=>task[key]!==undefined).map(key=>[key,task[key]]));
    row.title=task.title.slice(0,180);
    if(Buffer.byteLength(JSON.stringify([...selected,row]))>1200)break;
    selected.push(row);
  }
  return selected;
}
module.exports = {attach,alternatives,RESEARCH_DISCOVERY_GUIDANCE};
