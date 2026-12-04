// Darstellung des vorhandenen Prüfstands. Keine eigene Fortschritts- oder Freigabelogik.
function completionView(readiness, runs = [], base = '/assistent') {
  if (!readiness) return null;
  const progress = readiness.progress, issues = readiness.issues || [];
  const documentCodes = new Set(['REQUIRED_DOCUMENT_MISSING','FIRESTOP_REQUIREMENT_MISSING','CHAPTER_CONTENT_MISSING','PHOTO_SOURCE_MISSING']);
  const inputIssues = issues.filter(issue => !documentCodes.has(issue.code));
  const documentIssues = issues.filter(issue => documentCodes.has(issue.code));
  const link = issue => issue.code.startsWith('DEVICE_') ? '/geraetelisten?' + new URLSearchParams({ansicht:'seiten',liste:issue.listId || '',position:issue.position ? String(issue.position) : ''}) + (issue.position ? '#position-'+issue.position : '')
    : issue.code.startsWith('PROJECT_') || issue.code === 'SERVICE_AREA_MISSING' ? '/projekt'
    : issue.code.startsWith('FIRESTOP_') && issue.code.includes('FIELD') ? '/brandschutz' : base + '?ansicht=uebersicht';
  const grouped = new Map();
  for(const issue of inputIssues){
    const key = issue.code === 'DEVICE_FIELD_MISSING' ? JSON.stringify([issue.code,issue.listId,issue.field]) : issue.key || JSON.stringify(issue);
    const previous = grouped.get(key);
    if(previous) previous.count++; else grouped.set(key,{issue,count:1});
  }
  const inputItems = [...grouped.values()].map(({issue,count})=>({label:count>1 ? issue.message.replace(/, Position \d+\.$/,'.')+' ('+count+' Positionen)' : issue.message,href:count>1 ? link({...issue,position:null}) : link(issue)}));
  const latest = runs[0] || null;
  const output = latest?.state === 'succeeded' && latest.current ? 'Aktuelle Ausgabe vorhanden'
    : latest?.state === 'succeeded' || latest?.state === 'stale' ? 'Ausgabe nach Projektänderung veraltet'
    : ['queued','running'].includes(latest?.state) ? 'Ausgabe wird vorbereitet'
    : latest ? 'Ausgabe noch nicht vollständig' : 'Noch keine Ausgabe erzeugt';
  return { scopeKnown: progress?.scope?.known !== false,
    groups: [
      {label:'Angaben und Voraussetzungen',complete:progress?.data?.complete ?? readiness.inputComplete,href:base+'?ansicht=uebersicht',action:'Offene Aufgaben',summary:progress?.data ? progress.data.missing+' fehlende Angaben oder Prüfungen' : '',items:inputItems.slice(0,5), remaining:Math.max(0,inputItems.length-5)},
      {label:'Herstellerunterlagen',complete:Boolean(readiness.datasheets?.complete) && documentIssues.length===0,href:base+'?ansicht=datenblaetter',action:'Artikel ansehen',summary:progress?.documents ? progress.documents.done+' / '+progress.documents.total+' Unterlagen freigegeben' : '',items:documentIssues.slice(0,5).map(issue=>({label:issue.message,href:base+'?ansicht=uebersicht'})),remaining:Math.max(0,documentIssues.length-5)},
      {label:'Manuelle Dateiprüfung',complete:readiness.reviewComplete,href:base+'?ansicht=dateien',action:'Dateien prüfen',summary:progress?.review ? progress.review.pending+' Dateien warten auf deine Prüfung' : '',items:[],remaining:0}
    ],output,outputCurrent:latest?.state==='succeeded' && latest.current,
    ready:Boolean(readiness.inputComplete && readiness.reviewComplete && readiness.datasheets?.complete),
    unknownScope:progress?.scope?.known===false };
}
module.exports = { completionView };
