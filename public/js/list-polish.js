document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-list-polish]').forEach(scope => {
    const search = scope.querySelector('[data-list-search]');
    const rows = scope.querySelector('[data-list-rows]');
    const count = scope.querySelector('[data-list-count]');
    const empty = scope.querySelector('[data-list-empty]');
    if (!search || !rows || !count || !empty) return;
    // Read-only accounts may use view search even when the surrounding edit form is disabled.
    search.disabled = false;
    const unit = scope.dataset.listUnit || 'Einträge';
    const singular = { Listen: 'Liste', Positionen: 'Position', Dateien: 'Datei' }[unit] || 'Eintrag';
    const normalize = value => String(value).toLocaleLowerCase('de-DE');
    let knownRows = new Set([...rows.children]);
    const searchText = new WeakMap();
    function textFor(row) {
      if (row.hasAttribute('data-list-search-text')) return row.dataset.listSearchText;
      if (searchText.has(row)) return searchText.get(row);
      const fields = [...row.querySelectorAll('input:not([type="hidden"]), select, textarea')].map(field =>
        field.tagName === 'SELECT' ? field.selectedOptions[0]?.textContent || '' : field.value);
      const text = row.cloneNode(true);
      text.querySelectorAll('input, select, textarea, button, script').forEach(field => field.remove());
      const value = text.textContent + ' ' + fields.join(' ');
      searchText.set(row, value);
      return value;
    }
    function filter() {
      const query = normalize(search.value.trim());
      const items = [...rows.children].filter(row => row.matches('tr, .attachment-file-row'));
      let visible = 0;
      items.forEach(row => {
        row.hidden = query !== '' && !normalize(textFor(row)).includes(query);
        if (!row.hidden) visible++;
      });
      count.textContent = query ? visible + ' von ' + items.length + ' ' + unit : items.length + ' ' + (items.length === 1 ? singular : unit);
      empty.hidden = visible !== 0;
      empty.textContent = items.length ? 'Keine passenden Einträge. Suche ändern oder leeren.' : empty.dataset.listEmptyText;
    }
    for (const type of ['input', 'change']) rows.addEventListener(type, event => {
      const row = event.target.closest('tr, .attachment-file-row');
      if (row) searchText.delete(row);
    });
    search.addEventListener('input', event => { event.stopPropagation(); filter(); });
    // Search belongs to the view and must neither autosave nor submit editable device fields.
    search.addEventListener('change', event => { event.stopPropagation(); filter(); });
    search.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
    new MutationObserver(() => {
      const current = [...rows.children];
      if (current.some(row => !knownRows.has(row))) search.value = '';
      knownRows = new Set(current);
      filter();
    }).observe(rows, { childList: true });
    filter();
  });
});
