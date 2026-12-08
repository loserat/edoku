// Ausschließlich Darstellung: keine Wiederholung fehlgeschlagener Schreibanfragen.
function errorPage(error, req) {
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status <= 599 ? error.status : 500;
  const signedIn = Boolean(req.user), home = signedIn ? '/dashboard' : '/login';
  const csrf = error.code === 'CSRF_TOKEN_INVALID';
  let title = 'Das hat leider nicht geklappt', text = 'Die Anfrage konnte nicht abgeschlossen werden. Bitte versuche es später erneut.', icon = 'documentation';
  if (csrf) { title = 'Bitte die Seite neu laden'; text = 'Die Sicherheitsprüfung dieser Seite ist nicht mehr aktuell. Lade die Seite neu und wiederhole deine Aktion.'; icon = 'shield'; }
  else if (status === 404) { title = 'Seite nicht gefunden'; text = 'Diese Seite ist nicht mehr verfügbar oder die Adresse stimmt nicht.'; icon = 'file'; }
  else if (status === 401) { title = 'Bitte erneut anmelden'; text = 'Deine Anmeldung ist nicht mehr gültig. Melde dich erneut an, um weiterzuarbeiten.'; icon = 'user'; }
  else if (status === 403) { title = 'Diese Aktion ist nicht möglich'; text = error.code === 'CSRF_ORIGIN_INVALID' ? 'Diese Anfrage wurde aus Sicherheitsgründen nicht ausgeführt. Öffne edoku direkt und versuche es dort erneut.' : 'Für diese Aktion fehlt die Berechtigung. Wende dich bei Bedarf an deine Administration.'; icon = 'shield'; }
  else if ([409,412].includes(status)) { title = 'Der Stand hat sich geändert'; text = 'Diese Seite passt nicht mehr zum aktuellen Stand. Lade sie neu und prüfe deine Eingaben, bevor du erneut speicherst.'; }
  else if (status === 413) { title = 'Die Anfrage ist zu groß'; text = 'Wähle eine kleinere Datei oder reduziere die Datenmenge und versuche es erneut.'; icon = 'file'; }
  else if (status === 429) { title = 'Bitte einen Moment warten'; text = 'Gerade werden viele Anfragen verarbeitet. Warte kurz und versuche es erneut.'; }
  else if (status === 503) { title = 'Gerade nicht verfügbar'; text = 'edoku ist vorübergehend nicht bereit. Bitte versuche es in einem Moment erneut.'; }
  else if (status >= 400 && status < 500) { title = 'Bitte die Eingabe prüfen'; text = 'Die Anfrage konnte nicht verarbeitet werden. Prüfe deine Eingaben und versuche es erneut.'; }
  let reload = null;
  // Nur eine lokale GET-Seite anbieten. Nie eine POST-URL erneut absenden oder
  // ungeprüft zu einer Adresse aus Referer/Query weiterleiten.
  const allowed = /^\/(?:dashboard|projekte|projekt|leistungsbereiche|geraetelisten|anhaenge|brandschutz|export|assistent|einstellungen|konto\/anmeldungen)(?:\/|$)/;
  if (csrf || [409,412].includes(status)) {
    try {
      const origin = new URL(process.env.APP_ORIGIN || `${req.protocol}://${req.get('host')}`).origin;
      const source = new URL(req.get('referer') || '', origin);
      if (req.get('referer') && source.origin === origin && allowed.test(source.pathname)) reload = source.pathname + source.search;
    } catch { /* Kein belastbarer Seitenbezug: sicherer Einstieg. */ }
  }
  return { status, title, text, icon, primaryHref: reload || home, primaryLabel: reload ? 'Seite neu laden' : signedIn ? 'Zur Übersicht' : 'Zur Anmeldung', secondaryHref: reload ? home : null, secondaryLabel: signedIn ? 'Zur Übersicht' : 'Zur Anmeldung' };
}
module.exports = { errorPage };
