// Reine Darstellung des vorhandenen Bestands; keine zweite Aufgabenhaltung.
const { compareReviewDocuments } = require('./assistantReviewNavigation');

// Nur Darstellungsmerkmale aus belegten Zuständen ableiten. Freitext aus der
// Recherche bleibt im Detailbestand und wird nicht zur Benutzeraufforderung.
function articlePresentation(article) {
  const blocker = article.blocker;
  const choices = article.candidateGroups || [];
  const choiceBlocked = choices.some(choice => choice.application?.state === 'blocked' || choice.attempt?.state === 'blocked');
  if (choiceBlocked) {
    return { taskLabel: 'Technisches Problem', summary: 'Die Dokumentprüfung ist technisch blockiert.', action: 'Prüfstatus ansehen', technical: true };
  }
  const candidateChoice = choices.find(choice => choice.state === 'pending');
  if (candidateChoice) {
    return { taskLabel: candidateChoice.kind === 'document' ? 'Quelle prüfen' : 'Artikel klären', summary: 'Belegte Möglichkeiten stehen zur Auswahl.', action: candidateChoice.kind === 'document' ? 'Quelle auswählen' : 'Artikel auswählen', candidateChoice };
  }
  if (blocker?.owner === 'maintainer' || ['technical', 'configuration'].includes(blocker?.kind)
    || (article.status === 'blocked' && !blocker)) {
    return { taskLabel: 'Technisches Problem', summary: 'Die Dokumentprüfung ist technisch blockiert.', action: 'Prüfstatus ansehen', technical: true };
  }
  const decisionRecorded = choices.some(choice => ['selected', 'unknown', 'none', 'stale'].includes(choice.state));
  if (!decisionRecorded && (article.status === 'needs_identity' || (blocker?.kind === 'identity' && ['user', 'user_or_source'].includes(blocker.owner)))) {
    return { taskLabel: 'Artikel klären', summary: !article.manufacturer || !article.model ? 'Hersteller oder Artikelnummer fehlt.' : 'Artikel oder Variante ist noch nicht eindeutig.', action: 'Artikel ansehen' };
  }
  const summary = article.status === 'assignment_conflict' ? 'Datei und Gerätezuordnung passen noch nicht zusammen.'
    : article.status === 'ready_to_link' ? 'Eine vorhandene Unterlage muss dem Artikel zugeordnet werden.'
      : article.status === 'rejected' ? 'Eine weitere passende Herstellerunterlage wird benötigt.'
        : 'Eine passende Herstellerunterlage fehlt noch.';
  return { taskLabel: 'Quelle prüfen', summary, action: 'Quellen ansehen' };
}

function issuePresentation(issue) {
  if (['PROJECT_FIELD_MISSING', 'SERVICE_AREA_MISSING', 'DEVICE_FIELD_MISSING', 'FIRESTOP_FIELD_MISSING', 'FIRESTOPS_MISSING', 'DEVICE_LIST_EMPTY', 'FACT_DEPENDENCY_MISSING'].includes(issue.code)) {
    return { taskLabel: 'Angabe ergänzen', title: 'Projektangaben unvollständig', summary: 'Benötigte Angaben zum Projekt oder Einbau fehlen.', action: 'Angaben ansehen' };
  }
  if (['MATERIAL_ASSIGNMENT_OPEN', 'MATERIAL_SCOPE_UNCONFIRMED'].includes(issue.code)) {
    return { taskLabel: 'Artikel klären', title: 'Materialzuordnung offen', summary: 'Die tatsächlichen Geräte müssen noch eindeutig zugeordnet werden.', action: 'Zuordnung ansehen' };
  }
  if (['DEVICE_REFERENCE_CHANGED', 'DEVICE_DOCUMENT_CHANGED'].includes(issue.code)) {
    return { taskLabel: 'Quelle prüfen', title: 'Gerätezuordnung prüfen', summary: 'Die gespeicherte Zuordnung weicht vom Projektstand ab.', action: 'Zuordnung ansehen' };
  }
  if (['MATERIAL_SOURCE_MISSING', 'MATERIAL_IMPORT_INCOMPLETE', 'CHAPTER_CONTENT_MISSING', 'FIRESTOP_REQUIREMENT_MISSING', 'PHOTO_SOURCE_MISSING', 'REQUIRED_DOCUMENT_EXCLUDED'].includes(issue.code)) {
    return { taskLabel: 'Quelle prüfen', title: 'Projektunterlagen unvollständig', summary: 'Eine benötigte Unterlage fehlt oder ist noch nicht vollständig zugeordnet.', action: 'Unterlagen ansehen' };
  }
  // Ein unbekannter technischer Befund ist keine frei beantwortbare Sachfrage.
  return { taskLabel: 'Technisches Problem', title: 'Projektprüfung unterbrochen', summary: 'Ein Prüfbefund muss technisch geklärt werden.', action: 'Prüfstatus ansehen', technical: true };
}

// Gemeinsame GUI-Prüfliste aus bestehenden Vorschlägen und Kandidatengruppen.
// Keine neue Quellenhaltung und keine Änderung fachlicher Zustände.
function buildReviewQueue(entries) {
  const choices = [], blockedChoices = [], seen = new Set();
  let files = 0;
  for (const entry of entries) {
    files += entry.pending.length;
    for (const article of entry.datasheetCoverage.items) {
      for (const group of article.candidateGroups || []) {
        const key = entry.job.projectId + ':' + group.id;
        if (seen.has(key) || !['article', 'document'].includes(group.kind)) continue;
        seen.add(key);
        const blocked = group.application?.state === 'blocked' || group.attempt?.state === 'blocked';
        if (['stale', 'superseded'].includes(group.state) || (!blocked && group.state !== 'pending')) continue;
        const row = { id: group.id, kind: group.kind, title: [article.manufacturer, article.model].filter(Boolean).join(' · ') || 'Artikelangabe fehlt',
          href: '/assistent/kandidaten/' + group.id, state: blocked ? 'blocked' : 'pending',
          action: blocked ? 'Prüfstatus ansehen' : group.kind === 'document' ? 'Quelle auswählen' : 'Artikel zuordnen',
          summary: blocked ? 'Technische Prüfung offen' : group.kind === 'document' ? 'Vorhandene Quellen vergleichen' : 'Passenden Artikel auswählen' };
        (blocked ? blockedChoices : choices).push(row);
      }
    }
  }
  const byTitle = (a, b) => a.title.localeCompare(b.title, 'de', { numeric: true }) || a.id.localeCompare(b.id);
  return { choices: choices.sort(byTitle), blockedChoices: blockedChoices.sort(byTitle), pendingCount: files + choices.length };
}

function buildWorkspace(entries) {
  const rows = [], projects = new Map();
  for (const entry of entries) {
    const { job, pending, openQuestions, projectReadiness, datasheetCoverage } = entry;
    const base = '/assistent/auftraege/' + job.id;
    const label = [entry.project?.projektname || job.projectId, entry.project?.projektnummer].filter(Boolean).join(' · ');
    const work = (entry.workItems || []).filter(item => item.state !== 'resume');
    const add = row => rows.push({ ...row, ...(row.kind === 'file' || row.candidateChoice ? { reviewHref: base + '?ansicht=dateien#review-' + (row.candidateChoice?.id || row.key) } : {}), key: job.id + ':' + row.key, base, projectLabel: label, job, revision: entry.revision });
    const stateFor = (kind, id) => work.find(item => item.target.kind === kind && item.target[kind === 'question' ? 'questionId' : 'requirementId'] === id)
      || (kind === 'requirement' ? work.find(item => item.target.kind === 'question' && job.questions?.some(question => question.id === item.target.questionId && question.targets?.some(target => target.kind === 'requirement' && target.requirementId === id))) : null);
    [...pending].sort(compareReviewDocuments).forEach(document => {
      const browserSource = ['client_browser_observation','external_manufacturer_copy'].includes(document.productVerification?.sourceAssurance);
      add({ key: document.id, kind: 'file', title: document.title, subtitle: [document.category, document.anlage, document.stockwerk].filter(Boolean).join(' · '), href: base + '/dateien/' + document.id, status: 'Zu prüfen', taskLabel: browserSource ? 'Quelle prüfen' : 'Datei prüfen', summary: browserSource ? 'Die Herkunft der Datei braucht deine Einzelprüfung.' : 'Ein Dateivorschlag wartet auf deine Einzelprüfung.', action: browserSource ? 'Quelle prüfen' : 'Datei prüfen' });
    });
    openQuestions.forEach(question => { const record = stateFor('question', question.id); add({ key: question.id, kind: record ? 'waiting' : 'question', title: question.prompt, subtitle: 'Fehlende Angabe', question, target: { kind: 'question', questionId: question.id }, record, status: record ? 'Wartet' : 'Antwort offen', taskLabel: 'Angabe ergänzen', summary: record ? 'Die Angabe ist zur späteren Bearbeitung zurückgestellt.' : 'Für die Dokumentation fehlt noch deine Antwort.', action: 'Antworten' }); });
    const proposed = new Set(pending.flatMap(document => document.requirementIds || []));
    projectReadiness.requirements.filter(item => item.applicable !== false && !item.fulfilled && item.scope !== 'internal' && !proposed.has(item.id)).forEach(requirement => {
      // Datenblattartikel besitzen ihre eigene vollständige Bestandsansicht.
      if (requirement.category === 'Datenblätter' && (requirement.devices?.length || requirement.device)) return;
      const record = stateFor('requirement', requirement.id);
      add({ key: requirement.id, kind: record ? 'waiting' : 'source', title: requirement.title, subtitle: requirement.category, target: { kind: 'requirement', requirementId: requirement.id }, record, status: record ? 'Wartet' : 'Quelle fehlt', taskLabel: 'Quelle prüfen', summary: record ? 'Die Unterlage ist zur späteren Bearbeitung zurückgestellt.' : 'Die benötigte Unterlage ist noch nicht vollständig vorhanden.', action: 'Unterlage ansehen' });
    });
    // Mehrere Aufträge desselben Projekts zählen Artikel nur einmal.
    if (!projects.has(job.projectId)) {
      projects.set(job.projectId, datasheetCoverage.summary);
      datasheetCoverage.items.filter(item => !['approved','pending'].includes(item.status)).forEach(article => {
        const presentation = articlePresentation(article);
        const waiting = presentation.technical || (!presentation.candidateChoice && ['not_found','needs_identity','blocked'].includes(article.status));
        add({ key: article.id, kind: waiting ? 'waiting' : 'article', title: [article.manufacturer, article.model].filter(Boolean).join(' · ') || 'Artikelangabe fehlt', subtitle: 'Datenblatt · ' + article.references.length + ' Positionen', article, href: presentation.candidateChoice ? '/assistent/kandidaten/' + presentation.candidateChoice.id : base + '?ansicht=datenblaetter&deckung=all#artikel-' + article.id, status: presentation.technical ? 'Technisch blockiert' : waiting ? 'Quelle / Angabe fehlt' : 'Datenblatt offen', ...presentation, record: article.search ? { reason: article.search.reason, resumeCondition: article.blocker?.resumeWhen || 'Neue Artikelangaben oder eine passende Herstellerquelle', sources: article.search.sources } : null });
      });
    }
    entry.agentIssues.forEach((issue, index) => {
      const related=issue.code==='DEVICE_REFERENCE_CHANGED'&&issue.requirementId&&rows.find(row=>row.job.id===job.id&&row.target?.kind==='requirement'&&row.target.requirementId===issue.requirementId);
      if(related){related.subtitle+=' · Zuordnung prüfen';related.issue=issue.message;related.taskLabel='Quelle prüfen';related.summary='Die gespeicherte Gerätezuordnung weicht vom Projektstand ab.';related.action='Zuordnung ansehen';return;}
      const presentation=issuePresentation(issue);
      add({ key: 'issue-' + index, kind: presentation.technical ? 'waiting' : 'source', subtitle: 'Projekt ergänzen', href: base + '?ansicht=angaben', status: presentation.technical ? 'Technisch blockiert' : 'Zu klären', issue: issue.message, ...presentation });
    });
  }
  const groups = [
    { id: 'file', title: 'Dateien prüfen', kinds: ['file'] },
    { id: 'question', title: 'Angaben ergänzen', kinds: ['question'] },
    { id: 'research', title: 'Unterlagen & Zuordnungen', kinds: ['source', 'article'] },
    { id: 'waiting', title: 'Wartet', kinds: ['waiting'] }
  ].map(group => ({ ...group, rows: rows.filter(row => group.kinds.includes(row.kind)) }));
  // Nur vorhandene GUI-Aktionen priorisieren. Keine neue fachliche Aufgabensteuerung.
  const next = groups.filter(group => group.id !== 'waiting').flatMap(group => group.rows)[0] || null;
  return { rows, groups, next, review: buildReviewQueue(entries), counts: { files: groups[0].rows.length, questions: groups[1].rows.length, research: groups[2].rows.length, waiting: groups[3].rows.length, articles: [...projects.values()].reduce((n,s) => n + s.articles,0), approved: [...projects.values()].reduce((n,s) => n + s.approved,0) } };
}
module.exports = { buildWorkspace, buildReviewQueue };
