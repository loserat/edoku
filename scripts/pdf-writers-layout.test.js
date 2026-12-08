const test = require('node:test');
const assert = require('node:assert/strict');
const PDFDocument = require('pdfkit');
const { writeDeclaration } = require('../services/declarationPdfService');
const { writeProjectProtocol } = require('../services/projectProtocolPdfService');

const project = { projektname: 'Künstliche Layoutprüfung', projektnummer: 'LAYOUT-TEST', auftraggeber: 'Muster Auftraggeber', liegenschaft: 'Fiktives Gebäude', ausfuehrendeFirma: 'Muster Elektro', firmenanschrift: 'Musterweg 1', ortDatum: 'NICHT-ALS-PROTOKOLLTERMIN' };
async function render(writer, margin = 48) {
  const doc = new PDFDocument({ size: 'A4', margin, bufferPages: true }), chunks = [];
  const bytes = new Promise((resolve, reject) => { doc.on('data', chunk => chunks.push(chunk)); doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject); });
  writer(doc); doc.end(); return bytes;
}
async function pages(bytes) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true });
  try {
    const pdf = await task.promise, result = [];
    for (let i = 1; i <= pdf.numPages; i++) result.push((await (await pdf.getPage(i)).getTextContent()).items.filter(item => item.str?.trim()));
    return result;
  } finally { await task.destroy(); }
}
const text = result => result.flat().map(item => item.str).join(' ');
function assertBodyOutsideFooter(result) {
  for (const [index, items] of result.entries()) {
    assert.ok(items.some(item => item.str.includes('LAYOUT-TEST')), 'Projektbezug auf Seite ' + (index + 1));
    assert.ok(items.some(item => /Seite \d+ von \d+/.test(item.str)), 'Seitennummer auf Seite ' + (index + 1));
    for (const item of items) if (item.height > 7.6) assert.ok(item.transform[5] > 72, 'Text in Fußzone: ' + item.str);
  }
}

test('Erklärung: zu umfangreiche eigene Inhalte bleiben unverändert und werden nicht abgeschnitten', () => {
  const doc = new PDFDocument({ size: 'A4', margin: 48, bufferPages: true }); doc.resume();
  const input = { project: { ...project, ausfuehrendeFirma: 'Lange Firmenbezeichnung '.repeat(120) }, title: 'Konformitätserklärung', areas: ['Test'], norms: [], statements: [{ areas: ['Test'], text: 'Eigener vollständiger Text. '.repeat(180) }], template: { showProjectHeader: true, showLeistungsbereich: true, showNormen: true, showSignature: true, showFooter: true, fontSizeBody: 14 } };
  const before = JSON.stringify(input); let signed = 0;
  assert.throws(() => writeDeclaration(doc, { ...input, drawSignature: () => { signed++; } }), { status: 422, apiCode: 'DECLARATION_PAGE_LIMIT' });
  assert.equal(signed, 0); assert.equal(JSON.stringify(input), before); assert.equal(doc.bufferedPageRange().count, 1); doc.end();
});

test('Protokolle: lange Werte und eigene Hinweise vollständig; Standard weiter zwei Seiten, Schalter wirksam', async () => {
  for (const kind of ['abnahme', 'einweisung']) {
    const standard = await pages(await render(doc => writeProjectProtocol(doc, { kind, project, template: { fontSizeTitle: 18, fontSizeBody: 10 }, areas: ['Elektroinstallation'] })));
    assert.equal(standard.length, 2);
    assert.ok(!text(standard).includes(project.ortDatum));
    assertBodyOutsideFooter(standard);
    let signatures = 0, logos = 0;
    const result = await pages(await render(doc => writeProjectProtocol(doc, {
      kind, project: { ...project, auftraggeber: 'Lange vollständige Auftraggeberangabe '.repeat(100) + 'AUFTRAGGEBERENDE' }, areas: ['Elektroinstallation'],
      template: { showProjectHeader: false, showFooter: false, showSignature: false, fontSizeTitle: 22, fontSizeBody: 13, bodyText: 'Eigener vollständiger Protokollhinweis. '.repeat(100) + 'HINWEISENDE' },
      drawSignature: () => { signatures++; }, drawLogo: () => { logos++; }
    }), 60));
    assert.ok(text(result).includes('AUFTRAGGEBERENDE')); assert.ok(text(result).includes('HINWEISENDE'));
    assert.ok(!text(result).includes('Unterschriften nach tatsächlicher Durchführung'));
    assert.ok(!/Seite \d+ von/.test(text(result))); assert.equal(signatures, 0); assert.equal(logos, 0);
    const title = result[0].find(item => item.str === (kind === 'abnahme' ? 'VOB-Abnahmeprotokoll' : 'Einweisungsprotokoll'));
    assert.equal(title.height, 22); assert.equal(title.transform[4], 60);
    for (const item of result.flat().filter(item => item.str.includes('Eigener vollständiger Protokollhinweis'))) assert.equal(item.height, 13);
  }
});

test('Assistentenentwurf: mehrseitiger Inhalt und Quelle vollständig; Vorschlag und Revisionsschutz unverändert', async () => {
  const workspacePath = require.resolve('../services/projectWorkspaceService'), subjectPath = require.resolve('../services/projectDocumentDraftService');
  const previousWorkspace = require.cache[workspacePath], previousSubject = require.cache[subjectPath];
  const store = require('../services/projectDataStoreService'), originalRevision = store.projectDataRevision, originalAssert = store.assertProjectRevision;
  let checked = 0, proposal;
  require.cache[workspacePath] = { id: workspacePath, filename: workspacePath, loaded: true, exports: { loadProjectWorkspace: async () => ({ projekt: project, matrix: [] }) } };
  delete require.cache[subjectPath]; store.projectDataRevision = () => 'LAYOUT-REV'; store.assertProjectRevision = () => { checked++; };
  try {
    const input = { title: 'Künstlicher Dokumententwurf', documentRevision: 'R1', sourceLabel: 'Künstliche lange Quellenangabe '.repeat(8) + 'QUELLENENDE', reason: 'Nur künstliche Daten für die Layoutprüfung', content: { scope: 'internal', sections: [{ heading: 'Künstlicher Abschnitt', text: 'Projektbezogener künstlicher Text. '.repeat(160) + 'TEXTENDE' }] } };
    const before = JSON.stringify(input);
    const answer = await require(subjectPath).prepareProjectDocument('/not-used', { job: () => ({ project_id: 'p' }), propose: async (user, job, metadata, file) => { proposal = { user, job, metadata, file }; return { state: 'pending', id: 'synthetic-proposal' }; } }, 'u', 'p', 'j', '"LAYOUT-REV"', input);
    assert.deepEqual(answer, { state: 'pending', id: 'synthetic-proposal' }); assert.equal(checked, 1); assert.equal(JSON.stringify(input), before);
    assert.equal(proposal.user, 'u'); assert.equal(proposal.job, 'j'); assert.deepEqual(proposal.metadata.projectDocument, input.content);
    const result = await pages(proposal.file.buffer); assert.ok(result.length > 1);
    assert.ok(text(result).includes('TEXTENDE')); assert.ok(text(result).includes('QUELLENENDE'));
    assertBodyOutsideFooter(result);
    for (const page of result) assert.ok(page.some(item => item.str.includes('ENTWURF')));
    checked = 0;
    await assert.rejects(require(subjectPath).prepareProjectDocument('/not-used', { job: () => ({ project_id: 'p' }) }, 'u', 'p', 'j', '"STALE"', input), { status: 412 });
    assert.equal(checked, 0);
  } finally {
    store.projectDataRevision = originalRevision; store.assertProjectRevision = originalAssert;
    if (previousWorkspace) require.cache[workspacePath] = previousWorkspace; else delete require.cache[workspacePath];
    if (previousSubject) require.cache[subjectPath] = previousSubject; else delete require.cache[subjectPath];
  }
});
