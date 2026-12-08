(() => {
  const editor = document.querySelector('[data-paged-device-editor]');
  if (!editor) return;
  let busy = false;
  const dirty = new Set(), openers = new WeakMap();
  const listSearch = editor.querySelector('[data-device-list-search]');
  let allLists = Boolean(editor.querySelector('[data-device-list-filter="all"][aria-current]'));
  function filterLists() {
    const query = (listSearch?.value || '').trim().toLocaleLowerCase('de');
    let shown = 0, inactive = 0;
    editor.querySelectorAll('[data-device-list]').forEach(link => {
      const active = link.dataset.active === 'true';
      link.hidden = (!allLists && !active) || !(link.textContent + ' ' + link.title).toLocaleLowerCase('de').includes(query);
      if (!link.hidden) { shown++; if (!active) inactive++; }
    });
    const heading = editor.querySelector('[data-inactive-heading]');
    if (heading) heading.hidden = !inactive;
    const empty = editor.querySelector('[data-device-list-empty]');
    if (empty) empty.hidden = Boolean(shown);
    editor.querySelectorAll('[data-device-list-filter]').forEach(link => {
      if ((link.dataset.deviceListFilter === 'all') === allLists) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    editor.querySelectorAll('[data-device-list]').forEach(link => {
      const url = new URL(link.href); url.searchParams.set('listen', allLists ? 'alle' : 'aktiv'); link.href = url.href;
    });
    const mode = editor.querySelector('[data-device-list-mode]');
    if (mode) mode.value = allLists ? 'alle' : 'aktiv';
  }
  editor.querySelector('[data-list-search-label]')?.removeAttribute('hidden');
  listSearch?.addEventListener('input', filterLists);
  function openDialog(dialog, opener) {
    if (!dialog?.showModal || busy) return false;
    if (dialog.open) dialog.close();
    dialog.removeAttribute('data-dialog-fallback');
    if (opener) openers.set(dialog, opener);
    dialog.showModal();
    const field = dialog.querySelector('[name="fields[hersteller]"]:not(:disabled)') || dialog.querySelector('[data-device-close]');
    field?.focus();
    return true;
  }
  function closeDialog(dialog) {
    if (busy) return;
    const form = dialog.querySelector('form'), row = dialog.closest('[data-device-row]');
    if (dirty.has(form)) {
      if (!window.confirm('Ungespeicherte Eingaben verwerfen?')) return;
      form.reset(); dirty.delete(form); delete row.dataset.dirty;
      const status = form.querySelector('[data-row-status]');
      status.removeAttribute('data-error'); status.textContent = 'Erst Speichern übernimmt deine Änderungen.';
    }
    dialog.close(); openers.get(dialog)?.focus();
  }
  editor.querySelectorAll('.device-position-dialog').forEach(dialog => {
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(dialog); });
    if (dialog.hasAttribute('data-dialog-fallback')) openDialog(dialog, editor.querySelector('[data-device-open="' + dialog.id + '"]'));
  });
  editor.addEventListener('input', event => {
    const form = event.target.form;
    if (!form?.matches('[data-device-row-form]')) return;
    dirty.add(form); form.closest('[data-device-row]').dataset.dirty = '';
    const status = form.querySelector('[data-row-status]');
    status.removeAttribute('data-error'); status.textContent = 'Ungespeichert';
  });
  window.addEventListener('beforeunload', event => {
    if (busy || dirty.size) { event.preventDefault(); event.returnValue = ''; }
  });
  function updateSummary(row, form) {
    const value = name => form.elements.namedItem('fields[' + name + ']')?.value || '';
    row.querySelector('[data-device-maker]').textContent = value('hersteller') || 'Hersteller offen';
    row.querySelector('[data-device-model]').textContent = value('typ') || 'Typ offen';
    row.querySelector('[data-device-description]').textContent = value('beschreibung') || 'Keine Beschreibung';
    const variants = row.querySelector('[data-device-variants]'); variants.replaceChildren();
    form.querySelectorAll('[name^="fields["]').forEach(input => {
      const name = input.name.slice(7, -1);
      if (['hersteller', 'typ', 'system', 'beschreibung', 'bemerkung', 'kennungsQuelle', 'gtinArt'].includes(name) || !input.value) return;
      const label = input.labels?.[0]?.querySelector('span')?.textContent.trim() || name;
      const span = document.createElement('span'); span.textContent = label + ': ' + input.value; variants.append(span);
    });
    row.querySelector('[data-device-row-feedback]').textContent = 'Gespeichert';
  }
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
    const status = form.querySelector('[data-row-status]'), row = form.closest('[data-device-row]');
    const fields = [...form.querySelectorAll('input,textarea,select,button')].map(field => [field, field.disabled]);
    const body = new URLSearchParams(new FormData(form));
    fields.forEach(([field]) => field.disabled = true);
    status.textContent = 'Wird gespeichert …'; status.removeAttribute('data-error');
    try {
      const response = await fetch(form.action, { method:'POST', headers:{ Accept:'application/json', 'Content-Type':'application/x-www-form-urlencoded' }, body });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok || !result.rowToken || !result.projectDataRevision) throw Error(result?.message || result?.error?.message || (typeof result?.error === 'string' ? result.error : '') || 'Speichern nicht bestätigt. Deine Eingaben bleiben erhalten.');
      form.elements.rowToken.value = result.rowToken;
      editor.querySelectorAll('[name="_projectRevision"]').forEach(input => input.value = result.projectDataRevision);
      form.querySelectorAll('[name^="fields["]').forEach(field => field.defaultValue = field.value);
      updateSummary(row, form);
      dirty.delete(form); delete row.dataset.dirty; status.textContent = 'Gespeichert';
      const dialog = form.closest('dialog'); dialog?.close(); openers.get(dialog)?.focus();
    } catch (error) {
      status.textContent = error.message; status.dataset.error = ''; dirty.add(form);
    } finally { fields.forEach(([field, wasDisabled]) => field.disabled = wasDisabled); busy = false; }
  });
  editor.addEventListener('click', event => {
    const close = event.target.closest('[data-device-close]');
    if (close) { event.preventDefault(); closeDialog(close.closest('dialog')); return; }
    const open = event.target.closest('[data-device-open]');
    if (open && openDialog(document.getElementById(open.dataset.deviceOpen), open)) { event.preventDefault(); return; }
    const filter = event.target.closest('[data-device-list-filter]');
    if (filter) { event.preventDefault(); allLists = filter.dataset.deviceListFilter === 'all'; filterLists(); return; }
    const link = event.target.closest('a[href]');
    if (!link) return;
    if (busy) event.preventDefault();
    else if (dirty.size) { if (!window.confirm('Ungespeicherte Eingaben verwerfen?')) event.preventDefault(); else dirty.clear(); }
  });
})();
