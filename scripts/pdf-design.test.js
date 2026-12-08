// Artificial PDF regression fixtures only. No account, retained project or live database.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { PDFDocument, PDFName, PDFDict, PDFArray } = require('pdf-lib');
const pdf = require('../services/pdfService');
const area = 'Elektroinstallation / DIN VDE 0100';
const settings = { lizenz: { brandingAktiv: false }, ersteller: { firma: 'SYNTHETISCHER Fachbetrieb', anschrift: 'Fiktive Straße 1, Prüfstadt' } };
const project = { projektname: 'SYNTHETISCHE PDF-Gestaltungsprüfung', projektnummer: 'PDF-DESIGN-TEST', auftraggeber: 'Künstlicher Auftraggeber', liegenschaft: 'Fiktives Technikgebäude', baumassnahme: 'Künstliche Prüfung ohne Ausführung', ausfuehrendeFirma: 'Synthetischer Fachbetrieb', firmenanschrift: 'Fiktive Straße 1, Prüfstadt', bearbeiter: 'Künstliche Layoutprüfung' };
const entry = (id, kapitel, titel, dokumenttyp = 'Kapitel') => ({ id, kapitel, titel, dokumenttyp, ebene: kapitel.includes('.') ? 2 : 1, aktiv: true, export: true, sortierung: Number(kapitel) * 1000, leistungsbereich: area });
const matrix = [entry('general', '1', 'Allgemeine Projektunterlagen'), entry('description', '1.1', 'Anlagenbeschreibung', 'Anlagenbeschreibung'), entry('declarations', '2', 'Erklärungen'), entry('declaration', '2.1', 'Konformitätserklärung', 'Konformitätserklärung'), entry('ce', '2.2', 'CE-Bestätigung', 'CE-Bestätigung'), entry('lists', '6', 'Gerätelisten'), entry('accept', '8', 'Abnahme'), entry('training', '9', 'Einweisung'), entry('tests', '11', 'Prüfbestätigungen'), entry('dguv', '11.1', 'DGUV-Bestätigung', 'Bestätigung'), entry('errichter', '11.2', 'Errichterbestätigung', 'Bestätigung'), entry('fire', '13', 'Brandschutz'), entry('photos', '13.5', 'Bilddokumentation Brandschottungen', 'Bilddokumentation')];
function artificialPng(width, height) {
  const zlib = require('node:zlib');
  const crc = data => { let n = 0xffffffff; for (const byte of data) { n ^= byte; for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0); } return (n ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const name = Buffer.from(type), bytes = Buffer.concat([name, data]), head = Buffer.alloc(4), tail = Buffer.alloc(4); head.writeUInt32BE(data.length); tail.writeUInt32BE(crc(bytes)); return Buffer.concat([head, bytes, tail]); };
  const header = Buffer.alloc(13); header.writeUInt32BE(width); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const offset = y * (width * 3 + 1) + 1 + x * 3; rows[offset] = x < width / 2 ? 55 : 190; rows[offset + 1] = y < height / 2 ? 100 : 190; rows[offset + 2] = 150; }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
const longText = (marker, count = 60) => `ANFANG-${marker}. ` + Array.from({ length: count }, (_, i) => `Prüfabsatz ${marker}-${i}. Vollständiger Wortlaut, Umlaute äöü und ß zur Kontrolle von Umbruch und Satz. `).join('') + ` ENDE-${marker}`;

async function readPages(file) {
  const { getDocument, OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data: new Uint8Array(await fs.readFile(file)), useSystemFonts: true });
  try {
    const document = await task.promise, pages = [];
    for (let i = 1; i <= document.numPages; i++) {
      const page = await document.getPage(i), content = await page.getTextContent(), ops = await page.getOperatorList();
      pages.push({ width: page.view[2], height: page.view[3], items: content.items.filter(i => i.str?.trim()), styles: content.styles, images: ops.fnArray.filter(op => op === OPS.paintImageXObject || op === OPS.paintInlineImageXObject).length });
    }
    return pages;
  } finally { await task.destroy(); }
}
const textOf = pages => pages.flatMap(p => p.items.map(i => i.str)).join(' ').replace(/\s+/g, ' ');
const compact = value => String(value).replace(/\s+/g, '');

async function buildCatalog(outputDir) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-pdf-design-regression-'));
  const samples = [], inputBefore = JSON.stringify({ project, matrix, settings });
  const add = async (files, family, options = {}) => {
    for (const [index, file] of files.entries()) {
      const name = `${family}${options.variant ? '-' + options.variant : ''}-${index + 1}-${path.basename(file)}`;
      const target = outputDir || path.join(root, 'retained-catalog');
      await fs.mkdir(target, { recursive: true });
      const retained = path.join(target, name); await fs.copyFile(file, retained);
      samples.push({ file: retained, family, ...options });
    }
  };
  try {
    await add(await pdf.generateDeckblaetter(root, project, matrix, settings, [], [], { aktiv: [area] }), 'deck-protocol');
    const lists = [{ id: 'list-long', kapitel: '6.4', titel: 'Künstliche Geräteliste', leistungsbereich: area, aktiv: true, export: true, positionen: Array.from({ length: 28 }, (_, i) => ({ pos: i + 1, hersteller: 'Synthetischer Hersteller', system: 'Prüfsystem', typ: i === 0 ? 'ARTIKEL-' + '1234567890'.repeat(14) + '-ARTIKELENDE' : i === 2 ? longText('GERAETEZEILE', 30) : `GERAET-${i + 1}`, beschreibung: 'Einbau nicht belegt INTERN-DESCRIPTION', spannung: '', leistung: '', bemerkung: 'INTERN-NICHT-EXPORTIEREN' })) }];
    const templates = { ceBestaetigung: { bodyText: longText('CE') }, dguv: { bodyText: longText('DGUV') }, errichter: { bodyText: longText('ERRICHTER') }, konformitaet: { leistungsbereichFormulare: { [area]: { erzeugen: true, text: longText('KONFORMITAET', 2) } } } };
    await add(await pdf.generateFormularPdfs(root, project, matrix, { aktiv: [area] }, {}, [], templates, settings, lists), 'forms');
    await add(await pdf.generateGeraetelisten(root, project, lists, settings, matrix, { aktiv: [area] }), 'devices', { markers: ['ARTIKELENDE', 'ENDE-GERAETEZEILE', 'GERAET-28'], minPages: 2 });
    await add(await pdf.generateGeraetelisten(root, project, [{ ...lists[0], id: 'list-empty', titel: 'Künstliche leere Geräteliste', positionen: [] }], settings, matrix, { aktiv: [area] }), 'devices', { variant: 'empty' });
    // Synthetic two-colour geometry exercises portrait/landscape fit without real photos.
    await fs.mkdir(path.join(root, 'artificial'), { recursive: true });
    await fs.writeFile(path.join(root, 'artificial', 'landscape.png'), artificialPng(320, 120));
    await fs.writeFile(path.join(root, 'artificial', 'portrait.png'), artificialPng(120, 320));
    const fire = [{ aktiv: true, geschoss: 'Künstliches EG', raum: 'Prüfraum', bauteil: 'Fiktive Wand', bemerkung: longText('BRANDSCHUTZ', 8), foto_vorher: 'artificial/landscape.png', foto_nachher: 'artificial/portrait.png' }];
    await add(await pdf.generateBrandschutzPdf(root, project, fire, settings, matrix, lists, { aktiv: [area] }), 'fire-photos', { markers: ['ENDE-BRANDSCHUTZ'], minImages: 2 });
    await add(await pdf.generateBrandschutzPdf(root, project, [], settings, matrix, lists, { aktiv: [area] }), 'fire-photos', { variant: 'empty' });
    const longProject = { ...project, projektname: 'SYNTHETISCHES Langprojekt ' + 'Technische Gebäudedokumentation '.repeat(5) + ' PROJEKTENDE', auftraggeber: 'Künstlicher Auftraggeber '.repeat(12) + ' AUFTRAGGEBERENDE', ausfuehrendeFirma: 'Künstlicher Fachbetrieb '.repeat(12) + ' FIRMENENDE', firmenanschrift: 'Fiktive Anschrift '.repeat(12) + ' ANSCHRIFTENDE', liegenschaft: 'Künstlicher Gebäudeteil '.repeat(7) + ' LIEGENSCHAFTENDE' };
    await add(await pdf.generateFormularPdfs(root, longProject, matrix, { aktiv: [area] }, {}, [], { konformitaet: { leistungsbereichFormulare: { [area]: { erzeugen: true, text: 'SYNTHETISCHE eigene Aussage LANGPROJEKTENDE' } } } }, settings), 'forms', { variant: 'long-project' });
    await add(await pdf.generateDeckblaetter(root, longProject, matrix.filter(e => ['accept', 'training'].includes(e.id)), settings, [], [], { aktiv: [area] }), 'deck-protocol', { variant: 'long-project', markers: ['AUFTRAGGEBERENDE', 'LIEGENSCHAFTENDE'] });
    const tocEntries = Array.from({ length: 85 }, (_, i) => ({ id: `toc-${i}`, kapitel: `1.${i + 1}`, titel: `Künstlicher langer Kapiteltext ${i + 1} mit Umlauten äöü und abschließendem Marker TOCENDE-${i}`, startSeite: i + 3 }));
    await add(await pdf.generateInhaltsverzeichnis(root, project, matrix, settings, lists, [], { aktiv: [area] }, { entries: tocEntries }), 'toc-long', { markers: ['TOCENDE-0', 'TOCENDE-84'], minPages: 2 });
    for (const format of ['native', 'a4']) await add(await pdf.generateTrennstreifen(root, project, matrix, settings, lists, [], { aktiv: [area] }, { format, showInnenText: true, showProjektinfo: true }), `separator-${format}`, { special: true, width: (format === 'native' ? 240 : 297) * 72 / 25.4, height: (format === 'native' ? 105 : 210) * 72 / 25.4 });
    for (const format of ['38x192-r', '61x192-r', '38x297-r', '61x297-r']) for (const direction of ['laengs', 'quer']) await add(await pdf.generateOrdnerruecken(root, project, settings, { format, textausrichtung: direction, ordnerAnzahl: 1 }), `avery-${format}-${direction}`, { special: true, width: 595.28, height: 841.89 });
    // Isolate only data loading/revision checks. The production draft writer is unchanged.
    const workspaceFile = require.resolve('../services/projectWorkspaceService'), cachedWorkspace = require.cache[workspaceFile];
    const draftFile = require.resolve('../services/projectDocumentDraftService'), cachedDraft = require.cache[draftFile];
    const store = require('../services/projectDataStoreService'), originalRevision = store.projectDataRevision, originalAssert = store.assertProjectRevision;
    require.cache[workspaceFile] = { id: workspaceFile, filename: workspaceFile, loaded: true, exports: { loadProjectWorkspace: async () => ({ projekt: project, matrix }) } };
    delete require.cache[draftFile]; store.projectDataRevision = () => 'SYNTHETIC'; store.assertProjectRevision = () => {};
    try {
      const draftPath = path.join(root, 'draft.pdf');
      await require(draftFile).prepareProjectDocument(root, { job: () => ({ project_id: 'synthetic' }), propose: async (_u, _j, _meta, file) => fs.writeFile(draftPath, file.buffer) }, 'synthetic', 'synthetic', 'synthetic', '"SYNTHETIC"', { title: 'Künstlicher Dokumententwurf', sourceLabel: 'Ausschließlich synthetische Layoutdaten', reason: 'PDF-Regression ohne echte Projektdaten', content: { scope: 'internal', sections: [{ heading: 'Künstlicher Abschnitt', text: longText('ASSISTENT', 45) }, { heading: 'Abschließender Abschnitt', text: 'ABSCHLUSSMARKER-ASSISTENT' }] } });
      await add([draftPath], 'assistant', { markers: ['ENDE-ASSISTENT', 'ABSCHLUSSMARKER-ASSISTENT', 'ENTWURF'], minPages: 2 });
    } finally { store.projectDataRevision = originalRevision; store.assertProjectRevision = originalAssert; if (cachedWorkspace) require.cache[workspaceFile] = cachedWorkspace; else delete require.cache[workspaceFile]; if (cachedDraft) require.cache[draftFile] = cachedDraft; else delete require.cache[draftFile]; }
    assert.equal(JSON.stringify({ project, matrix, settings }), inputBefore, 'Synthetische Eingaben bleiben unverändert');
    if (outputDir) await fs.writeFile(path.join(outputDir, 'catalog.json'), JSON.stringify(samples.map(s => ({ ...s, file: path.basename(s.file) })), null, 2));
    return { root, samples, cleanup: () => fs.rm(root, { recursive: true, force: true }) };
  } catch (error) { await fs.rm(root, { recursive: true, force: true }); throw error; }
}

if (require.main === module) {
  let catalog;
  test.after(async () => { if (catalog) await catalog.cleanup(); });
  const getCatalog = async () => catalog ||= await buildCatalog(process.env.EDOKU_PDF_DESIGN_CATALOG || undefined);

  test('PDF-Design: alle normalen Familien vollständig, mehrseitig und mit einheitlichen Titelrollen', async () => {
    const { samples } = await getCatalog();
    assert.equal(samples.length, 35, `Unvollständiger Familienkatalog: ${samples.length} statt 35 PDF-Proben`);
    for (const [family, count] of [['deck-protocol', 9], ['forms', 10], ['devices', 2], ['fire-photos', 2], ['toc-long', 1], ['assistant', 1]]) assert.equal(samples.filter(s => s.family === family).length, count, `PDF-Familie ${family} unvollständig`);
    for (const name of ['Anlagenbeschreibung', 'Konformitaetserklaerung', 'CE-Bestaetigung', 'DGUV_Bestaetigung', 'Errichterbestaetigung']) assert.ok(samples.some(s => s.family === 'forms' && path.basename(s.file).includes(name)), `Formularfamilie fehlt: ${name}`);
    const seen = new Set(), violations = [];
    const check = (condition, message) => { if (!condition) violations.push(message); };
    for (const sample of samples.filter(s => !s.special)) {
      const pages = await readPages(sample.file), text = textOf(pages); seen.add(sample.family);
      for (const marker of sample.markers || []) check(compact(text).includes(compact(marker)), `${path.basename(sample.file)}: fehlender Marker ${marker}`);
      for (const [marker, count] of [['GERAETEZEILE', 30], ['BRANDSCHUTZ', 8], ['ASSISTENT', 45]]) if (compact(text).includes(`ANFANG-${marker}`)) for (let i = 0; i < count; i++) check(compact(text).includes(`${marker}-${i}.`), `${sample.family}: innerer Textmarker ${marker}-${i} fehlt`);
      if (sample.minPages) check(pages.length >= sample.minPages, `${sample.family}: Mehrseitenprobe fehlt`);
      if (sample.minImages) check(pages.reduce((n, p) => n + p.images, 0) >= sample.minImages, 'Künstliche Fotos müssen echte Bildobjekte sein');
      check(!/INTERN-NICHT-EXPORTIEREN/.test(text), `${sample.family}: interne Bemerkung exportiert`);
      const normalTitles = ['Inhaltsverzeichnis', 'Anlagenbeschreibung', 'CE-Bestätigung', 'DGUV-Bestätigung', 'Errichterbestätigung', 'Konformitätserklärung', 'VOB-Abnahmeprotokoll', 'Einweisungsprotokoll', 'Geräteliste', 'Brandschottung 1', 'Künstlicher Dokumententwurf'];
      for (const title of normalTitles) {
        const item = pages[0].items.find(i => i.str === title);
        if (item) check(Math.abs(item.height - 18) < .1, `${sample.family}: ${title} hat ${item.height} statt 18 pt`);
      }
      const isProtocol = /VOB-Abnahmeprotokoll|Einweisungsprotokoll/.test(text);
      if (sample.family !== 'deck-protocol' || isProtocol) check(pages[0].items.some(i => Math.abs(i.height - 18) < .1), `${sample.family}: Haupttitelrolle 18 pt fehlt`);
      for (const item of pages.flatMap(p => p.items).filter(i => /ANFANG-(?:CE|DGUV|ERRICHTER|KONFORMITAET|ASSISTENT)/.test(i.str))) check(Math.abs(item.height - 10) < .1, `${sample.family}: Haupttextrolle ${item.height} statt 10 pt`);
      for (const [index, page] of pages.entries()) {
        const margin = page.width > page.height ? 36 : 48;
        const header = page.items.find(i => Math.abs(i.transform[4] - margin) < 1 && i.str.includes('PDF-DESIGN-TEST') && page.height - i.transform[5] < page.height / 2);
        if (header) {
          const headerBaseline = page.height - header.transform[5];
          for (const item of page.items.filter(i => /ANFANG-|Prüfabsatz|ENDE-(?:CE|DGUV|ERRICHTER|KONFORMITAET|ASSISTENT|GERAETEZEILE)/.test(i.str))) check(page.height - item.transform[5] - item.height >= headerBaseline + 6, `${sample.family}, Seite ${index + 1}: Haupttext überlagert Projektkopf: ${item.str}`);
        }
        check(new RegExp(`Seite ${index + 1} von ${pages.length}`).test(page.items.map(i => i.str).join(' ')), `${sample.family}, Seite ${index + 1}: lokale Seitenzählung fehlt`);
        for (const item of page.items) {
        const x = item.transform[4], baseline = page.height - item.transform[5];
        check(x >= -1 && x + item.width <= page.width + 1 && baseline >= -1 && baseline <= page.height + 1, `${sample.family}, Seite ${index + 1}: Text außerhalb Papier: ${item.str}`);
        check(!item.str.includes('\u2026'), `${sample.family}: still gekürzter Text: ${item.str}`);
        if (item.height >= 8) check(baseline <= page.height - 78 + 1, `${sample.family}, Seite ${index + 1}: Text in Fußreserve: ${item.str}`);
        }
      }
    }
    assert.deepEqual([...seen].sort(), ['assistant', 'deck-protocol', 'devices', 'fire-photos', 'forms', 'toc-long']);
    for (const marker of ['CE', 'DGUV', 'ERRICHTER', 'KONFORMITAET']) {
      let found = false;
      for (const sample of samples.filter(s => s.family === 'forms')) if (compact(textOf(await readPages(sample.file))).includes(`ENDE-${marker}`)) {
        found = true;
        const full = compact(textOf(await readPages(sample.file)));
        for (let i = 0; i < (marker === 'KONFORMITAET' ? 2 : 60); i++) check(full.includes(`${marker}-${i}.`), `${marker}: innerer Textmarker ${i} fehlt`);
      }
      check(found, `Vollständiger eigener ${marker}-Text fehlt`);
    }
    assert.deepEqual(violations, [], 'Gestaltungs-/Inhaltsfehler:\n' + violations.join('\n'));
  });

  test('PDF-Design: kalibrierte Register- und Avery-Papiermaße bleiben erhalten', async () => {
    const { samples } = await getCatalog(), special = samples.filter(s => s.special);
    assert.equal(special.length, 10);
    for (const sample of special) {
      const actual = await PDFDocument.load(await fs.readFile(sample.file));
      for (const page of actual.getPages()) {
        assert.ok(Math.abs(page.getWidth() - sample.width) < .03, `${sample.family}: Papierbreite`);
        assert.ok(Math.abs(page.getHeight() - sample.height) < .03, `${sample.family}: Papierhöhe`);
      }
    }
  });

  test('PDF-Design: ausdrücklich gespeicherte Schriftgrößen, Ränder und Schalter erhalten', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-pdf-design-custom-'));
    try {
      const custom = { ceBestaetigung: { titelPraefix: '', titelFallback: 'INDIVIDUELLER TITEL', bodyText: 'INDIVIDUELLER-WORTLAUT mit äöü und ß bleibt erhalten.', fontSizeTitle: 24, fontSizeBody: 12, margin: 60, showProjectHeader: false, showSignature: false, showFooter: false } };
      const before = JSON.stringify(custom);
      const [file] = await pdf.generateFormularPdfs(root, project, matrix.filter(e => ['declarations', 'ce'].includes(e.id)), { aktiv: [area] }, {}, [], custom, settings);
      const pages = await readPages(file), text = textOf(pages);
      assert.equal(JSON.stringify(custom), before);
      const body = pages.flatMap(p => p.items).find(i => i.str.includes('INDIVIDUELLER-WORTLAUT'));
      assert.ok(body && Math.abs(body.height - 12) < .1, 'Gespeicherte Haupttextgröße 12 pt');
      assert.ok(pages[0].items.some(i => Math.abs(i.height - 24) < .1), 'Gespeicherte Titelgröße 24 pt');
      assert.ok(body.transform[4] >= 60 - .1, 'Gespeicherter linker Rand');
      assert.doesNotMatch(text, /Seite [0-9]+ (?:von|\/) [0-9]+|Unterschrift|Ort.*Datum/);
    } finally { await fs.rm(root, { recursive: true, force: true }); }
  });

  test('PDF-Design: beide echten Protokollgeneratoren beachten individuelle Ränder, Schriftrollen und Abschaltungen', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-pdf-design-protocol-options-'));
    try {
      const chapters = matrix.filter(e => ['accept', 'training'].includes(e.id));
      const technical = [
        ...chapters,
        entry('accept-custom', '8.1', 'Künstliche individuelle Abnahme', 'Abnahmeprotokoll'),
        entry('training-custom', '9.1', 'Künstliche individuelle Einweisung', 'Einweisungsprotokoll')
      ];
      const template = kind => ({
        showProjectHeader: false, showSignature: false, showFooter: false,
        fontSizeTitle: 24, fontSizeBody: 12, margin: 60,
        bodyText: `INDIVIDUELLER-HINWEIS-${kind}-ANFANG mit äöü und ß. INDIVIDUELLER-HINWEIS-${kind}-ENDE`,
        leistungsbereichFormulare: { [area]: { erzeugen: true, text: `INDIVIDUELLER-HINWEIS-${kind}-ANFANG mit äöü und ß. INDIVIDUELLER-HINWEIS-${kind}-ENDE` } }
      });
      const custom = { abnahme: template('ABNAHME'), einweisung: template('EINWEISUNG') };
      const before = JSON.stringify(custom);
      const routes = [
        ['Deckblätter', () => pdf.generateDeckblaetter(root, project, chapters, settings, [], [], { aktiv: [area] }, custom)],
        ['Fachformulare', () => pdf.generateFormularPdfs(root, project, technical, { aktiv: [area] }, {}, [], custom, settings)]
      ];
      for (const [route, generate] of routes) {
        const files = await generate();
        assert.equal(files.length, 2, `${route}: VOB und Einweisung müssen beide erzeugt werden`);
        for (const file of files) {
          const pages = await readPages(file), text = textOf(pages);
          const acceptance = text.includes('VOB-Abnahmeprotokoll');
          const kind = acceptance ? 'ABNAHME' : 'EINWEISUNG';
          const title = acceptance ? 'VOB-Abnahmeprotokoll' : 'Einweisungsprotokoll';
          for (const page of pages) {
            const actualTitle = page.items.find(i => i.str === title);
            assert.ok(actualTitle, `${route}/${kind}: Titel auf jeder Seite`);
            assert.ok(Math.abs(actualTitle.transform[4] - 60) < .1, `${route}/${kind}: tatsächlicher Titelrand muss 60 pt sein`);
            assert.ok(Math.abs(actualTitle.height - 24) < .1, `${route}/${kind}: tatsächliche Titelgröße muss 24 pt sein`);
            assert.equal(page.items[0].str, title, `${route}/${kind}: ausgeschalteter Projektkopf darf vor dem Titel nicht erscheinen`);
          }
          for (const part of ['ANFANG', 'ENDE']) assert.ok(compact(text).includes(`INDIVIDUELLER-HINWEIS-${kind}-${part}`), `${route}/${kind}: eigener Hinweis vollständig`);
          const marker = pages.flatMap(p => p.items).find(i => i.str.includes(`INDIVIDUELLER-HINWEIS-${kind}-ANFANG`));
          assert.ok(marker && Math.abs(marker.height - 12) < .1, `${route}/${kind}: eigener Hinweis muss 12 pt verwenden`);
          assert.ok(Math.abs(marker.transform[4] - 60) < .1, `${route}/${kind}: eigener Hinweis beginnt am gespeicherten Rand`);
          assert.doesNotMatch(text, /Seite [0-9]+ (?:von|\/) [0-9]+|Unterschriften nach tatsächlicher Durchführung|Name \/ Funktion \/ Unterschrift/);
        }
      }
      assert.equal(JSON.stringify(custom), before, 'Gespeicherte Protokolloptionen bleiben unverändert');
    } finally { await fs.rm(root, { recursive: true, force: true }); }
  });

  test('PDF-Design: echte Anlagenbeschreibung verwendet dieselben Materialausschlüsse wie die Geräteliste', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-pdf-design-material-scope-'));
    try {
      const scopedProject = {
        ...project,
        assistantMaterialPolicy: {
          version: 2,
          exclusions: {
            connectionTerminals: true, cablesAndWires: false, fasteningMaterial: false,
            distributionTerminals: false, screwFuses: false, cableLugsAndConnectors: false,
            switchMaterial: false, installationSystems: false, smallConsumables: false
          }
        }
      };
      const lists = [{
        id: 'material-scope', kapitel: '6.4', titel: 'Künstlicher Materialabgleich',
        leistungsbereich: area, aktiv: true, export: true,
        positionen: [
          { pos: 1, hersteller: 'ABB', typ: 'S201-B16', beschreibung: 'Leitungsschutzschalter' },
          { pos: 2, hersteller: 'WAGO', typ: '221-413', beschreibung: 'Verbindungsklemme' },
          { pos: 3, hersteller: 'MANUELL-AUSGESCHLOSSENE-MARKE', typ: 'MANUELL-EXCLUDED', kategorie: 'Verbrauchsmaterial (nicht dokumentieren)' }
        ]
      }];
      const scopedMatrix = matrix.filter(e => ['general', 'description'].includes(e.id));
      const areas = { aktiv: [area] };
      const snapshot = () => Buffer.from(JSON.stringify({ scopedProject, lists, scopedMatrix, areas, settings }));
      const before = snapshot();
      const files = await pdf.generateFormularPdfs(root, scopedProject, scopedMatrix, areas, {}, [], {}, settings, lists);
      assert.equal(files.length, 1);
      assert.ok(path.basename(files[0]).includes('Anlagenbeschreibung'));
      const text = textOf(await readPages(files[0]));
      assert.match(text, /1 erfasste Gerätepositionen\./);
      assert.doesNotMatch(text, /[23] erfasste Gerätepositionen\./);
      assert.match(text, /Hersteller: ABB\./);
      assert.doesNotMatch(text, /WAGO|221-413|MANUELL-AUSGESCHLOSSENE-MARKE|MANUELL-EXCLUDED/);
      assert.deepEqual(snapshot(), before, 'Projektregeln und ursprüngliche Materialpositionen bleiben bytegleich');
    } finally { await fs.rm(root, { recursive: true, force: true }); }
  });

  test('PDF-Design: Verbundexport erhält Originalbytes, Freigabe und tatsächliche Inhaltsverzeichnis-Linkziele', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-pdf-design-merge-'));
    try {
      const { createProjectFolder } = require('../services/projectService');
      const { buildExportliste, prepareFinalExport } = require('../services/exportService');
      const original = await PDFDocument.create(); original.addPage([421, 333]).drawText('SYNTHETISCHES EXTERNES ORIGINAL');
      const bytes = Buffer.from(await original.save()); await fs.mkdir(path.join(root, 'imports'), { recursive: true }); await fs.writeFile(path.join(root, 'imports', 'external.pdf'), bytes);
      const attachments = [{ id: 'external-fixture', title: 'Künstliches Original', originalName: 'external.pdf', relativePath: 'imports/external.pdf', mimeType: 'application/pdf', category: 'Datenblätter', status: 'freigegeben', aktiv: true, export: true, review: { status: 'accepted', artificial: true } }];
      const before = JSON.stringify(attachments), decisionPath = path.join(root, 'synthetic-decisions.json');
      await fs.writeFile(decisionPath, before);
      const exportPath = path.join(root, 'exportliste.json');
      await createProjectFolder(root, project);
      await pdf.generateDeckblaetter(root, project, [], settings, [], attachments);
      await pdf.generateInhaltsverzeichnis(root, project, [], settings, [], attachments);
      await buildExportliste(root, project, [], exportPath, [], attachments, []);
      const result = await prepareFinalExport(root, project, [], exportPath, { systemSettings: settings });
      assert.deepEqual(await fs.readFile(path.join(root, 'imports', 'external.pdf')), bytes);
      assert.equal(JSON.stringify(attachments), before, 'Freigabeobjekt darf nicht geändert werden');
      assert.equal(await fs.readFile(decisionPath, 'utf8'), before, 'Gespeicherte künstliche Dateientscheidung bleibt bytegleich');
      const finalFiles = await fs.readdir(path.dirname(result.completePdfPath));
      assert.ok((await Promise.all(finalFiles.filter(f => f.endsWith('.pdf') && !f.endsWith('Gesamtdokumentation.pdf')).map(f => fs.readFile(path.join(path.dirname(result.completePdfPath), f))))).some(b => b.equals(bytes)), 'Einzeloriginal muss bytegleich exportiert werden');
      const merged = await PDFDocument.load(await fs.readFile(result.completePdfPath)), ordered = JSON.parse(await fs.readFile(exportPath));
      assert.equal(merged.getPageCount(), result.completePdfPages);
      const external = ordered.find(e => e.attachmentId === 'external-fixture'); assert.ok(external?.startSeite);
      const externalPage = merged.getPage(external.startSeite - 1); assert.equal(externalPage.getWidth(), 421); assert.equal(externalPage.getHeight(), 333);
      const toc = ordered.find(e => e.isToc || e.kapitel === '0'), refs = new Set(merged.getPages().map(p => p.ref.toString()));
      let links = 0, externalLinked = false;
      for (let index = toc.startSeite - 1; index < toc.startSeite - 1 + toc.seiten; index++) {
        const annots = merged.getPage(index).node.Annots();
        for (const ref of annots?.asArray() || []) {
          const annotation = merged.context.lookup(ref, PDFDict), action = annotation.lookupMaybe(PDFName.of('A'), PDFDict); if (!action) continue;
          const destination = action.lookupMaybe(PDFName.of('D'), PDFArray); if (!destination) continue;
          assert.ok(refs.has(destination.get(0).toString()), 'Linkziel muss eine tatsächlich exportierte Seite sein'); links++;
          if (destination.get(0).toString() === externalPage.ref.toString()) externalLinked = true;
        }
      }
      assert.ok(links > 0 && externalLinked, 'Original muss über tatsächliches Inhaltsverzeichnis erreichbar sein');
    } finally { await fs.rm(root, { recursive: true, force: true }); }
  });
}

module.exports = { buildCatalog, readPages, textOf };
