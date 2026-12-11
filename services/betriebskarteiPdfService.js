const PDFDocument = require('pdfkit');
const { PDF_THEME: theme } = require('./pdfThemeService');
const layout = require('./pdfLayoutService');
const { parseBetriebskarteien, assertPrintable, COMMON_FIELDS } = require('./betriebskarteiService');

async function renderBetriebskartei({ data, kind, project = {}, chapter = '', description = '' }) {
  data = parseBetriebskarteien(data);
  assertPrintable(data);
  if (!['bk01', 'bk02'].includes(kind)) throw Object.assign(new Error('Unbekannte Betriebskartei.'), { status: 400 });
  const title = kind === 'bk01' ? 'BK01 – Bestandsliste betriebstechnischer Anlagen' : 'BK02 – Anlagenbeschreibung';
  const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true, info: { Title: title, Author: 'edoku' } });
  const chunks = [], result = new Promise((resolve, reject) => { doc.on('data', chunk => chunks.push(chunk)); doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject); });
  const left = 40, width = doc.page.width - 80, bottom = doc.page.height - 65;
  let y = 40, asset = null, headerColumns = null;
  function lines(value, available, size = 8.5, bold = false) {
    doc.font(bold ? theme.fonts.bold : theme.fonts.regular).fontSize(size);
    const output = [];
    for (const paragraph of String(value || '–').split('\n')) {
      let line = '';
      for (let word of paragraph.split(/\s+/).filter(Boolean)) {
        if (line && doc.widthOfString(line + ' ' + word) <= available) { line += ' ' + word; continue; }
        if (line) { output.push(line); line = ''; }
        while (doc.widthOfString(word) > available) {
          let length = 1;
          while (length < word.length && doc.widthOfString(word.slice(0, length + 1)) <= available) length++;
          output.push(word.slice(0, length)); word = word.slice(length);
        }
        line = word;
      }
      output.push(line);
    }
    return output;
  }
  function row(values, widths, { shaded = false, size = 8.5 } = {}) {
    let remaining = values.map((value, i) => lines(value, widths[i] - 12, size, shaded));
    while (remaining.some(value => value.length)) {
      if (bottom - y < 25) nextPage();
      const count = Math.min(Math.max(...remaining.map(value => value.length)), Math.max(1, Math.floor((bottom - y - 12) / 11)));
      const height = Math.max(24, count * 11 + 12);
      let x = left;
      remaining.forEach((value, i) => {
        if (shaded || (kind === 'bk02' && i === 0)) doc.rect(x, y, widths[i], height).fill('#f2f5f9');
        doc.rect(x, y, widths[i], height).lineWidth(0.45).stroke('#bcc7d5');
        doc.font(shaded ? theme.fonts.bold : theme.fonts.regular).fontSize(size).fillColor('#202b3c');
        value.splice(0, count).forEach((line, index) => doc.text(line, x + 6, y + 6 + index * 11, { lineBreak: false }));
        x += widths[i];
      });
      y += height;
      if (remaining.some(value => value.length)) nextPage();
    }
  }
  function header() {
    doc.y = 40;
    layout.writeProjectHeader(doc, { project, caption: 'BETRIEBSKARTEI', compact: true });
    layout.writeTitle(doc, title, { size: 15, subtitle: [chapter && `Kapitel ${chapter}`, asset && `Anlage ${asset.nummer} · ${asset.name}`].filter(Boolean).join(' · ') });
    y = doc.y;
    for (const [key, label] of COMMON_FIELDS) row([label, data.gemeinsam[key]], [155, width - 155], { size: 8 });
    y += 12;
    if (headerColumns) row(headerColumns, [34, 148, 34, 72, 78, 72, width - 438], { shaded: true, size: 7.5 });
  }
  function nextPage() { doc.addPage(); y = 40; header(); }
  if (kind === 'bk01') {
    headerColumns = ['Nr.', 'Anlage / Anlagenteil', 'Anz.', 'Prüfung\nFrist', 'Ausführende Stelle', 'Wartung\nFrist', 'Ausführende Stelle'];
    header();
    const widths = [34, 148, 34, 72, 78, 72, width - 438];
    for (const current of data.anlagen) {
      row([current.nummer, current.name, current.anzahl, '', '', '', ''], widths, { shaded: true });
      for (const task of current.aufgaben) row(['', [task.bezeichnung, task.grundlage && `Grundlage: ${task.grundlage}`].filter(Boolean).join('\n'), '', task.prueffrist + (task.gesetzlich ? ' *' : ''), task.pruefstelle, task.wartungsfrist + (task.gesetzlich ? ' *' : ''), task.wartungsstelle], widths);
    }
    if (data.anlagen.some(current => current.aufgaben.some(task => task.gesetzlich))) {
      y += 10;
      row(['* Vom Bearbeiter als öffentlich-rechtlich veranlasste Frist gekennzeichnet. Die jeweilige Grundlage steht bei der Aufgabe.'], [width], { size: 8 });
    }
  } else {
    const labels = [['anzahl', 'Anzahl'], ['bauart', 'Bauart'], ['hersteller', 'Herstellerfirma, Adresse'], ['fabrikat', 'Fabrikat / Fabrik-Nr.'], ['jahr', 'Baujahr / Inbetriebnahme'], ['montagefirma', 'Montagefirma, Adresse'], ['einsatzort', 'Einsatzort, Nutzung'], ['anschlusswerte', 'Anschlusswerte'], ['betriebswerte', 'Betriebswerte, Auslegungsdaten, Leistung'], ['betriebsenergie', 'Betriebsstoffe, Betriebsenergie'], ['ausstattung', 'Spezielle Ausstattung'], ['merkmale', 'Zusätzliche Merkmale'], ['beschreibung', 'Funktion und Betriebsweise'], ['vorschriften', 'Vorschriften; Prüfungen und Fristen'], ['bemerkungen', 'Bemerkungen']];
    for (const [index, current] of data.anlagen.entries()) {
      asset = current;
      if (index) doc.addPage();
      header();
      for (const [key, label] of labels) {
        const value = key === 'jahr' ? [current.baujahr && `Baujahr: ${current.baujahr}`, current.inbetriebnahme && `Inbetriebnahme: ${current.inbetriebnahme}`].filter(Boolean).join('\n') : key === 'beschreibung' ? description : key === 'vorschriften' ? [current.vorschriften, 'Prüfungen und Wartung: siehe BK01, gleiche Anlagen-Nr.'].filter(Boolean).join('\n') : current[key];
        row([label, value], [155, width - 155]);
      }
    }
  }
  layout.writePageFooters(doc, { project, chapter });
  doc.end();
  return result;
}
module.exports = { renderBetriebskartei };
