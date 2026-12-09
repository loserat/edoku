const { PDF_THEME, applyTextRole } = require('./pdfThemeService');
const PdfLayout = require('./pdfLayoutService');
const {protocolKind,protocolTargets}=require('./projectProtocolService');
const {writeProjectProtocol}=require('./projectProtocolPdfService');
const { loadPersonalSignature, drawPersonalSignature } = require('./signaturePdfService');
const SeparatorLayout=require('../public/js/separator-layout');
const {createLayout:binderLabelLayout,tableRows:binderTableRows}=require('../public/js/binder-label-layout');
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const PDFDocument = require("pdfkit");
const { assertSafePath } = require("./pathService");
const crypto = require("crypto");
const { createProjectFolder, fileSafeName, resolveProjectSource, projectScope } = require("./projectService");
const { normalizeBrandschutz } = require("./brandschutzService");
const { DEVICE_LIST_PDF_VERSION, normalizeGeraetelisten } = require("./geraetelistenService");
const { getLeistungsbereichConfig, selectedHerstellerConfig } = require("./systemService");
const { formEnabledForLeistungsbereiche, mergeFormTemplates, templateTitle, statementsForKonformitaet } = require("./formTemplateService");
const { writeDeclaration } = require('./declarationPdfService');
const { resolveCreatorLogo, resolveProjectLogo } = require("./logoService");
const { buildDocumentationPlan, filterExportGeraetelisten } = require("./documentationPlanService");
const { pdfBrandIcon } = require('./brandingAssetService');
const { deviceDatasheetReferences } = require('./deviceDatasheetReferenceService');

const BRAND_LINK_URL = "https://nickgm.de";
const PAGE_MARGIN = 48;
const FOOTER_Y_OFFSET = 60;
const BRAND_Y_OFFSET = 34;
const SIGNATURE_HEIGHT = 54;
const SIGNATURE_BOTTOM_OFFSET = 104;
const CM_TO_PT = 28.3464567;
const MM_TO_PT = CM_TO_PT / 10;
const AVERY_ORDNER_RUECKEN_X = 9 * MM_TO_PT;
const AVERY_ORDNER_RUECKEN_WIDTH = 192 * MM_TO_PT;

// Kurze Etiketten liegen zeilenweise; lange Etiketten stehen spaltenweise auf A4.
// ? WARUM: Die Positionen entsprechen den Kalibrierungsbögen 61x192-R und 38x192-R.
function buildAveryOrdnerRueckenRows(topMarginMm, labelHeightMm, rowsPerPage) {
  return Array.from({ length: rowsPerPage }, (_, index) => ({
    x: AVERY_ORDNER_RUECKEN_X,
    y: (topMarginMm + index * labelHeightMm) * MM_TO_PT,
    width: AVERY_ORDNER_RUECKEN_WIDTH,
    height: labelHeightMm * MM_TO_PT
  }));
}

// Hersteller-Kalibrierungsbögen: 38x297-R ab 10 mm, 61x297-R ab 13,5 mm.
function buildAveryOrdnerRueckenColumns(leftMarginMm, labelWidthMm, columnsPerPage) {
  return Array.from({length:columnsPerPage},(_,index)=>({
    x:(leftMarginMm+index*labelWidthMm)*MM_TO_PT,y:0,
    width:labelWidthMm*MM_TO_PT,height:297*MM_TO_PT
  }));
}
const ORDNER_RUECKEN_FORMATS = {
  "38x192-r": {
    label: "Avery Zweckform 38x192-R", productCode: "L4760", optionLabel: "L4760 · 38 × 192 mm · schmal, kurz",
    rowsPerPage: 7,
    positions: buildAveryOrdnerRueckenRows(15.5, 38, 7)
  },
  "61x192-r": {
    label: "Avery Zweckform 61x192-R", productCode: "L4761", optionLabel: "L4761 · 61 × 192 mm · breit, kurz",
    rowsPerPage: 4,
    positions: buildAveryOrdnerRueckenRows(26.5, 61, 4)
  },
  "38x297-r": {
    label: "Avery Zweckform 38x297-R", productCode: "L4758", optionLabel: "L4758 · 38 × 297 mm · schmal, lang",
    cutout:{x:19*MM_TO_PT,y:219*MM_TO_PT,radius:14.5*MM_TO_PT,safeMargin:3*MM_TO_PT},
    rowsPerPage: 5, positions: buildAveryOrdnerRueckenColumns(10,38,5)
  },
  "61x297-r": {
    label: "Avery Zweckform 61x297-R", productCode: "L4759", optionLabel: "L4759 · 61 × 297 mm · breit, lang",
    cutout:{x:30.5*MM_TO_PT,y:219*MM_TO_PT,radius:14.5*MM_TO_PT,safeMargin:3*MM_TO_PT},
    rowsPerPage: 3, positions: buildAveryOrdnerRueckenColumns(13.5,61,3)
  },
  // ? WARUM: Alte gespeicherte Werte bleiben gültig und werden intern auf die neuen Avery-Profile gemappt.
  schmal: { alias: "38x192-r" },
  breit: { alias: "61x192-r" }
};

// Die GUI nutzt dieselben Bogenpositionen wie der PDF-Export, ohne sie verändern zu können.
function getOrdnerRueckenLayouts() {
  return Object.entries(ORDNER_RUECKEN_FORMATS).filter(([, format]) => format.positions).map(([key, format]) => ({
    key, label: format.label, productCode:format.productCode, optionLabel:format.optionLabel, rowsPerPage: format.rowsPerPage,
    pageWidth: 210 * MM_TO_PT, pageHeight: 297 * MM_TO_PT,
    ...(format.cutout?{cutout:{...format.cutout}}:{}),
    positions: format.positions.map(position => ({ ...position })),
    labelLayouts: Object.fromEntries(['laengs','quer'].map(direction=>[direction,Object.fromEntries([true,false].map(logo=>[logo?'mitLogo':'ohneLogo',binderLabelLayout(format.positions[0].width,format.positions[0].height,direction==='quer',logo,format.cutout)]))]))
  }));
}

// Ausgelassene Felder gehören nur zum aktuellen Druckauftrag, nicht zu den Vorlagen.
function getOrdnerRueckenPrintPlan(options = {}) {
  const formatKey = normalizeOrdnerRueckenFormatKey(options.format);
  const format = ORDNER_RUECKEN_FORMATS[formatKey];
  const count = Math.max(1, Math.min(999, Math.trunc(Number(options.ordnerAnzahl) || 1)));
  let skipped = options.ausgelasseneFelder ?? [];
  try { if (typeof skipped === 'string') skipped = JSON.parse(skipped); }
  catch { skipped = null; }
  if (!Array.isArray(skipped) || skipped.length > 999 || skipped.some(slot => !Number.isInteger(slot) || slot < 0 || slot > 1997)) {
    const error = new Error('Die Druckfeldauswahl ist ungültig. Bitte die Ordnerrücken-Ansicht neu öffnen.');
    error.status = 400; throw error;
  }
  const excluded = new Set(skipped), placements = [];
  for (let slot = 0; placements.length < count; slot++) {
    if (excluded.has(slot)) continue;
    placements.push({ index: placements.length, sheet: Math.floor(slot / format.rowsPerPage), row: slot % format.rowsPerPage });
  }
  return { formatKey, count, placements, sheets: placements.at(-1).sheet + 1 };
}

// * INFO: Vollversionen koennen das sichtbare edoku/nickgm-Branding zentral deaktivieren.
function isBrandingEnabled(systemSettings = {}) {
  return !systemSettings.lizenz || systemSettings.lizenz.brandingAktiv !== false;
}

// * INFO: Seitengeometrie-Helfer für einheitliche PDF-Abstände.
function pageLeft(doc) {
  return doc.page.margins.left || PAGE_MARGIN;
}

function pageRight(doc) {
  return doc.page.margins.right || PAGE_MARGIN;
}

function pageContentWidth(doc) {
  return doc.page.width - pageLeft(doc) - pageRight(doc);
}

// Alle PDF-Arten nutzen dieselbe vollständige Exportstruktur.
function buildInhaltsverzeichnisEntries(matrix, geraetelisten = [], anhaenge = [], leistungsbereiche = {}, projekt = {}) {
  return buildDocumentationPlan(matrix, geraetelisten, anhaenge, leistungsbereiche, projekt);
}
function manualChapterNumbers(matrix, lists = [], attachments = [], areas = {}, project = {}) {
  return new Map(buildDocumentationPlan(matrix, lists, attachments, areas, project).filter((entry) => entry.attachmentId).map((entry) => [entry.attachmentId, entry.displayKapitel]));
}

// Alte Ausgaben bleiben in einer privaten Historie erhalten.
async function clearGeneratedPdfs(folderPath, rootDir) {
  await assertSafePath(rootDir, folderPath, { allowMissing: true });
  try {
    const entries = await fsp.readdir(folderPath, { withFileTypes: true });
    await Promise.all(entries
      .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === ".pdf")
      .map(async (entry) => {
        const history = path.join(folderPath, ".previous", crypto.randomUUID());
        await assertSafePath(rootDir, history, { allowMissing: true });
        await fsp.mkdir(history, { recursive: true });
        await fsp.rename(path.join(folderPath, entry.name), path.join(history, entry.name));
      }));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

// Vorherige Formular-PDFs sichern; das Inhaltsverzeichnis bleibt aktiv.
async function clearGeneratedRootFormPdfs(folderPath, rootDir) {
  await assertSafePath(rootDir, folderPath, { allowMissing: true });
  try {
    const entries = await fsp.readdir(folderPath, { withFileTypes: true });
    await Promise.all(entries
      .filter((entry) => entry.isFile()
        && path.extname(entry.name).toLowerCase() === ".pdf"
        && entry.name !== "Inhaltsverzeichnis.pdf")
      .map(async (entry) => {
        const history = path.join(folderPath, ".previous", crypto.randomUUID());
        await assertSafePath(rootDir, history, { allowMissing: true });
        await fsp.mkdir(history, { recursive: true });
        await fsp.rename(path.join(folderPath, entry.name), path.join(history, entry.name));
      }));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

// * INFO: Zeichnet bevorzugt das zentrale Erstellerlogo, alternativ ein Projektlogo.
function writeProjectLogo(doc, projekt, rootDir, systemSettings = {}, options = {}) {
  if (!rootDir) return;

  const logoCandidates = [
    {
      baseDir: path.join(rootDir, "storage"),
      logoPath: systemSettings.ersteller ? systemSettings.ersteller.logoPfad : "",
      resolver: resolveCreatorLogo
    },
    {
      baseDir: rootDir,
      logoPath: projekt.logoPfad,
      resolver: resolveProjectLogo
    }
  ].filter((candidate) => candidate.logoPath);

  if (!logoCandidates.length) return;

  try {
    const logoPath = logoCandidates
      .map((candidate) => {
        try {
          return candidate.resolver(candidate.baseDir, candidate.logoPath);
        } catch {
          return "";
        }
      })
      .find((candidatePath) => candidatePath && fs.existsSync(candidatePath));

    if (!logoPath) return;

    const boxX = options.x || doc.page.width - doc.page.margins.right - 92;
    const boxY = options.y ?? doc.y;
    const boxWidth = options.width || 92;
    const boxHeight = options.height || 34;

    if (options.centerInBox) {
      const image = doc.openImage(logoPath);
      const imageRatio = image.width / image.height;
      const boxRatio = boxWidth / boxHeight;
      const drawWidth = imageRatio > boxRatio ? boxWidth : boxHeight * imageRatio;
      const drawHeight = imageRatio > boxRatio ? boxWidth / imageRatio : boxHeight;
      doc.image(logoPath, boxX + (boxWidth - drawWidth) / 2, boxY + (boxHeight - drawHeight) / 2, {
        width: drawWidth,
        height: drawHeight
      });
      return;
    }

    doc.image(logoPath, boxX, boxY, {
      fit: [boxWidth, boxHeight],
      align: "right"
    });
  } catch (error) {
    console.error("Logo konnte nicht in PDF eingefügt werden:", error.message);
  }
}

// * INFO: Einzelzelle des kompakten Projektkopfs im PDF.
// Full project values are measured rather than clipped into fixed cells.

function writeProjectHeader(doc, projekt, rootDir, systemSettings = {}) {
  const hasLogo = !!(projekt.logoPfad || systemSettings.ersteller?.logoPfad);
  return PdfLayout.writeProjectHeader(doc, { project: projekt,
    ...(hasLogo ? { drawLogo: options => writeProjectLogo(doc, projekt, rootDir, systemSettings, { ...options, centerInBox: true }) } : {}) });
}

function writeDocumentTitle(doc, title, subtitle = "") {
  return PdfLayout.writeTitle(doc, title, { subtitle });
}

function writeCoverPage(doc, projekt, rootDir, systemSettings, entry) {
  writeProjectHeader(doc, projekt, rootDir, systemSettings);
  const x = pageLeft(doc), width = pageContentWidth(doc);
  doc.y = Math.max(doc.y + 22, doc.page.height * 0.18);
  applyTextRole(doc, 'chapter', { color: PDF_THEME.colors.accent }).text(entry.displayKapitel || entry.kapitel, x, doc.y, { width });
  doc.y += 14;
  applyTextRole(doc, 'cover').text(entry.titel || "Kapitel", x, doc.y, { width, lineGap: 3 });
  writeFooter(doc, projekt);
}

function writeSeparatorPage(doc, projekt, entry, options = {}, rootDir, systemSettings = {}) {
  const layout=SeparatorLayout.createLayout(options),chapter=entry.chapter||'',title=entry.title||'Unterkategorie';
  const text=(region,value,bold=true)=>{
    doc.font(bold?'Helvetica-Bold':'Helvetica').fontSize(region.size).fillColor(PDF_THEME.colors.text);
    const textHeight=Math.min(region.height,doc.heightOfString(value,{width:region.width,align:'center',lineGap:1}));
    doc.text(value,region.x,region.y+(region.height-textHeight)/2,{width:region.width,height:region.height,align:'center',ellipsis:true,lineGap:1});
  };
  doc.save();doc.rect(0,0,layout.width,layout.height).clip();
  if(options.showGuides!==false){
    const r=layout.outline;doc.strokeColor(PDF_THEME.colors.line).lineWidth(0.8).rect(r.x,r.y,r.width,r.height).stroke();
    doc.dash(4,{space:4}).moveTo(layout.foldX,layout.margin).lineTo(layout.foldX,layout.height-layout.margin).stroke().undash();
  }
  text(layout.chapter,chapter);
  if(options.showInnenText)text(layout.title,title);
  if(options.showLogo)writeProjectLogo(doc,projekt,rootDir,systemSettings,{...layout.logo,centerInBox:true});
  if(options.showProjektinfo)text(layout.project,[projekt.projektname,projekt.projektnummer].filter(Boolean).join(' | '),false);
  doc.save();doc.translate(layout.registerOrigin.x,layout.registerOrigin.y).rotate(layout.registerOrigin.angle);
  text(layout.register,options.showRegisterTitel?[chapter,title].filter(Boolean).join('  '):chapter);
  doc.restore();doc.restore();
}

function writeConfirmationMeta(doc, rows = []) {
  return PdfLayout.writeMetadata(doc, rows, { labelWidth: 112, size: PDF_THEME.sizes.body });
}

function writeConfirmationSubject(doc, title, subtitle = "", template = {}) {
  return PdfLayout.writeTitle(doc, title, { subtitle, size: template.fontSizeTitle, align: template.titleAlign || 'left' });
}

function writeConfirmationBody(doc, text, options = {}) {
  return PdfLayout.writeParagraph(doc, text, { size: options.fontSize });
}

function writeConfirmationDocument(doc, projekt, rootDir, systemSettings, template, title, options = {}) {
  const heading = () => {
    if (template.showProjectHeader) writeProjectHeader(doc, projekt, rootDir, systemSettings);
    writeConfirmationSubject(doc, title, '', template);
  };
  heading();
  doc._detachLayout = PdfLayout.attachContinuation(doc, heading);
  doc._pdfFooter = template.showFooter ? { project: projekt } : false;
  writeConfirmationMeta(doc, [
    ["Auftraggeber", projekt.auftraggeber],
    ["Baumaßnahme", projekt.baumassnahme],
    ["Auftrag / Gewerk", projekt.auftragGewerk],
    ["Ausführung", projekt.ortDerAusfuehrung],
    ["Ausführendes Unternehmen", projekt.ausfuehrendeFirma]
  ]);
}

function writeFooter(doc, projekt) {
  if (doc._pdfFooter !== false) doc._pdfFooter = { project: projekt };
}

function writeFooterBranding(doc, systemSettings = {}) {
  if (!isBrandingEnabled(systemSettings)) {
    return;
  }

  if (!doc._footerBrandingPages) {
    doc._footerBrandingPages = new WeakSet();
  }

  if (doc._footerBrandingPages.has(doc.page)) {
    return;
  }

  doc._footerBrandingPages.add(doc.page);

  const previousX = doc.x;
  const previousY = doc.y;
  const x = doc.page.margins.left || PAGE_MARGIN;
  const iconSize = 18;
  const y = doc.page.height - BRAND_Y_OFFSET - iconSize / 2;

  doc.save();
  doc.image(pdfBrandIcon(),x,y,{width:iconSize,height:iconSize});
  doc.restore();
  doc.link(x - 2, y - 2, iconSize + 4, iconSize + 4, BRAND_LINK_URL);

  doc.x = previousX;
  doc.y = previousY;
}

// * INFO: Signaturbereich für Bestätigungsformulare.
function writeSignature(doc, label = "Firmenstempel / Unterschrift:", signature = null) {
  const x = pageLeft(doc);
  const width = pageContentWidth(doc);
  const top = doc.page.height - SIGNATURE_BOTTOM_OFFSET - SIGNATURE_HEIGHT;
  const lineY = top + 35;

  if (doc.y > top - 12) {
    doc.addPage();
  }

  doc.save();
  doc.fillColor("#111827").font("Helvetica-Bold").fontSize(9).text(label, x, top, {
    width
  });
  drawPersonalSignature(doc, signature, { x, y: top + 13, width: 230, height: 20 });
  doc.strokeColor("#111827").lineWidth(0.8).moveTo(x, lineY).lineTo(x + 230, lineY).stroke();
  doc.fillColor("#6b7280").font("Helvetica").fontSize(7).text("Ort, Datum, Firmenstempel und Unterschrift", x, lineY + 5, {
    width: 230
  });
  doc.restore();
  doc.x = x;
  doc.y = top + SIGNATURE_HEIGHT;
}

// * INFO: Gemeinsamer PDF-Wrapper: Datei anlegen, Writer ausführen und Stream abschließen.
async function writePdf(filePath, title, writer, options = {}) {
  await fsp.mkdir(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.${crypto.randomUUID()}.tmp`;
  const margin = options.margin ?? 48, normalPage = options.includeFooterBranding !== false;
  const doc = new PDFDocument({ margins: { top: margin, left: margin, right: margin, bottom: normalPage ? Math.max(margin, PDF_THEME.margins.footer) : margin }, size: options.size || "A4", layout: options.layout || "portrait", bufferPages: true });
  const stream = fs.createWriteStream(temporary, { flags: "wx", mode: 0o600 });
  const completed = new Promise((resolve,reject) => {
    let finished=false;
    stream.once("finish",()=>{finished=true;});
    stream.once("close",()=>finished?resolve():reject(new Error("PDF konnte nicht vollständig geschrieben werden.")));
    stream.once("error",reject); doc.once("error",reject);
  });
  try {
    doc.info.Title = title;
    if (options.documentId) doc.info.Subject = JSON.stringify({ edoku: 1, id: options.documentId, chapter: options.chapter,
      ...(options.deviceListVersion ? { deviceListVersion: options.deviceListVersion, deviceListReferences: options.deviceListReferences } : {}) });
    doc._systemSettings = options.systemSettings || {};
    doc.pipe(stream);
    // Async writers may yield between row batches; rendering order stays unchanged.
    completed.catch(() => {});
    await writer(doc, { title });
    if (doc._detachLayout) doc._detachLayout();
    if (doc._pdfFooter) PdfLayout.writePageFooters(doc, { ...doc._pdfFooter, chapter: options.chapter || '' });
    const pageRange = doc.bufferedPageRange();
    if (options.includeFooterBranding !== false && isBrandingEnabled(options.systemSettings || {})) {
      for (let pageIndex = pageRange.start; pageIndex < pageRange.start + pageRange.count; pageIndex += 1) {
        doc.switchToPage(pageIndex); writeFooterBranding(doc, options.systemSettings || {});
      }
    }
    doc.end(); await completed;
    try {
      const previous=await fsp.lstat(filePath);
      if(!previous.isFile()||previous.isSymbolicLink()) throw Object.assign(new Error("Ungültiges PDF-Speicherziel."),{status:403});
      const history=path.join(path.dirname(filePath),".previous",crypto.randomUUID());
      await assertSafePath(path.dirname(filePath),history,{allowMissing:true});
      await fsp.mkdir(history,{recursive:true});await fsp.copyFile(filePath,path.join(history,path.basename(filePath)));
    } catch(error) { if(error.code!=="ENOENT")throw error; }
    if (options.beforeCommit) {
      options.beforeCommit();
      // Publish without an event-loop gap after the synchronous revision guard.
      fs.renameSync(temporary, filePath);
    } else await fsp.rename(temporary,filePath);
    return filePath;
  } catch(error) {
    doc.destroy();stream.destroy();await completed.catch(()=>{});throw error;
  } finally { await fsp.unlink(temporary).catch(()=>{}); }
}

// * INFO: Ermittelt Normen aus Projekt-Systemauswahl oder Systemdefaults.
function selectedSystemNormen(leistungsbereich, leistungsbereiche, systeme, projektSysteme = []) {
  const legacyNormen = values => (Array.isArray(values) ? values : []).filter(value => typeof value === 'string' && /\b(?:DIN|VDE|EN|ISO|IEC|VDI|VdS|DGUV|ASR|TRBS|ETA|abZ|aBG)(?:[\s/-]+[A-Z]+)*[\s/-]*\d/i.test(value));
  const entries = Array.isArray(leistungsbereich) ? leistungsbereich : [leistungsbereich];
  const normen = entries.flatMap((entryLeistungsbereich) => {
    const matching=(projektSysteme||[]).filter(entry=>entry.leistungsbereich===entryLeistungsbereich);
    const projektSelection = require('./systemService').selectionByLeistungsbereich(projektSysteme).get(entryLeistungsbereich);
    if(matching.length){
      return matching.filter(entry=>entry.enabled!==false && entry.aktiv!==false).flatMap(entry=>{
        if(entry.normen?.length)return entry.normen;
        const config=getLeistungsbereichConfig(systeme,entryLeistungsbereich);
        const maker=(config?.hersteller||[]).find(item=>item.name===entry.hersteller);
        return maker?.normen||legacyNormen(entry.dokumentarten);
      });
    }

    if (systeme && Array.isArray(systeme.leistungsbereiche)) {
      const configEntry = getLeistungsbereichConfig(systeme, entryLeistungsbereich);
      const hersteller = selectedHerstellerConfig(configEntry || {}, projektSelection ? projektSelection.hersteller : "");
      return hersteller.normen || legacyNormen(hersteller.dokumentarten);
    }

    if (projektSelection && projektSelection.dokumentarten) {
      return legacyNormen(projektSelection.dokumentarten);
    }

    const selectedId = (leistungsbereiche.systemAuswahl || {})[entryLeistungsbereich];
    const direct = Array.isArray(systeme) ? systeme.find((system) => system.id === selectedId) : null;
    const fallback = Array.isArray(systeme) ? systeme.find((system) => system.leistungsbereich === entryLeistungsbereich) : null;
    const system = direct || fallback;
    return system ? system.normen || [] : [];
  });

  return [...new Set(normen.filter(value => typeof value === 'string' && value.trim()).map(value => value.trim()))];
}

function activeLeistungsbereiche(leistungsbereiche) {
  if (Array.isArray(leistungsbereiche)) return leistungsbereiche;
  return Array.isArray(leistungsbereiche && leistungsbereiche.aktiv) ? leistungsbereiche.aktiv : [];
}

// * INFO: Schreibt längere Fließtexte mit automatischen Seitenumbrüchen.
function writeParagraphWithPageBreaks(doc, text, projekt, rootDir, systemSettings, title) {
  const heading = () => { writeProjectHeader(doc, projekt, rootDir, systemSettings); writeDocumentTitle(doc, title, 'Fortsetzung'); };
  doc._detachLayout = PdfLayout.attachContinuation(doc, heading);
  for (const paragraph of String(text || '').split(/\n{2,}/).filter(Boolean)) {
    const split = paragraph.indexOf('\n');
    if (split > 0) {
      PdfLayout.writeSection(doc, paragraph.slice(0, split));
      PdfLayout.writeParagraph(doc, paragraph.slice(split + 1));
    } else PdfLayout.writeParagraph(doc, paragraph);
  }
}

function anlagenbeschreibungText(projekt, leistungsbereiche, geraetelisten = []) {
  const aktive = activeLeistungsbereiche(leistungsbereiche);
  const context = [
    ['Auftraggeber', projekt.auftraggeber], ['Liegenschaft', projekt.liegenschaft],
    ['Baumaßnahme', projekt.baumassnahme], ['Auftrag / Gewerk', projekt.auftragGewerk],
    ['Ausführungsort', projekt.ortDerAusfuehrung]
  ].filter(([, value]) => String(value || '').trim()).map(([label, value]) => `${label}: ${value}`);
  const sections = ['Projektbezug\n' + (context.join('\n') || projekt.projektname || 'Projektdaten noch nicht hinterlegt.')];
  for (const name of aktive) {
    const lists = geraetelisten.filter(list => list.leistungsbereich === name && list.aktiv !== false && list.export !== false);
    const rows = lists.flatMap(list => list.positionen || []);
    const manufacturers = [...new Set(rows.map(row => String(row.hersteller || '').trim()).filter(Boolean))];
    sections.push(name + '\n' + (rows.length
      ? `${rows.length} erfasste Gerätepositionen.${manufacturers.length ? '\nHersteller: ' + manufacturers.join(', ') + '.' : ''}\nTechnische Angaben und Artikelzuordnung: zugehörige Geräteliste und Herstellerunterlagen.`
      : 'Geräte- und Ausführungsangaben sind noch zu ergänzen.'));
  }
  if (!aktive.length) sections.push('Anlagenumfang\nDie dokumentierten Leistungsbereiche sind noch festzulegen.');
  sections.push('Dokumentationsgrundlage\nDiese Übersicht beruht auf den erfassten Projektdaten und Gerätelisten. Ausführung, Schaltfunktionen und Betriebsparameter sind anhand der Bestandsunterlagen zu ergänzen. Prüfungen und Inbetriebnahme werden in den zugehörigen Nachweisen dokumentiert.');
  return sections.join('\n\n');
}

async function generateAnlagenbeschreibungPdf(rootDir, projekt, entry, leistungsbereiche, systemSettings = {}, geraetelisten = []) {
  const paths = await createProjectFolder(rootDir, projekt);
  const displayKapitel = entry.displayKapitel || entry.kapitel;
  const filePath = path.join(paths.generatedPath, `${String(displayKapitel).replaceAll(".", "_")}_${fileSafeName(entry.titel)}.pdf`);
  const title = entry.titel || "Anlagenbeschreibung";
  const text = anlagenbeschreibungText(projekt, leistungsbereiche, filterExportGeraetelisten(geraetelisten, leistungsbereiche, projekt));

  await writePdf(filePath, title, (doc) => {
    writeProjectHeader(doc, projekt, rootDir, systemSettings);
    writeDocumentTitle(doc, title, `Kapitel ${displayKapitel} - Anlagenübersicht nach erfassten Projektdaten`);
    writeParagraphWithPageBreaks(doc, text, projekt, rootDir, systemSettings, title);
    writeFooter(doc, projekt);
  }, { systemSettings, documentId: entry.id, chapter: displayKapitel });

  return filePath;
}

// * INFO: Generiert das Inhaltsverzeichnis aus Matrix, Gerätelisten und importierten PDFs.
async function generateInhaltsverzeichnis(rootDir, projekt, matrix, systemSettings = {}, geraetelisten = [], anhaenge = [], leistungsbereiche = {}, options = {}) {
  const paths = await createProjectFolder(rootDir, projekt);
  const filePath = path.join(paths.generatedPath, "Inhaltsverzeichnis.pdf");
  const docs = options.entries
    ? options.entries.filter((entry) => !entry.isToc && entry.kapitel !== "0")
    : buildInhaltsverzeichnisEntries(matrix, geraetelisten, anhaenge, leistungsbereiche, projekt);
  const rows = [];
  await writePdf(filePath, "Inhaltsverzeichnis", (doc) => {
    function heading(continued = false) {
      writeProjectHeader(doc, projekt, rootDir, systemSettings);
      writeDocumentTitle(doc, "Inhaltsverzeichnis", continued ? "Fortsetzung - Seiten im Gesamt-PDF" : "Seiten im Gesamt-PDF");
    }
    heading();
    docs.forEach((entry) => {
      const level = String(entry.displayKapitel || entry.kapitel).split(".").length;
      const indent = Math.min(5, level - 1) * 14;
      const x = pageLeft(doc) + indent;
      const width = pageContentWidth(doc) - indent;
      const textWidth = width - 48;
      const text = `${entry.displayKapitel || entry.kapitel}  ${entry.titel}`;
      const font = level === 1 ? "Helvetica-Bold" : "Helvetica";
      const size = level === 1 ? 11 : 9.5;
      doc.font(font).fontSize(size);
      const height = Math.ceil(doc.heightOfString(text, { width: textWidth, lineGap: 1 })) + 7;
      const bottom = doc.page.height - FOOTER_Y_OFFSET - 14;
      if (height > bottom - 170) throw new Error("Eine Kapitelüberschrift ist zu lang für das Inhaltsverzeichnis.");
      if (doc.y + height > bottom) {
        writeFooter(doc, projekt);
        doc.addPage();
        heading(true);
      }
      const y = doc.y;
      const pageIndex = doc.bufferedPageRange().count - 1;
      doc.font(font).fontSize(size).fillColor("#111827").text(text, x, y, { width: textWidth, lineGap: 1 });
      const label = entry.startSeite ? String(entry.startSeite) : entry.status === "fehlt" ? "fehlt" : entry.status === "fehlerhaft" ? "Fehler" : entry.status === "veraltet" ? "neu" : "-";
      doc.font("Helvetica").fontSize(9).fillColor("#4b5563").text(label, x + width - 40, y, { width: 40, align: "right", lineBreak: false });
      rows.push({ id: entry.id, kapitel: entry.displayKapitel || entry.kapitel, pageIndex, x, y, width, height, startSeite: entry.startSeite || null });
      doc.y = y + height;
    });
    writeFooter(doc, projekt);
  }, { systemSettings, documentId: "inhaltsverzeichnis", chapter: "0" });
  // Linkflächen werden aus dem tatsächlichen Satz gespeichert, auch bei langen Titeln.
  await fsp.writeFile(`${filePath}.layout.json`, JSON.stringify({ rows }, null, 2));
  return [filePath];
}

// * INFO: Generiert Deckblätter für Hauptkapitel. Diese PDFs laufen im normalen Export mit.
async function generateDeckblaetter(rootDir, projekt, matrix, systemSettings = {}, geraetelisten = [], anhaenge = [], leistungsbereiche = {}, formTemplates = {}) {
  const signature = await loadPersonalSignature(rootDir, systemSettings);
  const paths = await createProjectFolder(rootDir, projekt);
  const protocolOptions=mergeFormTemplates(formTemplates),targets=protocolTargets(matrix);
  const docs = buildInhaltsverzeichnisEntries(matrix, geraetelisten, anhaenge, leistungsbereiche, projekt)
    .filter((entry) => Number(entry.ebene || 1) === 1 && !entry.attachmentId && entry.requiresFile!==false)
    .filter((entry) => String(entry.displayKapitel || entry.kapitel || "") !== "0");
  const generated = [];

  for (const entry of docs) {
    const displayKapitel = entry.displayKapitel || entry.kapitel;
    const filePath = path.join(paths.generatedPath, `${String(displayKapitel).replaceAll(".", "_")}_${fileSafeName(entry.titel || "Deckblatt")}.pdf`);
    const target = targets.find(t => t.id === entry.id);
    const protocolTemplate = target && formEnabledForLeistungsbereiche(protocolOptions[target.kind], leistungsbereiche.aktiv || []) ? protocolOptions[target.kind] : null;
    await writePdf(filePath, entry.titel || "Deckblatt", (doc) => {
      if (protocolTemplate) writeProjectProtocol(doc, { kind: target.kind, project: projekt, settings: systemSettings, entry, template: protocolTemplate, areas: leistungsbereiche.aktiv || [], drawLogo: options => writeProjectLogo(doc, projekt, rootDir, systemSettings, options), drawSignature: box => drawPersonalSignature(doc, signature, box) });
      else writeCoverPage(doc, projekt, rootDir, systemSettings, entry);
    }, { ...(protocolTemplate || {}), systemSettings, documentId: entry.id, chapter: displayKapitel });
    generated.push(filePath);
  }

  return generated;
}

function getTrennstreifenEntries(projekt,matrix,geraetelisten=[],anhaenge=[],leistungsbereiche={}) {
  return buildInhaltsverzeichnisEntries(matrix,geraetelisten,anhaenge,leistungsbereiche,projekt)
    .filter(entry=>Number(entry.ebene||1)===2)
    .map(entry=>({id:entry.id,chapter:String(entry.displayKapitel||entry.kapitel||''),title:String(entry.titel||'Unterkategorie')}));
}

// Auswahl und Format vor dem Sichern/Ersetzen einer alten Ausgabe prüfen.
async function generateTrennstreifen(rootDir, projekt, matrix, systemSettings = {}, geraetelisten = [], anhaenge = [], leistungsbereiche = {}, options = {}) {
  const available=getTrennstreifenEntries(projekt,matrix,geraetelisten,anhaenge,leistungsbereiche);
  const entries=available.length||options.selectedIds!==undefined?available:[{id:'empty-placeholder',chapter:'',title:'Keine Unterkategorien vorhanden'}];
  const plan=SeparatorLayout.createPlan(entries,options);
  const paths=await createProjectFolder(rootDir,projekt),generatedDir=path.join(paths.generatedPath,'Trennstreifen');
  await clearGeneratedPdfs(generatedDir,rootDir);
  const filePath=path.join(generatedDir,plan.options.format==='a4'?'Trennstreifen_A4_quer.pdf':'Trennstreifen_Unterkategorien_24x10_5cm.pdf');
  await writePdf(filePath,'Trennstreifen Unterkategorien',doc=>{
    let page=0;
    for(const item of plan.items){
      while(page<item.page){doc.addPage();page++;}
      doc.save();doc.translate(item.x,item.y);writeSeparatorPage(doc,projekt,item.entry,plan.options,rootDir,systemSettings);doc.restore();
    }
    if(plan.options.showCutMarks&&plan.options.format==='a4'){
      const range=doc.bufferedPageRange();
      for(let p=range.start;p<range.start+range.count;p++){
        doc.switchToPage(p);doc.save().strokeColor('#94a3b8').lineWidth(0.5).dash(3,{space:4});
        plan.cutLines.forEach(l=>doc.moveTo(l.x1,l.y1).lineTo(l.x2,l.y2).stroke());doc.restore();
      }
    }
  },{size:[plan.width,plan.height],margin:0,includeFooterBranding:false,systemSettings});
  return [filePath];
}

function normalizeOrdnerRueckenFormatKey(value) {
  if (value === "schmal") return "38x192-r";
  if (value === "breit") return "61x192-r";
  return ORDNER_RUECKEN_FORMATS[value] ? value : "61x192-r";
}

function normalizeOrdnerRueckenPrintOptions(options = {}) {
  return {
    showProjektname: options.showProjektname !== false,
    showProjektnummer: options.showProjektnummer !== false,
    showAuftraggeber: options.showAuftraggeber === true,
    showLiegenschaft: options.showLiegenschaft !== false,
    showBaumassnahme: options.showBaumassnahme === true,
    showOrdnernummer: options.showOrdnernummer !== false,
    showFormatHint: options.showFormatHint === true
  };
}

function drawOrdnerRueckenLabel(doc, projekt, index, count, x, y, width, height, formatLabel, options = {}, rootDir, systemSettings = {}, cutout = null) {
  const print=normalizeOrdnerRueckenPrintOptions(options);
  let withLogo=false;
  if(options.showLogo!==false&&systemSettings.ersteller?.logoPfad) {
    try {doc.openImage(resolveCreatorLogo(path.join(rootDir,'storage'),systemSettings.ersteller.logoPfad));withLogo=true;}catch { /* Ohne druckbares Firmenlogo den Platz für Text nutzen. */ }
  }
  const layout=binderLabelLayout(width,height,options.textausrichtung==='quer',withLogo,cutout);
  const details=[print.showProjektnummer?projekt.projektnummer:'',print.showAuftraggeber?projekt.auftraggeber:'',print.showLiegenschaft?projekt.liegenschaft:'',print.showBaumassnahme?projekt.baumassnahme:''].filter(Boolean);
  const fields=[['showProjektnummer','Projektnummer',projekt.projektnummer],['showLiegenschaft','Liegenschaft',projekt.liegenschaft],['showAuftraggeber','Auftraggeber',projekt.auftraggeber],['showBaumassnahme','Baumaßnahme',projekt.baumassnahme]].filter(([key])=>print[key]);
  const title=print.showProjektname?(projekt.projektname||'Bestandsdokumentation Elektro'):(projekt.projektnummer||projekt.auftraggeber||projekt.liegenschaft||'Dokumentation');
  const text=(region,value,bold=false,color='#111827')=>{
    doc.fillColor(color).font(bold?'Helvetica-Bold':'Helvetica').fontSize(region.size).text(value,region.x,region.y,{width:region.width,height:region.height,align:'center',ellipsis:true,lineGap:2});
  };
  doc.save();doc.rect(x,y,width,height).clip();
  doc.translate(x+(layout.origin?.x??width/2),y+(layout.origin?.y??height/2)).rotate(layout.angle);
  if(layout.logo)writeProjectLogo(doc,projekt,rootDir,systemSettings,{...layout.logo,centerInBox:true});
  text(layout.heading,'DOKUMENTATION',false,'#64748b');
  text(layout.title,title,true);
  if(layout.table) {
    const t=layout.table;doc.strokeColor('#94a3b8').lineWidth(0.65).rect(t.x,t.y,t.width,t.height).stroke();
    const line=y=>doc.moveTo(t.x,y).lineTo(t.x+t.width,y).stroke();
    layout.tableLines.forEach(line);
    binderTableRows(layout,fields.map(([,label,value])=>({label,value}))).forEach(row=>{
      if(row.separator!==null)line(row.separator);
      text(row.labelRegion,row.label,false,'#64748b');
      if(row.value!=null&&row.value!=='')text(row.valueRegion,row.value,false,'#334155');
    });
  } else {
    doc.strokeColor(PDF_THEME.colors.line).lineWidth(0.6).moveTo(layout.heading.x,layout.heading.y+layout.heading.height+5).lineTo(layout.heading.x+layout.heading.width,layout.heading.y+layout.heading.height+5).stroke();
    text(layout.details,details.join(' | '),false,'#475569');
  }

  if(print.showOrdnernummer)text(layout.number,count>1?`Ordner ${index+1} / ${count}`:'Dokumentationsordner',true);
  if(print.showFormatHint)text(layout.format,formatLabel,false,'#64748b');
  doc.restore();
}

// * INFO: Generiert separat druckbare Ordnerrücken für Dokumentationsordner.
async function generateOrdnerruecken(rootDir, projekt, systemSettings = {}, options = {}) {
  const plan = getOrdnerRueckenPrintPlan(options);
  const paths = await createProjectFolder(rootDir, projekt);
  const generatedDir = path.join(paths.generatedPath, "Ordnerruecken");
  await clearGeneratedPdfs(generatedDir, rootDir);
  const formatKey = plan.formatKey;
  const format = ORDNER_RUECKEN_FORMATS[formatKey] || ORDNER_RUECKEN_FORMATS["61x192-r"];
  const count = plan.count;
  const filePath = path.join(generatedDir, `Ordnerruecken_Avery_Zweckform_${formatKey.toUpperCase()}_${count}x.pdf`);

  await writePdf(filePath, "Ordnerrücken", (doc) => {
    const positions = format.positions || ORDNER_RUECKEN_FORMATS["61x192-r"].positions;
    let currentSheet = 0;
    for (const { index, sheet, row } of plan.placements) {
      while (currentSheet < sheet) { doc.addPage(); currentSheet++; }
      const position = positions[row];
      drawOrdnerRueckenLabel(doc, projekt, index, count, position.x, position.y, position.width, position.height, format.label, options, rootDir, systemSettings, format.cutout);
    }
  }, {
    size: "A4",
    margin: 0,
    includeFooterBranding: false,
    systemSettings
  });

  return [filePath];
}

// * INFO: Generiert Formular-PDFs wie Konformitäts- und Errichterbestätigungen.
async function generateFormularPdfs(rootDir, projekt, matrix, leistungsbereiche, systeme, projektSysteme = [], formTemplates = {}, systemSettings = {}, geraetelisten = [], anhaenge = []) {
  const signature = await loadPersonalSignature(rootDir, systemSettings);
  const paths = await createProjectFolder(rootDir, projekt);
  const generated = [];
  const docs = buildDocumentationPlan(matrix, geraetelisten, anhaenge, leistungsbereiche, projekt).filter((entry) => entry.matrixId && entry.requiresFile && !entry.isCover && !entry.attachmentId);
  const templates = mergeFormTemplates(formTemplates);
  await clearGeneratedRootFormPdfs(paths.generatedPath, rootDir);

  for(const entry of docs.filter(e=>protocolKind(e))){
    const kind=protocolKind(entry),template=templates[kind],chapter=entry.displayKapitel||entry.kapitel;
    if(!formEnabledForLeistungsbereiche(template,[entry.leistungsbereich,...(entry.leistungsbereiche||[])]))continue;
    const filePath=path.join(paths.generatedPath,`${String(chapter).replaceAll('.','_')}_${kind==='abnahme'?'VOB_Abnahmeprotokoll':'Einweisungsprotokoll'}.pdf`);
    await writePdf(filePath,template.name,doc=>writeProjectProtocol(doc,{kind,project:projekt,settings:systemSettings,entry,template,areas:leistungsbereiche.aktiv||[],drawLogo:options=>writeProjectLogo(doc,projekt,rootDir,systemSettings,options),drawSignature:box=>drawPersonalSignature(doc,signature,box)}),{...template,systemSettings,documentId:entry.id,chapter});
    generated.push(filePath);
  }
  const anlagenbeschreibung = docs.find((entry) => entry.dokumenttyp === "Anlagenbeschreibung" && /Anlagenbeschreibung/i.test(entry.titel || ""));
  if (anlagenbeschreibung) {
    generated.push(await generateAnlagenbeschreibungPdf(rootDir, projekt, anlagenbeschreibung, leistungsbereiche, systemSettings, geraetelisten));
  }

  const konformitaet = docs.filter((entry) => entry.kapitel.startsWith("2.") && entry.dokumenttyp === "Konformitätserklärung");
  for (const entry of konformitaet) {
    const displayKapitel = entry.displayKapitel || entry.kapitel;
    const filePath = path.join(paths.generatedPath, `${String(displayKapitel).replaceAll(".", "_")}_${fileSafeName(entry.titel)}.pdf`);
    const template = templates.konformitaet;
    const entryLeistungsbereiche = [...new Set([
      entry.leistungsbereich,
      ...(Array.isArray(entry.leistungsbereiche) ? entry.leistungsbereiche : [])
    ].filter(Boolean))].filter(area => formEnabledForLeistungsbereiche(template, area));
    const normen = selectedSystemNormen(entryLeistungsbereiche, leistungsbereiche, systeme, projektSysteme);
    if (!entryLeistungsbereiche.length && (entry.leistungsbereich || entry.leistungsbereiche?.length)) continue;
    const title = templateTitle(template, entry.titel);
    await writePdf(filePath, title, (doc) => {
      writeDeclaration(doc, { project: projekt, template, title, areas: entryLeistungsbereiche, norms: normen,
        statements: statementsForKonformitaet(template, entryLeistungsbereiche),
        drawLogo: options => writeProjectLogo(doc, projekt, rootDir, systemSettings, options),
        drawSignature: box => drawPersonalSignature(doc, signature, box), signatureName: signature?.name || '' });
    }, { ...template, systemSettings, documentId: entry.id, chapter: displayKapitel });
    generated.push(filePath);
  }

  const ceDocs = docs.filter((entry) => entry.dokumenttyp === "CE-Bestätigung");
  for (const entry of ceDocs) {
    const displayKapitel = entry.displayKapitel || entry.kapitel;
    const filePath = path.join(paths.generatedPath, `${String(displayKapitel).replaceAll(".", "_")}_${fileSafeName(entry.titel)}.pdf`);
    const template = templates.ceBestaetigung;
    const title = templateTitle(template, entry.titel);
    await writePdf(filePath, title, (doc) => {
      doc.fontSize(template.fontSizeBody);
      writeConfirmationDocument(doc, projekt, rootDir, systemSettings, template, title, {
        subject: "CE-Bestätigung"
      });
      if (entry.titel !== title) {
        PdfLayout.writeSection(doc, "Gegenstand");
        PdfLayout.writeParagraph(doc, entry.titel, { size: template.fontSizeBody });
      }
      writeConfirmationBody(doc, template.bodyText || "", { fontSize: template.fontSizeBody });
      if (template.showSignature) writeSignature(doc, template.signatureLabel, signature);
      if (template.showFooter) writeFooter(doc, projekt);
    }, { ...template, systemSettings, documentId: entry.id, chapter: displayKapitel });
    generated.push(filePath);
  }

  const dguv = docs.find((entry) => entry.kapitel === "11.1");
  if (dguv) {
    const displayKapitel = dguv.displayKapitel || dguv.kapitel;
    const filePath = path.join(paths.generatedPath, `${String(displayKapitel).replaceAll(".", "_")}_DGUV_Bestaetigung.pdf`);
    const template = templates.dguv;
    const title = templateTitle(template, dguv.titel);
    await writePdf(filePath, title, (doc) => {
      doc.fontSize(template.fontSizeBody);
      writeConfirmationDocument(doc, projekt, rootDir, systemSettings, template, title, {
        subject: "Prüf- / Bestätigungsnachweis"
      });
      writeConfirmationBody(doc, template.bodyText || "", { fontSize: template.fontSizeBody });
      if (projekt.ortDatum) {
        doc.moveDown();
        doc.text(projekt.ortDatum);
      }
      if (template.showSignature) writeSignature(doc, template.signatureLabel, signature);
      if (template.showFooter) writeFooter(doc, projekt);
    }, { ...template, systemSettings, documentId: dguv.id, chapter: displayKapitel });
    generated.push(filePath);
  }

  const errichter = docs.find((entry) => entry.kapitel === "11.2");
  if (errichter) {
    const displayKapitel = errichter.displayKapitel || errichter.kapitel;
    const filePath = path.join(paths.generatedPath, `${String(displayKapitel).replaceAll(".", "_")}_Errichterbestaetigung.pdf`);
    const template = templates.errichter;
    const title = templateTitle(template, errichter.titel);
    await writePdf(filePath, title, (doc) => {
      doc.fontSize(template.fontSizeBody);
      writeConfirmationDocument(doc, projekt, rootDir, systemSettings, template, title, {
        subject: "Errichterbestätigung"
      });
      writeConfirmationBody(doc, template.bodyText || "", { fontSize: template.fontSizeBody });
      if (projekt.ortDatum) {
        doc.moveDown();
        doc.text(projekt.ortDatum);
      }
      if (template.showSignature) writeSignature(doc, template.signatureLabel, signature);
      if (template.showFooter) writeFooter(doc, projekt);
    }, { ...template, systemSettings, documentId: errichter.id, chapter: displayKapitel });
    generated.push(filePath);
  }

  return generated;
}

// * INFO: Tabellenkopf für Gerätelisten und ähnliche Listen-PDFs.
function drawTableHeader(doc, columns, y) {
  applyTextRole(doc, 'tableHeader');
  const padding = PDF_THEME.spacing.cell;
  const height = Math.max(22, ...columns.map(column => doc.heightOfString(column.label, { width: column.width - padding * 2, lineGap: 1 }) + padding * 2));
  if (y + height > PdfLayout.contentBox(doc).bottom - 26) throw new Error('Projektkopf und Spaltenüberschriften lassen keinen Platz für Tabellenzeilen. Bitte die Angaben kürzen.');
  const x = columns[0].x, width = columns.reduce((sum, column) => sum + column.width, 0);
  doc.rect(x, y, width, height).fill(PDF_THEME.colors.surface);
  for (const column of columns) applyTextRole(doc, 'tableHeader').text(column.label, column.x + padding, y + padding, { width: column.width - padding * 2, lineGap: 1 });
  applyTextRole(doc, 'table');
  return y + height;
}

function drawTableRow(doc, columns, values, y) {
  applyTextRole(doc, 'table');
  const padding = PDF_THEME.spacing.cell;
  const height = Math.max(22, ...columns.map((column, index) => doc.heightOfString(String(values[index] ?? ''), { width: column.width - padding * 2, lineGap: 1 }) + padding * 2));
  const x = columns[0].x, width = columns.reduce((sum, column) => sum + column.width, 0);
  doc.strokeColor(PDF_THEME.colors.line).lineWidth(0.45).moveTo(x, y + height).lineTo(x + width, y + height).stroke();
  for (const [index, column] of columns.entries()) applyTextRole(doc, 'table').text(String(values[index] ?? ''), column.x + padding, y + padding, { width: column.width - padding * 2, lineGap: 1 });
  return y + height;
}

function buildFullWidthColumns(doc, rawColumns) {
  const maxTableWidth = pageContentWidth(doc);
  const totalWidth = rawColumns.reduce((sum, column) => sum + column.width, 0);
  const scale = totalWidth ? maxTableWidth / totalWidth : 1;
  let nextColumnX = pageLeft(doc);

  return rawColumns.map((rawColumn, index) => {
    const remainingColumns = rawColumns.length - index - 1;
    const remainingMinWidth = remainingColumns * 24;
    const isLast = index === rawColumns.length - 1;
    const width = isLast
      ? Math.max(24, pageLeft(doc) + maxTableWidth - nextColumnX)
      : Math.max(24, Math.min(Math.floor(rawColumn.width * scale), pageLeft(doc) + maxTableWidth - nextColumnX - remainingMinWidth));
    const column = { ...rawColumn, x: nextColumnX, width };
    nextColumnX += width;
    return column;
  });
}

// * INFO: Löst Bildpfade für Brandschutzseiten sicher innerhalb des Projektordners auf.
function resolvePdfImagePath(rootDir, candidatePath) {
  const value = String(candidatePath || "").trim();
  if (!value) return "";
  const candidates = [];

  if (path.isAbsolute(value)) {
    candidates.push(value);
  } else {
    candidates.push(path.join(rootDir, value));
    candidates.push(path.join(rootDir, "storage", value));
    candidates.push(path.join(rootDir, "output", value));
  }

  return candidates.find((candidate) => {
    try {
      const normalized = path.normalize(candidate);
      const extension = path.extname(normalized).toLowerCase();
      return [".png", ".jpg", ".jpeg", ".webp"].includes(extension) && fs.existsSync(normalized);
    } catch {
      return false;
    }
  }) || "";
}

// * INFO: Zeichnet Foto-Platzhalter oder vorhandene Bilder auf Brandschutzseiten.
function drawImageSlot(doc, x, y, width, height, label, candidatePath, rootDir, missingFile = false) {
  doc.save();
  doc.strokeColor("#cbd5e1").lineWidth(0.65).rect(x, y, width, height).stroke();
  doc.fillColor("#6b7280").font("Helvetica-Bold").fontSize(8).text(label, x + 8, y + 8, {
    width: width - 16,
    height: 12
  });

  const imagePath = resolvePdfImagePath(rootDir, candidatePath);
  if (imagePath) {
    try {
      doc.image(imagePath, x + 8, y + 24, {
        fit: [width - 16, height - 34],
        align: "center",
        valign: "center"
      });
      doc.restore();
      return;
    } catch (error) {
      console.error("Brandschutzbild konnte nicht eingefügt werden:", error.message);
    }
  }

  doc.fillColor(missingFile ? "#92400e" : "#9ca3af").font("Helvetica").fontSize(8).text(missingFile ? "Fotodatei fehlt - Dateiverweis prüfen" : "Kein Foto hinterlegt", x + 8, y + height / 2 - 5, {
    width: width - 16,
    align: "center"
  });
  doc.restore();
}

// * INFO: Mehrspaltige Infofläche für strukturierte PDF-Angaben.
function drawCompactInfoGrid(doc, x, y, width, rows, columns = 3) {
  const groups = []; let group = [], used = 0;
  for (const row of rows) {
    const span = Math.min(row.span || 1, columns);
    if (used + span > columns) { groups.push(group); group = []; used = 0; }
    group.push({ ...row, span }); used += span;
    if (used === columns) { groups.push(group); group = []; used = 0; }
  }
  if (group.length) groups.push(group);
  doc.y = y;
  for (const cells of groups) {
    const measured = cells.map(row => {
      const w = width * row.span / columns - 12;
      applyTextRole(doc, 'label'); const labelHeight = doc.heightOfString(row.label, { width: w, lineGap: 1 });
      applyTextRole(doc, 'caption'); const valueHeight = doc.heightOfString(String(row.value ?? '').trim() || '-', { width: w, lineGap: 1 });
      return { ...row, labelHeight, height: labelHeight + valueHeight + 18 };
    });
    const height = Math.max(...measured.map(row => row.height));
    if (height > doc.page.height / 2) {
      for (const row of measured) PdfLayout.writeMetadata(doc, [[row.label, String(row.value ?? '').trim() || '-']], { size: 9 });
      continue;
    }
    PdfLayout.ensureSpace(doc, height);
    const top = doc.y; let column = 0;
    for (const row of measured) {
      const cellX = x + width * column / columns, cellWidth = width * row.span / columns;
      doc.strokeColor(PDF_THEME.colors.line).lineWidth(0.45).rect(cellX, top, cellWidth, height).stroke();
      applyTextRole(doc, 'label').text(row.label, cellX + 6, top + 6, { width: cellWidth - 12, lineGap: 1 });
      applyTextRole(doc, 'caption', { color: PDF_THEME.colors.text }).text(String(row.value ?? '').trim() || '-', cellX + 6, top + 10 + row.labelHeight, { width: cellWidth - 12, lineGap: 1 });
      column += row.span;
    }
    doc.y = top + height; doc.x = x;
  }
  return doc.y;
}

async function generateGeraetelisten(rootDir, projekt, geraetelisten, systemSettings = {}, matrix = [], leistungsbereiche = {}, anhaenge = []) {
  const scope = projectScope(projekt);
  const store = require('./projectDataStoreService');
  const sourceRevision = scope ? store.projectDataRevision(rootDir, scope.userId, scope.projectId) : '';
  const beforeCommit = sourceRevision ? () => store.assertProjectRevision(rootDir, scope.userId, scope.projectId, sourceRevision) : undefined;
  const paths = await createProjectFolder(rootDir, projekt);
  const generated = [];
  const listen = filterExportGeraetelisten(geraetelisten, leistungsbereiche, projekt);
  const plan = buildDocumentationPlan(matrix, listen, anhaenge, leistungsbereiche, projekt);
  const logicalNumbers = new Map(plan.filter(entry => entry.deviceListId).map(entry => [entry.deviceListId, entry.displayKapitel]));
  const datasheets = await deviceDatasheetReferences(rootDir, projekt, plan, listen, anhaenge);
  const generatedDir = path.join(paths.generatedPath, "Geraetelisten");
  await clearGeneratedPdfs(generatedDir, rootDir);

  for (const liste of listen) {
    const displayKapitel = logicalNumbers.get(liste.id) || liste.kapitel;
    const filePath = path.join(generatedDir, `${String(displayKapitel).replaceAll(".", "_")}_${fileSafeName(liste.leistungsbereich)}_${fileSafeName(liste.titel)}.pdf`);
    const rows = liste.positionen || [];
    const printableRows = rows.length ? rows : Array.from({ length: 10 }, (_, index) => ({
      pos: index + 1,
      hersteller: "",
      system: "",
      typ: "",
      artikelTyp: "",
      beschreibung: "",
      abmessung: "",
      farbe: "",
      spannung: "",
      leistung: "",
      kategorie: "",
      funktionserhalt: "",
      lvPosition: "",
      bedienungsanleitungId: "",
      bemerkung: ""
    }));

    await writePdf(filePath, "Geräteliste", async (doc) => {
      writeProjectHeader(doc, projekt, rootDir, systemSettings);
      writeDocumentTitle(doc, "Geräteliste", `Kapitel ${displayKapitel} - ${liste.titel} | ${liste.leistungsbereich}`);
      const identifier = (row, keys) => {
        const value = keys.map(key => row[key]).find(value => typeof value === 'string' && value.trim() || typeof value === 'number' && Number.isFinite(value));
        return value === undefined ? '' : String(value).trim();
      };
      const publicRows = printableRows.map((row, index) => ({
        hersteller: String(row.hersteller || ''), typ: String(row.typ || row.artikelTyp || ''),
        datenblatt: datasheets.get(liste.id)?.chapters[index] || '–',
        ean: Object.hasOwn(row, 'gtin') ? (row.gtinArt === 'product' && require('./articleIdentifierService').validGtin(row.gtin) ? row.gtin : '') : identifier(row, ['ean', 'EAN', 'GTIN', 'ean13']),
        bestellnummer: identifier(row, ['bestellnummer', 'bestellNr', 'artikelnummer', 'artikelNr', 'herstellerArtikelnummer', 'manufacturerArticleNumber', 'orderNumber'])
      }));
      const rawColumns = [
        { name: 'hersteller', label: 'Hersteller', width: 130 },
        { name: 'typ', label: 'Typ', width: 235 },
        ...(publicRows.some(row => row.ean) ? [{ name: 'ean', label: 'EAN', width: 100 }] : []),
        ...(publicRows.some(row => row.bestellnummer) ? [{ name: 'bestellnummer', label: 'Bestellnummer', width: 120 }] : []),
        { name: 'datenblatt', label: 'Datenblatt · Kapitel', width: 100 }
      ];
      const columns = buildFullWidthColumns(doc, rawColumns);
      const tableBottom = doc.page.height - PDF_THEME.margins.footer;
      let tableY = drawTableHeader(doc, columns, doc.y);
      const nextTablePage = () => {
        doc.addPage(); writeProjectHeader(doc, projekt, rootDir, systemSettings);
        writeDocumentTitle(doc, 'Geräteliste', `Kapitel ${displayKapitel} - ${liste.titel} | ${liste.leistungsbereich}`);
        tableY = drawTableHeader(doc, columns, doc.y);
      };
      const rowHeight = values => {
        applyTextRole(doc, 'table');
        return Math.max(22, ...columns.map((column, i) => doc.heightOfString(String(values[i] ?? ''), { width: column.width - PDF_THEME.spacing.cell * 2, lineGap: 1 }) + PDF_THEME.spacing.cell * 2));
      };
      for (const [rowIndex, row] of publicRows.entries()) {
        if (rowIndex && rowIndex % 16 === 0) await new Promise(resolve => setImmediate(resolve));
        let values = rawColumns.map(column => row[column.name]);
        if (tableY + rowHeight(values) > tableBottom) nextTablePage();
        while (values.some(Boolean)) {
          const available = tableBottom - tableY;
          if (available < 24) { nextTablePage(); continue; }
          if (rowHeight(values) <= available) { tableY = drawTableRow(doc, columns, values, tableY); break; }
          const tails = [], heads = values.map((value, i) => {
            const chars = Array.from(value); let low = 0, high = chars.length;
            while (low < high) {
              const mid = Math.ceil((low + high) / 2);
              applyTextRole(doc, 'table');
              if (doc.heightOfString(chars.slice(0, mid).join(''), { width: columns[i].width - PDF_THEME.spacing.cell * 2, lineGap: 1 }) + PDF_THEME.spacing.cell * 2 <= available) low = mid;
              else high = mid - 1;
            }
            let end = low;
            if (end < chars.length) {
              const atSpace = chars.slice(0, end).join('').lastIndexOf(' ');
              if (atSpace > end / 2) end = atSpace + 1;
            }
            tails[i] = chars.slice(end).join(''); return chars.slice(0, end).join('');
          });
          if (!heads.some(Boolean)) throw new Error('Die Tabellenzeile passt nicht in den verfügbaren Druckbereich.');
          tableY = drawTableRow(doc, columns, heads, tableY);
          values = tails;
          if (values.some(Boolean)) nextTablePage();
        }
      }
      doc.y = tableY + 8;
      writeFooter(doc, projekt);
    }, { margin: 48, systemSettings, documentId: `device-list-${liste.id}`, chapter: displayKapitel, deviceListVersion: DEVICE_LIST_PDF_VERSION, deviceListReferences: datasheets.get(liste.id)?.fingerprint, beforeCommit });
    generated.push(filePath);
  }

  return generated;
}

// * INFO: Generiert Brandschutzseiten: eine Seite pro aktiver Brandschottung mit Foto 1/2.
async function generateBrandschutzPdf(rootDir, projekt, brandschutz, systemSettings = {}, matrix = [], geraetelisten = [], leistungsbereiche = {}, anhaenge = []) {
  brandschutz=normalizeBrandschutz(brandschutz);
  for (const entry of brandschutz.filter(entry => entry.aktiv)) for (const key of ["foto_vorher", "foto_nachher"]) {
    entry[key] = String(entry[key] || "").trim();
    if (entry[key]) {
      try { entry[key]=path.relative(rootDir,await resolveProjectSource(rootDir, projekt, entry[key])); }
      catch(error) {
        if (!["ENOENT", "ENOTDIR"].includes(error.code)) throw error;
        entry._missingPhotoFields = { ...entry._missingPhotoFields, [key]: true };
        entry[key]="";
      }
    }
  }
  const paths = await createProjectFolder(rootDir, projekt);
  const generatedDir = path.join(paths.generatedPath, "Brandschutz");
  await clearGeneratedPdfs(generatedDir, rootDir);
  const target = buildDocumentationPlan(matrix, geraetelisten, anhaenge, leistungsbereiche, projekt).find((entry) => entry.matrixId && entry.originalKapitel === "13.5");
  if (!target) return [];
  const displayKapitel = target.displayKapitel;
  const filePath = path.join(generatedDir, `${String(displayKapitel).replaceAll(".", "_")}_Bilddokumentation_Brandschottungen.pdf`);
  const entries = normalizeBrandschutz(brandschutz).filter((entry) => entry.aktiv);

  await writePdf(filePath, "Bilddokumentation Brandschottungen", (doc) => {
    const printableEntries = entries.length ? entries : [normalizeBrandschutz([{}])[0]];

    printableEntries.forEach((entry, index) => {
      if (index > 0) {
        writeFooter(doc, projekt);
        doc.addPage();
      }

      writeProjectHeader(doc, projekt, rootDir, systemSettings);
      writeDocumentTitle(doc, `Brandschottung ${index + 1}`, `Kapitel ${displayKapitel} - ${entry.geschoss || "-"} / ${entry.raum || "-"}`);

      const contentX = pageLeft(doc);
      const contentWidth = pageContentWidth(doc);
      const topY = doc.y;
      const infoRows = [
        { label: "Geschoss", value: entry.geschoss },
        { label: "Raum", value: entry.raum },
        { label: "Feuerwiderstand", value: entry.feuerwiderstand },
        { label: "Kabelanzahl (optional)", value: entry.anzahl_kabel },
        { label: "Bauteil", value: entry.bauteil, span: 2 },
        { label: "Hersteller / System", value: [entry.hersteller, entry.system].filter(Boolean).join(" / "), span: 2 },
        { label: "Abschottung", value: entry.abschottungssystem },
        { label: "Zulassung", value: entry.zulassung },
        { label: "Abmessung", value: entry.durchmesser },
        { label: "Datum / Monteur", value: [entry.ausfuehrungsdatum, entry.monteur].filter(Boolean).join(" / ") },
        { label: "Medium (optional)", value: entry.medium, span: 2 },
        { label: "Bemerkung (optional)", value: entry.bemerkung, span: 2 }
      ];
      const continueEntry = () => {
        writeProjectHeader(doc, projekt, rootDir, systemSettings);
        writeDocumentTitle(doc, `Brandschottung ${index + 1}`, `Kapitel ${displayKapitel} - Fortsetzung`);
      };
      const detachEntry = PdfLayout.attachContinuation(doc, continueEntry);
      const infoBottom = drawCompactInfoGrid(doc, contentX, topY, contentWidth, infoRows, 4);

      const imageGap = 14;
      let imageY = infoBottom + 12;
      const imageWidth = (contentWidth - imageGap) / 2;
      if (doc.page.height - PDF_THEME.margins.footer - imageY < 150) { doc.addPage(); imageY = doc.y + 8; }
      const maxImageHeight = doc.page.height - PDF_THEME.margins.footer - imageY - 8;
      const imageHeight = Math.min(300, maxImageHeight);
      drawImageSlot(doc, contentX, imageY, imageWidth, imageHeight, "Foto 1", entry.foto_vorher, rootDir, entry._missingPhotoFields?.foto_vorher);
      drawImageSlot(doc, contentX + imageWidth + imageGap, imageY, imageWidth, imageHeight, "Foto 2", entry.foto_nachher, rootDir, entry._missingPhotoFields?.foto_nachher);

      doc.y = imageY + imageHeight + 10;
      detachEntry();
    });
    writeFooter(doc, projekt);
  }, { layout: "landscape", margin: 36, systemSettings, documentId: target.id, chapter: displayKapitel });

  return [filePath];
}

module.exports = {
  getTrennstreifenEntries,
  getOrdnerRueckenPrintPlan,
  getOrdnerRueckenLayouts,
  buildInhaltsverzeichnisEntries,
  generateBrandschutzPdf,
  generateDeckblaetter,
  generateFormularPdfs,
  generateGeraetelisten,
  generateInhaltsverzeichnis,
  generateOrdnerruecken,
  generateTrennstreifen
};
