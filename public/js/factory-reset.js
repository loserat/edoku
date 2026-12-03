(() => {
  const status = document.querySelector('[data-reset-status]');
  let attempts = 0;
  async function check() {
    try {
      const response = await fetch('/werkseinstellungen/status/' + encodeURIComponent(status.dataset.resetId), { cache: 'no-store', signal: AbortSignal.timeout(3000) });
      const result = response.ok ? await response.json() : {};
      if (result.state === 'complete') { window.location.replace('/login?success=' + encodeURIComponent('Werkseinstellungen abgeschlossen. Bitte neu anmelden.')); return; }
      if (result.state === 'failed') {
        status.textContent = 'Die Prüfung ist fehlgeschlagen. Es wurden keine Daten gelöscht. Bitte das Serverprotokoll prüfen; die bisherige Installation ist wieder erreichbar.';
        return;
      }
    } catch { /* Beim gesicherten Neustart ist die Verbindung kurz unterbrochen. */ }
    if (++attempts < 120) window.setTimeout(check, 3000);
    else status.textContent = 'Noch nicht erreichbar. Bitte den Neustart und das Serverprotokoll prüfen.';
  }
  window.setTimeout(check, 3000);
})();
