const { referenceKey } = require('./deviceDocumentService');
function relatedDocuments(job, document) {
  const targets = new Set((document.deviceReferences || []).map(referenceKey));
  const requirements = new Set(document.requirementIds || []);
  const explicit = new Set([...(document.supersedes || []),document.supersededBy].filter(Boolean));
  return job.documents.filter(other => other.id !== document.id && other.category === document.category && (
    explicit.has(other.id) || other.supersededBy === document.id || (other.supersedes || []).includes(document.id)
    || (other.requirementIds || []).some(id => requirements.has(id))
    || (other.deviceReferences || []).some(ref => targets.has(referenceKey(ref)))
  )).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt)) || a.id.localeCompare(b.id));
}
function comparison(left, right) {
  return { identical:left.sha256 === right.sha256,
    fields:[['Titel','title'],['Kategorie','category'],['Dokumentrevision','documentRevision'],['Quelle','sourceLabel'],['Original-Link','sourceUrl']].map(([label,key])=>({label,left:String(left[key]||'Nicht angegeben'),right:String(right[key]||'Nicht angegeben'),changed:String(left[key]||'')!==String(right[key]||'')})) };
}
module.exports = { relatedDocuments, comparison };
