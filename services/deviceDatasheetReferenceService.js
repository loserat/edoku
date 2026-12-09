const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const { PDFDocument } = require('pdf-lib');
const { resolveProjectSource } = require('./projectService');
const { resolveDeviceReferences } = require('./deviceDocumentService');

// Referenzen stammen ausschließlich aus der aktuellen Exportstruktur, nie aus
// gespeicherten Kapitelnummern oder einer geratenen Datenblatt-Kategorie.
async function deviceDatasheetReferences(rootDir, project, plan, lists, attachments = [], inspect) {
  const documents = new Map(), chapters = new Map(), availability = new Map();
  for (const attachment of attachments) {
    if (!attachment?.id) continue;
    documents.set(attachment.id, documents.has(attachment.id) ? null : attachment);
  }
  for (const node of plan.filter(node => node.attachmentId)) {
    chapters.set(node.attachmentId, chapters.has(node.attachmentId) ? null : node);
  }
  const readable = async node => {
    if (!availability.has(node.attachmentId)) {
      availability.set(node.attachmentId, (async () => {
        try {
          const file = await resolveProjectSource(rootDir, project, node.dateipfad);
          if (inspect) return (await inspect(file)).status === 'vorhanden';
          return (await PDFDocument.load(await fs.readFile(file))).getPageCount() > 0;
        } catch { return false; }
      })());
    }
    return availability.get(node.attachmentId);
  };
  const result = new Map();
  for (const list of lists) {
    const references = [];
    for (const [index, row] of (list.positionen || []).entries()) {
      const id = String(row.datenblattId || '').trim();
      const attachment = documents.get(id), node = chapters.get(id);
      let reference = null;
      if (attachment?.category === 'Datenblätter' && node?.requiresFile && node.displayKapitel
        && (!attachment.assistantProvenance || attachment.assistantProvenance.approvedAt)) {
        const bindings = attachment.deviceReferences || attachment.assistantProvenance?.deviceReferences;
        // Alte manuelle Unterlagen haben nur den Geräte-Link. Bei ausdrücklich
        // gespeicherten Artikelbezügen muss genau dieser Bezug noch gültig sein.
        let matches = !bindings?.length;
        if (bindings?.length) {
          const own = bindings.filter(binding => binding.listId === list.id && binding.position === Number(row.pos || index + 1));
          if (own.length === 1) {
            try { resolveDeviceReferences([list], own, 'Datenblätter', 'application/pdf'); matches = true; }
            catch { matches = false; }
          }
        }
        if (matches && await readable(node)) reference = { attachmentId: id, chapter: node.displayKapitel };
      }
      references.push(reference);
    }
    result.set(list.id, {
      chapters: references.map(reference => reference?.chapter || ''),
      fingerprint: crypto.createHash('sha256').update(JSON.stringify(references)).digest('hex')
    });
  }
  return result;
}

module.exports = { deviceDatasheetReferences };
