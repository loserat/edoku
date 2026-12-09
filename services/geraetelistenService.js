// * INFO: Kapitel- und Titelzuordnung der Gerätelisten pro Leistungsbereich.
// * INFO: Diese Zuordnung beeinflusst Inhaltsverzeichnis, PDF-Dateinamen und Exportreihenfolge.
const GERAETELISTEN_KAPITEL = {
  "Elektroinstallation / DIN VDE 0100": {
    kapitel: "6.4",
    titel: "Geräteliste Niederspannungsinstallationsanlagen",
    einheit: "Stk"
  },
  "Sicherheitsbeleuchtung": {
    kapitel: "6.5",
    titel: "Geräteliste Beleuchtungsanlagen",
    einheit: "Stk"
  },
  "Beleuchtungsanlage": {
    kapitel: "6.5",
    titel: "Geräteliste Beleuchtungsanlagen",
    einheit: "Stk"
  },
  "Kabeltragsysteme / Verlegesysteme": {
    kapitel: "6.4",
    titel: "Geräteliste Kabeltragsysteme / Verlegesysteme",
    einheit: "m"
  },
  "Kabeltragsysteme / Verlegesysteme mit Funktionserhalt": {
    kapitel: "6.4",
    titel: "Geräteliste Kabeltragsysteme / Verlegesysteme mit Funktionserhalt",
    einheit: "m"
  },
  "Niederspannungsschaltanlagen / Verteilungen": {
    kapitel: "6.3",
    titel: "Geräteliste Niederspannungsschaltanlagen",
    einheit: "Stk"
  },
  "Erdung / Potentialausgleich": {
    kapitel: "6.6",
    titel: "Geräteliste Blitzschutz- und Erdungsanlagen",
    einheit: "m"
  },
  "Blitzschutzanlage": {
    kapitel: "6.6",
    titel: "Geräteliste Blitzschutz- und Erdungsanlagen",
    einheit: "Stk"
  },
  "Datentechnik / Kommunikationsverkabelung": {
    kapitel: "6.13",
    titel: "Geräteliste Übertragungsnetze",
    einheit: "Stk"
  },
  "Telekommunikation": {
    kapitel: "6.7",
    titel: "Geräteliste Telekommunikationsanlagen",
    einheit: "Stk"
  },
  "Breitbandkommunikationsanlage": {
    kapitel: "6.11",
    titel: "Geräteliste Fernseh- und Antennenanlagen",
    einheit: "Stk"
  },
  "Rauchwarnmelderanlage": {
    kapitel: "6.12",
    titel: "Geräteliste Gefahrenmelde- und Alarmanlagen",
    einheit: "Stk"
  },
  "Brandmeldeanlage": {
    kapitel: "6.12",
    titel: "Geräteliste Gefahrenmelde- und Alarmanlagen",
    einheit: "Stk"
  },
  "Gefahrenmelde- / Alarmanlage": {
    kapitel: "6.12",
    titel: "Geräteliste Gefahrenmelde- und Alarmanlagen",
    einheit: "Stk"
  },
  "Präsenzmelder": {
    kapitel: "6.4",
    titel: "Geräteliste Präsenzmelder",
    einheit: "Stk"
  },
  "Brandschutzabschottungen": {
    kapitel: "13.5",
    titel: "Brandschutzliste Abschottungen",
    einheit: "Stk"
  }
};

// * INFO: Gemeinsame Basisfelder jeder Geräteliste. Optionale Felder werden je
// * INFO: Leistungsbereich durch DEVICE_FIELD_PROFILES ergänzt.
const BASE_DEVICE_FIELDS = [
  { name: "lvPosition", label: "LV-Position (optional)", pdfLabel: "LV-Pos.", required: false, pdfWidth: 50 },
  { name: "hersteller", label: "Hersteller", required: true, suggest: "hersteller", pdfWidth: 56 },
  { name: "system", label: "System", required: true, suggest: "system", pdfWidth: 58 },
  { name: "typ", label: "Typ", required: true, suggest: "typ", pdfWidth: 54 },
  { name: "beschreibung", label: "Beschreibung", required: false, pdfWidth: 92 }
];

const IDENTIFIER_FIELDS = [
  { name:'bestellnummer', label:'Hersteller-Bestellnummer (optional)', required:false, identifier:true },
  { name:'gtin', label:'EAN / GTIN (optional)', required:false, identifier:true, hint:'8, 12, 13 oder 14 Ziffern mit Prüfziffer; führende Nullen erhalten.' },
  { name:'gtinArt', label:'EAN / GTIN gehört zu', required:false, identifier:true, options:[{value:'',label:'Noch unklar'},{value:'unknown',label:'Noch unklar (erfasst)'},{value:'product',label:'Produkt'},{value:'packaging',label:'Verpackung'}] },
  { name:'kennungsQuelle', label:'Quellhinweis zur Kennung (intern)', required:false, identifier:true, pdfExport:false, hint:'Zum Beispiel Materialliste, Zeile oder Herstellerseite. Keine automatische Quellenbestätigung.' }
];

const OPTIONAL_END_FIELDS = [
  { name: "bemerkung", label: "Bemerkung (intern)", required: false, pdfExport: false }
];

// Ältere Tabellen enthalten gegebenenfalls interne Hinweise oder entfallene Spalten.
const DEVICE_LIST_PDF_VERSION = 6;

// * INFO: Leistungsbereichsspezifische Zusatzfelder. Nur Felder mit required=true zählen
// * INFO: später für Vollständigkeits- und Fortschrittsberechnungen.
const DEVICE_FIELD_PROFILES = {
  "Elektroinstallation / DIN VDE 0100": [
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 },
    { name: "leistung", label: "Leistung (optional)", required: false, pdfWidth: 50 }
  ],
  "Sicherheitsbeleuchtung": [
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 },
    { name: "leistung", label: "Leistung (optional)", required: false, pdfWidth: 50 },
    { name: "farbe", label: "Farbe (optional)", required: false, pdfWidth: 46 }
  ],
  "Beleuchtungsanlage": [
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 },
    { name: "leistung", label: "Leistung (optional)", required: false, pdfWidth: 50 },
    { name: "farbe", label: "Farbe (optional)", required: false, pdfWidth: 46 }
  ],
  "Kabeltragsysteme / Verlegesysteme": [
    { name: "abmessung", label: "Abmessung (optional)", required: false, pdfWidth: 58 }
  ],
  "Kabeltragsysteme / Verlegesysteme mit Funktionserhalt": [
    { name: "abmessung", label: "Abmessung (optional)", required: false, pdfWidth: 58 },
    { name: "funktionserhalt", label: "Funktionserhalt", required: true, pdfWidth: 58 }
  ],
  "Niederspannungsschaltanlagen / Verteilungen": [
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 },
    { name: "leistung", label: "Leistung / Strom (optional)", pdfLabel: "Leistung", required: false, pdfWidth: 54 }
  ],
  "Erdung / Potentialausgleich": [
    { name: "abmessung", label: "Abmessung (optional)", required: false, pdfWidth: 56 }
  ],
  "Blitzschutzanlage": [
    { name: "abmessung", label: "Abmessung (optional)", required: false, pdfWidth: 56 }
  ],
  "Datentechnik / Kommunikationsverkabelung": [
    { name: "kategorie", label: "Kategorie (optional)", required: false, pdfWidth: 54 }
  ],
  "Telekommunikation": [
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 }
  ],
  "Breitbandkommunikationsanlage": [
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 }
  ],
  "Rauchwarnmelderanlage": [
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 },
    { name: "farbe", label: "Farbe (optional)", required: false, pdfWidth: 46 }
  ],
  "Brandmeldeanlage": [
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 }
  ],
  "Gefahrenmelde- / Alarmanlage": [
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 }
  ],
  "Präsenzmelder": [
    { name: "farbe", label: "Farbe (optional)", required: false, pdfWidth: 46 },
    { name: "spannung", label: "Spannung (optional)", required: false, pdfWidth: 50 }
  ],
  "Brandschutzabschottungen": [
    { name: "abmessung", label: "Abmessung (optional)", required: false, pdfWidth: 56 }
  ]
};

// * INFO: Liefert die komplette Feldliste für GUI und PDF-Ausgabe eines Leistungsbereichs.
function deviceListFieldsForLeistungsbereich(leistungsbereich) {
  const profile=DEVICE_FIELD_PROFILES[leistungsbereich] || [{ name: "abmessung", label: "Abmessung (optional)", required: false, pdfWidth: 56 }];
  return [
    ...BASE_DEVICE_FIELDS,
    ...IDENTIFIER_FIELDS,
    ...profile,
    ...(!profile.some(field=>field.name==='kategorie')?[{name:'kategorie',label:'Kategorie (intern)',required:false,guiVisible:false,pdfExport:false}]:[]),
    ...OPTIONAL_END_FIELDS
  ].map(field => ["spannung", "leistung"].includes(field.name)
    ? { ...field, guiVisible: false, pdfExport: false }
    : field);
}

// * INFO: Pflichtfelder einer Geräteposition; optionale Angaben werden nicht als Fehler gewertet.
function requiredDeviceFieldsForLeistungsbereich(leistungsbereich) {
  return deviceListFieldsForLeistungsbereich(leistungsbereich)
    .filter((field) => field.required)
    .map((field) => field.name);
}

// * INFO: Prüft, ob eine einzelne Geräteposition fachlich ausreichend ausgefüllt ist.
function isDevicePositionComplete(position, leistungsbereich) {
  return requiredDeviceFieldsForLeistungsbereich(leistungsbereich)
    .every((fieldName) => String(position[fieldName] || "").trim());
}

// * INFO: Eine Geräteliste gilt als vollständig, sobald mindestens eine vollständige Position vorhanden ist.
function isGeraetelisteComplete(liste) {
  return (liste.positionen || []).some((position) => isDevicePositionComplete(position, liste.leistungsbereich));
}

function compareKapitel(a, b) {
  return String(a.kapitel || "").localeCompare(String(b.kapitel || ""), "de", { numeric: true })
    || String(a.titel || "").localeCompare(String(b.titel || ""), "de", { sensitivity: "base" })
    || String(a.leistungsbereich || "").localeCompare(String(b.leistungsbereich || ""), "de", { sensitivity: "base" });
}

function sortGeraetelistenByKapitel(listen) {
  return [...(listen || [])].sort(compareKapitel);
}

function slugForTemplate(value) {
  return String(value || "geraeteliste")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60) || "geraeteliste";
}

// * INFO: Technische ID aus Leistungsbereichsnamen für stabile Formular- und JSON-Zuordnung.
function idForLeistungsbereich(leistungsbereich) {
  return `gl_${leistungsbereich
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")}`;
}

// * INFO: Standardposition für neu angelegte Gerätelisten oder zusätzliche Zeilen.
function emptyPosition(pos = 1, _einheit = "Stk", defaults = {}) {
  return {
    pos,
    hersteller: defaults.hersteller || "",
    system: defaults.herstellerSystem || defaults.systemart || "",
    typ: "",
    beschreibung: "",
    abmessung: "",
    farbe: "",
    spannung: "",
    leistung: "",
    kategorie: "",
    funktionserhalt: "",
    lvPosition: "",
    bedienungsanleitungId: "",
    datenblattId: "",
    bemerkung: ""
  };
}

// * INFO: Holt die projektspezifische Systemvorauswahl für einen Leistungsbereich.
function selectionFor(leistungsbereich, projektSysteme = []) {
  const rows=(projektSysteme||[]).filter(entry=>entry.leistungsbereich===leistungsbereich && entry.enabled!==false && entry.aktiv!==false);
  if(rows.length<2)return rows[0]||((projektSysteme||[]).some(entry=>entry.leistungsbereich===leistungsbereich)?{multiple:true,hersteller:'',herstellerSystem:'',systemart:''}:{});
  const unique=key=>[...new Set(rows.map(row=>row[key]).filter(Boolean))];
  return {hersteller:unique('hersteller').length===1?unique('hersteller')[0]:'',herstellerSystem:unique('herstellerSystem').length===1?unique('herstellerSystem')[0]:'',systemart:unique('systemart').length===1?unique('systemart')[0]:'',multiple:true};
}

// * INFO: Erstellt eine Geräteliste aus Leistungsbereich, Kapitelmapping und Systemvorauswahl.
function createGeraeteliste(leistungsbereich, aktiv = false, projektSysteme = []) {
  const mapping = GERAETELISTEN_KAPITEL[leistungsbereich];
  const selection = selectionFor(leistungsbereich, projektSysteme);
  return {
    id: idForLeistungsbereich(leistungsbereich),
    leistungsbereich,
    kapitel: selection.geraetelisteKapitel || mapping.kapitel,
    titel: mapping.titel,
    herstellerVorauswahl: selection.hersteller || "",
    systemartVorauswahl: selection.herstellerSystem || selection.systemart || "",
    aktiv,
    export: true,
    positionen: []
  };
}

// * INFO: Überführt ältere flache Positionsdaten in die aktuelle Positionsstruktur.
function normalizeFlatPosition(item) {
  return {
    ...require('./articleIdentifierService').retained(item),
    pos: Number(item.pos || item.position || 1),
    hersteller: item.hersteller || "",
    system: item.system || "",
    typ: item.typ || item.artikelTyp || "",
    beschreibung: item.beschreibung || "",
    abmessung: item.abmessung || "",
    farbe: item.farbe || "",
    spannung: item.spannung || "",
    leistung: item.leistung || "",
    kategorie: item.kategorie || "",
    funktionserhalt: item.funktionserhalt || "",
    lvPosition: item.lvPosition || item.lvPositionNr || item.lvPositionnummer || "",
    bedienungsanleitungId: item.bedienungsanleitungId || item.anleitungId || "",
    datenblattId: item.datenblattId || "",
    bemerkung: item.bemerkung || ""
  };
}

// * INFO: Normalisiert alte und neue JSON-Formate und sortiert die Listen nach Kapitel.
function normalizeGeraetelisten(raw) {
  if (!Array.isArray(raw)) return [];
  const looksLikeNewShape = raw.some((entry) => Array.isArray(entry.positionen));
  if (looksLikeNewShape) {
    return sortGeraetelistenByKapitel(raw
      .filter((entry) => entry && entry.leistungsbereich)
      .map((entry) => {
        const mapping = GERAETELISTEN_KAPITEL[entry.leistungsbereich];
        return {
          ...entry,
          id: entry.id || idForLeistungsbereich(entry.leistungsbereich),
          leistungsbereich: entry.leistungsbereich,
          kapitel: entry.kapitel || (mapping ? mapping.kapitel : ""),
          titel: entry.titel || (mapping ? mapping.titel : `Geräteliste ${entry.leistungsbereich}`),
          herstellerVorauswahl: entry.herstellerVorauswahl || "",
          systemartVorauswahl: entry.systemartVorauswahl || "",
          aktiv: Boolean(entry.aktiv),
          export: entry.export !== false,
          positionen: (entry.positionen || []).map((position, index) => ({
            ...emptyPosition(index + 1, mapping ? mapping.einheit : "Stk"),
            ...position,
            ...normalizeFlatPosition(position),
            pos: Number(position.pos || index + 1)
          }))
        };
      }));
  }

  const grouped = new Map();
  raw.forEach((item) => {
    if (!item.leistungsbereich || !GERAETELISTEN_KAPITEL[item.leistungsbereich]) return;
    if (!grouped.has(item.leistungsbereich)) {
      grouped.set(item.leistungsbereich, createGeraeteliste(item.leistungsbereich, true));
      grouped.get(item.leistungsbereich).positionen = [];
    }
    grouped.get(item.leistungsbereich).positionen.push(normalizeFlatPosition(item));
  });

  return sortGeraetelistenByKapitel([...grouped.values()].map((liste) => ({
    ...liste,
    positionen: liste.positionen.map((position, index) => ({ ...position, pos: index + 1 }))
  })));
}

// * INFO: Synchronisiert Gerätelisten mit den aktiven Leistungsbereichen, ohne vorhandene
// * INFO: Positionen beim Deaktivieren eines Bereichs zu löschen.
function syncGeraetelistenFromLeistungsbereiche(rawGeraetelisten, aktiveLeistungsbereiche, projektSysteme = []) {
  const activeSet = new Set(aktiveLeistungsbereiche || []);
  const listen = normalizeGeraetelisten(rawGeraetelisten);
  const byLeistungsbereich = new Map(listen.map((liste) => [liste.leistungsbereich, liste]));

  Object.keys(GERAETELISTEN_KAPITEL).forEach((leistungsbereich) => {
    const aktiv = activeSet.has(leistungsbereich);
    const selection = selectionFor(leistungsbereich, projektSysteme);
    if (!byLeistungsbereich.has(leistungsbereich)) {
      byLeistungsbereich.set(leistungsbereich, createGeraeteliste(leistungsbereich, aktiv, projektSysteme));
      return;
    }

    const liste = byLeistungsbereich.get(leistungsbereich);
    const mapping = GERAETELISTEN_KAPITEL[leistungsbereich];
    byLeistungsbereich.set(leistungsbereich, {
      ...liste,
      kapitel: selection.geraetelisteKapitel || liste.kapitel || mapping.kapitel,
      titel: liste.titel || mapping.titel,
      herstellerVorauswahl: selection.multiple ? selection.hersteller : selection.hersteller || liste.herstellerVorauswahl || "",
      systemartVorauswahl: selection.multiple ? selection.herstellerSystem || selection.systemart : selection.herstellerSystem || selection.systemart || liste.systemartVorauswahl || "",
      aktiv,
      export: liste.export !== false,
      positionen: liste.positionen
    });
  });

  return sortGeraetelistenByKapitel([...byLeistungsbereich.values()]);
}

// * INFO: Wandelt Formularwerte aus der Geräte-Tabelle zurück in die gespeicherte JSON-Struktur.
function normalizePostedGeraetelisten(posted, existing = []) {
  const listen = Array.isArray(posted) ? posted : Object.values(posted || {});
  return sortGeraetelistenByKapitel(listen
    .filter((liste) => liste && liste.leistungsbereich)
    .map((liste) => {
      const mapping = GERAETELISTEN_KAPITEL[liste.leistungsbereich] || { einheit: "Stk" };
      const previous = existing.find(item => item.id === liste.id) || {};
      const original = previous.positionen || [];
      let sequence = Math.max(Number(previous.positionSequence) || 0, 0, ...original.map(row => Number(row.pos) || 0));
      const used = new Set();
      const positionen = Object.values(liste.positionen || {})
        .filter((position) => position && position._delete !== "1")
        .map((position, index) => {
          const pos = position._new === '1' ? ++sequence : Number(position.pos || index + 1);
          if (!Number.isSafeInteger(pos) || pos < 1 || used.has(pos)) throw new Error('Gerätekennungen müssen eindeutig und positiv sein. Änderungen wurden nicht gespeichert.');
          if (position._originalPos && Number(position._originalPos) !== pos) throw new Error('Bestehende Gerätekennungen dürfen nicht geändert werden. Liste neu laden.');
          if (position._originalPos && !original.some(row=>row.pos===pos)) throw new Error('Geräteposition wurde zwischenzeitlich entfernt. Liste neu laden.');
          used.add(pos); sequence = Math.max(sequence, pos);
          return {
          ...original.find(row => row.pos === pos),
          pos,
          ...require('./articleIdentifierService').changed(position, original.find(row => row.pos === pos)),
          hersteller: position.hersteller || "",
          system: position.system || "",
          typ: position.typ || "",
          beschreibung: position.beschreibung || "",
          abmessung: position.abmessung || "",
          farbe: position.farbe || "",
          spannung: position.spannung || "",
          leistung: position.leistung || "",
          kategorie: position.kategorie || "",
          funktionserhalt: position.funktionserhalt || "",
          lvPosition: position.lvPosition || "",
          bedienungsanleitungId: position.bedienungsanleitungId || "",
          datenblattId: position.datenblattId || "",
          bemerkung: position.bemerkung || ""
        }; });

      return {
        ...previous,
        positionSequence: sequence,
        id: liste.id || idForLeistungsbereich(liste.leistungsbereich),
        leistungsbereich: liste.leistungsbereich,
        kapitel: liste.kapitel || mapping.kapitel || "",
        titel: liste.titel || mapping.titel || `Geräteliste ${liste.leistungsbereich}`,
        herstellerVorauswahl: liste.herstellerVorauswahl || "",
        systemartVorauswahl: liste.systemartVorauswahl || "",
        aktiv: liste.aktiv === "on" || liste.aktiv === "true",
        export: liste.export === "on" || liste.export === "true",
        positionen
      };
    }));
}

// * INFO: Ergänzt in einer bestimmten Geräteliste eine zusätzliche leere Position.
function addPosition(rawGeraetelisten, listId) {
  return normalizeGeraetelisten(rawGeraetelisten).map((liste) => {
    if (liste.id !== listId) return liste;
    const mapping = GERAETELISTEN_KAPITEL[liste.leistungsbereich] || { einheit: "Stk" };
    const defaults = {
      hersteller: liste.herstellerVorauswahl || "",
      systemart: liste.systemartVorauswahl || ""
    };
    const next = Math.max(Number(liste.positionSequence)||0,0,...liste.positionen.map(row=>Number(row.pos)||0))+1;
    return {
      ...liste,
      positionSequence: next,
      positionen: [
        ...liste.positionen,
        emptyPosition(next, mapping.einheit, defaults)
      ]
    };
  });
}

// * INFO: Normalisiert systemweite Gerätelisten-Vorlagen aus der Konfiguration.
// * INFO: Vorlagen sind absichtlich unabhängig vom Projekt und können wieder geladen werden.
function normalizeGeraetelistenVorlagen(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((template) => template && template.id && template.leistungsbereich)
    .map((template) => {
      const normalizedList = normalizeGeraetelisten([{
        id: template.listId || idForLeistungsbereich(template.leistungsbereich),
        leistungsbereich: template.leistungsbereich,
        kapitel: template.kapitel,
        titel: template.titel,
        herstellerVorauswahl: template.herstellerVorauswahl,
        systemartVorauswahl: template.systemartVorauswahl,
        aktiv: true,
        export: true,
        positionen: template.positionen || []
      }])[0] || {};

      return {
        id: String(template.id),
        name: String(template.name || template.titel || template.leistungsbereich),
        leistungsbereich: String(template.leistungsbereich),
        kapitel: String(template.kapitel || normalizedList.kapitel || ""),
        titel: String(template.titel || normalizedList.titel || `Geräteliste ${template.leistungsbereich}`),
        herstellerVorauswahl: String(template.herstellerVorauswahl || ""),
        systemartVorauswahl: String(template.systemartVorauswahl || ""),
        positionen: normalizedList.positionen || [],
        erstelltAm: template.erstelltAm || new Date().toISOString(),
        aktualisiertAm: template.aktualisiertAm || template.erstelltAm || new Date().toISOString()
      };
    })
    .sort((a, b) => String(a.leistungsbereich).localeCompare(String(b.leistungsbereich), "de", { sensitivity: "base" })
      || String(a.name).localeCompare(String(b.name), "de", { numeric: true, sensitivity: "base" }));
}

// * INFO: Erstellt aus einer aktuellen Projekt-Geräteliste eine systemweite Vorlage.
function createGeraetelistenVorlage(liste, name = "") {
  const normalized = normalizeGeraetelisten([liste])[0];
  if (!normalized) return null;
  const now = new Date().toISOString();
  const templateName = String(name || `${normalized.titel} - ${normalized.leistungsbereich}`).trim();
  return {
    id: `glv_${Date.now()}_${slugForTemplate(templateName)}`,
    name: templateName,
    leistungsbereich: normalized.leistungsbereich,
    kapitel: normalized.kapitel,
    titel: normalized.titel,
    herstellerVorauswahl: normalized.herstellerVorauswahl || "",
    systemartVorauswahl: normalized.systemartVorauswahl || "",
    positionen: normalized.positionen.map((position, index) => ({ ...position, pos: index + 1 })),
    erstelltAm: now,
    aktualisiertAm: now
  };
}

function addGeraetelistenVorlage(rawTemplates, liste, name = "") {
  const template = createGeraetelistenVorlage(liste, name);
  if (!template) return normalizeGeraetelistenVorlagen(rawTemplates);
  return normalizeGeraetelistenVorlagen([...normalizeGeraetelistenVorlagen(rawTemplates), template]);
}

// * INFO: Wendet eine Vorlage auf eine bestehende Geräteliste an. Stammdaten der Liste
// * INFO: bleiben erhalten; ersetzt werden die Positionszeilen und Vorauswahlwerte.
function applyGeraetelistenVorlage(liste, template) {
  const current = normalizeGeraetelisten([liste])[0];
  const normalizedTemplate = normalizeGeraetelistenVorlagen([template])[0];
  if (!current || !normalizedTemplate) return current || liste;
  const sequence = Math.max(Number(current.positionSequence) || 0, 0, ...current.positionen.map(row => Number(row.pos) || 0));
  return normalizeGeraetelisten([{
    ...current,
    herstellerVorauswahl: normalizedTemplate.herstellerVorauswahl || current.herstellerVorauswahl || "",
    systemartVorauswahl: normalizedTemplate.systemartVorauswahl || current.systemartVorauswahl || "",
    positionSequence: sequence + normalizedTemplate.positionen.length,
    positionen: normalizedTemplate.positionen.map((position, index) => ({ ...position, pos: sequence + index + 1, datenblattId: '', bedienungsanleitungId: '' }))
  }])[0];
}

// * INFO: Übernimmt bearbeitete Vorlagen aus dem Einstellungsformular.
function normalizePostedGeraetelistenVorlagen(posted, currentTemplates = []) {
  const currentById = new Map(normalizeGeraetelistenVorlagen(currentTemplates).map((template) => [template.id, template]));
  const rows = Array.isArray(posted) ? posted : Object.values(posted || {});
  return normalizeGeraetelistenVorlagen(rows
    .map((row) => {
      const existing = currentById.get(String(row.id || ""));
      if (!existing) return null;
      return {
        ...existing,
        name: String(row.name || existing.name).trim() || existing.name,
        aktualisiertAm: new Date().toISOString()
      };
    })
    .filter(Boolean));
}

module.exports = {
  DEVICE_LIST_PDF_VERSION,
  DEVICE_FIELD_PROFILES,
  GERAETELISTEN_KAPITEL,
  addPosition,
  addGeraetelistenVorlage,
  applyGeraetelistenVorlage,
  createGeraeteliste,
  deviceListFieldsForLeistungsbereich,
  isDevicePositionComplete,
  isGeraetelisteComplete,
  normalizeGeraetelisten,
  normalizePostedGeraetelisten,
  normalizeGeraetelistenVorlagen,
  normalizePostedGeraetelistenVorlagen,
  sortGeraetelistenByKapitel,
  syncGeraetelistenFromLeistungsbereiche
};
