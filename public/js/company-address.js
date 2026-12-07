(() => {
  'use strict';
  const form = document.querySelector('[data-company-form]');
  if (!form) return;
  const fieldset = form.querySelector('fieldset');
  const canEdit = !fieldset.disabled;
  const status = form.querySelector('[data-company-save-status]');
  const error = form.querySelector('[data-company-error]');
  const reload = form.querySelector('[data-company-reload]');
  const radios = [...form.querySelectorAll('[name="adressModus"]')];
  const free = form.elements.namedItem('anschrift');
  const company = form.elements.namedItem('firma');
  const mode = () => radios.find(input => input.checked)?.value;
  const text = key => form.elements.namedItem('adresse[' + key + ']').value.trim();
  const formatted = () => [text('zusatz'), [text('strasse'), text('hausnummer')].filter(Boolean).join(' '), [text('postleitzahl'), text('ort')].filter(Boolean).join(' '), text('land')].filter(Boolean).join('\n');
  const editable = [...form.querySelectorAll('input:not([type="hidden"]),textarea')];
  const snapshot = () => JSON.stringify(editable.map(input => input.type === 'radio' ? input.checked : input.value));
  let saved = snapshot(), savedMode = mode(), busy = false, original = free.value;
  const dirty = () => snapshot() !== saved;

  function render() {
    const structured = mode() === 'strukturiert';
    form.querySelector('[data-company-structured]').hidden = !structured;
    form.querySelector('[data-company-free]').hidden = structured;
    const previous = form.querySelector('[data-company-original]');
    if (previous) previous.hidden = !structured || savedMode !== 'frei' || !original;
    form.querySelector('[data-company-preview-name]').textContent = company.value.trim() || 'Firmenname';
    form.querySelector('[data-company-preview-address]').textContent = (structured ? formatted() : free.value) || 'Noch keine Anschrift eingegeben';
    // Hidden fields stay enabled: a complete draft is retained when changing modes.
    if (!busy && status) status.textContent = dirty() ? 'Ungespeicherte Änderungen' : 'Änderungen werden mit „Firmendaten speichern“ übernommen.';
  }
  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('reset', event => {
    if (busy) { event.preventDefault(); return; }
    setTimeout(() => { error.hidden = true; reload.hidden = true; render(); }, 0);
  });
  window.addEventListener('beforeunload', event => {
    if (canEdit && dirty()) { event.preventDefault(); event.returnValue = ''; }
  });
  reload?.addEventListener('click', event => {
    event.preventDefault();
    if (busy || (dirty() && !window.confirm('Ungespeicherte Eingaben verwerfen und den aktuellen Firmenstand laden?'))) return;
    saved = snapshot();
    window.location.reload();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!canEdit || busy || !form.reportValidity()) return;
    error.hidden = true;
    reload.hidden = true;
    const data = new URLSearchParams(new FormData(form));
    busy = true;
    status.textContent = 'Wird gespeichert …';
    const buttons = [...form.querySelectorAll('button')];
    fieldset.disabled = true;
    buttons.forEach(button => { button.disabled = true; });
    form.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(form.action, { method:'POST', credentials:'same-origin', headers:{ Accept:'application/json' }, body:data, signal:AbortSignal.timeout(30000) });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        reload.hidden = ![409,428].includes(response.status);
        throw new Error(typeof result.error === 'string' ? result.error : 'Die Firmendaten konnten nicht gespeichert werden.');
      }
      form.elements.namedItem('_companyRevision').value = result.companyRevision;
      original = result.anschrift;
      free.value = original;
      savedMode = mode();
      const previous = form.querySelector('[data-company-original]');
      if (previous) {
        previous.querySelector('p').textContent = original;
        previous.querySelector('small').textContent = 'So ist die Anschrift aktuell gespeichert.';
        previous.hidden = true;
      }
      editable.forEach(input => {
        if (input.type === 'radio') input.defaultChecked = input.checked;
        else input.defaultValue = input.value;
      });
      saved = snapshot();
      status.textContent = result.message || 'Firmendaten gespeichert.';
    } catch (failure) {
      error.textContent = failure.name === 'TimeoutError' || failure instanceof TypeError || failure instanceof SyntaxError
        ? 'Keine sichere Speicherbestätigung. Deine Eingaben bleiben erhalten. Bitte Verbindung und gespeicherten Stand prüfen.'
        : failure.message;
      error.hidden = false;
      status.textContent = 'Nicht bestätigt · Eingaben bleiben erhalten';
    } finally {
      busy = false;
      fieldset.disabled = false;
      buttons.forEach(button => { button.disabled = false; });
      form.removeAttribute('aria-busy');
      // Do not replace the explicit success/error message with a generic state.
      form.querySelector('[data-company-preview-address]').textContent = (mode() === 'strukturiert' ? formatted() : free.value) || 'Noch keine Anschrift eingegeben';
    }
  });
  render();
})();
