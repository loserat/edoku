const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ejs = require('ejs');
const { buildWorkspace } = require('../services/assistantWorkspaceService');

const entry = overrides => ({
  job: { id: 'synthetic-job', projectId: 'synthetic-project', version: 1 },
  pending: [], openQuestions: [], workItems: [], agentIssues: [],
  projectReadiness: { requirements: [] },
  datasheetCoverage: { summary: { articles: 0, approved: 0 }, items: [] }, ...overrides
});
const article = (id, values = {}) => ({ id, manufacturer: 'Musterhersteller', model: id, references: [{}], status: 'research', ...values });
function render(entries) {
  const workspace = buildWorkspace(entries);
  return { workspace, html: ejs.render(fs.readFileSync(path.join(__dirname, '../views/partials/assistantWorklist.ejs'), 'utf8'), { workspace, entries }) };
}

test('Arbeitsliste benennt fünf Arten von Mitwirkung und zeigt keine rohen Agentenanweisungen', () => {
  const entries = [entry({
    pending: [{ id: 'file', title: 'Künstliche Anleitung', category: 'Bedienungsanleitungen' }],
    openQuestions: [{ id: 'place', prompt: 'In welchem Raum ist das Gerät eingebaut?' }],
    projectReadiness: { requirements: [{ id: 'source', title: 'Montageanleitung', category: 'Bedienungsanleitungen' }] },
    agentIssues: [{ code: 'UNRECOGNIZED_INTERNAL_FAILURE', message: 'RAW_AGENT_CALL edoku_repair --override' }],
    datasheetCoverage: { summary: { articles: 2, approved: 0 }, items: [
      article('identity', { status: 'needs_identity', search: { reason: 'RAW_AGENT_REASON change device values' } }),
      article('technical', { status: 'blocked', blocker: { kind: 'technical', owner: 'maintainer' }, search: { reason: 'RAW_AGENT_REASON retry extraction' } })
    ] }
  })];
  const before = JSON.stringify(entries), { workspace, html } = render(entries);
  for (const label of ['Artikel klären', 'Quelle prüfen', 'Datei prüfen', 'Angabe ergänzen', 'Technisches Problem']) assert.ok(html.includes(label), label);
  assert.doesNotMatch(html, /RAW_AGENT|change device values|--override/);
  assert.equal(workspace.rows.find(row => row.article?.id === 'technical').kind, 'waiting');
  assert.equal(workspace.rows.find(row => row.article?.id === 'technical').action, 'Prüfstatus ansehen');
  assert.equal(workspace.rows.find(row => row.article?.id === 'identity').record.reason, 'RAW_AGENT_REASON change device values');
  assert.equal(workspace.rows.find(row => row.key.endsWith('issue-0')).issue, 'RAW_AGENT_CALL edoku_repair --override');
  assert.equal(workspace.rows.find(row => row.key.endsWith('issue-0')).kind, 'waiting');
  assert.deepEqual(workspace.counts, { files: 1, questions: 1, research: 1, waiting: 3, articles: 2, approved: 0 });
  assert.match(html, /data-work-detail="work-1"/);
  assert.equal(JSON.stringify(entries), before);
});

test('Offene Kandidatenauswahl ist direkt aktiv und bleibt bei mehreren Gruppen eine Artikelzeile', () => {
  const groups = [{ id: 'choice-a', kind: 'article', state: 'pending' }, { id: 'choice-b', kind: 'document', state: 'pending' }];
  const entries = [entry({ datasheetCoverage: { summary: { articles: 1, approved: 0 }, items: [article('one', { status: 'needs_identity', candidateGroups: groups })] } })];
  const before = JSON.stringify(entries), { workspace, html } = render(entries);
  assert.equal(workspace.rows.length, 1);
  assert.equal(workspace.rows[0].kind, 'article');
  assert.equal(workspace.rows[0].taskLabel, 'Artikel klären');
  assert.equal(workspace.rows[0].href, '/assistent/kandidaten/choice-a');
  assert.equal(workspace.next, workspace.rows[0]);
  assert.equal(workspace.counts.research, 1);
  assert.equal(workspace.counts.waiting, 0);
  assert.match(html, /href="\/assistent\/auftraege\/synthetic-job\?ansicht=dateien#review-choice-a"/);
  assert.doesNotMatch(html, /data-candidate-choice|href="\/assistent\/kandidaten\//);
  assert.equal(workspace.review.pendingCount, 2);
  assert.equal((html.match(/data-work-row/g) || []).length, 1);
  assert.doesNotMatch(html, /<form|Freigeben|Übernehmen/);
  assert.equal(JSON.stringify(entries), before);
});

test('Gespeicherte Entscheidungen und technische Auswahlsperren werden nicht als neue Auswahl geöffnet', () => {
  const states = ['selected', 'unknown', 'none', 'stale'];
  const items = states.map(state => article(state, { status: 'needs_identity', candidateGroups: [{ id: 'choice-' + state, kind: 'article', state }] }));
  for (const field of ['application', 'attempt']) items.push(article(field, { status: 'research', candidateGroups: [{ id: 'choice-' + field, kind: 'article', state: 'selected', [field]: { state: 'blocked' } }] }));
  items.push(article('pending-blocked', { status: 'needs_identity', candidateGroups: [{ id: 'choice-blocked', kind: 'article', state: 'pending', application: { state: 'blocked' } }, { id: 'choice-extra', kind: 'article', state: 'pending' }] }));
  const { workspace, html } = render([entry({ datasheetCoverage: { summary: { articles: items.length, approved: 0 }, items } })]);
  assert.equal(workspace.rows.length, items.length);
  assert.equal(workspace.counts.waiting, items.length);
  assert.equal(workspace.next, null);
  assert.doesNotMatch(html, /data-candidate-choice|data-choice-state|Artikel auswählen/);
  for (const row of workspace.rows) {
    assert.equal(row.candidateChoice, undefined);
    assert.equal(row.href, '/assistent/auftraege/synthetic-job?ansicht=datenblaetter&deckung=all#artikel-' + row.article.id);
    if (['application', 'attempt', 'pending-blocked'].includes(row.article.id)) assert.equal(row.taskLabel, 'Technisches Problem');
    else assert.equal(row.taskLabel, 'Quelle prüfen');
  }
});

test('Browserherkunft führt als Quellenprüfung ausschließlich zur zentralen Dateieinzelprüfung', () => {
  const { workspace, html } = render([entry({ pending: [{ id: 'browser-file', title: 'Künstliches Original', category: 'Datenblätter', productVerification: { sourceAssurance: 'client_browser_observation' } }] })]);
  assert.equal(workspace.rows[0].kind, 'file');
  assert.equal(workspace.rows[0].taskLabel, 'Quelle prüfen');
  assert.equal(workspace.rows[0].href, '/assistent/auftraege/synthetic-job/dateien/browser-file');
  assert.match(html, /data-review-link/);
  assert.doesNotMatch(html, /<form|\/freigeben|\/approve|data-candidate-choice/);
});
