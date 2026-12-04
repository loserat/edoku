const path = require('node:path');
const fsp = require('node:fs/promises');
const { requireAuth } = require('../../services/authService');
const { readJson, writeJson } = require('../../services/jsonService');
const { mergeSystemSettings, DEFAULT_SYSTEM_SETTINGS } = require('../../services/settingsService');
const { createProjectFolder } = require('../../services/projectService');
const { listPdfPreviewFiles, listFinalExportFiles, resolvePdfPreviewFile, resolveExportDownloadFile } = require('../../services/pdfPreviewService');
const { buildExportPreview } = require('../../services/exportPreviewService');
const { buildExportliste, prepareFinalExport } = require('../../services/exportService');
const { sortDocuments } = require('../../services/chapterNumberingService');
const { numberMatrixForExport, estimateBinderCount: countBinders } = require('../../services/documentationPlanService');
const { brandschutzPhotosRelevant, inspectBrandschutzPhotos } = require('../../services/brandschutzPhotoService');
const { generateBrandschutzPdf, generateFormularPdfs, generateGeraetelisten, generateInhaltsverzeichnis, generateOrdnerruecken, generateTrennstreifen, getOrdnerRueckenLayouts, getOrdnerRueckenPrintPlan, getTrennstreifenEntries } = require('../../services/pdfService');
const { generateCompleteDocumentation } = require('../../services/projectWorkspaceService');
const SeparatorLayout = require('../../public/js/separator-layout');

// Keep registration at its original position after the shared authorization/commit guards.
function registerExportUiRoutes(app, { ROOT_DIR, CONFIG_DIR, loadCurrent, currentFiles, currentExportEntries, updateMatrixOutputSelection, syncProjectDerivedData, okOrRedirect, redirectWithFlash, fail }) {
app.get("/export", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    data.exportliste = await currentExportEntries(data);
    const pdfPreviewFiles = await listPdfPreviewFiles(ROOT_DIR, data.projekt);
    const finalExportFiles = await listFinalExportFiles(ROOT_DIR, data.projekt);
    const ordnerrueckenSettings = (((data.systemSettings || {}).export || {}).ordnerruecken || {});

    res.render("export", {
      active: "export",
      systemSettings: data.systemSettings,
      exportliste: data.exportliste,
      ordnerstruktur: data.ordnerstruktur,
      dokumente: sortDocuments(numberMatrixForExport(data.matrix, data.geraetelisten, data.anhaenge, data.leistungsbereiche, data.projekt)),
      preview: buildExportPreview({
        projekt: data.projekt,
        matrix: data.matrix,
        exportliste: data.exportliste,
        projektSysteme: data.projektSysteme,
        geraetelisten: data.geraetelisten, anhaenge: data.anhaenge, leistungsbereiche: data.leistungsbereiche
      }),
      pdfPreviewFiles,
      finalExportFiles,
      ordnerrueckenSettings,
      binderLayouts: getOrdnerRueckenLayouts(),
      separatorEntries:getTrennstreifenEntries(data.projekt,data.matrix,data.geraetelisten,data.anhaenge,data.leistungsbereiche),
      estimatedBinderCount: estimateBinderCount(data)
    });
  } catch (error) {
    next(error);
  }
});

app.post("/export/matrix", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    await writeJson(files.dokumentenmatrix, updateMatrixOutputSelection(await readJson(files.dokumentenmatrix, []), req.body));
    okOrRedirect(req, res, "/export");
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

app.post("/export/matrix/aktualisieren", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    await syncProjectDerivedData(files);
    redirectWithFlash(res, "/export", "success", "Dokumentenmatrix wurde aktualisiert.");
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

app.get("/export/pdf-preview", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    res.sendFile(await resolvePdfPreviewFile(ROOT_DIR, data.projekt, req.query.file));
  } catch (error) {
    next(error);
  }
});

app.get("/export/download", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    res.download(await resolveExportDownloadFile(ROOT_DIR, data.projekt, req.query.file));
  } catch (error) {
    next(error);
  }
});

async function deletePdfFilesRecursive(folderPath) {
  let deleted = 0;
  let entries = [];

  try {
    entries = await fsp.readdir(folderPath, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return 0;
    throw error;
  }

  for (const entry of entries) {
    const entryPath = path.join(folderPath, entry.name);
    if (entry.isDirectory()) {
      deleted += await deletePdfFilesRecursive(entryPath);
    } else if (entry.isFile() && path.extname(entry.name).toLowerCase() === ".pdf") {
      await fsp.unlink(entryPath);
      deleted += 1;
    }
  }

  return deleted;
}

async function projectPhotoWarnings(data) {
  return brandschutzPhotosRelevant(data.matrix, data.leistungsbereiche)
    ? inspectBrandschutzPhotos(ROOT_DIR, data.projekt, data.brandschutz) : [];
}


function estimateBinderCount(data, capacity) {
  const pagesPerBinder = capacity || data.systemSettings?.export?.ordnerruecken?.seitenProOrdner || 80;
  return countBinders(data.exportliste, pagesPerBinder);
}

app.post("/export/projektordner", requireAuth, async (req, res) => {
  await createProjectFolder(ROOT_DIR, (await loadCurrent(req)).projekt);
  redirectWithFlash(res, "/export", "success", "Projektordner wurde erstellt.");
});

app.post("/export/dokumentation", requireAuth, async (req, res) => {
  try {
    const data = await loadCurrent(req);
    data.systemSettings.personalSignature.enabled = req.body.includeSignature === 'on';
    await require("../../services/signaturePdfService").loadPersonalSignature(ROOT_DIR,data.systemSettings);
    const generated = await generateCompleteDocumentation(ROOT_DIR, data);
    const photoWarnings = await projectPhotoWarnings(data);
    redirectWithFlash(res, "/export", photoWarnings.length ? "warning" : "success", `Dokumentation wurde generiert (${generated.length} PDFs).${photoWarnings.length ? ` ${photoWarnings.length} Brandschutz-Fotoverweis(e) führen zu fehlenden oder nicht zugreifbaren Dateien.` : ""}`);
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

app.post("/export/pdfs-loeschen", requireAuth, async (req, res) => {
  try {
    const data = await loadCurrent(req);
    const paths = await createProjectFolder(ROOT_DIR, data.projekt);
    const deleted = await deletePdfFilesRecursive(paths.generatedPath) + await deletePdfFilesRecursive(paths.finalPath);
    await buildExportliste(ROOT_DIR, data.projekt, data.matrix, data.files.exportliste, data.projektSysteme, data.anhaenge, data.geraetelisten, data.leistungsbereiche, { brandschutz: data.brandschutz });
    redirectWithFlash(res, "/export", "success", `${deleted} PDF-Datei(en) wurden gelöscht.`);
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

app.post("/export/inhaltsverzeichnis", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  await generateInhaltsverzeichnis(ROOT_DIR, data.projekt, data.matrix, data.systemSettings, data.geraetelisten, data.anhaenge, data.leistungsbereiche);
  redirectWithFlash(res, "/export", "success", "Inhaltsverzeichnis wurde generiert.");
});

app.post("/export/formulare", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
    data.systemSettings.personalSignature.enabled = req.body.includeSignature === 'on';
    await require("../../services/signaturePdfService").loadPersonalSignature(ROOT_DIR,data.systemSettings);
  await generateFormularPdfs(ROOT_DIR, data.projekt, data.matrix, data.leistungsbereiche, data.systemConfig, data.projektSysteme, data.templates, data.systemSettings, data.geraetelisten, data.anhaenge);
  redirectWithFlash(res, "/export", "success", "Formular-PDFs wurden generiert.");
});

app.post("/export/geraetelisten", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  await generateGeraetelisten(ROOT_DIR, data.projekt, data.geraetelisten, data.systemSettings, data.matrix, data.leistungsbereiche, data.anhaenge);
  redirectWithFlash(res, "/export", "success", "Gerätelisten wurden generiert.");
});

app.post("/export/brandschutz", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  await generateBrandschutzPdf(ROOT_DIR, data.projekt, data.brandschutz, data.systemSettings, data.matrix, data.geraetelisten, data.leistungsbereiche, data.anhaenge);
  const photoWarnings = await inspectBrandschutzPhotos(ROOT_DIR, data.projekt, data.brandschutz);
  redirectWithFlash(res, "/export", photoWarnings.length ? "warning" : "success", `Brandschutzdokumentation wurde generiert.${photoWarnings.length ? ` ${photoWarnings.length} Fotoverweis(e) führen zu fehlenden oder nicht zugreifbaren Dateien.` : ""}`);
});

app.post("/export/trennstreifen", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  const settingsPath = path.join(CONFIG_DIR, "systemEinstellungen.json");
  // * INFO: Die Trennstreifen-Optionen werden gespeichert, damit die UI nach dem Generieren stabil bleibt.
  const modern=req.body.selectionPresent==='1';
  let separatorOptions,selectedIds;
  try {
    separatorOptions=SeparatorLayout.normalizeOptions({format:req.body.format,
      showInnenText:req.body.showInnenText==='1',showRegisterTitel:req.body.showRegisterTitel==='1',
      showProjektinfo:req.body.showProjektinfo==='1',showLogo:req.body.showLogo==='1',
      showGuides:modern?req.body.showGuides==='1':true,showCutMarks:modern?req.body.showCutMarks==='1':true});
    selectedIds=modern?(req.body.entryIds===undefined?[]:Array.isArray(req.body.entryIds)?req.body.entryIds:[req.body.entryIds]):undefined;
    SeparatorLayout.createPlan(getTrennstreifenEntries(data.projekt,data.matrix,data.geraetelisten,data.anhaenge,data.leistungsbereiche),{...separatorOptions,selectedIds});
  }catch(error){error.status=400;throw error;}
  const currentSettings = mergeSystemSettings(await readJson(settingsPath, DEFAULT_SYSTEM_SETTINGS));
  const updatedSettings = {
    ...currentSettings,
    export: {
      ...currentSettings.export,
      trennstreifen: separatorOptions
    }
  };
  await writeJson(settingsPath, updatedSettings);
  const generated = await generateTrennstreifen(ROOT_DIR, data.projekt, data.matrix, updatedSettings, data.geraetelisten, data.anhaenge, data.leistungsbereiche, {...separatorOptions,selectedIds});
  redirectWithFlash(res, "/export", "success", `Trennstreifen wurden separat generiert (${generated.length} PDF).`);
});

app.post("/export/ordnerruecken", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  data.exportliste = await currentExportEntries(data);
  const settingsPath = path.join(CONFIG_DIR, "systemEinstellungen.json");
  const currentSettings = mergeSystemSettings(await readJson(settingsPath, DEFAULT_SYSTEM_SETTINGS));
  const pagesPerBinder = Math.max(1, Math.min(5000, Number(req.body.seitenProOrdner) || currentSettings.export.ordnerruecken.seitenProOrdner || 80));
  const mode = req.body.anzahlModus === "auto" ? "auto" : "manuell";
  const format = req.body.format === "schmal"
    ? "38x192-r"
    : req.body.format === "breit"
      ? "61x192-r"
      : getOrdnerRueckenLayouts().some(layout => layout.key === req.body.format)
        ? req.body.format
        : "61x192-r";
  const binderOptions = {
    format,
    anzahlModus: mode,
    ordnerAnzahl: mode === "auto" ? estimateBinderCount(data, pagesPerBinder) : Math.max(1, Math.min(999, Math.trunc(Number(req.body.ordnerAnzahl) || 1))),
    seitenProOrdner: pagesPerBinder,
    textausrichtung: req.body.textausrichtung === "quer" ? "quer" : "laengs",
    showLogo: req.body.showLogo === "1",
    showProjektname: req.body.showProjektname === "1",
    showProjektnummer: req.body.showProjektnummer === "1",
    showAuftraggeber: req.body.showAuftraggeber === "1",
    showLiegenschaft: req.body.showLiegenschaft === "1",
    showBaumassnahme: req.body.showBaumassnahme === "1",
    showOrdnernummer: req.body.showOrdnernummer === "1",
    showFormatHint: req.body.showFormatHint === "1"
  };
  // Vor Speicherung/Dateierzeugung prüfen; die Bogenbelegung nicht dauerhaft speichern.
  const printOptions = { ...binderOptions, ausgelasseneFelder: req.body.ausgelasseneFelder ?? [] };
  getOrdnerRueckenPrintPlan(printOptions);
  const updatedSettings = {
    ...currentSettings,
    export: {
      ...currentSettings.export,
      ordnerruecken: binderOptions
    }
  };
  await writeJson(settingsPath, updatedSettings);
  const generated = await generateOrdnerruecken(ROOT_DIR, data.projekt, updatedSettings, printOptions);
  const message = `Ordnerrücken wurden generiert (${generated.length} PDF, ${binderOptions.ordnerAnzahl} Ordner).`;
  if ((req.headers.accept || "").includes("application/json")) {
    const paths = await createProjectFolder(ROOT_DIR, data.projekt);
    const pdfId = path.relative(paths.projectPath, generated[0]).split(path.sep).join("/");
    return res.json({ ok: true, message, pdfUrl: `/export/pdf-preview?file=${encodeURIComponent(pdfId)}` });
  }
  redirectWithFlash(res, "/export#ordnerruecken", "success", message);
});

app.post("/export/exportliste", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  await buildExportliste(ROOT_DIR, data.projekt, data.matrix, data.files.exportliste, data.projektSysteme, data.anhaenge, data.geraetelisten, data.leistungsbereiche, { brandschutz: data.brandschutz });
  redirectWithFlash(res, "/export", "success", "Exportliste wurde aktualisiert.");
});

app.post("/export/final", requireAuth, async (req, res) => {
  try {
    const data = await loadCurrent(req);
    data.systemSettings.personalSignature.enabled = req.body.includeSignature === 'on';
    await require("../../services/signaturePdfService").loadPersonalSignature(ROOT_DIR,data.systemSettings);
    await generateCompleteDocumentation(ROOT_DIR, data);
    const result = await prepareFinalExport(ROOT_DIR, data.projekt, data.matrix, data.files.exportliste, { systemSettings: data.systemSettings, brandschutz: data.brandschutz, leistungsbereiche: data.leistungsbereiche });
    const missingPdfs = result.missingFiles.length + result.skippedMergeFiles.length + result.unassignedFiles.length;
    const warnings = missingPdfs + result.photoWarnings.length;
    const notes = [missingPdfs ? `${missingPdfs} PDF-Datei(en) fehlen oder konnten nicht übernommen werden.` : "",
      result.photoWarnings.length ? `${result.photoWarnings.length} Brandschutz-Fotoverweis(e) führen zu fehlenden oder nicht zugreifbaren Dateien.` : ""].filter(Boolean);
    const message = `${warnings ? "Unvollständiger Export" : "Export erstellt"}: Gesamt-PDF mit ${result.completePdfPages} Seiten, ${result.summary.present} Einzel-PDFs.${notes.length ? ` ${notes.join(" ")} Details in der Reihenfolge-Datei.` : ""}`;
    // Die vollständige Indexberechnung bleibt auch bei fachlich unvollständiger Ausgabe gültig.
    res.locals.projectDataCommitOnWarning = true;
    redirectWithFlash(res, "/export", warnings ? "error" : "success", message.trim());
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

}
module.exports = { registerExportUiRoutes };
