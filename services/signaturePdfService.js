const fs = require('node:fs/promises');
const path = require('node:path');
const PDFDocument = require('pdfkit');
const { resolveCreatorLogo } = require('./logoService');
const { assertSafePath } = require('./pathService');

const invalid = message => Object.assign(new Error(message), { status: 400, code: 'SIGNATURE_UNAVAILABLE' });

// An existing image is only used after an explicit generation request. Missing
// or unreadable signatures must never silently become unsigned success.
async function loadPersonalSignature(rootDir, settings = {}) {
  if (settings.personalSignature?.enabled !== true) return null;
  const selected = settings.personalSignature;
  const relative = typeof selected.path === 'string' ? selected.path : '';
  if (!/^creator\//.test(relative) || !/\.(?:png|jpe?g)$/i.test(relative)) throw invalid('Bitte zuerst eine PNG- oder JPG-Unterschrift in „Meine Erstellerdaten“ hinterlegen.');
  let doc;
  try {
    const storage = path.join(rootDir, 'storage');
    const file = resolveCreatorLogo(storage, relative);
    await assertSafePath(storage, file, { type: 'file' });
    const info = await fs.stat(file);
    if (info.size > 8 * 1024 * 1024 || !info.size) throw invalid('Die Unterschriftsdatei ist zu groß oder leer.');
    const buffer = await fs.readFile(file);
    const png = buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
    const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    if (!png && !jpeg) throw invalid('Die Unterschrift muss eine echte PNG- oder JPG-Bilddatei sein.');
    doc = new PDFDocument({ autoFirstPage: false });
    const image = doc.openImage(buffer);
    if (!image.width || !image.height || image.width > 12000 || image.height > 12000 || image.width * image.height > 32000000) throw invalid('Die Bildabmessungen der Unterschrift sind zu groß.');
    return { buffer, width: image.width, height: image.height, name: String(selected.name || '').trim().slice(0, 300) };
  } catch (error) {
    if (error.code === 'SIGNATURE_UNAVAILABLE') throw error;
    throw invalid('Die hinterlegte Unterschrift ist nicht lesbar. Bitte prüfe die Datei in „Meine Erstellerdaten“.');
  } finally { if (doc) doc.destroy(); }
}

function signaturePlacement(signature, box) {
  const ratio = Math.min(box.width / signature.width, box.height / signature.height);
  const width = Math.min(box.width, signature.width * ratio), height = Math.min(box.height, signature.height * ratio);
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
}

function drawPersonalSignature(doc, signature, box) {
  if (!signature) return;
  const before = { x: doc.x, y: doc.y };
  const placed = signaturePlacement(signature, box);
  doc.save();
  doc.image(signature.buffer, placed.x, placed.y, { width: placed.width, height: placed.height });
  doc.restore();
  doc.x = before.x; doc.y = before.y;
}

module.exports = { loadPersonalSignature, signaturePlacement, drawPersonalSignature };
