(() => {
  const editor = document.querySelector('[data-paged-device-editor]');
  if (!editor) return;
  let busy = false;
  const dirty = new Set();
  editor.addEventListener('input', event => {
    const form = event.target.form;
    if (!form?.matches('[data-device-row-form]')) return;
    dirty.add(form); form.closest('tr').dataset.dirty = '';
    const status = form.querySelector('[data-row-status]');
    if (!status.hasAttribute('data-error')) status.textContent = 'Ungespeichert';
  });
  window.addEventListener('beforeunload', event => {
    if (busy || dirty.size) { event.preventDefault(); event.returnValue = ''; }
  });
  editor.addEventListener('submit', async event => {
    const form = event.target;
    if (!form.matches('[data-device-row-form]')) {
      if (busy) event.preventDefault();
      else if (dirty.size) { if (!window.confirm('Ungespeicherte Eingaben verwerfen?')) event.preventDefault(); else dirty.clear(); }
      return;
    }
    event.preventDefault();
    if (busy) return;
    busy = true;
    const status = form.querySelector('[data-row-status]'), row = form.closest('tr');
    const fields = [...row.querySelectorAll('input,button')];
    const body = new URLSearchParams(new FormData(form));
    fields.forEach(field => field.disabled = true);
    status.textContent = 'Wird gespeichert …'; status.removeAttribute('data-error');
    try {
      const response = await fetch(form.action, { method:'POST', headers:{ Accept:'application/json', 'Content-Type':'application/x-www-form-urlencoded' }, body });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok || !result.rowToken || !result.projectDataRevision) throw Error(result?.message || result?.error?.message || (typeof result?.error === 'string' ? result.error : '') || 'Speichern nicht bestätigt. Eingaben bleiben erhalten; bitte die Verbindung und den Projektstand prüfen.');
      form.elements.rowToken.value = result.rowToken;
      // Alle anderen sichtbaren Formulare behalten ihre Inhalte, erhalten aber den
      // neuen gemeinsamen Projektstand. Die einzelnen Zeilenbelege bleiben gültig.
      editor.querySelectorAll('[name="_projectRevision"]').forEach(input => input.value = result.projectDataRevision);
      dirty.delete(form); delete row.dataset.dirty; status.textContent = 'Gespeichert';
    } catch (error) {
      status.textContent = error.message; status.dataset.error = ''; dirty.add(form);
    } finally { fields.forEach(field => field.disabled = false); busy = false; }
  });
  editor.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    if (busy) event.preventDefault();
    else if (dirty.size) { if (!window.confirm('Ungespeicherte Eingaben verwerfen?')) event.preventDefault(); else dirty.clear(); }
  });
})();
