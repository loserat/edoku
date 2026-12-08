// Gemeinsame Druckrollen; maßgebundene Register und Etiketten behalten ihre Geometrie.
const PDF_THEME = Object.freeze({
  fonts: Object.freeze({ regular: 'Helvetica', bold: 'Helvetica-Bold' }),
  colors: Object.freeze({ text: '#172334', muted: '#64748b', accent: '#334e68', line: '#d5dde7', surface: '#f4f7fa' }),
  sizes: Object.freeze({ title: 18, section: 11, body: 10, caption: 9, label: 8, table: 8.5, tableHeader: 8, footer: 7.5, cover: 26, chapter: 42 }),
  spacing: Object.freeze({ line: 2, paragraph: 6, section: 10, title: 10, cell: 5 }),
  margins: Object.freeze({ portrait: 48, landscape: 36, footer: 78 })
});

function applyTextRole(doc, role = 'body', overrides = {}) {
  const bold = overrides.bold ?? ['title', 'section', 'tableHeader', 'cover', 'chapter'].includes(role);
  return doc.font(bold ? PDF_THEME.fonts.bold : PDF_THEME.fonts.regular)
    .fontSize(overrides.size || PDF_THEME.sizes[role] || PDF_THEME.sizes.body)
    .fillColor(overrides.color || (['label', 'caption', 'footer'].includes(role) ? PDF_THEME.colors.muted : PDF_THEME.colors.text));
}

module.exports = { PDF_THEME, applyTextRole };
