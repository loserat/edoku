// Projektbezogene Erklärungen: gespeicherte Aussagen bleiben von Unterzeichnung
// und tatsächlich geführten Prüf-/Messnachweisen getrennt.
function writeDeclaration(doc, { project, template, title, areas, norms, statements, drawLogo, drawSignature = () => {}, signatureName = '' }) {
  const left = doc.page.margins.left, width = doc.page.width - left - doc.page.margins.right;
  const bodySize = template.fontSizeBody || 10;
  const bottom = 86;
  const body = () => doc.font('Helvetica').fontSize(bodySize).fillColor('#172033');
  const text = value => String(value || '').trim();
  const unknown = value => text(value) || 'Nicht angegeben';
  const continuation = () => {
    doc.page.margins.bottom = bottom;
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#475569').text('Konformitätserklärung - Fortsetzung', left, doc.page.margins.top, { width });
    doc.font('Helvetica').fontSize(8).text([unknown(project.projektname), text(project.projektnummer)].filter(Boolean).join(' | '), left, doc.y + 3, { width });
    doc.y += 15;
    // PDFKit starts automatically continued text at the new top margin.
    doc.page.margins.top = doc.y;
    body();
  };
  doc.page.margins.bottom = bottom;
  doc.on('pageAdded', continuation);
  const ensure = height => { if (doc.y + height > doc.page.height - bottom) doc.addPage(); };
  function paragraph(value, options = {}) {
    body();
    const content = String(value || ''), height = doc.heightOfString(content, { width, lineGap: 2 });
    ensure(Math.min(height + 8, 90));
    doc.text(content, left, doc.y, { width, lineGap: 2, ...options }); doc.moveDown(0.55);
  }
  function section(number, label) {
    ensure(55);
    const y = doc.y + 5;
    doc.strokeColor('#dbe2eb').lineWidth(0.5).moveTo(left, y).lineTo(left + width, y).stroke();
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#243955').text(number + '  ' + label, left, y + 9, { width });
    doc.y += 9; body();
  }
  function row(label, value) {
    body(); const valueWidth = width - 132, height = doc.heightOfString(value, { width: valueWidth, lineGap: 1 });
    ensure(Math.min(height + 9, 80)); const y = doc.y;
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#64748b').text(label, left, y + 1, { width: 122 });
    body(); doc.text(value, left + 132, y, { width: valueWidth, lineGap: 1 }); doc.moveDown(0.5); doc.x = left;
  }
  if (template.showProjectHeader) {
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#64748b').text('PROJEKTBEZOGENE ERKLÄRUNG', left, doc.y, { width: width - 100 });
    if (drawLogo) drawLogo({ x: left + width - 88, y: doc.y - 10, width: 88, height: 30 });
    doc.y += 22;
  }
  doc.font('Helvetica-Bold').fontSize(template.fontSizeTitle || 18).fillColor('#172033').text(title, left, doc.y, { width, align: template.titleAlign || 'left' });
  doc.font('Helvetica').fontSize(8).fillColor('#64748b').text('Erklärung des ausführenden Unternehmens - zur fachlichen Prüfung und Unterzeichnung', left, doc.y + 7, { width });
  doc.y += 13;

  section('1', 'Projekt und ausführendes Unternehmen');
  row('Projekt / Projektnummer', [unknown(project.projektname), text(project.projektnummer) || 'Projektnummer nicht angegeben'].join(' | '));
  row('Auftraggeber', unknown(project.auftraggeber));
  row('Ausführungsort / Anlage', [text(project.liegenschaft), text(project.ortDerAusfuehrung)].filter(Boolean).join('\n') || 'Nicht angegeben');
  row('Ausführendes Unternehmen', [text(project.ausfuehrendeFirma) || 'Unternehmen nicht angegeben', text(project.firmenanschrift) || 'Anschrift nicht angegeben'].join('\n'));

  section('2', 'Gegenstand und Geltungsbereich');
  if (template.showLeistungsbereich) row(areas.length > 1 ? 'Leistungsbereiche' : 'Leistungsbereich', areas.join('\n') || 'Nicht angegeben');
  row('Maßnahme / Auftrag', [text(project.baumassnahme), project.auftragsNr ? 'Auftrag: ' + project.auftragsNr : ''].filter(Boolean).join('\n') || 'Nicht angegeben');
  paragraph('Diese Erklärung gilt ausschließlich für die durch das oben genannte Unternehmen ausgeführten Arbeiten dieses Leistungsumfangs. Nicht bearbeitete Bestandsanlagen und Leistungen anderer Unternehmen sind nicht umfasst.');

  if (template.showNormen) {
    section('3', 'Technische Grundlagen');
    if (norms.length) for (const norm of norms) paragraph('• ' + norm);
    else paragraph(template.normenFallback || 'Konkrete technische Grundlagen sind vor Unterzeichnung zu ergänzen.');
  }
  section(template.showNormen ? '4' : '3', 'Erklärung zur Ausführung');
  for (const statement of statements) {
    if (statements.length > 1 && template.showLeistungsbereich) {
      ensure(55); doc.font('Helvetica-Bold').fontSize(bodySize).fillColor('#243955').text(statement.areas.join(', '), left, doc.y, { width }); doc.moveDown(0.4);
    }
    paragraph(statement.text || 'Erklärungstext nicht hinterlegt. Vor Unterzeichnung ergänzen.');
  }
  doc.font('Helvetica').fontSize(8).fillColor('#64748b');
  const note = 'Prüfungen, Messwerte und Funktionsnachweise sind in den zugehörigen Protokollen zu dokumentieren. Mit dieser Erklärung werden keine Prüfergebnisse oder eine Inbetriebnahme bescheinigt.';
  ensure(doc.heightOfString(note, { width }) + 12); doc.text(note, left, doc.y, { width, lineGap: 1 });

  if (template.showSignature) {
    ensure(135); doc.y = Math.max(doc.y + 10, doc.page.height - bottom - 135);
    section(template.showNormen ? '5' : '4', 'Unterzeichnung');
    const y = doc.y + 8, gap = 22, half = (width - gap) / 2;
    if (text(project.ortDatum)) doc.font('Helvetica').fontSize(9).fillColor('#172033').text(text(project.ortDatum), left, y, { width: half });
    doc.strokeColor('#64748b').lineWidth(0.6).moveTo(left, y + 20).lineTo(left + half, y + 20).stroke();
    doc.moveTo(left + half + gap, y + 20).lineTo(left + width, y + 20).stroke();
    doc.font('Helvetica').fontSize(8).fillColor('#64748b').text('Ort, Datum', left, y + 25, { width: half });
    doc.text('Name / Funktion der verantwortlichen Person', left + half + gap, y + 25, { width: half });
    if (signatureName) doc.font('Helvetica').fontSize(9).fillColor('#172033').text(signatureName, left + half + gap, y + 5, { width: half, height: 12, ellipsis: true, lineBreak: false });
    drawSignature({ x: left, y: y + 36, width: Math.min(width, 230), height: 20 });
    doc.moveTo(left, y + 58).lineTo(left + width, y + 58).stroke();
    doc.text(template.signatureLabel || 'Firmenstempel / Unterschrift:', left, y + 63, { width });
  }
  doc.removeListener('pageAdded', continuation);
  if (template.showFooter) {
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i); const saved = doc.page.margins.bottom; doc.page.margins.bottom = 0;
      doc.font('Helvetica').fontSize(7).fillColor('#64748b');
      doc.text(text(project.projektnummer) || 'Projektbezogene Erklärung', left, doc.page.height - 59, { width: width - 90, height: 10, ellipsis: true, lineBreak: false });
      doc.text('Seite ' + (i + 1) + ' von ' + range.count, left + width - 85, doc.page.height - 59, { width: 85, align: 'right', lineBreak: false });
      doc.page.margins.bottom = saved;
    }
  }
}
module.exports = { writeDeclaration };
