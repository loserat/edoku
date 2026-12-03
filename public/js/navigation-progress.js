document.addEventListener('DOMContentLoaded', () => {
  const bar = document.querySelector('[data-nav-progress]');
  if (!bar) return;
  const fill = bar.querySelector('.nav-project-progress-fill');
  let loading = false, refreshQueued = false;
  async function refresh() {
    if (loading) { refreshQueued = true; return; }
    loading = true;
    try {
      const response = await fetch('/dashboard?view=progress', {
        credentials: 'same-origin', redirect: 'error', cache: 'no-store',
        headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) throw new Error('Fortschritt nicht verfügbar');
      const value = await response.json();
      if (value.projectId !== bar.dataset.projectId) throw new Error('Projektstand nicht verfügbar');
      if (value.percent === null) {
        bar.hidden = true;
        bar.removeAttribute('aria-valuenow');
        fill.style.width = '0%';
        bar.closest('a').title = 'Übersicht · Dokumentationsumfang noch offen';
        return;
      }
      if (!Number.isFinite(value.percent) || value.percent < 0 || value.percent > 100) throw new Error('Projektstand nicht verfügbar');
      bar.closest('a').title = 'Übersicht';
      fill.style.width = value.percent + '%';
      bar.setAttribute('aria-valuenow', String(value.percent));
      bar.hidden = false;
    } catch {
      bar.hidden = true;
    } finally {
      loading = false;
      if (refreshQueued) { refreshQueued = false; refresh(); }
    }
  }
  // Dashboard HTML already contains the current value; other pages fetch once.
  if (!bar.hasAttribute('aria-valuenow')) refresh();
  document.addEventListener('edoku-review-saved', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('message', event => {
    if (event.origin === location.origin && event.data?.type === 'edoku-review-saved' && event.data.projectId === bar.dataset.projectId) refresh();
  });
});
