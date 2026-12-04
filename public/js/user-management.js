document.addEventListener('DOMContentLoaded', () => {
  const host = document.querySelector('[data-user-management]');
  if (!host) return;
  const search = host.querySelector('[data-users-search]');
  const rows = [...host.querySelectorAll('[data-user-row]')];
  const filters = [...host.querySelectorAll('[data-users-filter]')];
  let filter = 'all';
  function applyFilter() {
    const query = search.value.trim().toLocaleLowerCase('de-DE');
    let visible = 0;
    for (const row of rows) {
      const text = [row.querySelector('[data-user-name]').textContent, row.querySelector('[data-user-login]').textContent].join(' ').toLocaleLowerCase('de-DE');
      row.hidden = !(text.includes(query) && (filter === 'all' || row.dataset.userStatus === filter));
      if (!row.hidden) visible++;
    }
    host.querySelector('[data-users-empty]').hidden = visible > 0;
    host.querySelector('[data-users-result]').textContent = `${visible} von ${rows.length} Konten`;
  }
  search.addEventListener('input', applyFilter);
  for (const button of filters) button.addEventListener('click', () => {
    filter = button.dataset.usersFilter;
    filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    applyFilter();
  });
  const registration = host.querySelector('[data-registration-form]');
  const toggle = registration.elements.selfRegistrationEnabled;
  const save = registration.querySelector('button[type="submit"]');
  const initial = toggle.checked;
  save.disabled = true;
  toggle.addEventListener('change', () => { save.disabled = toggle.checked === initial; });
});
