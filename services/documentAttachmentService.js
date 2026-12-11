const {resolveProtocolTarget}=require('./projectProtocolService');
const { normalizeAttachments } = require("./attachmentService");

// * INFO: Kategorien, die als importierte Dokumentations-PDFs im Inhaltsverzeichnis
// * INFO: erscheinen. Andere Anhänge bleiben reine Dateien oder Bildzuordnungen.
const DOCUMENT_ATTACHMENT_CATEGORIES = [
  {category:'Betriebskarteien',kapitel:'1',title:'Betriebskarteien',sortierung:1010},
  {category:'Abnahmeprotokolle',kapitel:'8',title:'Abnahmeprotokolle',sortierung:8010},
  {category:'Einweisungsprotokolle',kapitel:'9',title:'Einweisungsprotokolle',sortierung:9010},
  { category: "Anlagenbeschreibungen", kapitel: "3.1", title: "Anlagenbeschreibungen", sortierung: 3010 },
  { category: "Betriebsanweisungen", kapitel: "4", title: "Betriebsanweisungen", sortierung: 4000 },
  { category: "Nachweise", kapitel: "11", title: "Nachweise", sortierung: 11000 },
  { category: "Allgemein", kapitel: "11", title: "Weitere Projektunterlagen", sortierung: 11900 },
  { category: "Brandschutz", kapitel: "13", title: "Brandschutzunterlagen", sortierung: 13000 },
  {
    category: "Stromlaufpläne",
    kapitel: "12.1",
    title: "Stromlaufpläne",
    sortierung: 12011
  },
  {
    category: "Schaltpläne",
    kapitel: "12.3",
    title: "Schaltpläne",
    sortierung: 12031
  },
  {
    category: "Installationspläne",
    kapitel: "12.2",
    title: "Installationspläne",
    sortierung: 12021
  },
  {
    category: "Schemata",
    kapitel: "12.4",
    title: "Schemata",
    sortierung: 12041
  },
  {
    category: "Messprotokolle",
    kapitel: "10",
    title: "Messprotokolle",
    sortierung: 10010
  },
  {
    category: "Bedienungsanleitungen",
    kapitel: "3.2",
    title: "Bedienungsanleitungen",
    sortierung: 3020
  },
  {
    category: "Datenblätter",
    kapitel: "7",
    title: "Produkt-Datenblätter",
    sortierung: 7000
  }
];

const DOCUMENT_ATTACHMENT_CATEGORIES_BY_NAME = new Map(
  DOCUMENT_ATTACHMENT_CATEGORIES.map((entry) => [entry.category, entry])
);

// * INFO: Stockwerke werden für die Sortierung vereinheitlicht, damit "1. OG" und
// * INFO: ähnliche Schreibweisen zuverlässig vergleichbar sind.
function normalizeStockwerk(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/\./g, "");
}

// * INFO: Gepflegte Stockwerke haben Vorrang; ohne Vorgabe gilt die natürliche Geschossfolge.
function stockwerkOrderMap(projekt = {}) {
  const configured = Array.isArray(projekt.stockwerke) ? projekt.stockwerke : [];
  const values = configured;
  return new Map(values.map((stockwerk, index) => [normalizeStockwerk(stockwerk), index]));
}

// * INFO: Fallback-Sortierung für Stockwerke, die nicht in der Projektstruktur enthalten sind.
function fallbackStockwerkRank(value) {
  const normalized = normalizeStockwerk(value);
  if (!normalized) return 900;
  if (normalized === "kg") return 0;
  if (normalized === "ug") return 10;
  if (normalized === "eg") return 20;
  const ogMatch = normalized.match(/^(\d+)og$/);
  if (ogMatch) return 20 + Number.parseInt(ogMatch[1], 10);
  if (normalized === "dg") return 100;
  return 500;
}

// * INFO: Gesamtrang für Stockwerks-Sortierung in Anhängen und später im Inhaltsverzeichnis.
function stockwerkRank(value, orderMap) {
  const normalized = normalizeStockwerk(value);
  if (orderMap.has(normalized)) return orderMap.get(normalized);
  return (orderMap.size ? 1000 : 0) + fallbackStockwerkRank(value);
}

function defaultDocumentMetaForCategory(category) {
  return DOCUMENT_ATTACHMENT_CATEGORIES_BY_NAME.get(category) || {
    category,
    kapitel: "",
    title: category || "Dokument",
    sortierung: 90000
  };
}

// * INFO: Nur PDFs aus bekannten Dokumentationskategorien werden in den PDF-Export einsortiert.
function isDocumentationAttachment(entry) {
  return entry && !(entry.category === 'Datenblätter' && require('./datasheetDocumentTypeService').catalogueRecord(entry)) && entry.mimeType === "application/pdf" && DOCUMENT_ATTACHMENT_CATEGORIES_BY_NAME.has(entry.category);
}

function documentationAttachments(raw) {
  return normalizeAttachments(raw).filter(isDocumentationAttachment);
}

// * INFO: Baut einen sprechenden Titel aus Kategorie-spezifischen Metadaten.
function attachmentDisplayTitle(entry, categoryMeta, manualContext = null) {
  const base = String(entry.title || entry.originalName || categoryMeta.title || "Dokument").trim();
  if (entry.category === "Bedienungsanleitungen" && manualContext) {
    const details = [
      manualContext.hersteller,
      manualContext.system,
      manualContext.typ,
      manualContext.liste ? `Geräteliste ${manualContext.liste}` : "",
      manualContext.pos ? `Pos. ${manualContext.pos}` : ""
    ].map((value) => String(value || "").trim()).filter(Boolean);
    return details.length ? `${base} - ${details.join(" / ")}` : base;
  }
  const detailsByCategory = {
    "Stromlaufpläne": [entry.stockwerk, entry.verteiler, entry.plannummer, entry.revision ? `Rev. ${entry.revision}` : ""],
    "Schaltpläne": [entry.anlage, entry.verteiler, entry.plannummer, entry.revision ? `Rev. ${entry.revision}` : ""],
    "Installationspläne": [entry.stockwerk, entry.bereich, entry.plannummer, entry.revision ? `Rev. ${entry.revision}` : ""],
    "Schemata": [entry.anlage, entry.plannummer, entry.revision ? `Rev. ${entry.revision}` : ""],
    "Messprotokolle": [entry.messart, entry.normgrundlage, entry.anlage || entry.bereich, entry.datum]
  };
  const details = (detailsByCategory[entry.category] || [entry.stockwerk])
    .map((value) => String(value || "").trim())
    .filter(Boolean);
  return details.length ? `${base} - ${details.join(" / ")}` : base;
}

// * INFO: Verknüpft Bedienungsanleitungs-Anhänge mit Gerätepositionen.
// Produktunterlagen gelten auch für Brandschutzmaterial; Schottfotos bleiben separat.
function manualContextByAttachmentId(geraetelisten = []) {
  const contexts = new Map();
  (geraetelisten || [])
    .filter((liste) => liste)
    .forEach((liste) => {
      (liste.positionen || []).forEach((position) => {
        const attachmentId = String(position.bedienungsanleitungId || "").trim();
        if (!attachmentId || contexts.has(attachmentId)) return;
        contexts.set(attachmentId, {
          liste: liste.leistungsbereich || liste.titel || "",
          pos: position.pos,
          hersteller: position.hersteller,
          system: position.system,
          typ: position.typ
        });
      });
    });
  return contexts;
}

/**
 * * INFO: Erzeugt virtuelle Matrixeinträge für importierte Dokumentations-PDFs.
 * * INFO: Die Einträge bekommen logische Kapitelnummern und werden nach Kategorie,
 * * INFO: Kapitel und Stockwerk sortiert.
 */
function prepareDocumentationAttachmentEntries(matrix, rawAttachments, projekt = {}, geraetelisten = []) {
  const attachments = documentationAttachments(rawAttachments).filter((entry) => entry.export !== false);
  if (!attachments.length) return [];

  const countersByKapitel = new Map();
  const orderMap = stockwerkOrderMap(projekt);
  const manualContexts = manualContextByAttachmentId(geraetelisten);
  const orderedAttachments = attachments.sort((a, b) => {
    const metaA = defaultDocumentMetaForCategory(a.category);
    const metaB = defaultDocumentMetaForCategory(b.category);
    const kapitelA = String(a.kapitel || metaA.kapitel || "");
    const kapitelB = String(b.kapitel || metaB.kapitel || "");
    if (kapitelA !== kapitelB) {
      return kapitelA.localeCompare(kapitelB, "de", { numeric: true });
    }

    const stockwerkA = stockwerkRank(a.stockwerk, orderMap);
    const stockwerkB = stockwerkRank(b.stockwerk, orderMap);
    if (stockwerkA !== stockwerkB) return stockwerkA - stockwerkB;

    return String(a.title || a.originalName || "").localeCompare(String(b.title || b.originalName || ""), "de", {
      numeric: true,
      sensitivity: "base"
    });
  });

  return orderedAttachments
    .map((entry, index) => {
      const categoryMeta = defaultDocumentMetaForCategory(entry.category);
      const originalKapitel = String(entry.kapitel || categoryMeta.kapitel || "");
      const next = (countersByKapitel.get(originalKapitel) || 0) + 1;
      countersByKapitel.set(originalKapitel, next);
      const fallbackSort = Number.isFinite(categoryMeta.sortierung) ? categoryMeta.sortierung : 90000 + index;

      return {
        id: `attachment-${entry.id}`,
        attachmentId: entry.id,
        matrixDocumentId: entry.matrixDocumentId || resolveProtocolTarget(matrix,entry,false),
        kapitel: originalKapitel,
        originalKapitel,
        parentKapitel: originalKapitel,
        titel: attachmentDisplayTitle(entry, categoryMeta, manualContexts.get(entry.id)),
        ebene: 3,
        aktiv: true,
        export: true,
        pflicht: false,
        leistungsbereich: "Dokumentation",
        dokumenttyp: entry.category,
        formularart: "PDF-Import",
        quelle: "Anhang",
        dateipfad: entry.relativePath,
        sortierung: fallbackSort + next / 100
      };
    })
    .sort((a, b) => {
      if (a.sortierung !== b.sortierung) return a.sortierung - b.sortierung;
      return String(a.displayKapitel || a.kapitel || "").localeCompare(String(b.displayKapitel || b.kapitel || ""), "de", { numeric: true });
    });
}

// * INFO: Aktualisiert die Dokumentations-Metadaten eines vorhandenen Anhangs.
function updateAttachmentDocumentMeta(rawAttachments, attachmentId, values) {
  let found = false;
  const attachments = normalizeAttachments(rawAttachments).map((entry) => {
    if (entry.id !== attachmentId) return entry;
    found = true;
    const categoryMeta = defaultDocumentMetaForCategory(values.category || entry.category);
    return {
      ...entry,
      ...(values.matrixDocumentId!==undefined?{matrixDocumentId:String(values.matrixDocumentId)}:{}),
      title: String(values.title || entry.title || entry.originalName || "").trim(),
      category: String(values.category || entry.category || "Allgemein").trim() || "Allgemein",
      kapitel: String(values.kapitel || categoryMeta.kapitel || "").trim(),
      stockwerk: String(values.stockwerk || "").trim(),
      anlage: String(values.anlage || "").trim(),
      verteiler: String(values.verteiler || "").trim(),
      plannummer: String(values.plannummer || "").trim(),
      revision: String(values.revision || "").trim(),
      bereich: String(values.bereich || "").trim(),
      messart: String(values.messart || "").trim(),
      normgrundlage: String(values.normgrundlage || "").trim(),
      datum: String(values.datum || "").trim(),
      sortierung: Number.isFinite(Number.parseFloat(values.sortierung)) ? Number.parseFloat(values.sortierung) : null,
      export: values.export === undefined ? entry.export !== false : Boolean(values.export)
    };
  });

  if (!found) throw new Error("Anhang wurde nicht gefunden.");
  return attachments;
}

module.exports = {
  DOCUMENT_ATTACHMENT_CATEGORIES,
  prepareDocumentationAttachmentEntries,
  defaultDocumentMetaForCategory,
  documentationAttachments,
  updateAttachmentDocumentMeta
};
