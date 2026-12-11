// Reine GUI-Darstellung: keine Entscheidung, Quellenprüfung oder Freigabe.
function candidateDecisionView(group, row) {
  const article = group.kind === 'article';
  const candidates = group.candidates || [];
  const current = {
    manufacturer: row?.hersteller || '', model: row?.typ || '',
    variant: [row?.abmessung, row?.farbe].filter(Boolean).join(' · ')
  };
  const differs = article && candidates.length === 1 && current.model && current.model !== candidates[0].model;
  return {
    kind: article ? 'article' : 'source', current,
    title: article ? candidates.length === 1 ? 'Artikelbezeichnung klären' : 'Passenden Artikel auswählen' : 'Passende Unterlage auswählen',
    summary: group.state !== 'pending' ? 'Deine Antwort ist gespeichert. Die Dateiprüfung und Einzel-Freigabe bleiben ein eigener Schritt.'
      : differs ? 'Die gespeicherte Typbezeichnung weicht vom Hersteller ab. Bitte bestätige die passende Zuordnung.'
      : article ? 'Welche Herstellerangabe passt zu dieser Position? Vergleiche die belegten Möglichkeiten.'
      : 'Vergleiche die Quellen und wähle die passende Unterlage für diesen Artikel.',
    statusLabel: group.state === 'pending' ? 'Deine Entscheidung fehlt' : group.state === 'selected' ? 'Zuordnung bestätigt'
      : group.state === 'unknown' ? 'Antwort: unbekannt' : group.state === 'none' ? 'Kein Vorschlag passt'
      : group.state === 'stale' ? 'Angaben haben sich geändert' : 'Auswahl ersetzt',
    actionLabel: article ? 'Zuordnung bestätigen' : 'Unterlage auswählen'
  };
}

function documentDecisionView(review) {
  const external = review.productVerification?.sourceAssurance === 'external_manufacturer_copy';
  const browser = external || review.productVerification?.sourceAssurance === 'client_browser_observation';
  const pending = review.state === 'pending';
  const technical = review.productVerification && review.productVerification.state !== 'matched';
  return {
    kind: browser ? 'source' : 'file',
    statusLabel: !pending ? 'Entscheidung gespeichert' : technical ? 'Technische Prüfung offen' : browser ? 'Quelle selbst prüfen' : 'Datei einzeln prüfen',
    summary: !pending ? 'Die vorhandene Dateientscheidung bleibt erhalten.'
      : technical ? 'Die technische Artikel- oder Quellenprüfung ist noch nicht bestätigt. Eine Sichtung ersetzt diese Prüfung nicht.'
      : browser ? 'Der Artikel passt zum PDF. Herkunft nicht unabhängig bestätigt; sie muss von dir geprüft werden.'
      : 'Prüfe die PDF und ihre Zuordnung, bevor du diese Datei freigibst.',
    checks: external ? ['Externe Downloadquelle und Herstellerfassung prüfen', 'PDF und Artikelzuordnung prüfen'] : browser ? ['Herstellerseite und PDF-Link vergleichen', 'PDF und Artikelzuordnung prüfen'] : ['PDF und Artikelzuordnung prüfen'],
    browser, external, technical, pending
  };
}

module.exports = { candidateDecisionView, documentDecisionView };
