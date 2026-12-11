(() => {
  'use strict';
  const editor = document.querySelector('[data-bk-editor]'); if (!editor) return;
  const form = editor.querySelector('[data-bk-form]'), assets = editor.querySelector('[data-bk-assets]');
  const status = editor.querySelector('[data-bk-status]'), viewer = document.querySelector('meta[name="edoku-user-role"]')?.content === 'viewer';
  let dirty = false, busy = false, selected = 0;
  const uuid = () => 'bk_' + crypto.randomUUID().replaceAll('-', '');
  const cards = () => [...assets.querySelectorAll('[data-bk-asset]')];
  const values = container => Object.fromEntries([...container.querySelectorAll('[data-key]')].map(input => [input.dataset.key, input.type === 'checkbox' ? input.checked : input.value]));
  function collect() {
    return { version: 1, gemeinsam: values(form.querySelector('[data-bk-common]')), anlagen: cards().map(card => ({ id: card.querySelector('[data-asset-id]').value, ...values(card.querySelector('[data-bk-asset-fields]')), aufgaben: [...card.querySelectorAll('[data-bk-task]')].map(task => ({ id: task.querySelector('[data-task-id]').value, ...values(task) })) })) };
  }
  function message(text, error = false) { status.textContent = text; status.classList.toggle('is-error', error); status.setAttribute('role', error ? 'alert' : 'status'); }
  function navigation() {
    const list = cards(), nav = editor.querySelector('[data-bk-nav]'); nav.replaceChildren();
    selected = Math.min(selected, Math.max(0, list.length - 1));
    list.forEach((card, index) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary';
      button.textContent = [card.querySelector('[data-key="nummer"]').value || `Anlage ${index + 1}`, card.querySelector('[data-key="name"]').value].filter(Boolean).join(' · ');
      button.setAttribute('aria-pressed', String(index === selected));
      button.addEventListener('click', () => { selected = index; navigation(); }); nav.append(button); card.hidden = index !== selected;
    });
    editor.querySelector('[data-bk-empty]').hidden = list.length > 0;
  }
  function changed() { dirty = true; message('Noch nicht gespeichert. Vorschau und PDF-Vorschlag speichern deine Eingaben zuerst.'); }
  function clone(template) { return editor.querySelector(template).content.firstElementChild.cloneNode(true); }
  const revision = () => document.querySelector('meta[name="edoku-project-revision"]')?.content || '';
  async function post(url, data) {
    const response = await fetch(url, { method: 'POST', credentials: 'same-origin', redirect: 'error', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]')?.content || '', 'X-Project-Revision': revision() }, body: JSON.stringify(data) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw Error(result.error?.message || result.error || result.message || 'Die Änderung konnte nicht gespeichert werden. Bitte die Seite neu laden und den Stand prüfen.');
    if (result.projectDataRevision) {
      const meta = document.querySelector('meta[name="edoku-project-revision"]'); if (meta) meta.content = result.projectDataRevision;
      form.querySelectorAll('[name="_projectRevision"]').forEach(input => { input.value = result.projectDataRevision; });
    }
    return result;
  }
  async function save() {
    if (viewer) return;
    await post(form.action, { data: collect() }); dirty = false; message('Gespeichert. BK01 und BK02 verwenden diesen gemeinsamen Stand.');
  }
  async function run(work) {
    if (busy) return; busy = true;
    const controls = [...editor.querySelectorAll('input,textarea,button')].map(input => [input, input.disabled]);
    controls.forEach(([input]) => { input.disabled = true; }); editor.setAttribute('aria-busy', 'true');
    try { await work(); } catch (error) { message(error.message, true); }
    finally { controls.forEach(([input, disabled]) => { input.disabled = disabled; }); busy = false; editor.setAttribute('aria-busy', 'false'); }
  }
  form.addEventListener('submit', event => { event.preventDefault(); if (!viewer) run(save); });
  form.addEventListener('input', event => { if (!viewer) { changed(); if (['name','nummer'].includes(event.target.dataset.key)) navigation(); } });
  editor.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || busy) return;
    if (button.hasAttribute('data-bk-save')) return run(save);
    if (button.hasAttribute('data-bk-configure') && !viewer) return run(async () => { if (dirty) await save(); await post('/projekt/betriebskarteien/einrichten', {}); location.reload(); });
    if (button.dataset.bkPreview) return run(async () => {
      if (dirty) await save();
      const url = '/projekt/betriebskarteien/vorschau?' + new URLSearchParams({ art: button.dataset.bkPreview, v: revision() });
      // Check response first: an empty or invalid form must show a readable message, not a blank iframe.
      const response = await fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/pdf' }, redirect: 'error' });
      if (!response.ok || !response.headers.get('content-type')?.includes('application/pdf')) throw Error('Vorschau nicht möglich. Bitte Anlagen-Nr. und Bezeichnung sowie die Kapitelzuordnung prüfen.');
      const oldPdf = editor.querySelector('[data-bk-pdf]'), pdf = oldPdf.cloneNode(true);
      oldPdf.replaceWith(pdf); delete pdf.dataset.pdfRendered; delete pdf.dataset.pdfError;
      pdf.querySelector('[data-pdf-fit]').disabled = false; pdf.querySelector('[data-pdf-width]').disabled = false;
      pdf.querySelector('[data-pdf-page]').textContent = 'PDF wird geladen …';
      pdf.querySelector('[data-pdf-previous]').disabled = true; pdf.querySelector('[data-pdf-next]').disabled = true;
      await response.arrayBuffer();
      pdf.dataset.pdfPreview = ''; pdf.dataset.pdfUrl = url;
      editor.querySelector('[data-bk-open-pdf]').href = url; editor.querySelector('[data-bk-preview-title]').textContent = button.dataset.bkPreview.toUpperCase() + ' · gespeicherter Stand'; editor.querySelector('[data-bk-preview-pane]').hidden = false;
      document.dispatchEvent(new CustomEvent('edoku-review-replaced'));
      message('PDF-Vorschau des gespeicherten Stands. Es wurde keine Datei freigegeben.');
    });
    if (button.dataset.bkPropose && !viewer) return run(async () => { if (dirty) await save(); const result = await post('/projekt/betriebskarteien/vorschlagen', { art: button.dataset.bkPropose }); message(result.message); });
    if (button.hasAttribute('data-bk-close-preview')) { editor.querySelector('[data-bk-preview-pane]').hidden = true; return; }
    if (viewer) return;
    if (button.hasAttribute('data-bk-add')) {
      if (cards().length >= 50) return message('Bis zu 50 Anlagen sind möglich.', true);
      const card = clone('[data-bk-asset-template]'); card.querySelector('[data-asset-id]').value = uuid(); assets.append(card); selected = cards().length - 1; navigation(); changed(); card.querySelector('[data-key="nummer"]').focus();
    }
    if (button.hasAttribute('data-bk-add-task')) {
      const card = button.closest('[data-bk-asset]'); if (card.querySelectorAll('[data-bk-task]').length >= 30) return message('Bis zu 30 Aufgaben je Anlage sind möglich.', true);
      const task = clone('[data-bk-task-template]'); task.querySelector('[data-task-id]').value = uuid(); card.querySelector('[data-bk-tasks]').append(task); changed();
    }
    if (button.hasAttribute('data-bk-remove-asset') && confirm('Anlage aus der gemeinsamen Eingabe entfernen? Vorhandene PDFs und Freigaben bleiben erhalten.')) { button.closest('[data-bk-asset]').remove(); navigation(); changed(); }
    if (button.hasAttribute('data-bk-remove-task') && confirm('Aufgabe aus der Eingabe entfernen? Vorhandene PDFs bleiben erhalten.')) { button.closest('[data-bk-task]').remove(); changed(); }
  });
  if (viewer) { form.querySelectorAll('input,textarea,button').forEach(input => { input.disabled = true; }); editor.querySelectorAll('[data-bk-save],[data-bk-propose],[data-bk-configure]').forEach(button => { button.disabled = true; }); message('Lesemodus · Gespeicherte Betriebskarteien ansehen und als Vorschau öffnen.'); }
  navigation();
  window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
})();
