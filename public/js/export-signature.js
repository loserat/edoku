document.addEventListener('DOMContentLoaded', () => {
  const choices = [...document.querySelectorAll('[data-include-signature]')];
  if (!choices.length) return;
  let selected = false;
  for (const choice of choices) choice.addEventListener('change', () => {
    selected = choice.checked && !choice.disabled;
    choices.forEach(item => { item.checked = selected && !item.disabled; });
  });
  document.querySelectorAll('[data-signature-choice]').forEach(item => { item.hidden = false; });
  document.querySelectorAll('[data-signature-generation]').forEach(form => form.addEventListener('submit', () => {
    form.elements.includeSignature.value = selected ? 'on' : '';
  }));
});
