document.addEventListener('DOMContentLoaded', () => {
  const host = document.querySelector('[data-audit-log]');
  if (!host) return;
  const form=host.querySelector('[data-log-filter-form]'),dialog=host.querySelector('[data-log-dialog]');
  let trigger;
  host.querySelectorAll('[data-log-filter]').forEach(button=>button.addEventListener('click',()=>{
    form.elements.outcome.value=button.dataset.logFilter;
    form.requestSubmit();
  }));
  host.addEventListener('click', event => {
    const button = event.target.closest('[data-log-detail]');
    if (!button) return;
    for (const field of dialog.querySelectorAll('[data-log-value]')) field.textContent = button.dataset['log' + field.dataset.logValue[0].toUpperCase() + field.dataset.logValue.slice(1)] || '–';
    const related=dialog.querySelector('[data-log-related]'),request=button.dataset.logRequest;
    related.hidden=!request || request==='–';
    if(related.hidden) related.removeAttribute('href');else related.href='/einstellungen/log?q='+encodeURIComponent(request);
    trigger=button;dialog.showModal();document.body.classList.add('audit-log-modal-open');
  });
  dialog.querySelector('[data-log-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => { document.body.classList.remove('audit-log-modal-open');if (trigger?.isConnected) trigger.focus({preventScroll:true}); });
});
