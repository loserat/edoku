const crypto = require('node:crypto');
const POLICY = 'article_evidence_review_v1';
function fingerprint(article, record) {
  return crypto.createHash('sha256').update(JSON.stringify([POLICY, article.id, record.outcome, record.blockerCode || '', record.reason, record.sources, record.verificationPolicy || ''])).digest('hex');
}
function project(article, record, blocker, history = []) {
  if (!record || !['blocked', 'not_found'].includes(article.status) || !['source', 'identity'].includes(blocker?.kind)) return null;
  const revision = fingerprint(article, record);
  const exhausted = record.review?.fingerprint === revision || history.some(row => row.articleId === article.id && row.review?.fingerprint === revision);
  return { policy: POLICY, fingerprint: revision, kind: blocker.kind === 'identity' ? 'identity_evidence' : 'source_discovery', state: exhausted ? 'exhausted' : 'available' };
}
module.exports = { POLICY, fingerprint, project };
