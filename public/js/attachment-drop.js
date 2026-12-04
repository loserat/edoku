(function () {
  const maximumBytes = 15 * 1024 * 1024;
  function selectionError(files, accept) {
    if (!files.length) return 'Bitte Dateien auswählen. Ordner können nicht importiert werden.';
    if (files.some(file => !file.size)) return 'Leere Dateien können nicht importiert werden.';
    if (files.reduce((sum, file) => sum + file.size, 0) >= maximumBytes) return 'Die Dateien müssen zusammen unter 15 MB bleiben. Bitte die Auswahl verkleinern.';
    const allowed = accept.split(',').map(value => value.trim());
    if (files.some(file => !allowed.includes(file.type))) return accept === 'application/pdf'
      ? 'Für diese Kategorie bitte ausschließlich PDF-Dateien auswählen.'
      : 'Bitte PNG-, JPG- oder WEBP-Bilder' + (allowed.includes('application/pdf') ? ' oder PDF-Dateien' : '') + ' auswählen.';
    return '';
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { selectionError };
  if (typeof document === 'undefined') return;
  document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('[data-attachment-upload-form]');
    if (!form) return;
    const zone = form.querySelector('[data-attachment-drop-zone]');
    const input = form.querySelector('input[type="file"][name="anhang"]');
    if (!zone || !input) return;
    const status = form.querySelector('[data-attachment-drop-status]');
    const error = form.querySelector('[data-attachment-drop-error]');
    const summary = form.querySelector('[data-attachment-upload-selection]');
    let depth = 0;
    function showError(message) { error.textContent = message; error.hidden = !message; }
    function describe() {
      const files = [...input.files];
      const names = files.slice(0, 3).map(file => file.name).join(' · ') + (files.length > 3 ? ` · +${files.length - 3} weitere` : '');
      status.textContent = files.length ? `${files.length} Datei${files.length === 1 ? '' : 'en'} ausgewählt · ${names}` : 'Noch keine Datei ausgewählt.';
      summary.textContent = files.length ? names : 'Noch keine Datei ausgewählt.';
    }
    input.addEventListener('change', () => {
      const message = input.files.length ? selectionError([...input.files], input.accept) : '';
      if (message) input.value = '';
      showError(message); describe();
    });
    const isFiles = event => [...(event.dataTransfer?.types || [])].includes('Files');
    zone.classList.toggle('is-disabled', input.disabled);
    zone.addEventListener('dragenter', event => { if (!isFiles(event) || input.disabled) return; event.preventDefault(); depth++; zone.classList.add('is-dragging'); });
    zone.addEventListener('dragover', event => { if (!isFiles(event)) return; event.preventDefault(); event.dataTransfer.dropEffect = input.disabled ? 'none' : 'copy'; });
    zone.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) zone.classList.remove('is-dragging'); });
    zone.addEventListener('drop', event => {
      if (!isFiles(event)) return;
      event.preventDefault(); depth = 0; zone.classList.remove('is-dragging');
      if (input.disabled) return;
      const directories = [...(event.dataTransfer.items || [])].some(item => item.webkitGetAsEntry?.()?.isDirectory);
      const files = [...event.dataTransfer.files];
      const message = directories ? 'Bitte einzelne Dateien auswählen. Ordner können nicht importiert werden.' : selectionError(files, input.accept);
      if (message) { showError(message + (input.files.length ? ' Die bisherige Auswahl bleibt erhalten.' : '')); return; }
      try { input.files = event.dataTransfer.files; input.dispatchEvent(new Event('change', { bubbles: true })); }
      catch { showError('Der Browser unterstützt das Ablegen hier nicht. Bitte „Dateien auswählen“ verwenden.'); }
    });
    // Keep an accidental file drop outside the target from navigating away.
    document.addEventListener('dragover', event => { if (isFiles(event) && !zone.contains(event.target)) { event.preventDefault(); event.dataTransfer.dropEffect = 'none'; } });
    document.addEventListener('drop', event => { if (isFiles(event) && !zone.contains(event.target)) event.preventDefault(); });
    describe();
  });
})();
