const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), os = require('node:os'), zlib = require('node:zlib');
const { PDFDocument, PDFName, PDFRawStream } = require('pdf-lib');
const { loadPersonalSignature, signaturePlacement } = require('../services/signaturePdfService');
const { generateFormularPdfs, generateDeckblaetter } = require('../services/pdfService');

// Deliberately artificial wave, never a person's handwritten signature.
function artificialPng(width = 260, height = 60) {
  function crc(bytes) { let value = 0xffffffff; for (const byte of bytes) { value ^= byte; for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0); } return (value ^ 0xffffffff) >>> 0; }
  function chunk(name, body) { const type = Buffer.from(name), size = Buffer.alloc(4), checksum = Buffer.alloc(4); size.writeUInt32BE(body.length); checksum.writeUInt32BE(crc(Buffer.concat([type, body]))); return Buffer.concat([size, type, body, checksum]); }
  const header = Buffer.alloc(13); header.writeUInt32BE(width); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 6;
  const pixels = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const position = y * (width * 4 + 1) + 1 + x * 4;
    const mark = x > 8 && x < width - 8 && Math.abs(y - (height / 2 + Math.sin(x / 8) * height / 5)) < 2;
    pixels[position] = 34; pixels[position + 1] = 53; pixels[position + 2] = 98; pixels[position + 3] = mark ? 255 : 0;
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
}
const project = { projektname: 'Synthetische Signaturprüfung', projektnummer: 'SIGNATURE-TEST', auftraggeber: 'Künstlicher Auftraggeber', liegenschaft: 'Testhalle', baumassnahme: 'Künstliche Prüfung', ausfuehrendeFirma: 'Künstlicher Fachbetrieb', firmenanschrift: 'Testweg 1' };
const declaration = { id: 'declare', kapitel: '2.1', titel: 'Konformität Elektroinstallation', dokumenttyp: 'Konformitätserklärung', ebene: 2, aktiv: true, export: true, sortierung: 2001, leistungsbereich: 'Elektroinstallation / DIN VDE 0100' };
const baseSettings = { lizenz: { brandingAktiv: false }, ersteller: {} };
const signatureSettings = { ...baseSettings, personalSignature: { enabled: true, path: 'creator/signature.png', name: 'Synthetische Testperson' } };
async function rootWithImage() { const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-signature-test-')); await fs.mkdir(path.join(root, 'storage/creator'), { recursive: true }); await fs.writeFile(path.join(root, 'storage/creator/signature.png'), artificialPng()); return root; }
async function pdf(file) { return PDFDocument.load(await fs.readFile(file)); }
function imageCount(document) { return document.context.enumerateIndirectObjects().filter(([, object]) => object instanceof PDFRawStream && object.dict.lookup(PDFName.of('Subtype'))?.toString() === '/Image').length; }
async function text(file) { const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs'); const task = getDocument({ data: new Uint8Array(await fs.readFile(file)), useSystemFonts: true }); try { const doc = await task.promise; const pages = []; for (let page = 1; page <= doc.numPages; page++) pages.push((await (await doc.getPage(page)).getTextContent()).items.map(item => item.str).join(' ')); return pages.join('\n'); } finally { await task.destroy(); } }

test('Signatur wird ausschließlich ausdrücklich geladen; hohe und breite Bilder bleiben im vorgesehenen Feld', async () => {
  assert.equal(await loadPersonalSignature('/does-not-exist', { personalSignature: { path: 'creator/missing.png' } }), null);
  const box = { x: 48, y: 680, width: 230, height: 28 };
  for (const size of [{ width: 1200, height: 80 }, { width: 80, height: 1200 }]) {
    const place = signaturePlacement(size, box);
    assert.ok(place.x >= box.x && place.y >= box.y); assert.ok(place.x + place.width <= box.x + box.width + 0.001); assert.ok(place.y + place.height <= box.y + box.height + 0.001);
  }
});

test('Angeforderte fehlende, fremde, verknüpfte oder ungültige Unterschrift ist ein Fehler statt stiller unsignierter Ausgabe', async () => {
  const root = await rootWithImage(), outside = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-signature-outside-'));
  try {
    for (const value of ['', 'creator/missing.png', 'creator/../../secret.png', 'storage/other.png', 'creator/image.webp']) await assert.rejects(loadPersonalSignature(root, { personalSignature: { enabled: true, path: value } }), { code: 'SIGNATURE_UNAVAILABLE' });
    await fs.writeFile(path.join(root, 'storage/creator/bad.png'), 'Not a raster image');
    await assert.rejects(loadPersonalSignature(root, { personalSignature: { enabled: true, path: 'creator/bad.png' } }), { code: 'SIGNATURE_UNAVAILABLE' });
    await fs.writeFile(path.join(outside, 'outside.png'), artificialPng()); await fs.symlink(path.join(outside, 'outside.png'), path.join(root, 'storage/creator/link.png'));
    await assert.rejects(loadPersonalSignature(root, { personalSignature: { enabled: true, path: 'creator/link.png' } }), { code: 'SIGNATURE_UNAVAILABLE' });
    const file = (await generateFormularPdfs(root, project, [declaration], { aktiv: [declaration.leistungsbereich] }, [], [], {}, baseSettings))[0]; const before = await fs.readFile(file);
    await assert.rejects(generateFormularPdfs(root, project, [declaration], { aktiv: [declaration.leistungsbereich] }, [], [], {}, { personalSignature: { enabled: true, path: 'creator/missing.png' } }), { code: 'SIGNATURE_UNAVAILABLE' });
    assert.deepEqual(await fs.readFile(file), before, 'Existing generated PDF survives failed signature preflight');
  } finally { await fs.rm(root, { recursive: true, force: true }); await fs.rm(outside, { recursive: true, force: true }); }
});

test('Eigene Formulare bleiben standardmäßig ohne Bild; explizite Signatur wird im eigenen Feld ergänzt, Datum bleibt offen', async () => {
  const root = await rootWithImage();
  try {
    const input = JSON.stringify(signatureSettings), area = { aktiv: [declaration.leistungsbereich] };
    const unsigned = (await generateFormularPdfs(root, project, [declaration], area, [], [], {}, { ...signatureSettings, personalSignature: { ...signatureSettings.personalSignature, enabled: false } }))[0];
    assert.equal(imageCount(await pdf(unsigned)), 0);
    const file = (await generateFormularPdfs(root, project, [declaration], area, [], [], {}, signatureSettings))[0];
    assert.ok(imageCount(await pdf(file)) >= 1); const content = await text(file); assert.match(content, /Synthetische Testperson/); assert.match(content, /Ort, Datum/); assert.match(content, /Name \/ Funktion/); assert.equal(JSON.stringify(signatureSettings), input);
    const protocols = [{ id: 'accept', kapitel: '8', titel: 'Abnahme', dokumenttyp: 'Kapitel', ebene: 1, aktiv: true, export: true, sortierung: 8000 }, { id: 'train', kapitel: '9', titel: 'Einweisung', dokumenttyp: 'Kapitel', ebene: 1, aktiv: true, export: true, sortierung: 9000 }];
    for (const protocol of await generateDeckblaetter(root, project, protocols, signatureSettings)) { assert.ok(imageCount(await pdf(protocol)) >= 1); const content = await text(protocol); assert.match(content, /ENTWURF/); assert.match(content, /Offen/); assert.equal((await pdf(protocol)).getPageCount(), 2); }
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test('Ein hochgeladenes unterschriebenes Original wird auch bei aktivierter persönlicher Signatur nicht verändert', async () => {
  const root = await rootWithImage();
  try {
    const original = await PDFDocument.create(); original.addPage().drawText('SYNTHETIC EXTERNAL ORIGINAL', { x: 48, y: 700 }); const bytes = await original.save(); const source = path.join(root, 'storage/original.pdf'); await fs.writeFile(source, bytes);
    const matrix = [{ id: 'accept', kapitel: '8', titel: 'Abnahme', dokumenttyp: 'Kapitel', ebene: 1, aktiv: true, export: true, sortierung: 8000 }];
    const attachments = [{ id: 'signed-original', category: 'Abnahmeprotokolle', title: 'Künstliches Original', mimeType: 'application/pdf', relativePath: 'storage/original.pdf', export: true }];
    assert.equal((await generateDeckblaetter(root, project, matrix, signatureSettings, [], attachments)).length, 0);
    assert.deepEqual(await fs.readFile(source), Buffer.from(bytes)); assert.equal(imageCount(await pdf(source)), 0);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
