const fs = require("fs");
const path = require("path");
const { DEFAULT_FORM_TEMPLATES } = require("./formTemplateService");
const { DEFAULT_SYSTEM_SETTINGS } = require("./settingsService");

// * INFO: Fachliche Default-Leistungsbereiche für neue oder unvollständige Projekte.
const DEFAULT_LEISTUNGSBEREICHE = [
  "Elektroinstallation / DIN VDE 0100",
  "Sicherheitsbeleuchtung",
  "Beleuchtungsanlage",
  "Kabeltragsysteme / Verlegesysteme",
  "Kabeltragsysteme / Verlegesysteme mit Funktionserhalt",
  "Niederspannungsschaltanlagen / Verteilungen",
  "Erdung / Potentialausgleich",
  "Blitzschutzanlage",
  "Datentechnik / Kommunikationsverkabelung",
  "Telekommunikation",
  "Breitbandkommunikationsanlage",
  "Rauchwarnmelderanlage",
  "Brandmeldeanlage",
  "Gefahrenmelde- / Alarmanlage",
  "Präsenzmelder",
  "Brandschutzabschottungen",
  "Bestandspläne",
  "Bilddokumentation"
];

// * INFO: Legt einen Ordner rekursiv an, falls er noch nicht existiert.
function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// * INFO: Prüft vorhandene JSON-Dateien auf Lesbarkeit, überschreibt sie aber nie automatisch.
function validateJsonFile(filePath) {
  try {
    JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    console.error(`Die JSON-Datei ${filePath} ist fehlerhaft und wurde nicht überschrieben: ${error.message}`);
  }
}

// * INFO: Legt fehlende JSON-Dateien mit Default-Inhalten an.
function ensureJsonFile(filePath, defaultValue) {
  if (fs.existsSync(filePath)) {
    validateJsonFile(filePath);
    return;
  }

  ensureDirectoryExists(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(defaultValue, null, 2)}\n`, "utf8");
  console.log(`Default-JSON angelegt: ${filePath}`);
}

// * INFO: Default-Stammdaten für ein neues Basisprojekt.
function defaultProjekt() {
  return {
    projektname: "Beispielprojekt",
    projektnummer: "2026-001",
    auftraggeber: "",
    liegenschaft: "",
    baumassnahme: "",
    massnahmeNr: "",
    auftragsNr: "",
    auftragGewerk: "Elektrotechnik",
    ortDerAusfuehrung: "",
    ausfuehrendeFirma: "",
    firmenanschrift: "",
    bearbeiter: "",
    ortDatum: "",
    logoPfad: ""
  };
}

// * INFO: Default-Dokumentenmatrix mit Grundstruktur, Normbezügen und Auto-Aktivierungen.
function defaultDokumentenmatrix() {
  return require('./documentMatrixDefaults').createDefaultDocumentMatrix();
}

// * INFO: Systemdefaults für Hersteller-/Systemvorschläge und projektbezogene Auswahl.
function defaultSysteme() {
  return {
    leistungsbereiche: [
      {
        name: "Kabeltragsysteme / Verlegesysteme",
        code: "KTS",
        beschreibung: "Default-Systemkonfiguration",
        hersteller: [
          {
            name: "OBO Bettermann",
            systeme: [],
            systemarten: ["Kabelrinne"],
            dokumentarten: ["Produktdatenblatt", "Montageanleitung", "Konformitätserklärung"],
            normen: ["DIN EN 61537"],
            kapitel: ["2.3", "3.1", "6.4", "7.4", "12.2"],
            geraetelisteKapitel: "6.4",
            bemerkung: ""
          }
        ]
      },
      {
        name: "Sicherheitsbeleuchtung",
        code: "SIBE",
        beschreibung: "Sicherheitsbeleuchtungsanlagen.",
        hersteller: [
          {
            name: "Sikora",
            systeme: [],
            systemarten: ["Einzelbatterieleuchten", "Zentralbatterieanlage", "Rettungszeichenleuchten", "Sicherheitsleuchten"],
            dokumentarten: ["Produktdatenblatt", "Montageanleitung", "Bedienungsanleitung", "Konformitätserklärung", "CE-Bestätigung", "Prüfbuch / Prüfprotokoll"],
            normen: ["DIN EN 1838"],
            kapitel: ["2.2", "4.1", "6.5", "7.5", "9.1", "10.3", "11.1", "12.2"],
            geraetelisteKapitel: "6.5",
            bemerkung: ""
          }
        ]
      },
      {
        name: "Kabeltragsysteme / Verlegesysteme mit Funktionserhalt",
        code: "KTS-FE",
        beschreibung: "Kabeltragsysteme / Verlegesysteme mit Funktionserhalt.",
        hersteller: [
          {
            name: "Allgemein",
            systeme: [],
            systemarten: ["E30", "E60", "E90"],
            dokumentarten: ["Produktdatenblatt", "Montageanleitung", "Konformitätserklärung", "Systemzulassung"],
            normen: ["DIN 4102-12"],
            kapitel: ["2.5", "6.4", "7.4", "12.2"],
            geraetelisteKapitel: "6.4",
            bemerkung: ""
          }
        ]
      }
    ]
  };
}

// * INFO: Beispiel-Gerätelisten für neue Projekte und Tests.
function defaultGeraetelisten() {
  return [
    {
      id: "gl_elektroinstallation_din_vde_0100",
      leistungsbereich: "Elektroinstallation / DIN VDE 0100",
      kapitel: "6.4",
      titel: "Geräteliste Niederspannungsinstallationsanlagen",
      aktiv: true,
      export: true,
      positionen: [
        {
          pos: 1,
          hersteller: "",
          system: "",
          typ: "",
          beschreibung: "Beispielposition",
          abmessung: "",
          lvPosition: "",
          bemerkung: "Default bei fehlender Geräteliste"
        }
      ]
    }
  ];
}

// * INFO: Beispiel-Brandschottungen für neue Projekte und PDF-Vorschau.
function defaultBrandschutz() {
  return [
    {
      id: "bs_001",
      aktiv: true,
      geschoss: "",
      raum: "",
      bauteil: "",
      abschottungssystem: "",
      hersteller: "",
      system: "",
      zulassung: "",
      feuerwiderstand: "",
      medium: "",
      anzahl_kabel: "",
      durchmesser: "",
      ausfuehrungsdatum: "",
      monteur: "",
      foto_vorher: "",
      foto_nachher: "",
      bemerkung: ""
    }
  ];
}

// * INFO: Default-Ordnerstruktur für Projektordner und Exportablage.
function defaultOrdnerstruktur() {
  return {
    basisordner: "output/projekte/[projektnummer]_[projektname]",
    unterordner: [
      "00_Projektdatei",
      "01_Eingang",
      "02_Config_Projekt",
      "02_Config_Projekt/01_Betriebskarteien",
      "02_Config_Projekt/02_Konformitaet_CE",
      "02_Config_Projekt/03_Anlagenbeschreibung_Bedienung",
      "02_Config_Projekt/04_Bedienung_Betrieb_Instandhaltung",
      "02_Config_Projekt/05_Unfallverhuetungsvorschriften",
      "02_Config_Projekt/06_Geraeteliste",
      "02_Config_Projekt/07_Produkt_Datenblaetter",
      "02_Config_Projekt/08_Abnahme_Maengelbeseitigung",
      "02_Config_Projekt/09_Einweisungsprotokolle",
      "02_Config_Projekt/10_Messprotokolle",
      "02_Config_Projekt/11_Sonstige_Bescheinigungen",
      "02_Config_Projekt/12_Bestandsplaene",
      "02_Config_Projekt/13_Sonstiges",
      "03_Manuell_einfuegen",
      "04_Generiert",
      "05_PDF_Merge",
      "06_Final"
    ]
  };
}

// * INFO: Stellt beim App-Start alle benötigten Ordner und Default-Dateien bereit.
function bootstrapStorage(paths) {
  [
    paths.DATA_DIR,
    paths.CONFIG_DIR,
    paths.OUTPUT_DIR,
    paths.TEMPLATES_DIR,
    paths.STORAGE_DIR,
    path.join(paths.OUTPUT_DIR, "generiert"),
    path.join(paths.OUTPUT_DIR, "final"),
    path.join(paths.OUTPUT_DIR, "projekte"),
    path.join(paths.STORAGE_DIR, "exports"),
    path.join(paths.STORAGE_DIR, "imports"),
    path.join(paths.STORAGE_DIR, "users")
  ].forEach(ensureDirectoryExists);

  ensureJsonFile(path.join(paths.DATA_DIR, "projekt.json"), defaultProjekt());
  ensureJsonFile(path.join(paths.DATA_DIR, "leistungsbereiche.json"), {
    optionen: DEFAULT_LEISTUNGSBEREICHE,
    aktiv: [],
    systemAuswahl: {}
  });
  ensureJsonFile(path.join(paths.DATA_DIR, "dokumentenmatrix.json"), defaultDokumentenmatrix());
  ensureJsonFile(path.join(paths.DATA_DIR, "systeme.json"), defaultSysteme());
  ensureJsonFile(path.join(paths.DATA_DIR, "projektSysteme.json"), []);
  ensureJsonFile(path.join(paths.DATA_DIR, "geraetelisten.json"), defaultGeraetelisten());
  ensureJsonFile(path.join(paths.DATA_DIR, "brandschutz.json"), defaultBrandschutz());
  ensureJsonFile(path.join(paths.DATA_DIR, "anhaenge.json"), []);
  ensureJsonFile(path.join(paths.DATA_DIR, "exportliste.json"), []);
  ensureJsonFile(path.join(paths.DATA_DIR, "files.json"), []);
  ensureJsonFile(path.join(paths.DATA_DIR, "currentProject.json"), { projectId: "projekt_demo" });
  ensureJsonFile(path.join(paths.STORAGE_DIR, "projects.json"), []);
  ensureJsonFile(path.join(paths.CONFIG_DIR, "ordnerstruktur.json"), defaultOrdnerstruktur());
  ensureJsonFile(path.join(paths.CONFIG_DIR, "formularTemplates.json"), DEFAULT_FORM_TEMPLATES);
  ensureJsonFile(path.join(paths.CONFIG_DIR, "systemEinstellungen.json"), DEFAULT_SYSTEM_SETTINGS);
}

module.exports = {
  DEFAULT_LEISTUNGSBEREICHE,
  bootstrapStorage,
  ensureDirectoryExists
};
