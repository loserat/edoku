document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('[data-theme-editor]');
  if (!form) return;
  const presets = JSON.parse(document.querySelector('#theme-presets-json')?.textContent || '{}');
  const preview = form.querySelector('[data-theme-preview]');
  const canEdit = document.querySelector('meta[name=edoku-user-role]')?.content === 'systemadmin';
  const fields = [...form.querySelectorAll('[data-theme-var],[data-theme-field]')];
  const field = name => fields.find(input => input.name === name);
  const status = form.querySelector('[data-theme-draft-status]');
  const discard = form.querySelector('[data-theme-discard]');
  const mode = () => form.querySelector('[name=mode]:checked')?.value || 'light';
  const snapshot = () => Object.fromEntries([...fields.map(input => [input.name, input.value]), ['mode', mode()]]);
  const initial = snapshot();
  let previewMode = initial.mode;
  function selectTab(key, focus = false) {
    form.querySelectorAll('[data-theme-tab]').forEach(button => {
      const active = button.dataset.themeTab === key;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      if (active && focus) button.focus();
    });
    form.querySelectorAll('[data-theme-pane]').forEach(pane => { pane.hidden = pane.dataset.themePane !== key; });
  }
  const tabs = [...form.querySelectorAll('[data-theme-tab]')];
  tabs.forEach((button, index) => {
    button.disabled = false;
    button.addEventListener('click', () => selectTab(button.dataset.themeTab));
    button.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault(); selectTab(tabs[next].dataset.themeTab, true);
    });
  });
  function presetValues(key) {
    const preset = presets[key];
    if (!preset) return {};
    return { preset: key, name: preset.name, mode: preset.mode, ...preset.colors, ...preset.shape,
      shadowStrength: preset.shadow?.strength, shadowSoftness: preset.shadow?.softness,
      globalSpacing: preset.spacing?.global, pageSpacing: preset.spacing?.page, cardSpacing: preset.spacing?.card,
      formSpacing: preset.spacing?.form, tableRowHeight: preset.spacing?.tableRowHeight,
      fontSizeBase: preset.typography?.base, fontSizeHeading: preset.typography?.heading,
      fontSizeLabel: preset.typography?.label, fontSizeButton: preset.typography?.button, lineHeightBase: preset.typography?.lineHeight };
  }
  function refresh() {
    fields.filter(input => input.dataset.themeVar).forEach(input => {
      if (input.validity.valid) preview.style.setProperty(input.dataset.themeVar, input.value + (input.dataset.themeUnit || ''));
    });
    const val = name => field(name)?.value;
    const dark = previewMode === 'dark';
    const aliases = { '--sample-bg': val(dark ? 'bgDark' : 'bgLight'), '--sample-surface': val(dark ? 'surfaceDark' : 'surface'),
      '--sample-muted-surface': val(dark ? 'surfaceMutedDark' : 'surfaceMuted'), '--sample-text': val(dark ? 'textDark' : 'text'),
      '--sample-muted': val(dark ? 'textMutedDark' : 'textMuted'), '--sample-line': val(dark ? 'borderDark' : 'border'),
      '--sample-on-primary': themeContrastInk(val('buttonPrimary')), '--sample-on-secondary': themeContrastInk(val('buttonSecondary')) };
    Object.entries(aliases).forEach(([key, value]) => preview.style.setProperty(key, value));
    form.querySelectorAll('[data-theme-preview-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themePreviewMode === previewMode)));
    form.querySelectorAll('[data-theme-hex]').forEach(input => {
      if (document.activeElement !== input) input.value = val(input.dataset.themeHex);
    });
    const current = snapshot();
    const dirty = JSON.stringify(current) !== JSON.stringify(initial);
    // Invalid Hex drafts also count as unsaved and can be discarded.
    const invalidHex = [...form.querySelectorAll('[data-theme-hex]')].some(input => !input.validity.valid);
    discard.disabled = !canEdit || (!dirty && !invalidHex);
    status.textContent = dirty || invalidHex ? 'Nicht gespeichert · nur Vorschau' : 'Gespeicherter Stand';
    status.dataset.dirty = String(dirty || invalidHex);
    form.querySelectorAll('[data-theme-preset]').forEach(button => {
      const values = presetValues(button.dataset.themePreset);
      button.setAttribute('aria-pressed', String(Object.entries(current).every(([name, value]) => String(values[name]) === value)));
    });
  }
  function apply(values) {
    for (const [name, value] of Object.entries(values)) if (value !== undefined && field(name)) field(name).value = value;
    form.querySelectorAll('[name=mode]').forEach(input => { input.checked = input.value === values.mode; });
    previewMode = values.mode || initial.mode;
    form.querySelectorAll('[data-theme-hex]').forEach(input => { input.value = field(input.dataset.themeHex).value; input.removeAttribute('aria-invalid'); });
    refresh();
  }
  fields.forEach(input => input.addEventListener('input', refresh));
  form.querySelectorAll('[name=mode]').forEach(input => input.addEventListener('change', () => { previewMode = mode(); refresh(); }));
  form.querySelectorAll('[data-theme-hex]').forEach(input => input.addEventListener('input', () => {
    input.setAttribute('aria-invalid', String(!input.validity.valid));
    if (input.validity.valid) field(input.dataset.themeHex).value = input.value;
    refresh();
  }));
  form.querySelectorAll('[data-theme-preview-mode]').forEach(button => {
    button.disabled = false;
    button.addEventListener('click', () => { previewMode = button.dataset.themePreviewMode; refresh(); });
  });
  form.querySelectorAll('[data-theme-preset]').forEach(button => {
    const values = presetValues(button.dataset.themePreset), dark = values.mode === 'dark';
    const mini = button.querySelector('.theme-preset-mini');
    mini.style.setProperty('--mini-bg', values[dark ? 'bgDark' : 'bgLight']);
    mini.style.setProperty('--mini-surface', values[dark ? 'surfaceDark' : 'surface']);
    mini.style.setProperty('--mini-accent', values.accent);
    button.addEventListener('click', () => { if (canEdit) apply(values); });
  });
  discard.addEventListener('click', () => { if (canEdit) apply(initial); });
  // Open the panel containing the first invalid field before native validation focuses it.
  form.noValidate = true;
  form.addEventListener('submit', event => {
    if (!canEdit) { event.preventDefault(); return; }
    const invalid = [...form.elements].find(input => input.willValidate && !input.validity.valid);
    if (invalid) {
      event.preventDefault();
      const pane = invalid.closest('[data-theme-pane]');
      if (pane) selectTab(pane.dataset.themePane);
      invalid.reportValidity();
    }
  });
  refresh();
});
