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
const { DEVICE_LIST_PDF_VERSION, deviceListFieldsForLeistungsbereich, normalizeGeraetelisten } = require("./geraetelistenService");
const { getLeistungsbereichConfig, selectedHerstellerConfig } = require("./systemService");
const { formEnabledForLeistungsbereiche, mergeFormTemplates, templateTitle, statementsForKonformitaet } = require("./formTemplateService");
const { writeDeclaration } = require('./declarationPdfService');
const { resolveCreatorLogo, resolveProjectLogo } = require("./logoService");
const { buildDocumentationPlan, filterExportGeraetelisten } = require("./documentationPlanService");
const { pdfBrandIcon } = require('./brandingAssetService');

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
function logicalDeviceListNumbers(matrix, lists = [], areas = {}, attachments = [], project = {}) {
  return new Map(buildDocumentationPlan(matrix, lists, attachments, areas, project).filter((entry) => entry.deviceListId).map((entry) => [entry.deviceListId, entry.displayKapitel]));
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
function drawCompactHeaderCell(doc, x, y, width, height, label, value) {
  doc.save();
  doc.strokeColor("#cbd5e1").lineWidth(0.45).rect(x, y, width, height).stroke();
  doc.fillColor("#6b7280").font("Helvetica-Bold").fontSize(5.8).text(label, x + 4, y + 4, {
    width: width - 8,
    height: 8,
    lineBreak: false
  });
  doc.fillColor("#111827").font("Helvetica").fontSize(7.2).text(value || "-", x + 4, y + 13, {
    width: width - 8,
    height: height - 15,
    ellipsis: true
  });
  doc.restore();
}

// * INFO: Einheitlicher PDF-Kopf mit Projektstammdaten und Logo.
function writeProjectHeader(doc, projekt, rootDir, systemSettings = {}) {
  const startX = pageLeft(doc);
  const startY = doc.y;
  const width = pageContentWidth(doc);
  const rowHeight = 25;
  const logoWidth = 98;
  const logoGap = 12;
  const dataWidth = width - logoWidth - logoGap;
  const columns = [
    Math.floor(dataWidth * 0.38),
    Math.floor(dataWidth * 0.22),
    dataWidth - Math.floor(dataWidth * 0.38) - Math.floor(dataWidth * 0.22)
  ];
  const rows = [
    [
      ["Projekt", projekt.projektname],
      ["Projekt-Nr.", projekt.projektnummer],
      ["Auftraggeber", projekt.auftraggeber]
    ],
    [
      ["Liegenschaft", projekt.liegenschaft],
      ["Baumaßnahme", projekt.baumassnahme],
      ["Maßnahme / Auftrag", [projekt.massnahmeNr, projekt.auftragsNr].filter(Boolean).join(" / ")]
    ]
  ];

  doc.save();
  doc.fillColor("#f8fafc").rect(startX, startY, dataWidth, rowHeight).fill();
  doc.restore();

  rows.forEach((row, rowIndex) => {
    let cellX = startX;
    row.forEach(([label, value], columnIndex) => {
      drawCompactHeaderCell(doc, cellX, startY + rowIndex * rowHeight, columns[columnIndex], rowHeight, label, value);
      cellX += columns[columnIndex];
    });
  });

  doc.x = startX;
  doc.y = startY;
  writeProjectLogo(doc, projekt, rootDir, systemSettings, {
    x: startX + dataWidth + logoGap,
    y: startY + 2,
    width: logoWidth,
    height: rowHeight * rows.length - 4,
    centerInBox: true
  });
  doc.x = startX;
  doc.y = startY + rows.length * rowHeight + 12;
}

// * INFO: Dokumenttitel unterhalb des Projektkopfs.
function writeDocumentTitle(doc, title, subtitle = "") {
  doc.font("Helvetica-Bold").fontSize(15).fillColor("#111827").text(title, pageLeft(doc), doc.y, {
    width: pageContentWidth(doc)
  });
  if (subtitle) {
    doc.font("Helvetica").fontSize(9).fillColor("#374151").text(subtitle, pageLeft(doc), doc.y + 2, {
      width: pageContentWidth(doc)
    });
  }
  doc.moveDown(0.7);
  doc.fillColor("#000");
}

function writeCoverPage(doc, projekt, rootDir, systemSettings, entry) {
  writeProjectHeader(doc, projekt, rootDir, systemSettings);
  doc.moveDown(1.4);
  doc.font("Helvetica-Bold").fontSize(52).fillColor("#111827").text(entry.displayKapitel || entry.kapitel, pageLeft(doc), doc.y, {
    width: pageContentWidth(doc),
    align: "center"
  });
  doc.moveDown(0.5);
  doc.font("Helvetica-Bold").fontSize(24).fillColor("#111827").text(entry.titel || "Kapitel", pageLeft(doc), doc.y, {
    width: pageContentWidth(doc),
    align: "center"
  });
  doc.moveDown(1.2);
  doc.font("Helvetica").fontSize(10).fillColor("#6b7280").text("Deckblatt Hauptkategorie", pageLeft(doc), doc.y, {
    width: pageContentWidth(doc),
    align: "center"
  });
  writeFooter(doc, projekt);
}

function writeSeparatorPage(doc, projekt, entry, options = {}, rootDir, systemSettings = {}) {
  const layout=SeparatorLayout.createLayout(options),chapter=entry.chapter||'',title=entry.title||'Unterkategorie';
  const text=(region,value,bold=true)=>{
    doc.font(bold?'Helvetica-Bold':'Helvetica').fontSize(region.size).fillColor('#111827');
    const textHeight=Math.min(region.height,doc.heightOfString(value,{width:region.width,align:'center',lineGap:1}));
    doc.text(value,region.x,region.y+(region.height-textHeight)/2,{width:region.width,height:region.height,align:'center',ellipsis:true,lineGap:1});
  };
  doc.save();doc.rect(0,0,layout.width,layout.height).clip();
  if(options.showGuides!==false){
    const r=layout.outline;doc.strokeColor('#cbd5e1').lineWidth(0.8).rect(r.x,r.y,r.width,r.height).stroke();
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
  const x = pageLeft(doc);
  const width = pageContentWidth(doc);
  const rowHeight = 18;
  const labelWidth = 104;
  const valueWidth = width - labelWidth;
  const startY = doc.y;

  rows.filter(([, value]) => String(value || "").trim()).forEach(([label, value], index) => {
    const y = startY + index * rowHeight;
    doc.save();
    doc.strokeColor("#d1d5db").lineWidth(0.45).rect(x, y, labelWidth, rowHeight).stroke();
    doc.rect(x + labelWidth, y, valueWidth, rowHeight).stroke();
    doc.fillColor("#6b7280").font("Helvetica-Bold").fontSize(7).text(label, x + 5, y + 5, {
      width: labelWidth - 10,
      height: rowHeight - 7
    });
    doc.fillColor("#111827").font("Helvetica").fontSize(8).text(String(value || "-"), x + labelWidth + 5, y + 5, {
      width: valueWidth - 10,
      height: rowHeight - 7,
      ellipsis: true
    });
    doc.restore();
  });

  doc.y = startY + rows.filter(([, value]) => String(value || "").trim()).length * rowHeight + 12;
}

function writeConfirmationSubject(doc, title, subtitle = "") {
  doc.font("Helvetica-Bold").fontSize(13).fillColor("#111827").text(title, pageLeft(doc), doc.y, {
    width: pageContentWidth(doc)
  });
  if (subtitle) {
    doc.font("Helvetica").fontSize(9).fillColor("#374151").text(subtitle, pageLeft(doc), doc.y + 2, {
      width: pageContentWidth(doc)
    });
  }
  doc.moveDown(0.8);
  doc.fillColor("#000");
}

function writeConfirmationBody(doc, text, options = {}) {
  doc.font("Helvetica").fontSize(options.fontSize || 10).fillColor("#111827").text(text || "", pageLeft(doc), doc.y, {
    width: pageContentWidth(doc),
    align: "left",
    lineGap: 2
  });
  doc.moveDown(1);
}

// * INFO: Grundlayout für formularartige Bestätigungen und Konformitätserklärungen.
function writeConfirmationDocument(doc, projekt, rootDir, systemSettings, template, title, options = {}) {
  if (template.showProjectHeader) writeProjectHeader(doc, projekt, rootDir, systemSettings);
  writeConfirmationSubject(doc, title, options.subject || "Bestätigung / Erklärung");
  writeConfirmationMeta(doc, [
    ["Projekt", projekt.projektname],
    ["Projekt-Nr.", projekt.projektnummer],
    ["Auftraggeber", projekt.auftraggeber],
    ["Liegenschaft", projekt.liegenschaft],
    ["Baumaßnahme", projekt.baumassnahme],
    ["Auftrag / Gewerk", projekt.auftragGewerk],
    ["Ausführung", projekt.ortDerAusfuehrung],
    ["Ausführende Firma", projekt.ausfuehrendeFirma]
  ]);
}

// * INFO: Fußzeile der PDFs. Projektbezogene Orts-/Datumsangaben bleiben optional.
function writeFooter(doc, projekt) {
  const bottom = doc.page.height - FOOTER_Y_OFFSET;
  const footerParts = [
    projekt.bearbeiter ? `Bearbeiter: ${projekt.bearbeiter}` : "",
    projekt.ortDatum || ""
  ].filter(Boolean);

  if (!footerParts.length) return;

  doc.font("Helvetica").fontSize(8).fillColor("#666");
  doc.text(footerParts.join(" | "), pageLeft(doc), bottom, {
    width: pageContentWidth(doc),
    align: "center"
  });
  doc.fillColor("#000");
}

// * INFO: Kleines Branding mit Link im PDF-Fußbereich.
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
  const doc = new PDFDocument({ margin: options.margin ?? 48, size: options.size || "A4", layout: options.layout || "portrait", bufferPages: true });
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
      ...(options.deviceListVersion ? { deviceListVersion: options.deviceListVersion } : {}) });
    doc._systemSettings = options.systemSettings || {};
    doc.pipe(stream);
    // Async writers may yield between row batches; rendering order stays unchanged.
    completed.catch(() => {});
    await writer(doc, { title });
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

const ANLAGENBESCHREIBUNG_TEXTE = {
  "Elektroinstallation / DIN VDE 0100": {
    titel: "Elektroinstallation und Niederspannungsinstallation",
    text: "Die Elektroinstallation bildet die grundlegende technische Infrastruktur der dokumentierten Liegenschaft. Sie umfasst die installierten Stromkreise, Betriebsmittel, Leitungsanlagen und zugehörigen Schutzmaßnahmen, die für eine sichere, nachvollziehbare und dauerhaft betreibbare Nutzung der elektrischen Anlage erforderlich sind. Die Ausführung ist als wesentlicher Bestandteil der Gebäudetechnik zu betrachten und dient sowohl der täglichen Nutzung als auch dem zuverlässigen Betrieb der angeschlossenen Verbraucher. Die installierte Anlage ist so zu betrachten, dass Stromkreisstruktur, Schutzmaßnahmen, Leitungsführung und angeschlossene Verbraucher im Betrieb eindeutig nachvollzogen werden können. Für Wartung, Erweiterung, Prüfung und Störungsbearbeitung ist eine klare technische Zuordnung der Anlagenteile erforderlich."
  },
  "Sicherheitsbeleuchtung": {
    titel: "Sicherheitsbeleuchtungsanlage",
    text: "Die Sicherheitsbeleuchtungsanlage unterstützt die sichere Orientierung und Evakuierung im Ereignisfall. Sie stellt sicher, dass relevante Rettungswege, Ausgänge, Richtungsänderungen und sicherheitsrelevante Bereiche auch bei Ausfall der Allgemeinbeleuchtung erkennbar bleiben. Die Anlage ist damit ein wichtiger Bestandteil des organisatorischen und baulichen Sicherheitskonzeptes. Die Anlage umfasst die jeweils zugeordneten Sicherheitsleuchten, Versorgungs- und Überwachungskomponenten sowie die relevanten Schalt- und Betriebszustände. Für den Betrieb sind die eindeutige Zuordnung der Leuchten, die Erkennbarkeit der Versorgungsbereiche und die Nachvollziehbarkeit der Prüf- und Wartungsanforderungen wesentlich."
  },
  "Beleuchtungsanlage": {
    titel: "Beleuchtungsanlage",
    text: "Die Beleuchtungsanlage stellt die nutzungsgerechte Ausleuchtung der dokumentierten Bereiche sicher. Sie trägt wesentlich zu Komfort, Orientierung, Arbeitssicherheit und Wahrnehmungsqualität innerhalb der Liegenschaft bei. Die Anlage umfasst die installierten Leuchten, Schaltstellen, Steuerungskomponenten und zugeordneten Versorgungsbereiche. Für den technischen Betrieb sind insbesondere Leuchtentypen, Montageorte, Steuerungsprinzipien und Wartungszugänglichkeit maßgeblich."
  },
  "Kabeltragsysteme / Verlegesysteme": {
    titel: "Kabeltragsysteme und Verlegesysteme",
    text: "Die Kabeltragsysteme und Verlegesysteme bilden die mechanische Grundlage für eine geordnete, zugängliche und betriebssichere Leitungsführung. Sie stellen sicher, dass Energie-, Kommunikations- und Steuerleitungen nachvollziehbar geführt, geschützt und für spätere Arbeiten auffindbar bleiben. Eine sauber dokumentierte Leitungsführung verbessert die Übersicht im Gebäudebetrieb erheblich und reduziert den Aufwand bei Fehlersuche, Erweiterung oder Rückbau. Die vorhandenen Systeme sind als tragende Infrastruktur für die elektrische und informationstechnische Versorgung einzuordnen und müssen hinsichtlich Verlauf, Systemart, Belegung und Zugänglichkeit eindeutig nachvollziehbar bleiben."
  },
  "Kabeltragsysteme / Verlegesysteme mit Funktionserhalt": {
    titel: "Kabeltragsysteme mit Funktionserhalt",
    text: "Kabeltragsysteme mit Funktionserhalt dienen der sicheren Leitungsführung für Anlagen, deren Funktion im Brandfall für einen definierten Zeitraum erhalten bleiben muss. Diese Systeme stellen besondere Anforderungen an Befestigung, Montage, Systemzulassung und Nachweisführung. Die Anlagenbestandteile sind für sicherheitsrelevante Funktionen von besonderer Bedeutung. Verwendete Tragsysteme, Befestigungsart, Leitungswege und Systemnachweise müssen deshalb eindeutig zugeordnet und im technischen Zusammenhang mit den versorgten Anlagen betrachtet werden."
  },
  "Niederspannungsschaltanlagen / Verteilungen": {
    titel: "Niederspannungsschaltanlagen und Verteilungen",
    text: "Die Niederspannungsschaltanlagen und Verteilungen stellen die zentrale Energieverteilung innerhalb der Anlage sicher. Sie bündeln Schutz-, Schalt- und Verteilfunktionen und sind damit für Versorgungssicherheit, Bedienbarkeit und Fehlereingrenzung besonders wichtig. Die Verteilungen sind als zentrale Knotenpunkte der Elektroinstallation zu verstehen. Abgänge, Einspeisungen, Schutzorgane, Beschriftungen und zugehörige Stromkreise müssen für Betrieb, Wartung, Prüfung und spätere Anpassungen eindeutig erkennbar sein."
  },
  "Erdung / Potentialausgleich": {
    titel: "Erdung und Potentialausgleich",
    text: "Die Erdungs- und Potentialausgleichsanlage ist ein zentraler Bestandteil des Schutzkonzeptes der elektrischen Anlage. Sie unterstützt den Schutz gegen elektrischen Schlag, den sicheren Fehlerstrompfad und die Reduzierung gefährlicher Potentialunterschiede. Die technischen Bestandteile sind hinsichtlich Lage, Funktion und Zuordnung der Schutzmaßnahmen zu betrachten. Besonders wichtig sind die Verbindungspunkte, Leiterquerschnitte, Haupterdungsschienen, Schutzleiter, Potentialausgleichsleiter und Schnittstellen zu Blitzschutz-, Kommunikations- und Gebäudetechniksystemen."
  },
  "Blitzschutzanlage": {
    titel: "Blitzschutzanlage",
    text: "Die Blitzschutzanlage dient dem Schutz der baulichen Anlage und der technischen Infrastruktur vor den Auswirkungen direkter und indirekter Blitzeinwirkungen. Sie ist in Verbindung mit Erdung, Potentialausgleich und Überspannungsschutz als Teil eines abgestimmten Schutzsystems zu betrachten. Die vorhandenen Komponenten sind im Zusammenhang mit Fangeinrichtungen, Ableitungen, Erdungsanlage, Potentialausgleich und Überspannungsschutz zu bewerten. Für Prüfung und Instandhaltung sind Lage, Zustand, Anschlussstellen und Systemgrenzen der Anlage technisch nachvollziehbar zu halten."
  },
  "Datentechnik / Kommunikationsverkabelung": {
    titel: "Datentechnik und Kommunikationsverkabelung",
    text: "Die Datentechnik und Kommunikationsverkabelung bildet die Grundlage für digitale Dienste, Gebäudekommunikation und netzwerkbasierte Anwendungen. Die Anlage umfasst Verkabelungsstrecken, Anschlussdosen, Patchfelder, Verteilerbereiche und gegebenenfalls aktive Übergabepunkte. Da Erweiterungen, Fehlersuche und Umzüge häufig im laufenden Betrieb erfolgen, sind Kabelwege, Portzuordnungen, Kategorien und Verteilerstrukturen technisch eindeutig zu erfassen."
  },
  "Telekommunikation": {
    titel: "Telekommunikationsanlage",
    text: "Die Telekommunikationsanlage stellt die Sprach- und Kommunikationsschnittstellen der Liegenschaft bereit. Sie kann klassische Anschlusspunkte, Verteilerstrukturen und Übergänge zu modernen Kommunikationsdiensten umfassen. Die Anlage umfasst Anschlusspunkte, Verteilerstrukturen, Übergänge und gegebenenfalls Endgeräte oder Übergabeschnittstellen. Gerade bei gewachsenen Bestandsanlagen sind Leitungswege, Anschlussarten und Schnittstellen technisch eindeutig zu beschreiben, damit Betrieb, Erweiterung und Störungsbearbeitung zielgerichtet erfolgen können."
  },
  "Breitbandkommunikationsanlage": {
    titel: "Breitbandkommunikationsanlage",
    text: "Die Breitbandkommunikationsanlage unterstützt die Verteilung von Medien- und Kommunikationssignalen innerhalb der Liegenschaft. Sie ist für die Versorgung relevanter Nutzungseinheiten und technischer Bereiche von Bedeutung. Die Anlage umfasst Übergabepunkte, Verstärker- oder Verteilerstrukturen, Leitungswege und Anschlussstellen. Für einen stabilen Betrieb sind Signalwege, Komponenten, Dämpfungs- und Verteilkonzept sowie die Zuordnung der versorgten Bereiche technisch nachvollziehbar zu halten."
  },
  "Rauchwarnmelderanlage": {
    titel: "Rauchwarnmelderanlage",
    text: "Die Rauchwarnmelderanlage unterstützt die frühzeitige Erkennung von Rauchereignissen in den dokumentierten Bereichen. Sie ist ein wichtiger Bestandteil des vorbeugenden Schutzkonzeptes und erhöht die Aufmerksamkeit im Ereignisfall. Die Anlage umfasst die installierten Melder, deren Montagebereiche und die zugehörigen Wartungs- und Austauschzyklen. Für den Betrieb sind Standort, Funktion, Zuordnung und Erreichbarkeit der Melder technisch eindeutig zu erfassen."
  },
  "Brandmeldeanlage": {
    titel: "Brandmeldeanlage",
    text: "Die Brandmeldeanlage dient der frühzeitigen Detektion und Meldung von Brandereignissen und ist damit ein sicherheitsrelevanter Bestandteil der technischen Gebäudeausrüstung. Sie kann Melder, Zentralen, Alarmierungseinrichtungen, Schnittstellen und Übertragungswege umfassen. Die Anlage umfasst Melder, Zentralen, Signalgeber, Übertragungseinrichtungen und Schnittstellen zu weiteren gebäudetechnischen Systemen. Für einen zuverlässigen Betrieb sind Meldergruppen, Überwachungsbereiche, Alarmierungswege, Steuerfunktionen und technische Schnittstellen klar zu beschreiben."
  },
  "Gefahrenmelde- / Alarmanlage": {
    titel: "Gefahrenmelde- und Alarmanlage",
    text: "Die Gefahrenmelde- und Alarmanlage dient der Überwachung definierter Zustände und der Weitergabe relevanter Meldungen. Sie unterstützt damit Sicherheit, Reaktion und Betriebstransparenz innerhalb der Liegenschaft. Die Anlage umfasst die installierten Melde-, Bedien-, Übertragungs- und Alarmierungskomponenten sowie deren technische Schnittstellen. Für den Betrieb sind überwachte Bereiche, Signalwege, Zuständigkeiten und Reaktionsketten eindeutig zuzuordnen."
  },
  "Präsenzmelder": {
    titel: "Präsenzmelder und Steuerungskomponenten",
    text: "Präsenzmelder und zugehörige Steuerungskomponenten unterstützen die bedarfsgerechte Nutzung von Beleuchtung und weiteren Funktionen. Sie verbessern Komfort, Bedienbarkeit und Energieeffizienz, indem Schalt- und Regelvorgänge an die tatsächliche Nutzung angepasst werden. Die Komponenten sind als Teil der Steuerungs- und Automationsstruktur zu betrachten. Erfassungsbereiche, Montageorte, Schaltlogik, Betriebsarten und Zuordnung zu Leuchten oder weiteren Funktionen sind für Betrieb, Fehlersuche und Optimierung technisch relevant."
  },
  "Brandschutzabschottungen": {
    titel: "Brandschutzabschottungen",
    text: "Brandschutzabschottungen sichern Leitungsdurchführungen in raumabschließenden Bauteilen und tragen dazu bei, die brandschutztechnische Qualität der betroffenen Bauteile zu erhalten. Die Abschottungen sind hinsichtlich Lage, Bauteil, Feuerwiderstand, eingesetztem System, Zulassung und durchgeführten Medien technisch zu beschreiben. Für spätere Nachbelegung oder Kontrolle sind eindeutige Raum- und Geschosszuordnungen, Ausführungsdaten und Fotobelege besonders wichtig."
  },
  "Bestandspläne": {
    titel: "Bestandspläne und Planunterlagen",
    text: "Bestandspläne und Planunterlagen stellen die räumliche Lage der installierten elektrotechnischen Anlagen dar. Sie umfassen je nach Projekt Stromlaufpläne, Schaltpläne, Installationspläne, Schemata, Verteilerpläne und Übersichtspläne. Technisch relevant sind Lagebezüge, Leitungswege, Betriebsmittel, Verteilerzuordnungen, Stromkreiskennzeichnungen und Geschossbezüge."
  },
  "Bilddokumentation": {
    titel: "Bilddokumentation",
    text: "Die Bilddokumentation zeigt Einbausituationen, Anlagenkomponenten, Typenschilder, Verteiler, Leitungsführungen, Brandschutzdetails und besondere Ausführungszustände. Technisch sinnvoll zugeordnete Bilder unterstützen die Bewertung des Bestands, weil sie räumliche Situationen und Ausführungsdetails sichtbar machen, die in Tabellen nur eingeschränkt abgebildet werden können."
  }
};

// * INFO: Aktive Leistungsbereiche als sortierte Liste für Textgeneratoren.
function activeLeistungsbereiche(leistungsbereiche) {
  if (Array.isArray(leistungsbereiche)) return leistungsbereiche;
  return Array.isArray(leistungsbereiche && leistungsbereiche.aktiv) ? leistungsbereiche.aktiv : [];
}

// * INFO: Schreibt längere Fließtexte mit automatischen Seitenumbrüchen.
function writeParagraphWithPageBreaks(doc, text, projekt, rootDir, systemSettings, title) {
  const paragraphs = String(text || "").split(/\n{2,}/).filter(Boolean);
  paragraphs.forEach((paragraph) => {
    const availableWidth = pageContentWidth(doc);
    const neededHeight = doc.heightOfString(paragraph, {
      width: availableWidth,
      align: "justify",
      lineGap: 2
    }) + 10;
    if (doc.y + neededHeight > doc.page.height - FOOTER_Y_OFFSET - 12) {
      writeFooter(doc, projekt);
      doc.addPage();
      writeProjectHeader(doc, projekt, rootDir, systemSettings);
      writeDocumentTitle(doc, title, "Fortsetzung");
    }
    doc.font("Helvetica").fontSize(9.2).fillColor("#111827").text(paragraph, pageLeft(doc), doc.y, {
      width: availableWidth,
      align: "justify",
      lineGap: 2
    });
    doc.moveDown(0.7);
  });
}

// * INFO: Baut den vordefinierten Beschreibungstext der dokumentierten Elektroanlage.
function anlagenbeschreibungText(projekt, leistungsbereiche) {
  const aktive = activeLeistungsbereiche(leistungsbereiche);
  const intro = [
    `Die installierte elektrotechnische Anlage des Projekts "${projekt.projektname || "Bestandsdokumentation Elektro"}" umfasst die im Objekt vorhandenen elektrischen Energieversorgungs-, Verteilungs-, Schutz-, Beleuchtungs-, Kommunikations- und Sicherheitssysteme. Die Anlage dient der sicheren Versorgung der Nutzungseinheiten, der technischen Betriebsbereiche und der angeschlossenen Verbraucher. Sie ist als zusammenhängendes gebäudetechnisches System zu betrachten, bei dem Einspeisung, Verteilung, Leitungsführung, Schutzmaßnahmen, Steuerungsfunktionen und nachgeordnete Betriebsmittel technisch aufeinander abgestimmt sind.`,
    "Die Anlagenstruktur setzt sich aus zentralen und dezentralen Komponenten zusammen. Dazu gehören je nach Leistungsumfang Niederspannungsverteilungen, Stromkreise, Leitungsanlagen, Kabeltragsysteme, Beleuchtungs- und Sicherheitsanlagen, Kommunikationsverkabelungen, Erdungs- und Potentialausgleichsanlagen sowie brandschutztechnisch relevante Durchführungen. Für den Betrieb ist wesentlich, dass diese Bestandteile eindeutig ihren Bereichen, Geschossen, Räumen, Stromkreisen und technischen Funktionen zugeordnet werden können.",
    "Die technische Beschreibung richtet den Blick auf den installierten Bestand und seine spätere Nutzbarkeit im Betrieb. Im Vordergrund stehen die eindeutige Identifikation der Anlagenbereiche, die Zuordnung der Betriebsmittel, die Nachvollziehbarkeit der Schutz- und Versorgungsstruktur sowie die Möglichkeit, Wartung, Prüfung, Störungsbearbeitung und Erweiterungen fachgerecht vorzubereiten. Die Anlage wird deshalb nicht als lose Sammlung einzelner Komponenten betrachtet, sondern als geordnetes elektrotechnisches Gesamtsystem innerhalb der Liegenschaft."
  ];

  const projectContext = [
    projekt.auftraggeber ? `Auftraggeber: ${projekt.auftraggeber}` : "",
    projekt.liegenschaft ? `Liegenschaft: ${projekt.liegenschaft}` : "",
    projekt.baumassnahme ? `Baumaßnahme: ${projekt.baumassnahme}` : "",
    projekt.auftragGewerk ? `Auftrag / Gewerk: ${projekt.auftragGewerk}` : "",
    projekt.ortDerAusfuehrung ? `Ort der Ausführung: ${projekt.ortDerAusfuehrung}` : ""
  ].filter(Boolean);

  const scope = projectContext.length
    ? `Die technische Zuordnung erfolgt auf Grundlage der hinterlegten Projektdaten: ${projectContext.join("; ")}. Diese Angaben beschreiben den räumlichen und organisatorischen Bezug der Anlage und bilden den Rahmen für die Einordnung der installierten elektrotechnischen Systeme.`
    : "Die technische Zuordnung erfolgt auf Grundlage der im Projekt hinterlegten Stammdaten. Diese Angaben beschreiben den räumlichen und organisatorischen Bezug der Anlage und bilden den Rahmen für die Einordnung der installierten elektrotechnischen Systeme.";

  const sections = aktive
    .map((name) => ANLAGENBESCHREIBUNG_TEXTE[name])
    .filter(Boolean)
    .map((entry) => `${entry.titel}\n${entry.text}`);

  const fallback = sections.length ? [] : [
    "Für das Projekt sind aktuell noch keine spezifischen Leistungsbereiche aktiviert. Die technische Anlagenbeschreibung beschreibt daher zunächst den allgemeinen elektrotechnischen Anlagenrahmen. Nach Auswahl der ausgeführten Leistungsbereiche wird die Beschreibung automatisch um die zugehörigen Anlagenbestandteile erweitert."
  ];

  const closing = [
    "Die elektrotechnische Anlage ist in ihrer Gesamtheit auf sicheren Betrieb, eindeutige Zuordnung und langfristige Instandhaltbarkeit auszurichten. Besonders relevant sind klare Kennzeichnungen, nachvollziehbare Stromkreis- und Anlagenbezüge, zugängliche Verteiler- und Leitungswege sowie die fachgerechte Einbindung sicherheitsrelevanter Funktionen.",
    "Für spätere Prüfungen, Wartungen, Umbauten und Erweiterungen ist eine technisch geordnete Betrachtung des Bestands entscheidend. Je präziser Anlagenbereiche, Betriebsmittel, Planunterlagen, Messprotokolle, Nachweise und Fotobelege den installierten Systemen zugeordnet sind, desto effizienter können Betreiber und Fachunternehmen den Bestand bewerten und fortführen.",
    "Die beschriebene Anlage stellt damit einen strukturierten elektrotechnischen Bestand dar, dessen wesentliche Komponenten und Funktionen nachvollziehbar zusammenwirken. Die Zuordnung der Teilanlagen schafft eine belastbare Grundlage für Betriebssicherheit, technische Transparenz und spätere fachgerechte Bearbeitung."
  ];

  return [...intro, scope, ...sections, ...fallback, ...closing].join("\n\n");
}

// * INFO: Generiert die zentrale Anlagenbeschreibung als eigenes PDF.
async function generateAnlagenbeschreibungPdf(rootDir, projekt, entry, leistungsbereiche, systemSettings = {}) {
  const paths = await createProjectFolder(rootDir, projekt);
  const displayKapitel = entry.displayKapitel || entry.kapitel;
  const filePath = path.join(paths.generatedPath, `${String(displayKapitel).replaceAll(".", "_")}_${fileSafeName(entry.titel)}.pdf`);
  const title = entry.titel || "Anlagenbeschreibung";
  const text = anlagenbeschreibungText(projekt, leistungsbereiche);

  await writePdf(filePath, title, (doc) => {
    writeProjectHeader(doc, projekt, rootDir, systemSettings);
    writeDocumentTitle(doc, title, `Kapitel ${displayKapitel} - Übersicht der installierten Anlagenbereiche`);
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
    await writePdf(filePath, entry.titel || "Deckblatt", (doc) => {
      const target=targets.find(t=>t.id===entry.id);
      if(target&&formEnabledForLeistungsbereiche(protocolOptions[target.kind],leistungsbereiche.aktiv||[]))writeProjectProtocol(doc,{kind:target.kind,project:projekt,settings:systemSettings,entry,template:protocolOptions[target.kind],areas:leistungsbereiche.aktiv||[],drawLogo:options=>writeProjectLogo(doc,projekt,rootDir,systemSettings,options),drawSignature:box=>drawPersonalSignature(doc,signature,box)});
      else writeCoverPage(doc, projekt, rootDir, systemSettings, entry);
    }, { systemSettings, documentId: entry.id, chapter: displayKapitel });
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
    doc.strokeColor('#cbd5e1').lineWidth(0.6).moveTo(layout.heading.x,layout.heading.y+layout.heading.height+5).lineTo(layout.heading.x+layout.heading.width,layout.heading.y+layout.heading.height+5).stroke();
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
    await writePdf(filePath,template.name,doc=>writeProjectProtocol(doc,{kind,project:projekt,settings:systemSettings,entry,template,areas:leistungsbereiche.aktiv||[],drawLogo:options=>writeProjectLogo(doc,projekt,rootDir,systemSettings,options),drawSignature:box=>drawPersonalSignature(doc,signature,box)}),{systemSettings,documentId:entry.id,chapter});
    generated.push(filePath);
  }
  const anlagenbeschreibung = docs.find((entry) => entry.dokumenttyp === "Anlagenbeschreibung" && /Anlagenbeschreibung/i.test(entry.titel || ""));
  if (anlagenbeschreibung) {
    generated.push(await generateAnlagenbeschreibungPdf(rootDir, projekt, anlagenbeschreibung, leistungsbereiche, systemSettings));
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
      doc.font("Helvetica-Bold").text("Kurzbeschreibung");
      doc.font("Helvetica").text(entry.titel);
      doc.moveDown(template.spacing);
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
  const height = 18;
  const tableX = columns[0].x;
  const tableWidth = columns.reduce((sum, column) => sum + column.width, 0);

  doc.save();
  doc.fillColor("#e8eef7").strokeColor("#9ca3af").lineWidth(0.6);
  doc.rect(tableX, y, tableWidth, height).fillAndStroke("#e8eef7", "#9ca3af");
  let x = tableX;
  columns.slice(0, -1).forEach((column) => {
    x += column.width;
    doc.moveTo(x, y).lineTo(x, y + height).stroke();
  });
  doc.restore();

  doc.font("Helvetica-Bold").fontSize(7).fillColor("#111827");
  columns.forEach((column) => {
    doc.text(column.label, column.x + 3, y + 5, { width: column.width - 6, height: height - 6 });
  });
  doc.font("Helvetica").fontSize(7).fillColor("#111827");
  return y + height;
}

// * INFO: Tabellenzeile mit automatischer Höhe für mehrzeilige Inhalte.
function drawTableRow(doc, columns, values, y) {
  doc.font("Helvetica").fontSize(7);
  const padding = 3;
  const minHeight = 20;
  const tableX = columns[0].x;
  const tableWidth = columns.reduce((sum, column) => sum + column.width, 0);
  const textHeights = columns.map((column, index) => doc.heightOfString(String(values[index] || ""), {
    width: column.width - padding * 2
  }));
  const height = Math.max(minHeight, Math.ceil(Math.max(...textHeights) + padding * 2));

  doc.save();
  doc.strokeColor("#cbd5e1").lineWidth(0.45);
  doc.rect(tableX, y, tableWidth, height).stroke();
  let x = tableX;
  columns.slice(0, -1).forEach((column) => {
    x += column.width;
    doc.moveTo(x, y).lineTo(x, y + height).stroke();
  });
  doc.restore();

  doc.fillColor("#111827");
  columns.forEach((column, index) => {
    doc.text(String(values[index] || ""), column.x + padding, y + padding, {
      width: column.width - padding * 2,
      height: height - padding * 2
    });
  });
  return y + height;
}

// * INFO: Skaliert Spaltenbreiten auf die verfügbare Seitenbreite.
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

  doc.fillColor(missingFile ? "#92400e" : "#9ca3af").font("Helvetica").fontSize(8).text(missingFile ? "Fotodatei fehlt - Dateiverweis prüfen" : candidatePath || "Kein Bild hinterlegt", x + 8, y + height / 2 - 5, {
    width: width - 16,
    align: "center"
  });
  doc.restore();
}

// * INFO: Mehrspaltige Infofläche für strukturierte PDF-Angaben.
function drawInfoGrid(doc, x, y, width, rows) {
  const labelWidth = 94;
  const valueWidth = width - labelWidth;
  const rowHeight = 18;
  rows.forEach(([label, value], index) => {
    const rowY = y + index * rowHeight;
    doc.save();
    doc.strokeColor("#d1d5db").lineWidth(0.45).rect(x, rowY, labelWidth, rowHeight).stroke();
    doc.rect(x + labelWidth, rowY, valueWidth, rowHeight).stroke();
    doc.fillColor("#6b7280").font("Helvetica-Bold").fontSize(7).text(label, x + 5, rowY + 5, {
      width: labelWidth - 10,
      height: rowHeight - 7
    });
    doc.fillColor("#111827").font("Helvetica").fontSize(8).text(String(value || "-"), x + labelWidth + 5, rowY + 5, {
      width: valueWidth - 10,
      height: rowHeight - 7,
      ellipsis: true
    });
    doc.restore();
  });
  return y + rows.length * rowHeight;
}

// * INFO: Kompaktere Infofläche für Brandschottungen mit mehr Platz für Fotos.
function drawCompactInfoGrid(doc, x, y, width, rows, columns = 3) {
  const gap = 0;
  const rowGap = 0;
  const cellWidth = (width - gap * (columns - 1)) / columns;
  let cursorY = y;
  let columnIndex = 0;
  let rowHeight = 0;

  rows.forEach((row) => {
    const span = Math.min(row.span || 1, columns);
    if (columnIndex + span > columns) {
      cursorY += rowHeight + rowGap;
      columnIndex = 0;
      rowHeight = 0;
    }

    const cellX = x + columnIndex * (cellWidth + gap);
    const cellSpanWidth = cellWidth * span + gap * (span - 1);
    const labelHeight = 9;
    const valueHeight = row.height || 17;
    const cellHeight = row.cellHeight || labelHeight + valueHeight + 8;

    doc.save();
    doc.strokeColor("#d1d5db").lineWidth(0.45).rect(cellX, cursorY, cellSpanWidth, cellHeight).stroke();
    doc.fillColor("#6b7280").font("Helvetica-Bold").fontSize(6.5).text(row.label, cellX + 5, cursorY + 4, {
      width: cellSpanWidth - 12,
      height: labelHeight
    });
    doc.fillColor("#111827").font("Helvetica").fontSize(7.5).text(String(row.value || "-"), cellX + 5, cursorY + 15, {
      width: cellSpanWidth - 10,
      height: valueHeight,
      ellipsis: true
    });
    doc.restore();

    columnIndex += span;
    rowHeight = Math.max(rowHeight, cellHeight);
    if (columnIndex >= columns) {
      cursorY += rowHeight + rowGap;
      columnIndex = 0;
      rowHeight = 0;
    }
  });

  return columnIndex > 0 ? cursorY + rowHeight : cursorY;
}

// * INFO: Generiert pro aktiver Geräteliste ein Tabellen-PDF.
async function generateGeraetelisten(rootDir, projekt, geraetelisten, systemSettings = {}, matrix = [], leistungsbereiche = {}, anhaenge = []) {
  const scope = projectScope(projekt);
  const store = require('./projectDataStoreService');
  const sourceRevision = scope ? store.projectDataRevision(rootDir, scope.userId, scope.projectId) : '';
  const beforeCommit = sourceRevision ? () => store.assertProjectRevision(rootDir, scope.userId, scope.projectId, sourceRevision) : undefined;
  const paths = await createProjectFolder(rootDir, projekt);
  const generated = [];
  const listen = filterExportGeraetelisten(geraetelisten, leistungsbereiche, projekt);
  const logicalNumbers = logicalDeviceListNumbers(matrix, listen, leistungsbereiche, anhaenge, projekt);
  const manualNumbers = manualChapterNumbers(matrix, listen, anhaenge, leistungsbereiche, projekt);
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
      const fields = deviceListFieldsForLeistungsbereich(liste.leistungsbereich).filter(field => field.pdfExport !== false);
      const showManualColumn = printableRows.some((row) => row.bedienungsanleitungId && manualNumbers.has(row.bedienungsanleitungId));
      const showDatasheetColumn = printableRows.some(row => row.datenblattId && manualNumbers.has(row.datenblattId));
      const rawColumns = [
        { name: "pos", label: "Pos.", width: 26 },
        ...fields.map((field) => ({
          name: field.name,
          label: field.pdfLabel || field.label.replace(" (optional)", ""),
          width: field.pdfWidth || 54
        })),
        ...(showManualColumn ? [{ name: "bedienungsanleitungId", label: "Anleitung", width: 46 }] : []),
        ...(showDatasheetColumn ? [{ name: "datenblattId", label: "Datenblatt", width: 46 }] : [])
      ];
      const columns = buildFullWidthColumns(doc, rawColumns);
      const tableBottom = doc.page.height - 78;
      let tableY = drawTableHeader(doc, columns, doc.y);
      for (const [rowIndex, row] of printableRows.entries()) {
        if (rowIndex && rowIndex % 16 === 0) await new Promise(resolve => setImmediate(resolve));
        const values = [
          row.pos,
          ...fields.map((field) => row[field.name]),
          ...(showManualColumn ? [row.bedienungsanleitungId ? `Kap. ${manualNumbers.get(row.bedienungsanleitungId) || "-"}` : ""] : []),
          ...(showDatasheetColumn ? [row.datenblattId ? `Kap. ${manualNumbers.get(row.datenblattId) || "-"}` : ""] : [])
        ];
        const estimatedHeight = Math.max(20, Math.ceil(Math.max(...columns.map((column, index) => doc.heightOfString(String(values[index] || ""), {
          width: column.width - 6
        }))) + 6));
        if (tableY + estimatedHeight > tableBottom) {
          writeFooter(doc, projekt);
          doc.addPage();
          writeProjectHeader(doc, projekt, rootDir, systemSettings);
          writeDocumentTitle(doc, "Geräteliste", `Kapitel ${displayKapitel} - ${liste.titel} | ${liste.leistungsbereich}`);
          tableY = drawTableHeader(doc, columns, doc.y);
        }
        tableY = drawTableRow(doc, columns, values, tableY);
      }
      doc.y = tableY + 8;
      writeFooter(doc, projekt);
    }, { layout: "landscape", margin: 36, systemSettings, documentId: `device-list-${liste.id}`, chapter: displayKapitel, deviceListVersion: DEVICE_LIST_PDF_VERSION, beforeCommit });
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
      const infoBottom = drawCompactInfoGrid(doc, contentX, topY, contentWidth, infoRows, 4);

      const imageGap = 14;
      const imageY = infoBottom + 12;
      const imageWidth = (contentWidth - imageGap) / 2;
      const maxImageHeight = doc.page.height - FOOTER_Y_OFFSET - imageY - 18;
      const imageHeight = Math.max(190, Math.min(300, maxImageHeight));
      drawImageSlot(doc, contentX, imageY, imageWidth, imageHeight, "Foto 1", entry.foto_vorher, rootDir, entry._missingPhotoFields?.foto_vorher);
      drawImageSlot(doc, contentX + imageWidth + imageGap, imageY, imageWidth, imageHeight, "Foto 2", entry.foto_nachher, rootDir, entry._missingPhotoFields?.foto_nachher);

      doc.y = imageY + imageHeight + 10;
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
