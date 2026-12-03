# Architektur

edoku ist eine Node.js-/Express-Anwendung mit serverseitigen EJS-Ansichten, SQLite und dateibasierten Originalunterlagen. GUI, HTTP-API und MCP verwenden gemeinsame Fachservices; es gibt keine zweite MCP-Datenhaltung.

## Originalprüfung und Browserbelege

`manufacturerPageService` bindet Produktseite und veröffentlichten Original-Link; `productDocumentMatchingService` prüft Artikel und Variante im begrenzt extrahierten PDF. `productDocumentVerificationService` führt beide Schritte zusammen und bindet Cache sowie gespeicherte Prüfnachweise an Originalhash, Quellen und Geräteziele. Die aktuelle Fachregel ist V16. Telegärtner-Nummernpaare werden nur aus eindeutigen eigenen Produktzeilen übernommen; Variantenfelder bleiben von Artikelnummern, Barcodes und Nachbarzeilen getrennt.

`browserSourceService` validiert die explizite zusätzliche Herkunftsklasse `client_browser_observation`: begrenzter tatsächlicher Produktseiten-Ausschnitt, unveränderte Originalbytes, Aufnahmezeit, öffentliche vertrauenswürdige HTTPS-Adressen und gleicher Ursprung. Dies ist eine Clientbeobachtung, kein authentifizierter Seitenbeleg des Servers. Der Browserweg ersetzt weder die PDF-/Artikel-/Variantenprüfung noch den normalen Abrufcache und überträgt keine Benutzer-Cookies.

Bei der Übernahme erzwingt `documentAssistantService` zusätzlich zur Dateisichtung die manuelle Quellenbestätigung. Der gespeicherte Original-/Belegbezug wird erneut geprüft; spätere Sichtung erneuert nicht das Aufnahmealter. API-/MCP-Antworten enthalten nur kompakte Belegmetadaten statt HTML-Volltext; ein API-/MCP-Freigabewerkzeug existiert weiterhin nicht. [Vertragsfelder und Grenzen](API_MCP.md#browser-originale-mit-beobachtetem-quellenbeleg) · [Produktprüfung](PRODUKTPRUEFUNG.md).

## Zuständigkeiten

| Bereich | Führende Stellen |
| --- | --- |
| Server, Anmeldung und GUI | `server.js`, `services/authService.js`, `views/` |
| HTTP-API, Rechte und Schemas | `src/routes/integration.routes.js`, `src/api/` |
| MCP-Adapter und Werkzeuge | `services/mcpServerService.js`, `scripts/edoku-mcp.js` |
| Stabile Bezüge, Reparatur und Aufgabenvertrag | `geraetelistenService.js`, `deviceReferenceRepairService.js`, `agentTaskContractService.js`, `workflowBlockerService.js` |
| Schnittstellenversionen | `services/interfaceVersions.js`; Software aus `package.json` |
| Führender Projektstand und atomare Änderungen | `projectDataStoreService.js`, `deviceDataStoreService.js`, `integrationService.js` |
| Aufträge, Fragen und Vorschläge | `documentAssistantService.js`, `documentationWorkflowService.js` |
| Materialquelle und Ausschlüsse | `materialImportService.js`, `documentationMaterialPolicy.js` |
| Fakten, Entscheidungen und Abhängigkeiten | `knowledgeService.js`, `agentContractService.js` |
| Herstellerlinks und PDF-Prüfung | `manufacturerLinkService.js`, `productDocumentVerificationService.js` |
| Manuelle Prüfung und Reihenfolge | `documentAssistant.routes.js`, `assistantReviewNavigation.js` |
| Hintergrundexport | `exportJobService.js`, `exportService.js`, `documentationPlanService.js` |

Servicenamen liegen unter `services/`, GUI-Routen unter `src/routes/`. Fachlogik nicht in Toolbeschreibungen oder getrennten Adapter-Speichern nachbauen.

## Daten und Nebenläufigkeit

SQLite ist für aktivierte Projekte führend. Frühere JSON-Dateien sind Herkunftskopien, kein aktueller Spiegel. Gerätelisten werden zusätzlich relational projiziert. Konten, Aufträge, Anforderungen, Vorschläge und Sichtungen bleiben versioniert; Originaldateien bleiben dateibasiert. Projektversionen und atomare Commits schützen zwischenzeitliche Änderungen. Keine SQLite-Transaktion über beliebige asynchrone Arbeit offenhalten.

Die fünf Laufzeitordner `data/`, `config/`, `storage/`, `output/` und `templates/` gemeinsam sichern. Ein Projektpaket ersetzt keine Vollsicherung. [Datenmodell und Rückweg](TECHNIK.md#lokale-projektspeicherung), [Updateablauf](UPDATE.md).

## Ausgabe und Oberfläche

Ein gemeinsamer Dokumentationsplan bestimmt Kapitel, Pflichtquellen und Ausgabeumfang. PDF-/ZIP-Aufträge arbeiten dauerhaft im Hintergrund und prüfen veränderte Voraussetzungen vor Veröffentlichung. Bestehende Ausgaben und Quellen nicht überschreiben, nur um einen Status zu erfüllen. GUI und PDF verwenden gemeinsame Gestaltungs-/Brandingregeln; [Theme](BEDIENUNGSANLEITUNG.md#oberflaeche-und-darstellung).

## Änderungen prüfen

[Tests](TESTS.md) angemessen zur Änderung ausführen. Bei API-/MCP-Änderungen `npm run docs:api`, erzeugten Diff prüfen und `npm run docs:check` ausführen; Referenzen nicht von Hand ändern. Eingabe-/Antwortgrenzen, Rechte, Versionsschutz und manuelle Dateiprüfung erhalten. [Vertrag](api/README.md), [Versionierung](VERSIONIERUNG.md).

## Abgeleitete Brandschutzanforderungen

`firestopDocumentationService` ist die zentrale herstellerunabhängige Regel (`firestop_documents_v2`). `documentAssistantService.get` ergänzt fehlende Pflichten aus aktuellen Projektdokumenten und auftragsbezogenen bestätigten Einbaufakten. Der synchrone Leser des Projektspeichers berücksichtigt SQLite und laufende Transaktionen; Legacy-Dateien verwenden dieselbe Pfad-/Symlinksperre. Keine Abrufmigration und kein Schreibzugriff beim Lesen.

Auftragsanlage/-änderung, verknüpfter Vorschlag und Auftragsabschluss sichern berechnete Anforderungskennungen atomar. Bestehende Payloads werden nicht überschrieben. Auftragsversionen enthalten die aktuellen abgeleiteten Anforderungen. Bei Systemwechsel bleiben gespeicherte Altkennungen erhalten, sind im Readiness-Status jedoch nicht anwendbar. Geschlossene Aufträge werden nicht nachträglich erweitert.

Readiness, Workflow, Faktenabhängigkeiten und GUI-Arbeitsliste nutzen denselben Regeldienst. Der Workflow liefert direkte Recherche-/Klärungsaufgaben statt einer Anforderungskopie an den Agenten. Für Kanäle und Funktionserhalt sind nur bestätigte aktuelle Gerätefakten mit bestätigtem Einbau maßgeblich, keine Klassifikationsvorschläge aus Texten. Wand-/Schottmaße werden dort nicht als Voraussetzungen übertragen. Die vorhandene PDF-Prüfung und manuelle Dateifreigabe bleiben unverändert; Datenbank- und Projektschema benötigen keine Migration.

## OBO-Maße und klare Zuständigkeiten

`productDimensionEvidenceService.oboPlmDimensions` prüft die originale, noch nicht um synthetische Maßzeilen ergänzte Textevidenz. Millimeterwerte aus dem Abmessungsblock dürfen nur für dieselbe eindeutig beschriftete Artikelnummer verwendet werden. Quelle/Modellbindung und vollständiger Text bleiben erforderlich. Wiederholte Maße müssen gleich sein; widersprüchliche Zahlen bzw. Artikelnummern sind kein Layoutproblem.

`workflowBlockerService` unterscheidet den technischen Layoutbefund vor generischen Artikel-/Varianten-Schlüsselwörtern. `compactVerification` gibt eine knappe `resolution` ohne PDF-Volltext aus. Workflow-Faktenaufgaben enthalten `missingInformation` mit eindeutigem Ziel, Faktenstand und Zuständigkeit. Keine neue Datenbankstruktur oder Abrufmigration; V10 öffnet nur passende ältere V9-Maßsperren.

Bei gezielter Wiederaufnahme bleiben gespeicherte Originalquellen in der berechneten Sicht erhalten (`search.outcome=retry`). Der Arbeitsplan liefert `RETRY_DATASHEET_CHECK`, `reuseOriginal=true`, bis zu zwei kurze `priorSources` und den gezielten Detailabruf. Der Agent prüft das bereits gefundene Original erneut, statt dessen Suche zu wiederholen. Die gespeicherten Recherchebelege werden dabei nicht umgeschrieben.

## Agentenaufgaben und gezielte Belegprüfung

`autonomousWorkflowService` bestimmt Ausführung und Reihenfolge, `workflowBlockerService` fasst echte Sperren und Zuständigkeiten zusammen. `questionResolutionService` gleicht spätere zielgleiche Antworten mit früheren Fragen ab; `articleRecoveryService` führt den einmaligen Abgleich gespeicherter Quellen und Artikelidentität. `requirementIdentityService` hält Anforderungs- und Geräteidentität zusammen. Diese Dienste berechnen Sichten aus dem vorhandenen Bestand; ein Statusabruf ist keine Datenmigration.

`documentationProgressService` trennt Angaben und freigegebene Originale von erzeugten Ausgaben und zählt eindeutige Ziele. Neue Fragen dürfen dieselbe zugrunde liegende Materiallücke nicht doppelt zählen. `datasheetCoverageService` bietet gezielte Artikel-/Positionsabrufe. Grenzen, Folgeaktionen und Versionsschutz müssen im erzeugten API-/MCP-Vertrag abgebildet bleiben.

`manufacturerPageService`, `productDocumentMatchingService` und `productDocumentVerificationService` unterscheiden Quellenbindung, Artikelidentität und Variante. Bei geänderten Hersteller-PDF-Bytes schützt der ursprüngliche serverseitige Prüfnachweis das gespeicherte Original; die Freigabeprüfung wertet genau die gesichtete Datei mit aktuellen Regeln erneut aus. Keine neue Datei oder Freigabe durch bloße Wiederholung. [Produktprüfung](PRODUKTPRUEFUNG.md).

## GUI- und Druckkomponenten

`assistantWorkspaceService` erstellt die gemeinsame Arbeitsansicht. `assistant-workspace.js` und `assistant-review.js` steuern zentrierte Dialoge, Fokus, Formularschutz und direkte Folgedateien; fachliche Freigaben bleiben serverseitig geprüft. Lange Anhänge-/Aufgabenlisten besitzen eigene Scrollbereiche. Die Fotoart trennt normale Fotos von Brandschottungsfotos, während stabile Schottbezüge geschützt bleiben.

`pdfService.getOrdnerRueckenLayouts` liefert unabhängige Kopien der Etikettenpositionen und Inhaltsflächen an die GUI. `getOrdnerRueckenPrintPlan` trennt physische Felder von fortlaufenden Ordnernummern und prüft die Belegung vor Speicherung bzw. Ersetzung einer Ausgabe. `binder-printing.js` zeichnet das Layoutschema, das Druck-PDF bleibt maßgeblich. Eine ausgelassene Feldposition ist nur Bestandteil des einzelnen Druckauftrags; die Logo-/Textoptionen sind gespeicherte Druckeinstellungen.

Gemeinsame Fachregeln bei Refactorings erhalten: kompakte Standardantworten, zielbezogene Abrufe, keine lesenden Bestandsänderungen, eindeutig gebundene Originale und ausschließlich manuelle Dateieinzelfreigabe. Schnittstellenreferenz generieren und mit künstlichen Daten sowie echter Transport-/PDF-Verarbeitung prüfen. [API/MCP](API_MCP.md), [Tests](TESTS.md).

## Wiederverwendbarer Etiketten-Layoutkern

[public/js/binder-label-layout.js](../public/js/binder-label-layout.js) ist ein eigenständiges Modul ohne DOM-, Dateisystem-, Express-, edoku-Daten- oder PDF-Bibliotheksabhängigkeit. Es stellt dieselbe Layoutberechnung als CommonJS-Export und als Browserglobal `BinderLabelLayout` bereit. Der Browser lädt es vor `binder-printing.js`; `pdfService` verwendet denselben Kern für die Druckflächen.

`createLayout(width, height, crosswise, withLogo)` erhält die auf dem Druckbogen liegenden Etikettenmaße in PDF-Punkten (72 pro Zoll). Das Ergebnis enthält Drehung und Inhaltsflächen, bei Querbeschriftung außerdem Tabellenrahmen und feste Haupttrenner. Ursprung ist die Etikettenmitte. Die beiden edoku-Profile werden weiterhin separat auf dem A4-Bogen positioniert; eigene Papierprofile brauchen eine eigene Prüfung.

`tableRows(layout, fields)` erhält bis zu vier Objekte mit `label` und `value` und liefert die Bezeichnungs-/Wertflächen und Zwischenlinien. Eingabedaten werden nicht verändert. Feldauswahl, Textumbruch, Bildzeichnung, PDF-Ausgabe und Datenspeicherung bleiben Aufgaben der jeweiligen Anwendung. Der extrahierte Kern ist eine Grundlage zur Wiederverwendung, noch kein eigenständiges Generatorprogramm oder veröffentlichtes npm-Paket.

`previewLayout(profile, crosswise, fieldIndex = null)` liefert ausschließlich Ansichtsgeometrie: einen zur Leserichtung gedrehten Bogen oder ein aufrechtes Einzeletikett. Die ursprüngliche Zeilennummer bleibt als `row` erhalten; Originalprofil und PDF-Geometrie werden nicht verändert. `binder-printing.js` zeigt stets den vollständigen Bogenplan für direkte Feldauswahl und Zoom; ein Größenbeobachter passt die Darstellung an das Vorschaufenster an. Zoom wird weder an den Server geschickt noch gespeichert. Es gibt keinen Ansichtsmodus- oder Etikettenauswahldropdown.

```js
const { createLayout, tableRows } = require('./public/js/binder-label-layout');
const points = mm => mm * 72 / 25.4;
const label = createLayout(points(192), points(61), true, true);
const rows = tableRows(label, [
  { label: 'Projektnummer', value: 'BEISPIEL-001' },
  { label: 'Liegenschaft', value: 'Beispielhalle' }
]);
```

Die Tabellenrahmen erscheinen ausschließlich auf tatsächlich belegten Etiketten. Logooption verändert die Hauptabschnitte nicht; gewählte Informationszeilen teilen sich den festen Datenabschnitt. Beschriftung längs zum Rücken behält ihr bisheriges Layout.


## Trennstreifen: gemeinsamer Layout- und Druckplan

`public/js/separator-layout.js` ist wie der Etikettenkern unabhängig von DOM, Dateisystem und PDF-Bibliothek. CommonJS und Browserglobal `SeparatorLayout` stellen `normalizeOptions`, `createLayout` und `createPlan` bereit. Maße und Koordinaten sind PDF-Punkte. `createPlan(entries, options)` erhält Einträge mit `id`, `chapter`, `title`, optional `selectedIds`, und plant native Streifen 240 × 105 mm oder zwei Streifen auf A4 quer. Reihenfolge und Kapitelnummern bleiben erhalten; unbekannte oder leere explizite Auswahlen werden abgewiesen.

`getTrennstreifenEntries` leitet die auswählbaren Unterkapitel aus demselben Dokumentationsplan wie das Inhaltsverzeichnis ab. GUI und PDF verwenden dieselben Flächen und Seitenpositionen. Textumbruch und Bildzeichnung sind getrennte Adapter; die SVG-Vorschau ist ein Layoutschema. Die linke Lochungszone bleibt frei. Projekt-/Firmenangaben sind optional, eine allgemeine Exportfußzeile wird auf den Streifen nicht gedruckt.

Der geschützte GUI-POST prüft die Auswahl vor Speicherung und Ausgabewechsel. Druckoptionen werden mit den bestehenden Systemeinstellungen zusammengeführt, die Kapitelauswahl bleibt auftragsbezogen. Vorherige PDFs werden über die bestehende Ausgabehistorie erhalten. Kein Datenmodellwechsel und keine Änderung von Geräte-/Dokumentbezügen oder Dateifreigaben.


## Fixierte Untermenüs

Assistenten-, Export- und Einstellungsleisten bleiben mit `position: sticky` unter der Hauptnavigation sichtbar. `app.js` misst Kopf- und Untermenühöhe und beobachtet Größenänderungen; die CSS-Variablen `--site-header-height` und `--page-submenu-height` steuern Abstand und `scroll-padding-top`. Mehrzeilige Kopfzeilen und horizontales Menüscrollverhalten bleiben erhalten. Ohne ResizeObserver greift ein Fenstergrößenlistener. Reine Darstellungsänderung ohne Speichern oder Änderung der Tab-/Hash-Steuerung.


Das Assistenten-Untermenü wird mit `partials/assistantTabs.ejs` außerhalb der Arbeitsfläche serverseitig gerendert. Einstellungs- und Assistentenleiste teilen ihre Gestaltungsregeln. Arbeitslistenfragmente liefern die neue Navigation in einem inaktiven Template mit; der Browser ersetzt ausschließlich den Inhalt der bestehenden Leiste, damit ihre Größenbeobachtung erhalten bleibt. Das Template wird danach entfernt. Die Prüfung der Projektkennung erfolgt vor der Aktualisierung. Prüf-Frames enthalten kein zusätzliches Arbeitsmenü; delegierte Dialogaktionen und manuelle Einzelfreigaben bleiben bestehen. Keine Änderung des API-/MCP-Vertrags.


## Avery-Langformate für Ordneretiketten

`38x297-r` (L4758) nutzt fünf senkrechte 38-mm-Spalten ab x = 10 mm; `61x297-r` (L4759) drei 61-mm-Spalten ab x = 13,5 mm. Beide beginnen bei y = 0 und sind 297 mm hoch. Quellen: [L4758](https://www.avery-zweckform.com/vorlage-l4758), [L4759](https://www.avery-zweckform.com/vorlage-l4759) und die dortigen Hersteller-Vorlagen; Geometrie zusätzlich anhand der Kalibrierungsbögen [38 × 297](https://www.avery-zweckform.com/sites/default/files/avery_importer/document/Kalibrierungsbogen_38x297mm_rechteckig.pdf) und [61 × 297](https://www.avery-zweckform.com/sites/default/files/avery_importer/document/Kalibrierungsbogen_61x297mm_rechteckig.pdf) prüfen. Die leicht eingerückte Zeichnung des Kalibrierungsbogens begrenzt die Etikettenhöhe nicht auf 296 mm.

Der Layoutkern normalisiert physische Etiketten auf Länge und Rückenbreite. Beschriftungsrichtung und physische Drehung werden getrennt berechnet; die Vorschau projiziert den vollständigen Bogen zur aufrechten Leserichtung. Lange Querbeschriftungen erhalten proportionale Tabellenabschnitte mit innerem Druckrand; kurze Profile behalten ihre bisherigen Inhalts- und Papierpositionen. Die Formatwahl in Formular und POST wird aus denselben Profilen abgeleitet. `rowsPerPage` bleibt aus Kompatibilitätsgründen die Feldanzahl je Bogen, auch bei Spalten. Gespeichert wird wie bisher der Formatkey; keine Migration, keine Änderung von API-/MCP-Verträgen oder manuellen Freigaben.

Die Hersteller-Wordvorlagen [38 × 297](https://www.avery-zweckform.com/sites/default/files/avery_importer/template/files/Avery_Zweckform_38x297-R.docx) und [61 × 297](https://www.avery-zweckform.com/sites/default/files/avery_importer/template/files/Avery_Zweckform_61x297-R.docx) enthalten zusätzlich nichtdruckende VML-Ovale: Durchmesser 82,2 pt (rund 29 mm), oben bei 579,85 pt, Etikettenbeginn bei 0,15 pt. Verwendetes Griffloch: mittig in der Breite, Mittelpunkt 219 mm unter der Etikettenoberkante, Ø 29 mm. 3 mm Sicherheitsabstand begrenzen die nutzbare Beschriftungshöhe auf 201,5 mm. Layoutkern liefert physische und projizierte Inhaltsursprünge; PDF und Vorschau verwenden dieselbe verkürzte Inhaltsfläche. Der Lochkreis ist ausschließlich Vorschauhilfe, keine gedruckte Schnittlinie. Kurze Profile haben keine solche Lochzone.


## Projektprotokolle und Originalvorrang

`projectProtocolService` bestimmt aktive Protokollziele anhand von Dokumentart und bestehender Matrix. Ohne aktive Fachprotokolle ist der aktive Kapitelknoten 8 bzw. 9 das allgemeine Ziel. Abnahmebescheinigung und Abnahmeprotokoll bleiben unterschiedliche Dokumentarten. Originale am Hauptkapitel bilden selbst den Elternknoten für vorhandene Unterkapitel; mehrere Originale nutzen einen reinen Strukturknoten ohne generiertes Ersatzdeckblatt. Keine virtuelle Matrixmigration oder Änderung gespeicherter IDs. `projectProtocolPdfService` druckt vorbereitete Entwürfe ohne Ereignisdatum, Ergebnis oder Signaturen aus allgemeinen Projektmetadaten abzuleiten. Feste Abschnitte mit Seitenwechsel, Firmenlogo und Entwurfsfußzeile; bekannte Stammdaten bleiben nachvollziehbar vorausgefüllt.

`documentAttachmentService` bindet passende PDF-Kategorien explizit oder bei eindeutiger Zuordnung an `matrixDocumentId`. `buildDocumentationPlan` ersetzt damit den Zielknoten durch die Originale. Formular-/Deckblattgeneratoren ignorieren Anhangsknoten; Herkunftsdateien werden weder umgeschrieben noch durch generierte PDFs ersetzt. Mehrdeutige Zuordnungen bei Upload/Freigabe melden einen konkreten Auswahlbedarf. Ein Ziel einer anderen Protokollart oder ein Bild wird abgewiesen. API-Proposal und manuelle GUI-Übernahme prüfen den aktiven Projektbezug; innerhalb der Übernahmetransaktion erneut validieren. Offene Vorschläge gelangen nicht in den Anhangsbestand und verdrängen keine Vorlage.

<a id="lokale-projektspeicherung"></a>
## Lokale Projektspeicherung

Die Installation verwaltet Projektmetadaten und versionierte Projektdokumente in SQLite; Dateien und Originale liegen im lokalen Speicher. data/ und config/ sind Laufzeitbereiche und werden nicht versioniert. Fehlende Grundeinstellungen entstehen aus den Konstanten im Quellcode, vorhandene Dateien werden nicht überschrieben. Die neutrale vollständige Kapitelvorlage liegt in `services/documentMatrixDefaults.js`; eine Neuinstallation benötigt dafür keine vorhandenen Projektdateien. Bei einer Aktualisierung dieselben fünf dauerhaften Laufzeitbereiche weiterverwenden. Vor einer ausdrücklich notwendigen Speicherumstellung müssen vollständige Sicherung, getrennte Wiederherstellung und Inhaltsvergleich erfolgreich sein. [Updateverfahren](UPDATE.md).
