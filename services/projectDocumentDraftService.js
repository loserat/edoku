const PDFDocument = require("pdfkit");
const { loadProjectWorkspace } = require("./projectWorkspaceService");
const { prepareDocumentInput } = require("../src/api/assistantSchemas");
const { parse, fault } = require("../src/api/validation");
const store = require("./projectDataStoreService");
const { PDF_THEME: theme } = require('./pdfThemeService');
const { writeProjectHeader, writeTitle, attachContinuation, writeParagraph, writeSection, writeMetadata, writePageFooters } = require('./pdfLayoutService');

async function prepareProjectDocument(root, assistant, userId, projectId, jobId, etag, input) {
  const data = parse(prepareDocumentInput, input);
  const revision = store.projectDataRevision(root, userId, projectId);
  if (!etag) throw fault("If-Match ist erforderlich.", 428, "PRECONDITION_REQUIRED");
  if (etag !== `"${revision}"`) throw fault("Projekt wurde geändert. Neu lesen.", 412, "PRECONDITION_FAILED");
  if (assistant.job(userId, jobId).project_id !== projectId) throw fault("Auftrag wurde nicht gefunden.", 404, "NOT_FOUND");
  const workspace = await loadProjectWorkspace(root, userId, projectId);
  const target = data.content.documentId ? workspace.matrix.find(entry => entry.id === data.content.documentId && entry.aktiv && (data.content.scope !== "documentation" || entry.export) && entry.formularart === "Text") : null;
  if (target && require('./betriebskarteiService').bkKind(target)) throw fault('BK01 und BK02 werden als Betriebskarteien mit gemeinsamer Eingabe erstellt, nicht als allgemeiner Projekttext.',409,'BK_FORM_REQUIRED');
  if ((data.content.documentId && !target) || (data.content.scope === "documentation" && !target)) throw fault("Aktives Textkapitel wurde nicht gefunden.", 409, "DOCUMENT_TARGET_CHANGED");
  const category = data.category || (target && (target.dokumenttyp === "Anlagenbeschreibung" || /Anlagenbeschreibung/.test(target.titel)) ? "Anlagenbeschreibungen" : "Betriebsanweisungen");
  const { content, ...metadata } = data;
  const pdf = new PDFDocument({ size: "A4", margins: { top: theme.margins.portrait, left: theme.margins.portrait, right: theme.margins.portrait, bottom: theme.margins.footer }, bufferPages: true, info: { Title: data.title, Author: "edoku" } });
  const chunks = [];
  const bytes = new Promise((resolve, reject) => { pdf.on("data", chunk => chunks.push(chunk)); pdf.on("end", () => resolve(Buffer.concat(chunks))); pdf.on("error", reject); });
  const heading = continued => {
    writeProjectHeader(pdf, { project: workspace.projekt, caption: 'ENTWURF · Zur manuellen Sichtung' });
    writeTitle(pdf, data.title, { subtitle: continued ? 'Fortsetzung' : target ? `Kapitel: ${target.titel}` : 'Interne Projektunterlage' });
  };
  heading(false);
  const detach = attachContinuation(pdf, () => heading(true));
  try {
    writeMetadata(pdf, [['Revision', data.documentRevision || 'Entwurf']]);
    writeParagraph(pdf, 'Vorbereitet zur manuellen Sichtung. Keine Bestätigung einer Prüfung oder Abnahme.', { size: theme.sizes.caption });
    for (const section of content.sections) {
      writeSection(pdf, section.heading);
      writeParagraph(pdf, section.text);
    }
    writeMetadata(pdf, [['Quelle', data.sourceLabel]], { size: theme.sizes.caption });
  } finally { detach(); }
  writePageFooters(pdf, { project: workspace.projekt, chapter: target?.displayKapitel || target?.kapitel || '', label: 'ENTWURF' });
  pdf.end(); const buffer = await bytes;
  store.assertProjectRevision(root, userId, projectId, revision);
  return assistant.propose(userId, jobId, { ...metadata, category, projectDocument: content }, { originalName: `${target?.id || "intern"}_${data.documentRevision || "Entwurf"}.pdf`, buffer });
}
module.exports = { prepareProjectDocument };
