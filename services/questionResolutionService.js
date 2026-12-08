// Read-only: resolved targets disappear from the work queue, never from history.
const present = value => value !== null && value !== undefined && String(value).trim() !== '';
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object'
  ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([name, child]) => [name, canonical(child)])) : value;
const key = target => JSON.stringify(canonical(target));
function resolved(data, job, target, questionId, { datasheetCoverage } = {}) {
  const index = job.questions.findIndex(q => q.id === questionId);
  if (index >= 0 && job.questions.slice(index + 1).some(q => !q.obsolete && present(q.answer) && q.targets?.some(t => key(t) === key(target)))) return true;
  const missingOnly = job.questions[index]?.intent === 'missing_information';
  if(target.kind==='device'&&['typ','hersteller'].includes(target.field)) {
    const row=data.geraetelisten.find(l=>l.id===target.listId)?.positionen.find(r=>r.pos===target.position);
    if(row&&(data.projekt.assistantCandidateGroups||[]).some(g=>g.kind==='article'&&g.state==='selected'&&g.target.listId===target.listId&&g.target.position===target.position&&require('./articleCandidateService').stateAt(g,row)==='selected'))return true;
  }

  if (target.kind === 'project' && missingOnly) return present(data.projekt[target.field]);
  if (target.kind === 'device' && missingOnly) {
    const list = data.geraetelisten.find(list => list.id === target.listId && list.aktiv !== false && data.leistungsbereiche.aktiv.includes(list.leistungsbereich));
    const rows = list?.positionen.filter(row => row.pos === target.position) || [];
    // A recorded article/variant conflict is not solved by the already filled
    // catalogue type. Keep its existing question instead of asking it again.
    const identityOpen = ['typ', 'hersteller'].includes(target.field) && datasheetCoverage?.items?.some(article =>
      article.status === 'needs_identity' && article.search?.outcome === 'needs_identity'
      && article.references.some(reference => reference.listId === target.listId && reference.position === target.position));
    return !identityOpen && rows.length === 1 && present(rows[0][target.field]);
  }
  if (['material', 'material_source'].includes(target.kind)) return !require('./materialImportService').questionRelevant(data, { targets: [target] });
  return false;
}
function project(data, job, question, context) {
  if (question.obsolete || present(question.answer)) return null;
  if (!question.targets?.length) return question;
  const targets = question.targets.filter(target => !resolved(data, job, target, question.id, context));
  if (!targets.length) return null;
  if (targets.length === question.targets.length) return question;
  const labels = targets.slice(0, 5).map(target => target.kind === 'project' ? target.field : target.kind === 'device' ? `${target.listId}, Position ${target.position}: ${target.field}` : target.rowId || target.key || target.requirementId || target.kind);
  return { ...question, targets, prompt: `Noch offene Angaben: ${labels.join('; ')}${targets.length > 5 ? '; weitere Ziele gezielt nachlesen' : ''}.`, context: 'Bereits geklärte Teilziele werden nicht erneut gefragt. Originalfrage und Belege bleiben gespeichert.' };
}
module.exports = { key, resolved, project };
