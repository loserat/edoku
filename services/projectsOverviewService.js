function summarizeProjectStatus(assessment) {
  const progress=assessment.progress;
  const known=progress.scope.known;
  const pending=progress.review.pending;
  const percent=known&&Number.isFinite(progress.percent)?progress.percent:null;
  const state=!known?'scope_open':progress.complete?'complete':pending?'review':progress.data.missing?'information':progress.documents.missing?'documents':'working';
  const labels={scope_open:'Umfang noch offen',complete:'Unterlagen vollständig',review:'Dateien prüfen',information:'Angaben fehlen',documents:'Unterlagen fehlen',working:'In Bearbeitung'};
  return {projectId:assessment.projectId,revision:assessment.revision,state,label:labels[state],percent,
    missingInformation:progress.data.missing,missingDocuments:progress.documents.missing,pendingFiles:pending,
    openQuestions:assessment.issues.filter(issue=>issue.code==='ANSWER_REQUIRED').length,
    professionalApproval:'not_assessed'};
}
module.exports={summarizeProjectStatus};
