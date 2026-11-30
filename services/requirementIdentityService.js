const { isTypeReference } = require('./deviceDocumentService');
const same = (a,b) => String(a||'').trim().toLocaleLowerCase('de') === String(b||'').trim().toLocaleLowerCase('de');
const affirmative = value => /^(?:ja\b|bestätigt\b|korrekt\b)/i.test(String(value||'').trim()) && !/\b(?:nein|nicht|unbekannt|vielleicht|aber|offen|später)\b/i.test(value);
function manufacturerCandidate(data, requirement) {
  const refs=requirement.devices || (requirement.device ? [requirement.device] : []);
  if(refs.length!==1)return null;
  const old=refs[0], list=data.geraetelisten.find(row=>row.id===old.listId);
  if(!list || list.aktiv===false || !data.leistungsbereiche.aktiv?.includes(list.leistungsbereich))return null;
  const rows=list.positionen.filter(row=>Number(row.pos)===old.position);
  const row=rows[0];
  if(rows.length!==1 || !row.hersteller?.trim() || !same(row.typ,old.model) || same(row.hersteller,old.manufacturer) || isTypeReference(row) || require('./documentationMaterialPolicy').historicalSample(row))return null;
  return {listId:list.id,position:old.position,manufacturer:row.hersteller,model:row.typ,revision:old.revision||'',variant:[row.abmessung,row.farbe].filter(Boolean).join(' · ')};
}
function confirmation(job, requirement, target, questionId, evidence) {
  const refs=requirement.devices || (requirement.device ? [requirement.device] : []);
  if(refs.length!==1 || refs[0].listId!==target.listId || refs[0].position!==target.position || !same(refs[0].model,target.model))return null;
  const old=refs[0];
  return job.questions.find(q=>!q.obsolete && (!questionId||q.id===questionId) && q.intent==='confirmation'
    && q.targets?.some(t=>t.kind==='requirement'&&t.requirementId===requirement.id)
    && [old.manufacturer,target.manufacturer,target.model].every(value=>q.prompt.toLocaleLowerCase('de').includes(value.trim().toLocaleLowerCase('de')))
    && q.evidence?.kind==='chat' && q.evidence.sourceQuote?.trim() && (!evidence || evidence.sourceQuote===q.evidence.sourceQuote)
    && affirmative(q.answer) && affirmative(q.evidence.sourceQuote));
}
module.exports={manufacturerCandidate,confirmation};
