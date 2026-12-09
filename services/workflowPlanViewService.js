const { encodedBytes, brief } = require('./statusQueryService');
const { fault } = require('../src/api/validation');
const { attach } = require('./agentTaskContractService');
// Already escaped size; leave 1192 bytes for API/MCP envelopes below 8192.
// Keep ordinary plans that already fit, including exact suggested questions.
const fits = value => encodedBytes(value) <= 7000;
function questionRead(plan, questionId) {
  return plan.jobId && questionId ? { tool: 'edoku_get_documentation_job', arguments: {
    projectId: plan.projectId, jobId: plan.jobId, section: 'questions', entryId: questionId, limit: 1 } } : null;
}
function focusedTask(task, plan) {
  if (!task) return task;
  const copy = structuredClone(task);
  attach(copy, { projectId: plan.projectId, jobId: plan.jobId, etag: plan.projectETag });
  if (task.questionId) copy.contextRead = questionRead(plan, task.questionId) || copy.contextRead;
  if (!copy.contextRead && !copy.question && !copy.call) return { ...copy, title: brief(copy.title, 180) };
  // An unregistered question and a prepared write call cannot be reconstructed
  // from an article/requirement reader. Keep their exact, versioned inputs.
  const keys = ['id', 'owner', 'stage', 'code', 'target', 'tool', 'nextTool', 'questionId', 'candidateGroupId', 'requiredInputs', 'contextRead', 'userDecision', 'recovery', 'call', ...(!task.questionId ? ['question'] : [])];
  return { ...Object.fromEntries(keys.filter(key => copy[key] !== undefined).map(key => [key, copy[key]])),
    ...(typeof copy.answer === 'string' && encodedBytes(copy.answer) <= 384 ? { answer: copy.answer } : {}),
    title: brief(copy.title, copy.question ? 80 : 180), ...(copy.contextRead ? { needsDetail: true } : {}) };
}
function compactPlan(plan, tasks = []) {
  if (fits(plan)) return plan;
  const result = structuredClone(plan);
  result.detailsRequired = true;
  delete result.alternativeActions;
  if (result.blockers) result.blockers.groups = result.blockers.groups.map(group => ({ ...group, resumeWhen: brief(group.resumeWhen, 100) }));
  if (result.material?.intake) result.material.intake.instructions = brief(result.material.intake.instructions, 120);
  result.decisionPolicy = 'Antworten nur mit Originalbeleg zielbezogen speichern; Dateifreigabe ausschließlich manuell einzeln.';
  if (fits(result)) return result;
  result.nextAction = focusedTask(plan.nextAction, plan);
  if (fits(result)) return result;
  const batch = result.execution?.questionBatch;
  if (batch) {
    batch.items = batch.items.map(item => {
      const task = tasks.find(task => task.id === item.taskId);
      // Suggested questions are not yet stored: their exact prompt and targets
      // stay inline until the user actually answers them.
      if (!item.registered) return item;
      const contextRead = questionRead(plan, item.question?.id || task?.questionId);
      if (!contextRead) return item;
      return { taskId: item.taskId, ...(item.registered ? { registered: true } : {}),
        ...(item.question?.id ? { questionId: item.question.id } : {}), needsDetail: true, contextRead };
    });
    while (!fits(result) && batch.items.length > 1) { batch.items.pop(); batch.remaining++; }
  }
  if (!fits(result)) throw fault('Arbeitsplan zu groß; gezielt Artikel- oder Fragendetails lesen.', 413, 'RESPONSE_LIMIT');
  return result;
}
module.exports = { compactPlan, focusedTask };
