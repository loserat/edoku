const { PDF_THEME: theme, applyTextRole } = require('./pdfThemeService');
const { contentBox, writeProjectHeader, writeTitle, ensureSpace, attachContinuation, writeParagraph, writeSection, writePageFooters } = require('./pdfLayoutService');

// Vorbereitete Protokolle enthalten keine erfundenen Termine, Ergebnisse oder Unterschriften.
function writeProjectProtocol(doc, { kind, project = {}, settings = {}, entry = {}, template = {}, areas = [], drawLogo = () => {}, drawSignature = () => {} }) {
  const isAcceptance = kind === 'abnahme', title = isAcceptance ? 'VOB-Abnahmeprotokoll' : 'Einweisungsprotokoll';
  const bodySize = template.fontSizeBody || theme.sizes.body;
  doc.page.margins.bottom = Math.max(doc.page.margins.bottom, theme.margins.footer);
  const header = () => {
    doc.page.margins.bottom = Math.max(doc.page.margins.bottom, theme.margins.footer);
    if (template.showProjectHeader !== false) writeProjectHeader(doc, { project, drawLogo });
    writeTitle(doc, title, { size: template.fontSizeTitle, align: template.titleAlign || 'left', subtitle: 'ENTWURF · Termin, Ergebnis und Unterschriften offen' });
  };
  header();
  const detach = attachContinuation(doc, header);
  const heading = label => writeSection(doc, label, { keep: 25 });
  function paragraph(value) {
    if (value) writeParagraph(doc, value, { size: bodySize, gap: theme.spacing.paragraph * (template.spacing || 1) });
  }
  function field(label, value = '', minHeight = 43, placeholder = true) {
    const { left, width, bottom } = contentBox(doc), inner = width - 18;
    const content = value ? String(value) : placeholder ? 'Offen' : '';
    applyTextRole(doc, 'label');
    const labelHeight = doc.heightOfString(label, { width: inner, lineGap: 1 });
    applyTextRole(doc, 'caption', { color: theme.colors.text });
    const valueHeight = content ? doc.heightOfString(content, { width: inner, lineGap: 2 }) : 0;
    const height = Math.max(minHeight, labelHeight + valueHeight + 20);
    if (height > bottom - Math.max(doc.page.margins.top, 160)) {
      ensureSpace(doc, 55);
      writeParagraph(doc, label, { size: theme.sizes.label, gap: 5 });
      if (content) writeParagraph(doc, content, { size: theme.sizes.caption, gap: 10 });
      return;
    }
    ensureSpace(doc, height);
    const top = doc.y;
    doc.strokeColor(theme.colors.line).lineWidth(0.5).rect(left, top, width, height).stroke();
    applyTextRole(doc, 'label').text(label, left + 9, top + 7, { width: inner, lineGap: 1 });
    if (content) applyTextRole(doc, 'caption', { color: theme.colors.text }).text(content, left + 9, top + labelHeight + 12, { width: inner, lineGap: 2 });
    doc.x = left; doc.y = top + height;
  }
  function options(values) {
    for (const value of values) {
      const { left, width } = contentBox(doc);
      applyTextRole(doc, 'body', { size: bodySize });
      const height = Math.max(23, doc.heightOfString(value, { width: width - 28, lineGap: 2 }) + 8);
      ensureSpace(doc, height); const y = doc.y;
      doc.strokeColor(theme.colors.muted).lineWidth(0.7).rect(left + 3, y + 3, 8, 8).stroke();
      applyTextRole(doc, 'body', { size: bodySize }).text(value, left + 21, y, { width: width - 28, lineGap: 2 });
      doc.x = left; doc.y = y + height;
    }
  }
  function signatures() {
    if (template.showSignature === false) return;
    ensureSpace(doc, 105);
    heading('Unterschriften nach tatsächlicher Durchführung');
    const { left, width } = contentBox(doc), gap = 16, half = (width - gap) / 2;
    const labels = isAcceptance ? ['Für den Auftraggeber · Name / Funktion / Unterschrift', 'Für den Auftragnehmer · Name / Funktion / Unterschrift'] : ['Eingewiesene Person(en) · Name / Funktion / Unterschrift', 'Einweisende Person · Name / Funktion / Unterschrift'];
    applyTextRole(doc, 'label');
    const labelHeight = Math.max(...labels.map(label => doc.heightOfString(label, { width: half - 18, lineGap: 1 })));
    const height = Math.max(65, labelHeight + 43);
    ensureSpace(doc, height);
    const y = doc.y;
    labels.forEach((label, index) => {
      const x = left + index * (half + gap);
      doc.strokeColor(theme.colors.line).lineWidth(0.5).rect(x, y, half, height).stroke();
      applyTextRole(doc, 'label').text(label, x + 9, y + 8, { width: half - 18, lineGap: 1 });
    });
    drawSignature({ x: left + half + gap + 9, y: y + labelHeight + 15, width: Math.min(180, half - 18), height: 25 });
    doc.x = left; doc.y = y + height;
  }
  try {
    heading('Projekt und Leistungsumfang');
    field('Projekt / Projektnummer', [project.projektname, project.projektnummer].filter(Boolean).join(' · '));
    field('Liegenschaft / Baustelle', [project.liegenschaft, project.baustellenadresse || project.adresse].filter(Boolean).join(' · '));
    field('Auftraggeber', project.auftraggeber);
    field('Auftragnehmer / ausführende Firma', typeof project.auftragnehmer === 'string' ? project.auftragnehmer : '');
    const creator = settings.ersteller || {};
    field('Erstellerfirma', [creator.firma, creator.anschrift || creator.strasse, [creator.plz, creator.ort].filter(Boolean).join(' ')].filter(Boolean).join(' · '));
    const subject = entry.dokumenttyp === 'Kapitel' ? areas.join(' · ') : [entry.leistungsbereich, entry.titel].filter(value => value && value !== 'Allgemein').join(' · ');
    field('Anlage / Leistung · Umfang beim Termin bestätigen', subject || project.baumassnahme);
    field('Vertrag / Auftrag · maßgebliche Vertragsgrundlage', project.auftragsnummer || project.vertragsnummer || '');
    paragraph(isAcceptance ? 'VOB/B-Bezug nur bei vertraglicher Vereinbarung. Dieser Entwurf erklärt keine Abnahme und setzt keine Fristen in Gang.' : 'Vorbereitung der vereinbarten Einweisung. Dieser Entwurf bestätigt weder einen Termin noch eine Abnahme.');
    const configured = [...new Set((entry.dokumenttyp === 'Kapitel' ? areas : [entry.leistungsbereich, ...(entry.leistungsbereiche || [])]).filter(Boolean).map(area => template.leistungsbereichFormulare?.[area]?.text || template.leistungsbereichTexte?.[area]).filter(Boolean))].join('\n');
    paragraph(configured || template.bodyText);
    doc.addPage();
    heading(isAcceptance ? 'Termin und Beteiligte' : 'Einweisungstermin und Beteiligte');
    field('Ort / Datum / Uhrzeit'); field('Teilnehmende · Name, Firma, Funktion');
    if (isAcceptance) {
      heading('Art und Ergebnis · erst beim Termin auswählen');
      options(['Abnahme der Gesamtleistung', 'Teilabnahme · abgegrenzten Leistungsumfang oben eintragen', 'Abnahme erklärt', 'Abnahme unter nachstehenden Vorbehalten erklärt', 'Abnahme verweigert · Begründung unten']);
      field('Festgestellte Mängel · Ort / Beschreibung / vereinbarte Beseitigungsfrist', '', 54);
      field('Vorbehalte wegen bekannter Mängel / Vertragsstrafe');
      field('Einwendungen des Auftragnehmers / weitere Vereinbarungen');
      field('Übergebene Unterlagen / Anlagen zum Protokoll');
    } else {
      heading('Behandelte Themen · erst nach Durchführung markieren');
      options(['Anlagenübersicht und bestimmungsgemäße Verwendung', 'Bedienung / Schalten / Zugang und Zuständigkeiten', 'Störungen, Notfallmaßnahmen und sicherer Betrieb', 'Wartung, Instandhaltung und erforderliche Prüfungen', 'Dokumentation und Herstelleranleitungen übergeben / erläutert']);
      field('Tatsächlich behandelte Anlagen / Themen / übergebene Unterlagen', '', 55);
      field('Offene Fragen / Einschränkungen / weitere Einweisungstermine', '', 55);
      paragraph('Die Unterschriften dokumentieren die eingetragene Einweisung. Sie ersetzen weder eine technische Prüfung noch die gesonderte Abnahme.');
    }
    signatures();
  } finally { detach(); }
  writePageFooters(doc, { project, chapter: entry.displayKapitel || entry.kapitel || '', label: 'Entwurf', enabled: template.showFooter !== false });
}
module.exports = { writeProjectProtocol };
