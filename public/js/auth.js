(() => {
  'use strict';
  for (const field of document.querySelectorAll('[data-auth-password]')) {
    const input = field.querySelector('input');
    const toggle = field.querySelector('[data-password-toggle]');
    if (!input || !toggle) continue;
    function conceal() {
      input.type = 'password';
      toggle.textContent = 'Anzeigen';
      toggle.setAttribute('aria-label', 'Passwort anzeigen');
      toggle.setAttribute('aria-pressed', 'false');
    }
    field.dataset.toggleReady = 'true';
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      if (input.type === 'text') conceal();
      else {
        input.type = 'text';
        toggle.textContent = 'Verbergen';
        toggle.setAttribute('aria-label', 'Passwort verbergen');
        toggle.setAttribute('aria-pressed', 'true');
      }
    });
    input.form?.addEventListener('submit', conceal);
    window.addEventListener('pagehide', conceal);
    document.addEventListener('visibilitychange', () => { if (document.hidden) conceal(); });
  }
})();
