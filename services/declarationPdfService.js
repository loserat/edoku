const { PDF_THEME: theme, applyTextRole } = require('./pdfThemeService');
const { contentBox, writeProjectHeader, writePageFooters } = require('./pdfLayoutService');

// One page is a measured layout constraint, never permission to shorten statements.
function writeDeclaration(doc, { project, template, title, areas, norms, statements, drawLogo, drawSignature = () => {}, signatureName = '' }) {
  const { left, width, bottom } = contentBox(doc), start = doc.y;
  const bodySize = template.fontSizeBody || theme.sizes.body;
  const string = value => String(value ?? '').trim();
  const unknown = value => string(value) || 'Nicht angegeben';
  const spacing = template.spacing || 1;
  const header = { project, drawLogo, compact: true };
  function plan(density) {
    let y = start;
    const commands = [];
    const height = (role, value, w, size) => {
      applyTextRole(doc, role, { size });
      return doc.heightOfString(String(value), { width: w, lineGap: role === 'body' ? 2 : 1 });
    };
    const textAt = (role, value, x, yy, w, size, align = 'left') => commands.push(() => {
      applyTextRole(doc, role, { size }).text(String(value), x, yy, { width: w, lineGap: role === 'body' ? 2 : 1, align });
    });
    const text = (role, value, size, gap = density.paragraph, align) => {
      textAt(role, value, left, y, width, size, align);
      y += height(role, value, width, size) + gap * spacing;
    };
    const section = value => { y += density.section * spacing; text('section', value, theme.sizes.section, density.after); };
    const row = (label, value) => {
      const labelWidth = 115, valueX = left + labelWidth + 12, valueWidth = width - labelWidth - 12;
      textAt('label', label, left, y + 1, labelWidth, theme.sizes.label);
      textAt('caption', value, valueX, y, valueWidth, theme.sizes.caption);
      y += Math.max(height('label', label, labelWidth, theme.sizes.label) + 1, height('caption', value, valueWidth, theme.sizes.caption)) + density.row * spacing;
    };
    if (template.showProjectHeader) {
      const top = y, size = writeProjectHeader(doc, { ...header, measureOnly: true });
      commands.push(() => { doc.y = top; writeProjectHeader(doc, header); }); y += size;
    }
    text('title', title, template.fontSizeTitle || theme.sizes.title, 4, template.titleAlign || 'left');
    text('caption', 'Zur fachlichen Prüfung und Unterzeichnung', theme.sizes.caption, density.paragraph);
    section('1  Projekt und ausführendes Unternehmen');
    if (!template.showProjectHeader) row('Projekt / Projektnummer', [unknown(project.projektname), string(project.projektnummer)].filter(Boolean).join(' | '));
    row('Auftraggeber', unknown(project.auftraggeber));
    row('Ausführungsort / Anlage', [string(project.liegenschaft), string(project.ortDerAusfuehrung)].filter(Boolean).join('\n') || 'Nicht angegeben');
    row('Ausführendes Unternehmen', [string(project.ausfuehrendeFirma) || 'Unternehmen nicht angegeben', string(project.firmenanschrift) || 'Anschrift nicht angegeben'].join('\n'));
    section('2  Gegenstand und Geltungsbereich');
    if (template.showLeistungsbereich) row(areas.length > 1 ? 'Leistungsbereiche' : 'Leistungsbereich', areas.join('\n') || 'Nicht angegeben');
    row('Maßnahme / Auftrag', [string(project.baumassnahme), project.auftragsNr ? 'Auftrag: ' + project.auftragsNr : ''].filter(Boolean).join('\n') || 'Nicht angegeben');
    text('body', 'Diese Erklärung gilt für die durch das genannte Unternehmen ausgeführten Arbeiten dieses Leistungsumfangs. Unbearbeitete Bestandsanlagen und Leistungen anderer Unternehmen sind nicht umfasst.', bodySize);
    if (template.showNormen) {
      section('3  Technische Grundlagen');
      if (norms.length) for (const norm of norms) text('body', '• ' + norm, bodySize, density.row);
      else text('body', template.normenFallback || 'Konkrete technische Grundlagen sind vor Unterzeichnung zu ergänzen.', bodySize);
    }
    section((template.showNormen ? '4' : '3') + '  Erklärung zur Ausführung');
    for (const statement of statements) {
      if (statements.length > 1 && template.showLeistungsbereich) text('section', statement.areas.join(', '), bodySize, density.after);
      text('body', statement.text || 'Erklärungstext nicht hinterlegt. Vor Unterzeichnung ergänzen.', bodySize);
    }
    text('label', 'Prüfungen, Messwerte und Funktionsnachweise stehen in den zugehörigen Protokollen. Diese Erklärung bescheinigt keine Prüfergebnisse oder Inbetriebnahme.', theme.sizes.label);
    if (template.showSignature) {
      section((template.showNormen ? '5' : '4') + '  Unterzeichnung');
      const gap = 16, widths = [width * .24, width * .30]; widths.push(width - widths[0] - widths[1] - gap * 2);
      const xs = [left, left + widths[0] + gap, left + widths[0] + widths[1] + gap * 2];
      const values = [string(project.ortDatum), string(signatureName)];
      const labels = ['Ort, Datum', 'Name / Funktion der verantwortlichen Person', template.signatureLabel || 'Firmenstempel / Unterschrift:'];
      const valueHeight = Math.max(26, ...values.map((value, i) => height('caption', value, widths[i], theme.sizes.caption)));
      const lineY = y + valueHeight + 3;
      values.forEach((value, i) => { if (value) textAt('caption', value, xs[i], y, widths[i], theme.sizes.caption); });
      const signatureTop = y + valueHeight - 24;
      commands.push(() => drawSignature({ x: xs[2], y: signatureTop, width: widths[2], height: 24 }));
      commands.push(() => { doc.strokeColor(theme.colors.muted).lineWidth(.6); xs.forEach((x, i) => doc.moveTo(x, lineY).lineTo(x + widths[i], lineY).stroke()); });
      labels.forEach((label, i) => textAt('label', label, xs[i], lineY + 5, widths[i], theme.sizes.label));
      y = lineY + 5 + Math.max(...labels.map((label, i) => height('label', label, widths[i], theme.sizes.label)));
    }
    return { end: y, commands };
  }
  const layouts = [
    { section: 8, after: 4, row: 5, paragraph: 6 },
    { section: 5, after: 3, row: 3, paragraph: 4 },
    { section: 3, after: 2, row: 2, paragraph: 3 }
  ];
  let layout;
  for (const density of layouts) {
    const candidate = plan(density);
    if (candidate.end <= bottom - 3) { layout = candidate; break; }
  }
  const tooLong = () => Object.assign(new Error('Die Konformitätserklärung passt mit diesen Angaben und Schriftgrößen nicht lesbar auf eine Seite. Bitte eigene Texte oder Projektangaben kürzen bzw. die Formulareinstellungen anpassen. Es wurde keine gekürzte oder mehrseitige Erklärung erzeugt.'), { status: 422, apiCode: 'DECLARATION_PAGE_LIMIT' });
  if (!layout) throw tooLong();
  doc.page.margins.bottom = Math.max(doc.page.margins.bottom, theme.margins.footer);
  for (const command of layout.commands) command();
  if (doc.bufferedPageRange().count !== 1) throw tooLong();
  doc.x = left; doc.y = layout.end;
  writePageFooters(doc, { project, label: 'Projektbezogene Erklärung', enabled: template.showFooter });
}
module.exports = { writeDeclaration };
