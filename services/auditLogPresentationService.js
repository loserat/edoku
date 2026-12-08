const GROUPS = [['all','Alle Bereiche'],['access','Anmeldung & Zugänge'],['accounts','Benutzer'],['projects','Projekte'],['files','Dateien'],['assistant','Doku-Assistent'],['exports','Export & Pakete'],['settings','Einstellungen'],['other','Weitere Aktionen']];
const LABELS = { login:'Anmeldung',registration:'Registrierung',logout:'Abmeldung','account.create':'Konto angelegt','account.role':'Kontorolle geändert','account.status':'Kontostatus geändert','account.password':'Passwort geändert','settings.change':'Einstellungen geändert','archive.export':'Projektpaket exportiert','archive.import':'Projektpaket importiert','archive.validate':'Projektpaket geprüft','documentation.export':'Dokumentation exportiert','documentation.background.export':'Dokumentation im Hintergrund erzeugt','documentation.background.request':'Hintergrundexport beauftragt','project.create':'Projekt angelegt','api.project.create':'Projekt über API angelegt','api.project.change':'Projekt über API bearbeitet','project.open':'Projekt geöffnet','project.archive':'Projekt archiviert','project.reactivate':'Projekt wieder aktiviert','project.delete':'Projekt entfernt','attachment.delete':'Anhang entfernt','api.token.create':'API-Zugang angelegt','api.token.revoke':'API-Zugang widerrufen','assistant.agent.prepare':'Dokumentation über Agent vorbereitet' };
Object.assign(LABELS,{'assistant.job.create':'Dokumentationsauftrag angelegt','assistant.answers':'Rückfrage beantwortet','assistant.document.approve':'Datei einzeln freigegeben','assistant.document.reject':'Datei abgelehnt','assistant.job.close':'Dokumentationsauftrag abgeschlossen'});
const RESULTS = {attempt:'Versuch',success:'Erfolgreich',warning:'Mit Hinweisen',failure:'Fehlgeschlagen',interrupted:'Unterbrochen'};
const OUTCOMES = [['all','Alle'],['success','Erfolgreich'],['error','Fehler'],['warning','Hinweise'],['attempt','Versuche']];
Object.assign(LABELS, {'account.session.revoke':'Anmeldung gezielt beendet','account.sessions.revoke_others':'Andere eigene Anmeldungen beendet'});
function groupFor(event) {
  if (['login','logout','registration'].includes(event) || event.startsWith('api.token.')) return 'access';
  if (event.startsWith('account.')) return 'accounts';
  if (event.startsWith('project.') || event.startsWith('api.project.')) return 'projects';
  if (event.startsWith('attachment.')) return 'files';
  if (event.startsWith('assistant.')) return 'assistant';
  if (event.startsWith('documentation.') || event.startsWith('archive.')) return 'exports';
  if (event.startsWith('settings.') || event.startsWith('system.')) return 'settings';
  return 'other';
}
function queryOptions(query = {}) {
  function value(name, max = 100) { const result=query[name] ?? ''; if(typeof result !== 'string' || result.length > max) throw Object.assign(new Error('Ungültiger Logfilter.'),{status:400}); return result.trim(); }
  const q=value('q'), outcome=value('outcome') || 'all', group=value('group') || 'all', actor=value('actor'), period=value('period') || 'all', before=value('before',64), after=value('after',64);
  if(!OUTCOMES.some(([key])=>key===outcome) || !GROUPS.some(([key])=>key===group) || !['all','today','7d','30d'].includes(period) || (actor && !/^[a-zA-Z0-9_-]{1,100}$/.test(actor)) || (before && !/^[a-f0-9]{64}$/.test(before)) || (after && !/^[a-f0-9]{64}$/.test(after)) || (before && after)) throw Object.assign(new Error('Ungültiger Logfilter oder Seitenverweis.'),{status:400});
  return {q,outcome,group,actor,period,before,after};
}
function describe(record, users) {
  const group=groupFor(record.event || '');
  return {...record,label:LABELS[record.event] || ({assistant:'Doku-Assistent',settings:'Einstellungen',projects:'Projektaktion',exports:'Exportaktion',access:'Zugangsaktion',accounts:'Benutzeraktion',files:'Dateiaktion'})[group] || 'Weitere Aktion',actorName:users.get(record.actorId) || record.actorId || 'Nicht angemeldet',resultLabel:RESULTS[record.outcome] || 'Unbekannt',groupLabel:GROUPS.find(([key])=>key===group)[1]};
}
function pageUrl(filters, cursor = {}) {
  const params=new URLSearchParams();
  for(const name of ['q','outcome','group','actor','period']) if(filters[name] && filters[name]!=='all') params.set(name,filters[name]);
  for(const name of ['before','after']) if(cursor[name]) params.set(name,cursor[name]);
  return '/einstellungen/log'+(params.size?'?'+params:'');
}
async function logView({audit,query,users,now=new Date()}) {
  const filters=queryOptions(query), userMap=new Map(users.map(user=>[user.id,user.name || user.email || user.id]));
  const dayFormatter=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}), berlinDay=value=>dayFormatter.format(value);
  const today=berlinDay(now), lower=now.getTime()-(filters.period==='7d'?7:30)*86400000;
  const result=await audit.readPage({limit:50,before:filters.before || undefined,after:filters.after || undefined,match:record=>{
    const state=record.outcome;
    if(filters.outcome!=='all' && !(filters.outcome==='error'?['failure','interrupted'].includes(state):state===filters.outcome)) return false;
    if(filters.group!=='all' && groupFor(record.event || '')!==filters.group) return false;
    if(filters.actor && filters.actor!==record.actorId) return false;
    if(filters.period!=='all') {const time=new Date(record.time);if(!Number.isFinite(time.getTime()) || time>now || (filters.period==='today'?berlinDay(time)!==today:time.getTime()<lower))return false;}
    if(filters.q) {const entry=describe(record,userMap);if(![entry.label,entry.actorName,record.actorId,record.event,record.projectId,record.targetId,record.requestId].join(' ').toLocaleLowerCase('de-DE').includes(filters.q.toLocaleLowerCase('de-DE'))) return false;}
    return true;
  }});
  return {events:result.items.map(record=>describe(record,userMap)),auditError:'',logFilters:filters,logGroups:GROUPS,logOutcomes:OUTCOMES,logActors:users.map(user=>({id:user.id,name:user.name || user.email || user.id})),logPage:{total:result.total,start:result.start,end:result.end,newestUrl:pageUrl(filters),olderUrl:result.hasOlder && result.items.length?pageUrl(filters,{before:result.items.at(-1).hash}):null,newerUrl:result.hasNewer && result.items.length?pageUrl(filters,{after:result.items[0].hash}):null}};
}
module.exports={GROUPS,OUTCOMES,queryOptions,describe,pageUrl,logView};
