document.addEventListener('DOMContentLoaded', () => {
  const dialog = document.querySelector('[data-project-lifecycle-dialog]');
  if (!dialog) return;
  const confirm = dialog.querySelector('[data-lifecycle-confirm]');
  const cancel = dialog.querySelector('[data-lifecycle-cancel]');
  const error = dialog.querySelector('[data-lifecycle-error]');
  const reload = dialog.querySelector('[data-lifecycle-reload]');
  let form = null, trigger = null, busy = false;
  document.addEventListener('submit', event => {
    if (!event.target.matches('[data-project-lifecycle]')) return;
    const archive = event.target.dataset.projectOperation === 'archive';
    const title = archive ? 'Projekt archivieren?' : 'Projekt wieder aktivieren?';
    const name = event.target.dataset.projectTitle;
    if (typeof dialog.showModal !== 'function') {
      if (!window.confirm(title + '\n' + name + '\nDaten, Dateien und Freigaben bleiben erhalten.')) event.preventDefault();
      return;
    }
    event.preventDefault();
    if (busy) return;
    form = event.target; trigger = event.submitter || document.activeElement;
    dialog.querySelector('[data-lifecycle-title]').textContent = title;
    dialog.querySelector('[data-lifecycle-name]').textContent = name;
    dialog.querySelector('[data-lifecycle-description]').textContent = archive
      ? 'Das Projekt wird in der Archivliste geführt. Du kannst es später wieder aktivieren.'
      : 'Das Projekt erscheint wieder in der aktiven Projektliste. Deine aktuelle Projektauswahl bleibt bestehen.';
    confirm.textContent = archive ? 'Archivieren' : 'Wieder aktivieren';
    confirm.disabled = false; error.hidden = true; reload.hidden = true;
    dialog.showModal(); cancel.focus();
  });
  cancel.addEventListener('click', () => { if (!busy) dialog.close(); });
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => { form = null; trigger?.focus({preventScroll:true}); });
  confirm.addEventListener('click', async () => {
    if (!form || busy) return;
    busy = true; confirm.disabled = true; cancel.disabled = true;
    dialog.setAttribute('aria-busy','true');
    try {
      const response = await fetch(form.action, { method:'POST', credentials:'same-origin', redirect:'error',
        headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'}, body:new URLSearchParams(new FormData(form)) });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) throw Error(typeof result?.error === 'string' ? result.error : 'Speichern nicht bestätigt. Bitte die Projektliste neu laden und den Status prüfen.');
      const target = new URL(result.redirect, location.origin);
      if (target.origin !== location.origin || target.pathname !== '/projekte') throw Error('Bitte die Projektliste neu laden und den Status prüfen.');
      location.assign(target.href);
    } catch (problem) {
      error.textContent = problem.message; error.hidden = false; reload.hidden = false;
      // Reload the authoritative project state before another attempt.
      confirm.disabled = true; cancel.disabled = false;
      busy = false; dialog.removeAttribute('aria-busy');
    }
  });
});
