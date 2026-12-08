const { PDF_THEME: theme, applyTextRole } = require('./pdfThemeService');

function contentBox(doc) {
  const left = doc.page.margins.left, right = doc.page.margins.right;
  return { left, width: doc.page.width - left - right, bottom: doc.page.height - Math.max(doc.page.margins.bottom, theme.margins.footer) };
}

function writeProjectHeader(doc, { project = {}, drawLogo, caption = '', compact = false, measureOnly = false } = {}) {
  const { left, width } = contentBox(doc), top = doc.y;
  const logoWidth = drawLogo ? 90 : 0, textWidth = width - (logoWidth ? logoWidth + 18 : 0);
  const name = String(project.projektname || 'Projekt');
  const context = [project.projektnummer, ...(!compact ? [project.liegenschaft] : [])].filter(Boolean).join(' · ');
  const details = compact ? '' : [project.auftraggeber, project.baumassnahme, [project.massnahmeNr, project.auftragsNr].filter(Boolean).join(' / ')].filter(Boolean).join(' · ');
  const lines = [[caption, 'label', 6], [name, 'body', 0], [context, 'caption', 4], [details, 'label', 4]];
  let measured = 0;
  for (const [value, role, gap] of lines) if (value) {
    applyTextRole(doc, role, { bold: role === 'body' });
    measured += doc.heightOfString(value, { width: textWidth, lineGap: role === 'body' ? 2 : 1 }) + gap;
  }
  measured = Math.max(measured, drawLogo ? 34 : 0) + 18;
  if (measureOnly) return measured;
  if (top + measured + 65 > contentBox(doc).bottom) throw new Error('Die Projektdaten im PDF-Kopf sind zu umfangreich für dieses Papierformat.');
  if (caption) { applyTextRole(doc, 'label').text(caption, left, doc.y, { width: textWidth, lineGap: 1 }); doc.y += 6; }
  applyTextRole(doc, 'body', { bold: true });
  doc.text(name, left, doc.y, { width: textWidth, lineGap: 2 });
  if (context) applyTextRole(doc, 'caption').text(context, left, doc.y + 4, { width: textWidth, lineGap: 1 });
  if (details) applyTextRole(doc, 'label').text(details, left, doc.y + 4, { width: textWidth, lineGap: 1 });
  let end = Math.max(doc.y, top + (drawLogo ? 34 : 0));
  if (drawLogo) { drawLogo({ x: left + width - logoWidth, y: top, width: logoWidth, height: 34 }); }
  doc.strokeColor(theme.colors.line).lineWidth(0.55).moveTo(left, end + 8).lineTo(left + width, end + 8).stroke();
  doc.x = left; doc.y = end + 18; applyTextRole(doc);
  return doc.y;
}

function writeTitle(doc, title, { subtitle = '', size, align = 'left' } = {}) {
  const { left, width } = contentBox(doc);
  applyTextRole(doc, 'title', { size }).text(String(title || ''), left, doc.y, { width, align, lineGap: 2 });
  if (subtitle && String(subtitle).trim() !== String(title).trim()) {
    applyTextRole(doc, 'caption').text(String(subtitle), left, doc.y + 4, { width, lineGap: 1 });
  }
  doc.x = left; doc.y += theme.spacing.title; applyTextRole(doc);
  return doc.y;
}

function ensureSpace(doc, height, onPage) {
  if (doc.y + height > contentBox(doc).bottom) { doc.addPage(); if (onPage) onPage(); return true; }
  return false;
}

// PDFKit continues long paragraphs at the current page's top margin. The listener
// reserves the measured header on each new page before PDFKit resumes the text.
function attachContinuation(doc, drawHeader) {
  const originalTop = doc.page.margins.top;
  const originalBottom = Math.max(doc.page.margins.bottom, theme.margins.footer);
  const listener = () => {
    const font = doc._font?.name || theme.fonts.regular, size = doc._fontSize;
    const fill = doc._fillColor;
    doc.page.margins.bottom = Math.max(doc.page.margins.bottom, originalBottom);
    doc.y = originalTop;
    drawHeader();
    doc.page.margins.top = doc.y;
    doc.x = doc.page.margins.left;
    doc.font(font).fontSize(size);
    if (fill) doc.fillColor(...fill);
  };
  doc.on('pageAdded', listener);
  return () => doc.removeListener('pageAdded', listener);
}

function writeParagraph(doc, value, { size, color, bold, gap = theme.spacing.paragraph, ...options } = {}) {
  const { left, width } = contentBox(doc);
  applyTextRole(doc, 'body', { size, color, bold });
  const text = String(value ?? ''), settings = { width, lineGap: theme.spacing.line, align: 'left', ...options };
  const measured = doc.heightOfString(text, settings);
  ensureSpace(doc, Math.min(measured, 52));
  applyTextRole(doc, 'body', { size, color, bold }).text(text, left, doc.y, settings);
  doc.x = left; doc.y += gap;
  return doc.y;
}

function writeSection(doc, title, { size, keep = 35 } = {}) {
  const { left, width } = contentBox(doc);
  applyTextRole(doc, 'section', { size });
  const height = doc.heightOfString(String(title || ''), { width, lineGap: 1 });
  ensureSpace(doc, theme.spacing.section + height + 6 + keep);
  doc.y += theme.spacing.section;
  applyTextRole(doc, 'section', { size }).text(String(title || ''), left, doc.y, { width, lineGap: 1 });
  doc.x = left; doc.y += 6; applyTextRole(doc);
  return doc.y;
}

// Each field remains whole when it fits a page; very long values continue with
// the normal flow rather than silently losing text in a fixed-height box.
function writeMetadata(doc, rows, { labelWidth = 120, size = 10, gap = 6 } = {}) {
  const { left, width } = contentBox(doc), valueWidth = width - labelWidth - 12;
  for (const [label, raw] of rows) {
    const value = String(raw ?? '').trim(); if (!value) continue;
    applyTextRole(doc, 'body', { size });
    const valueHeight = doc.heightOfString(value, { width: valueWidth, lineGap: 2 });
    applyTextRole(doc, 'label', { bold: true });
    const height = Math.max(valueHeight, doc.heightOfString(String(label), { width: labelWidth, lineGap: 1 }), 14);
    ensureSpace(doc, Math.min(height + gap, 80));
    const top = doc.y;
    applyTextRole(doc, 'label', { bold: true }).text(String(label), left, top + 1, { width: labelWidth, lineGap: 1 });
    const labelEnd = doc.y, labelPage = doc.page;
    applyTextRole(doc, 'body', { size }).text(value, left + labelWidth + 12, top, { width: valueWidth, lineGap: 2 });
    doc.y = (doc.page === labelPage ? Math.max(doc.y, labelEnd) : doc.y) + gap; doc.x = left;
  }
  applyTextRole(doc); return doc.y;
}

function writePageFooters(doc, { project = {}, chapter = '', label = '', enabled = true } = {}) {
  if (!enabled) return;
  doc._edokuFooterPages ||= new WeakSet();
  const range = doc.bufferedPageRange(), previous = { x: doc.x, y: doc.y };
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    if (doc._edokuFooterPages.has(doc.page)) continue;
    doc._edokuFooterPages.add(doc.page);
    const { left, width } = contentBox(doc), y = doc.page.height - 57, bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.strokeColor(theme.colors.line).lineWidth(0.5).moveTo(left, y - 10).lineTo(left + width, y - 10).stroke();
    const reference = [project.projektnummer || project.projektname, chapter ? `Kapitel ${chapter}` : '', label].filter(Boolean).join(' · ');
    applyTextRole(doc, 'footer').text(reference, left, y, { width: width - 94, height: 13, ellipsis: true, lineBreak: false });
    applyTextRole(doc, 'footer').text(`Seite ${i - range.start + 1} von ${range.count}`, left + width - 90, y, { width: 90, lineBreak: false, align: 'right' });
    doc.page.margins.bottom = bottom;
  }
  doc.x = previous.x; doc.y = previous.y;
}

module.exports = { contentBox, writeProjectHeader, writeTitle, ensureSpace, attachContinuation, writeParagraph, writeSection, writeMetadata, writePageFooters };
