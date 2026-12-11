# Versionierung

## 0.8.33 – Gemeinsame Betriebskarteien BK01 und BK02

BK01 (Bestandsliste mit Prüf-/Wartungsaufgaben) und BK02 (tabellarische Anlagenbeschreibung) erhalten unter Projekte eine gemeinsame Eingabe mit stabilen Anlagenkennungen, gemeinsamen Kopfdaten und gespeicherter PDF-Vorschau. Mehrere Aufgaben je Anlage und mehrere BK02-Karten werden unterstützt. Fristen, Verwaltungsrollen, Baujahr und Inbetriebnahme werden nicht aus Beispielwerten abgeleitet. Die ausführliche Anlagenbeschreibung bleibt eigenständig; Verweise folgen dem tatsächlichen Exportplan.

Fertige PDFs werden ausschließlich als offene Vorschläge unter „Dateien prüfen“ bereitgestellt. Identische gespeicherte Fassungen werden nicht erneut vorgeschlagen. Vorhandene Originale bleiben bis zur neuen manuellen Einzelprüfung aktiv; neue Übernahmen erhalten frühere Dateien und Entscheidungen in der Historie. Kein automatischer Umbau bestehender Projektmatrizen. Die neuen Standardtitel gelten für neu angelegte Projekte.

App 0.8.33, HTTP-API 3.41.0 und MCP 3.42.0: zusätzliche Dokumentkategorie `Betriebskarteien` und expliziter `matrixDocumentId`-Bezug auf BK01/BK02. Keine neuen öffentlichen API-Endpunkte oder MCP-Werkzeuge; keine Freigabe über API/MCP. Datenbankschema unverändert. Lokale Aktivierung und Online-Veröffentlichung bleiben getrennt.


## 0.8.32 – Technische Produktdatensätze und grafische Herstellerzeichen

Produktprüfung V34 und Datenblattart V5 lesen eigene Modellköpfe mit anschließender technischer Produkttabelle sowie geometrisch beschriftete Artikel-/Typzeilen unabhängig von der PDF-Textreihenfolge. Ausgeschriebene Typzusätze bleiben nur bei einzeln belegter Polzahl, Nennstrom und Baugröße gebunden. Bei vollständig beschrifteten Typ-/Bestellnummer-/GTIN-Blöcken wird die eng begrenzte Strom-/Fehlerstromnotation mit Dezimalkomma oder -punkt und abschließendem Suffixtrenner berücksichtigt. Alle Typbuchstaben und Ziffern bleiben erforderlich. Gerätewerte werden dabei nicht verändert; fremde Zeilen, fehlende Zusätze und widersprüchliche Kennungen bleiben gesperrt.

Eine Produktadresse mit Seitenzähler und ausdrücklich dargestellte Dokumentverweise gelten bei einem unabhängig belegten eigenen technischen Produktdatensatz nicht als Katalogüberschrift. Echte Katalogtitel und Händlerausdrucke bleiben ausgeschlossen. Die begrenzte lokale Bilderkennung isoliert bei Bedarf eine farbige Wortmarke im Kopfbereich; Erkennungssicherheit, genaue Herstellernamen, Prozess-/Bildgrenzen und reine Herausgeberfunktion bleiben erhalten. Sie liefert keine Artikel- oder Variantenbelege.

Herstelleroriginale werden je Vorschlagsvorgang nur einmal heruntergeladen. Ein ausschließlich serverinterner, an Originalhash, Eingabe, Benutzer, Auftrag und Projektrevision gebundener Nachweis übergibt genau diese geprüften Bytes an den Vorschlag. Er ist weder ein Eingabefeld noch ein Freigabeweg; normale Uploads werden weiter unabhängig geprüft. Dynamisch erzeugte Originale scheitern dadurch nicht an einem unbeabsichtigten zweiten Download.

Bestehende Konten, Originaldateien, Projekte und Freigaben bleiben unverändert. Nur betroffene ältere Quellenbefunde werden einmal wieder prüfbar; Transportfehler, echte Größenüberschreitungen und Variantenkonflikte bleiben offen. Neue PDFs sind weiterhin einzeln manuell zu prüfen; zusätzliche Herkunftsprüfung bei externen Kopien bleibt erforderlich. App 0.8.32; HTTP-API 3.40.0 / MCP 3.41.0, Parameter, Rechte und Antwortgrenzen unverändert. Lokale Aktivierung und Online-Veröffentlichung bleiben getrennte Schritte.


## 0.8.31 – Eigene PDF-Produktköpfe und grafische Herausgeber

Produktprüfung V33 erkennt begrenzte eigene Erstseitenköpfe, getrennt beschriftete Artikelnummern und Bestelltabellen mit ausgerichteten Einheitenzeilen. Produktinformationen mit einer mitgelieferten Anleitung werden von echten Anleitungsdokumenten unterschieden. Eigene Typ-/Bestellnummer-/GTIN-Blöcke und technische Eigenschaften belegen einzelne Produktdatensätze; Katalogkennzeichnungen haben weiterhin Vorrang.

Bei fehlendem lesbaren Herausgeber kann eine begrenzte lokale Bilderkennung den Kopf- und Fußbereich der ersten PDF-Seite prüfen. Sie liefert ausschließlich einen Herausgeberbeleg, niemals Artikelnummern, Varianten oder eine Herstellerverlinkung. Zwei parallele Prozesse, feste Bild-/Zeit-/Speichergrenzen und temporäre Dateien begrenzen diesen Zusatzweg. Ohne eindeutiges Ergebnis bleibt die Quelle offen. Docker enthält dafür Poppler, Standardschriften und Tesseract mit einem Sprachmodell. Tatsächlich angefragte und finale HTTPS-Downloadadressen innerhalb derselben registrierten Herstellerwurzeln können alternativ den Herausgeber belegen; Händlerhosts und fremde Weiterleitungsziele nicht. Eine Verlinkung auf der Produktseite wird dadurch nicht behauptet.

Dynamische DEHN-Einzelköpfe binden den vollständig veröffentlichten Typ an dieselbe Artikelnummer und den tatsächlichen Originalpfad. Fehlende FM-Zusätze, fremde Nummern und widersprüchliche Varianten werden nicht ergänzt. Bestehende Geräte, Originale, Konten und Freigaben unverändert, keine Datenmigration. Neue PDFs bleiben einzeln manuell freizugeben; externe Herstellerkopien benötigen weiterhin die zusätzliche Herkunftsprüfung. App0.8.31, DatenblattartV4; API3.40.0/MCP3.41.0 und Werkzeugumfang unverändert. Veröffentlichung und Online-Aktivierung bleiben eigene Schritte.


## 0.8.30 – Herstellerdatenblätter aus zusätzlichen Quellen

Größere Aufträge unterstützen bis zu 1.000 Dateivorschläge statt bisher 100 über sämtliche Entscheidungsstände. Speicher-, Antwortgrößen- und Einzelprüfungsgrenzen bleiben erhalten; Wiederholungen erzeugen weiterhin keine Dubletten.

API und MCP unterscheiden jetzt ausdrücklich den normalen Herstellerlink von `sourceKind=manufacturer_copy`: einer Herstellerfassung aus einer zusätzlichen Downloadquelle, etwa Reichelt. Edoku prüft den lesbaren Herausgeber, eigene Artikel-/Variantenbelege und vorhandene Bestellnummern/Produkt-GTIN im tatsächlichen PDF. Es behauptet dabei keine Veröffentlichung auf der Herstellerseite. Einzelproduktköpfe müssen Typ, Bestellnummer und gültige GTIN selbst zusammen belegen; fremde Zeilen oder bloße Dateinamen reichen nicht.

Die fertige PDF erscheint unter „Dateien prüfen“ mit sichtbarer externer Herkunft und zusätzlicher Quellenbestätigung. Die Freigabe prüft genau den gesichteten gespeicherten Dateiinhalt erneut. Kataloge, Händler-Webausdrucke, unklare Herausgeber und widersprüchliche Varianten bleiben gesperrt. Der normale Hersteller-/Browser-/Bibliotheksweg wird nicht automatisch gelockert. Einzelne Sperren beenden keine unabhängigen Rechercheaufgaben.

Keine Datenmigration und keine Änderung bestehender Geräte, Originale, Konten oder Freigaben. App 0.8.30, HTTP-API 3.40.0, MCP 3.41.0, Produktprüfung V30, Datenblattart V3; Herstellerlinks V11, Materialregel V5, Aufgabenvertrag 2.14 und Schnittstellenumfang bleiben erhalten. Lokale Aktivierung und Online-Veröffentlichung werden getrennt geprüft.


## 0.8.29 – Bibliotheksdatenblätter und eindeutige Artikelköpfe

Die Produktprüfung V29 erkennt eigene Bibliothekskarten mit „Technical Data“ und ältere seitengebundene Dokument-/Modellköpfe. Eine veröffentlichte Modellliste muss vollständig mit dem Original übereinstimmen; eigene Artikelzeilen bleiben zusätzlich erforderlich. Der vollständige Leser erhält breite Diagrammzeilen innerhalb der unveränderten Gesamtgrenzen von 64 Seiten, 90.000 Textzeichen und 1.200 Tabellenzellen; gekürzte Auswertungen bleiben gesperrt.

OBO-Typ-/Artikel-/GTIN-Köpfe bleiben auch mit Layout-Hüllen und leeren Kopierknöpfen gebunden. Eine reine Maßtrenner-Schreibweise benötigt zusätzlich identische gespeicherte Bestellnummer und Produkt-GTIN sowie den eigenen veröffentlichten PDF-Pfad. DEHN-Bestandsbezeichnungen mit angehängter Bestellnummer werden nur bei exakt getrennt belegtem Typ und identischer Nummer in Herstellerseite und Original erkannt. Fehlende Zusätze werden nicht ergänzt; insbesondere bleibt eine unbestätigte FM-Ausführung offen.

Keine Gerätewerte, Originale, Konten oder Freigaben werden migriert oder überschrieben. Jede neue Datei bleibt ein Vorschlag zur manuellen GUI-Einzelprüfung. Herstellerlinks V11, HTTP-API 3.39.0, MCP 3.40.0, Aufgabenvertrag 2.14 und Datenbankschema unverändert. Veröffentlichung und Online-Aktivierung bleiben eigene Schritte.


| Bereich | Version | Quelle |
| --- | --- | --- |
| Anwendung | `0.8.33` | `package.json`; beide Wurzeleinträge in `package-lock.json` |
| HTTP-API | `3.41.0` | `services/interfaceVersions.js`, verwendet von OpenAPI |
| MCP-Server | `3.42.0` | `services/interfaceVersions.js`, verwendet vom MCP-Server |
| Schnittstellenumfang | 72 REST-Operationen / 61 Werkzeuge + `/mcp` | erzeugtes `docs/api/manifest.json` |
| Aufgabenvertrag | `2.14` | `services/documentationWorkflowService.js` |
| Ausführung | `autonomous_workflow_v3` | `services/autonomousWorkflowService.js` |
| Datenblatt-Fehlerfolge | `datasheet_recovery_v1` | `services/datasheetRecoveryService.js` |
| Kandidatenauswahl | `article_candidate_decisions_v1` | `services/articleCandidateService.js` |
| Belegabgleich | `article_evidence_review_v1` | `services/articleRecoveryService.js` |
| Herstellerlinks | `manufacturer_link_discovery_v11` | `services/manufacturerLinkService.js` |
| Fortschritt | `documentation_inputs_v3` | `services/documentationProgressService.js` |
| Browserbeleg | `browser_capture_v1` / Herkunft: Clientbeobachtung | `services/browserSourceService.js` |
| Produktprüfung | `manufacturer_pdf_article_variant_v34` | `services/productDocumentVerificationService.js` |
| Brandschutzpflichten | `firestop_documents_v2` | `services/firestopDocumentationService.js` |
| Materialauswahl | `documentation_material_exclusions_v5` | `services/documentationMaterialPolicy.js` |
| Geräte-PDF | `6` | `services/geraetelistenService.js`; Kapitelbezug-Prüfwert im erzeugten PDF |
| Materialzuordnung | `material_dependencies_v2` | `services/materialImportService.js` |




## 0.8.28 – Gemeinsamer Prüfplatz und kurze Recherchegrundregeln

„Dateien prüfen“ bündelt fertige Dateivorschläge und vorhandene offene Quellen-/Artikelentscheidungen. Die bestehenden Prüf- und Auswahldialoge bleiben erhalten; eine Quellen- oder Artikelwahl gibt keine Datei frei. Suche und Statusfilter beziehen prüfbare Auswahlen ein. Andere Assistentenansichten führen zu diesem gemeinsamen Prüfplatz. Technische Probleme bleiben vom tatsächlichen Entscheidungsbedarf getrennt.

Die MCP-Rechercheführung ist allgemeiner und kürzer: alle relevanten Artikel systematisch bearbeiten, geeignete zusätzliche Quellen wie Reichelt einbeziehen und vorhandene passende Originale wiederverwenden. Der bestehende zusätzliche Suchlink berücksichtigt Reichelt, dessen Dokumentserver und ausschreiben.de. Die Quellenhinweise bleiben Suchhilfen, keine automatische Herstellerbestätigung. Keine neuen Einreichfelder oder Freigabewege, keine pauschale Quellenfreischaltung. Die offiziell belegten BR-Network-Herstellerwurzeln sind zusätzlich im gemeinsamen Quellenregister hinterlegt; vorhandene eigene Administratorprofile behalten Vorrang.

Bestehende Projekte, Originale, Gerätewerte, Benutzerantworten, Dateien und Freigaben bleiben erhalten. Neue Dateien werden weiterhin ausschließlich einzeln in der GUI freigegeben. HTTP-API 3.39.0, MCP 3.40.0, Produktprüfung V28, Herstellerlinks V10, Materialregel V5 und Datenbankschema bleiben unverändert.


## 0.8.27 – Eindeutige Originaldatenblätter und Materialklassen

Die Produktprüfung V28 verbindet siebenstellige veröffentlichte Gira-Kennungen mit ihrer eigenen aktiven Artikelzeile und dem exakten Originalendpunkt. Ein unmittelbar zusammengehöriger Typ-/Artikel-/GTIN-Kopf auf OBO-Produktseiten wird gegenüber allgemeinen Typwörtern im Produkttitel ausgewertet. Gespeicherte Kennungen und Varianten bleiben unverändert; widersprüchliche oder benachbarte Produktangaben bestätigen keinen Treffer.

Browseroriginale können einen gesondert geprüften, exakt registrierten externen Dokumenthost verwenden. Dieser wird weder zur Hersteller-Seitenwurzel noch zur Freigabe einer ganzen CDN-Plattform. Hash, tatsächlicher Originalanker, öffentliche Adressen, sämtliche Weiterleitungen, Artikel und Variante bleiben verbindlich. Browserquellen müssen weiterhin zusätzlich je Datei manuell geprüft werden. Der bestätigte DEHN-Dokumenthost ist eng registriert; Administratorprofile haben Vorrang und können diese Bindung entfernen.

Materialregel V5 berücksichtigt ausdrücklich gespeicherte passive Systemklassen, wenn aussagekräftige primäre Materialangaben fehlen. Aktive Technik und widersprüchliche Gruppen bleiben geschützt. Bestehende Ausschlüsse, Geräte, Originale, Konten, Historie und Dateifreigaben bleiben erhalten. Keine Datenmigration. Betroffene alte Prüfbefunde können gezielt einmal neu geprüft werden; Netz-, Varianten- und Identitätskonflikte werden nicht pauschal geöffnet. Neue Dateien bleiben ausschließlich manuell einzeln freizugeben. HTTP-API 3.39.0, MCP 3.40.0 und Aufgabenvertrag 2.14 bleiben unverändert.


## 0.8.26 – Klemmen und passives Zubehör zuverlässig ausnehmen

Die vorhandene Auswahl „Verteiler- und Reihenklemmen“ umfasst jetzt auch eindeutig bezeichnete passive Endhalter, Steck-/Querbrücken und klemmenbezogene End-/Trennplatten. Eine allgemeine primäre Bezeichnung „Klemme“ oder „Klemmen“ wird ebenfalls erkannt. Bei fehlender Beschreibung wird auch ein ausdrücklich hinterlegtes Reihenklemmensystem berücksichtigt; bekannte andere Materialklassen und aktive Geräte haben Vorrang. Das gilt herstellerunabhängig; Markenname, interne Bemerkungen und bloße Zubehörhinweise eines vollständigen Geräts reichen nicht aus. Aktive Geräte, unklare Endhalter/Platten und Brandschutz bleiben geschützt.

Die Materialregel V4 wirkt gemeinsam auf Übernahme, Datenblattrecherche, Vorschlagsgrenzen, Umfang und neu erzeugte Gerätelisten. Gespeicherte Auswahlen bleiben unverändert in Regelversion 1/2/3 lesbar; es gibt keine Datenmigration. Vorhandene Positionen, Originale, Dateifreigaben und Verlauf bleiben gespeichert. Ausschalten der Klemmenauswahl nimmt die erhaltenen Artikel wieder auf. Neue Dateien bleiben ausschließlich manuell einzeln freizugeben. API 3.39.0, MCP 3.40.0, Aufgabenvertrag 2.14 und Produktprüfung V27 unverändert.

## 0.8.25 – Eigene Artikelkennungen und Dokumentart

Gespeicherte Bestellnummern und ausdrücklich bekannte Produkt-GTINs werden an die eigene sichtbare Herstellerzeile gebunden. Originaltyp und Varianten bleiben erhalten; Farbe/UV-Merkmale, SKU-Trenner, Nachbarzeilen, widersprüchliche Kennungen und unvollständige Tabellen bleiben geschützt. Giras sechsstellige Artikelnotation wird nur mit eigener aktiver Zeile, gültiger GTIN und exakt gleichem veröffentlichten Produkt-/PDF-Endpunkt erkannt. Phoenix/Phoenix Contact verwenden dieselbe bekannte Publisherwurzel; explizite Administratorprofile und Sperren bleiben führend.

Eigene Datenblattlabels gehen bei mehrfachen Downloadankern nicht mehr durch allgemeine PDF-Schaltflächen verloren. Reine Webadressen im PDF-Kopf werden nicht als Katalogtitel ausgelegt. Echte Katalogkennzeichnungen schlagen weiterhin jede Datenblattbeschriftung. Originale, Gerätewerte, Freigaben und manuelle Einzelprüfung bleiben erhalten. Produktregel V27, Datenblattart V2, Herstellerlinks V9; API 3.39.0, MCP 3.40.0 und Aufgabenvertrag 2.14 unverändert.

## 0.8.24 – Bytebegrenzte Datenblattseiten und kompakte Fragenpläne

Die Datenblattübersicht begrenzt Seiten nach der tatsächlich UTF-8-kodierten und zusätzlich JSON-escaped Antwortgröße. `returned`, `hasMore` und `nextOffset` beschreiben die wirklich ausgegebene Seite; `limit` ist eine Obergrenze. Einträge werden bei der Fortsetzung nicht übersprungen. Die bisherigen MCP-Grenzen von 8 KiB kompakt und 32 KiB für ausdrücklich volle Ansichten bleiben erhalten.

Sehr große Einzelartikel erhalten eine ausdrücklich gekennzeichnete Vorschau (`details.required`) mit echten Beziehungszählern und gezielten Detaillesern. Die vorhandene Datenblattabdeckung bietet mit `articleId` die Abschnitte `identity`, `references`, `documents`, `search`, `candidates` und `identifiers`. Inhalte bleiben vollständig abrufbar; übergroße Einzelwerte werden als nummerierte JSON-Fragmente verlustfrei in kleinen Seiten übertragen. Vor einer Artikelaktion erst die benötigten Details vollständig lesen. Ein leeres Vorschau-Array bei `details.required` bedeutet keine fehlende Zuordnung.

Kompakte Arbeitspläne werden ebenfalls einschließlich JSON-Escaping begrenzt. Bei großen Aufgaben/Rückfragen werden genaue Detailverweise statt mehrfach eingebetteter Inhalte ausgegeben. Ausführungszustand, Zuständigkeit, Fragenzahl, Versionen, Checkpoint und manuelle Einzelprüfung bleiben erhalten. Keine Änderung gespeicherter Projektinformationen, Fragen, Originale, Freigaben oder Hersteller-Prüfregeln. App 0.8.24, API 3.39.0, MCP 3.40.0, Aufgabenvertrag 2.14; 72 REST-Operationen und 61 Werkzeuge unverändert.

## 0.8.23 – Gerätepositionen sicher löschen und wiederherstellen

Beide Gerätelistenansichten bieten je Position einen Papierkorb-Einstieg. Vor dem Löschen zeigt edoku die konkrete Position, betroffene Dokumentzuordnungen und geschützte Verknüpfungen. Erst die ausdrückliche Bestätigung samt Grund verschiebt genau diese Position in den Projektpapierkorb. Andere Positionsnummern, Originaldateien und bestehende Dateifreigaben bleiben erhalten. Offene Anforderungen, Vorschläge und Rückfragen werden nicht automatisch entfernt oder umgangen.

Der Projektpapierkorb zeigt den Verlauf und erlaubt die bestätigte Wiederherstellung von Gerätepositionen. Geänderte Artikel, kollidierende Positionen, fremde Projekte, laufende Exporte, Projektresets und veraltete Formulare bleiben geschützt. Die GUI verwendet den vorhandenen Löschdienst mit atomarem Papierkorb-/Verlaufsabschluss und Wiederholungsschutz. Keine automatische Löschung, keine Datenmigration und keine neue Dateifreigabe. App-Version 0.8.23; HTTP-API 3.38.0, MCP 3.39.0 und Fachregeln unverändert.

## 0.8.22 – Ausschließlich echte Herstellerdatenblätter

Kataloge und Katalogseiten sind als Datenblattersatz nicht zulässig. Eine passende Artikel-/Bestellnummerzeile reicht nicht aus. Produktregel V26 prüft zusätzlich die Dokumentart anhand des eigenen veröffentlichten Downloadlabels, einer ausdrücklich belegten Bibliotheks-Datenblattkarte und der Original-PDF-Köpfe/-Metadaten. Erkannte Kataloge werden auch bei umbenannter Beschriftung abgewiesen; unklare Dokumentart bleibt offen. Ein Hinweis „Catalog No.“/„Katalognummer“ ist weiterhin eine Artikelkennung und macht ein echtes Datenblatt nicht zum Katalog.

Die Linksuche nimmt Kataloge und Anleitungen aus Datenblattkandidaten heraus; neutrale Original-Links benötigen anschließend die Dokumentartprüfung. Der alte optionale Eingabeparameter `catalogueId` bleibt für verständliche Ablehnung älterer Clients lesbar, aktiviert aber keinen Katalogprüfweg mehr. `mode=check` meldet einen unbestätigten Befund; Vorschlag, neue Freigabe und neue Zuordnung werden gesperrt. Echte längere Bibliotheks-Datenblätter bleiben innerhalb der bisherigen Quellen-, Artikel-, Varianten- und Größenregeln möglich. Kataloge werden nicht in Datenblätter umetikettiert.

Bestehende Dateien, Gerätewerte, Originale, Freigabeentscheidungen und Historie bleiben gespeichert. Erkannte historische Kataloge zählen nicht als Datenblattabdeckung/Wiederverwendung und werden nicht als Datenblatt in den Exportplan aufgenommen. Die Prüfansicht kennzeichnet sie und sperrt die Sichtungscheckbox; Zurückziehen bleibt möglich. Keine automatische Löschung oder Freigabe. App 0.8.22, API 3.38.0, MCP 3.39.0, Herstellerlinks V8; Materialregel V3, Geräte-PDF-Profil 6 und Aufgabenvertrag 2.13 unverändert.

## 0.8.21 – Tatsächliche Datenblattkapitel in Gerätelisten

Die Spalte „Datenblatt · Kapitel“ verweist je Geräteposition auf das wirkliche Kapitel des zugeordneten Datenblatts aus demselben nummerierten Exportplan wie das Inhaltsverzeichnis. Gemeinsame Originale erhalten denselben Verweis. Nur lesbare, im Export enthaltene PDFs der Kategorie Datenblätter mit gültiger Gerätezuordnung werden referenziert; offene Vorschläge, ausgeschlossene, interne, fehlende oder unpassende Unterlagen erhalten „–“. Keine geratenen Kapitelnummern und keine internen Recherchetexte im Kunden-PDF.

Geräte-PDF-Profil 6 speichert einen Prüfwert der tatsächlichen Datenblattbezüge. Ändert sich die Kapitelnummer, Zuordnung oder Verfügbarkeit, erkennt die Exportprüfung die bisherige Geräteliste als veraltet. Vorhandene Originale, Gerätewerte, Dateifreigaben und Historie bleiben unverändert. Gerätelisten vor dem aktuellen Export neu erzeugen. API 3.37.0, MCP 3.38.0, Produktregel V25 und Materialregel V3 bleiben unverändert.

## Dosen getrennt auswählen ab API 3.37.0 / MCP 3.38.0

Materialregel `documentation_material_exclusions_v3` ergänzt `deviceBoxes` (Schalter-/Gerätedosen) und `junctionBoxes` (Abzweig-/Verbindungsdosen). Beide Werte sind optional; `true` nimmt die Gruppe aus neuer Materialübernahme, Recherche und erzeugten Gerätelisten aus. Beide sind für neue und bestehende Projekte zunächst `false`; vorhandene Projekte werden beim Lesen nicht verändert. Aktive Geräte, Unterverteiler, Brandschutz und Funktionserhalt bleiben geschützt; eine Marke oder unbekannte Zahlenkennung allein führt nicht zum Ausschluss.

Die GUI bietet zwei unabhängige Checkboxen mit Herstellerbeispielen. Erst eine tatsächliche Auswahländerung speichert Regelversion 3 samt Vorher-/Nachher-Historie. Alte Regelversionen 1/2 bleiben gültig. Ältere API-/MCP-Clients sowie bereits offene Formulare der Version 2 behalten die neuen Werte bei, wenn sie diese nicht übergeben. Neue Formulare verwenden Version 3. Bestehende Gerätepositionen, Originaldateien und Freigaben werden nicht gelöscht oder automatisch umentschieden; Ausschalten einer Option nimmt die erhaltenen Positionen wieder in Recherche und neu erzeugte Listen auf.

## Herstellerübergreifende Quellenbindung 0.8.19

Produktregel V25 ergänzt sichtbare Artikelnummern unmittelbar vor dem eigenen Produktkopf. Nummer, Produktadresse und tatsächlich veröffentlichter PDF-Pfad müssen exakt zusammenpassen. Versteckte Felder, Metadaten und Zubehörköpfe zählen nicht. Eigene unmittelbar beschriftete Modell-/SKU-/GTIN-Köpfe können einen grafischen Herstellerbeleg weiterhin nur zusammen mit derselben Artikel-/GTIN-Angabe im Original bestätigen. Andere Varianten und Nachbarwerte bleiben gesperrt.

Die belegte Rittal-Punktformatierung gilt für DK-, SK- und VX-Kennungen mit unverändertem Familienpräfix und allen sieben Ziffern. Große Tabellen mit ausschließlich anderen vollständigen Kennungen blockieren eine anderweitig exakt gebundene Produktseite nicht. Enthält eine große Tabelle eine eigene vollständige Kennungszelle, bleibt die bestehende Auswertungsgrenze wirksam.

Bestehende Daten, Quellen und Freigaben bleiben erhalten. Nur passend betroffene ältere Befunde werden einmal wieder prüfbar; Netz-, Varianten- und Identitätskonflikte werden nicht geöffnet. Jede neue Datei bleibt bis zur manuellen Einzelprüfung offen. API 3.36.0 / MCP 3.37.0 unverändert gegenüber 0.8.18.

## Bibliotheks-Datenblätter und vollständige längere PDFs 0.8.18

API 3.36.0 / MCP 3.37.0 ergänzen `libraryDocumentId`. Produktregel V24 bindet eigene veröffentlichte Datenblattkarte, Titelmodell, Dokument-ID, gegebenenfalls Teil und tatsächlichen Originalanker an die gleichen PDF-Dokumentköpfe. Für Bibliotheksblätter sowie länger als zwölf Seiten umfassende Datenblätter mit bereits exakt bestätigter Produktseite gibt es den vollständigen begrenzten Leser: höchstens64 Seiten /90.000 Textzeichen,12.000 Zeichen jeSeite und1.200 Tabellenzellen /90.000 Zellzeichen. Unvollständige Auswertung sperrt. Die bisherigen Kataloggrenzen bleiben erhalten. Keine Datenmigration, keine Freigabeänderung. Aufgabenvertrag2.13 unverändert.

## Katalog-Prüfweg 0.8.17

API 3.35.0 / MCP 3.36.0 ergänzen `metadata.catalogueId`. Produktregel V23 prüft veröffentlichte Katalog-ID, Originalanker und geometrisch eigene Typ-/Bestellnummerzeile. Ein begrenzter vollständiger Textindex findet relevante Seiten außerhalb der normalen ersten zwölf Seiten. Bericht und GUI unterscheiden Fundseiten vom gesamten Original. Quellen- und Variantenprüfung sowie manuelle Einzelbestätigung bleiben erhalten. Keine Datenmigration. Aufgabenvertrag 2.13 bleibt unverändert.

## Artikelkennungen 0.8.16

Optionale Kennungen in Materialimport/Gerät/GUI und API/MCP sowie Suchplan `article_identifier_search_v1`. API 3.34.0 / MCP 3.35.0 und Aufgabenvertrag 2.13 beschreiben die zusätzlichen Felder/Suchhinweise. Geräte-PDF-Profil 5 unterscheidet strukturierte Produkt-GTIN von Verpackung/unklar. Bestehende Hersteller-PDF-Regeln V22 und Linkermittlung V7 bleiben bindend. Neue Produkt-GTIN wird zusätzlich auf Widerspruch zum eigenen Herstellerbeleg geprüft; sie umgeht keine bestehende Regel. Keine Schema-/Datenmigration.

## Kompakte Exporte 0.8.15

Einseitige Konformität mit vollständiger Vorabmessung und Ablehnung überlanger Inhalte, engere normale PDF-Abstände und wiederhergestellte Standard-Kapiteltitel. Geräte-PDF-Profil **4** begrenzt Kundenspalten auf Hersteller/Typ und vorhandene Kennungen; ältere erzeugte Geräte-PDFs müssen vor dem aktuellen Export neu erzeugt werden. Speicherung, eigene Titel und bestehende Dateientscheidungen bleiben erhalten. API/MCP und Schema unverändert.

## Einheitliche PDF-Gestaltung 0.8.14

Gemeinsame Druckrollen, Kopf-/Fußzeilen und Umbrüche für neu erzeugte Textdokumente, Formulare und technische Tabellen. Standardtexte sind gestrafft; fehlende Ausführungs-/Prüfangaben bleiben offen. Bestehende eigene Formulareinstellungen, Herstelleroriginale, Quellen und Dateientscheidungen bleiben erhalten. BK01/BK02 werden mit den angekündigten Vorlagen getrennt geklärt. App-Version erhöht; HTTP-API 3.33.0, MCP 3.34.0, Fachregeln und Datenbankschema unverändert. Bestehende Dateien werden durch das Update nicht neu erzeugt oder umgestaltet.

## Produktseiten und Exportantworten 0.8.13

Produktprüfung V22 und Herstellerlinks V7 ergänzen eindeutige Tabellen-/Auswahlbindungen und vollständige Herstellerartikel mit internen Bindestrichen. API 3.33.0 / MCP 3.34.0 liefern kompakte Exportmetadaten und bytebewusste Seiten einschließlich alter Wiederholungsantworten. Vollständige gespeicherte Ergebnisse, GUI-Daten, Dateientscheidungen und Datenbankschema bleiben erhalten. Neue Dateien bleiben ausschließlich manuell einzeln freizugeben.

## Quellen und Fortsetzung 0.8.12

Produktprüfung V21 sichert vollständige Modellkennungen und trennt frühere Prüfcaches. Herstellerlinks V6 erkennen veröffentlichte ABB-Library-Endpunkte und eindeutig dynamische Ladeansichten. Kontrollierte Herstellerschreibweisen und Wiederverwendung vorhandener Identitätsfragen verbessern die Fortsetzung. API 3.32.0 / MCP 3.33.0 ermöglichen tatsächliche Browserbelege mit sicher nachgeladenen Originalbytes über bestehende Felder; Hashbindung und zusätzliche manuelle Quellenprüfung bleiben Pflicht. Remote-MCP nutzt seine bestehenden authentifizierten Arbeits-/Bodygrenzen statt der zusätzlichen GUI-IP-Schreibgrenze. Dateientscheidungen und Datenbankschema bleiben erhalten.

## Reset-Einstieg 0.8.11

Nur Position und Sichtbarkeit des Admin-Einstiegs ändern sich. Resetlogik, Passwort-/Löschbestätigung, API/MCP und Schema bleiben erhalten.

## Logout und Fehlerseiten 0.8.10

Sichere Erholung veralteter Logout-Formulare und neue HTML-Fehlerdarstellung erhöhen nur die Anwendungsversion. Ursprungs-/CSRF-Schutz, API-/MCP-Verträge, Fortschrittsregeln und Datenbankschema bleiben unverändert. Kein automatisches Abmelden oder Wiederholen fehlgeschlagener Schreibaktionen.

## Projektübersicht 0.8.9

Neues Dashboard-Layout und lesende Kennzahlen erhöhen nur die Anwendungsversion. Die Übersicht übernimmt den bestehenden Prüfstand unverändert; HTTP-API 3.31.0, MCP 3.32.0, Fortschritts-/Produktregeln und Datenbankschema bleiben erhalten.

## Gerätelisten 0.8.8

Kompakte Navigation, lesbare Übersicht und gezielte Bearbeitung erhöhen nur die Anwendungsversion. HTTP-API 3.31.0, MCP 3.32.0, Produktprüfregeln, Dateientscheidungen und Datenbankschema bleiben unverändert.

## Quellen- und Prüfsperren 0.8.7

Produktprüfung V20 und Herstellerlinks V5 korrigieren Produktköpfe ohne H1, exakt ausgewählte GTIN-Downloads und veröffentlichte PDF-Dateinamen. Familienseiten erlauben nur die Suche nach einer exakten eigenen Typenzeile im Original. Browserbelege dürfen dieselbe registrierte Herstellerwurzel einschließlich CDN verwenden; Herkunft bleibt zusätzlich manuell je Datei zu prüfen. Vorschlag und isolierte Prüfung verwenden denselben PDF-Annahmeleser. Keine Entschlüsselung, keine automatische Artikelentscheidung und keine Dateifreigabe. API 3.31.0, MCP 3.32.0 und Datenbankschema unverändert.

## Anmeldungsübersicht 0.8.6

Die Benutzeroberfläche und eigene Sitzungsverwaltung erhöhen die Anwendungsversion. Eine zusätzliche Metadatentabelle wird erst bei einer neuen Anmeldung angelegt; bestehende Sessions und Tabellen bleiben unverändert gültig. Beim gewöhnlichen Start erfolgt keine Datenmigration. HTTP-API 3.31.0, MCP 3.32.0 und manuelle Einzeldateifreigaben bleiben unverändert.

## Anmeldung 0.8.5

Die vereinfachte Anmelde-/Registrierungsoberfläche erhöht nur die Anwendungsversion. Anmeldung, Konten, Berechtigungen, serverseitige Sicherheitsregeln, API/MCP und Datenbankschema unverändert.

## Dateiprüfung 0.8.4

Neues GUI-Layout und anpassbare PDF-Vorschau erhöhen nur die Anwendungsversion. Quellen-/Artikelprüfung, manuelle Einzelentscheidung, HTTP-API 3.31.0, MCP 3.32.0 und Datenbankschema unverändert. Keine Änderung vorhandener Originale oder PDFs.

## Firmenanschrift 0.8.3

Strukturierte Adresseingabe mit Vorschau und revisionsgeschütztem gemeinsamem GUI-Speicherweg erhöht nur die Anwendungsversion. Die formatierte Anschrift wird im vorhandenen Firmenobjekt weitergeführt; strukturierte Felder sind additive Metadaten ohne Schemamigration. Öffentliche API/MCP und Dateifreigaben unverändert.

## Projektarchiv 0.8.2

GUI-Aktionen und Zielrevisionsschutz erhöhen die Anwendungsversion. Öffentliche API/MCP, Dateiprüfregeln und Datenbankschema unverändert. Kein ungefragtes Archivieren vorhandener Projekte bei der Aktivierung.

## Listen und Abschluss 0.8.0

Neue GUI-Wege für seitenweises Bearbeiten, Dateivergleich und Sicherungsstatus erhöhen die Anwendungsversion. Öffentliche API/MCP-Verträge, Fortschritts- und Produktprüfregeln sowie das Datenbankschema bleiben unverändert.

## Performancepflege 0.7.1

Gezielte Laufzeitoptimierung und Codeaufteilung erhöhen nur die Anwendungsversion. Aufgaben-/Produktregeln, HTTP-API 3.31.0, MCP 3.32.0 und Datenbankschema bleiben unverändert. Erzeugte API-Referenzen nach Quellenänderungen erneut prüfen; Prüfsummenänderungen sind keine neue API-Funktion.

## Oberflächenausbau 0.7.0

Der gemeinsame Ausbau von Listen, Dialogen, Formrückmeldungen und Arbeitsbereichen erhöht ausschließlich die Anwendungsversion. HTTP-API 3.31.0, MCP 3.32.0, Fachregeln, Fortschrittsberechnung und Datenbankschema bleiben unverändert.

## Benutzerprofile 0.6.3

Zusammenführung von Erstellerdaten und Benutzerverwaltung mit Kontakt-E-Mail und revisionsgeschütztem GUI-Speicherweg. Anwendungsversion erhöht; HTTP-API 3.31.0, MCP 3.32.0 und Datenbankschema unverändert. Bestehende persönliche Profildateien werden weiterverwendet, keine Loginmigration.

## Theme-Oberfläche 0.6.2

Theme-Editor und isolierte Vorschau erhöhen nur die Anwendungsversion. Vorhandene Theme-Einstellungen und Speicherwege bleiben bestehen; keine Datenmigration oder API-/MCP-Vertragsänderung.

## Leistungsbereiche 0.6.1

Gezielte Oberflächen- und Speicherpflege erhöht nur die Anwendungsversion. HTTP-API 3.31.0, MCP 3.32.0, Fachregeln, Werkzeugzahl und Datenbankschema bleiben unverändert. Bestehende globale Formularzuordnungen und projektbezogene Auswahl werden ohne Migration weiterverwendet.

## Sicherheits- und Systemausbau 0.6.0

Optionale Passwort-/Anmeldevorgaben und zeitgesteuerte Update-Metadatenprüfung sind ein Funktionsausbau der Anwendung. Deshalb 0.6.0; HTTP-API 3.31.0 und MCP 3.32.0 unverändert. Neue Konfiguration und Prüfstatus sind additive Dateien, keine Datenbankmigration. Beim ersten Start bleiben bisherige Schutzregeln und Anmeldungen erhalten; Hintergrundprüfung beginnt ausschließlich nach ausdrücklichem Einschalten.

## Oberflächenpflege 0.5.1

Die vereinfachten API-/MCP-Einstellungen erhöhen ausschließlich die Anwendungsversion. HTTP-API 3.31.0, MCP 3.32.0, Werkzeugzahl, Datenbankschema und Fachregeln bleiben unverändert.

## Mandantenausbau 0.5.0

Der Ausbau von gemeinsamen Firmen/Projekten und persönlichen Erstellerprofilen erhöht die Anwendung auf 0.5.0. HTTP-API 3.31.0 und MCP 3.32.0 kennzeichnen die mandantenbezogene Projektzugriffssemantik bei unverändert 61 Werkzeugen. Die bestehenden Fachregeln für Dokumentation, Produktprüfung und manuelle Einzeldateifreigabe bleiben unverändert. Vorhandene Konten werden nicht ungefragt zusammengelegt.

## Werkseinstellungen ab 0.4.0

Der neue Administrationsbereich ist ein Funktionsausbau und erhöht die Anwendung auf `0.4.0`. API-/MCP-Version, Werkzeugzahl und Fachregeln bleiben unverändert. Ein Reset ist eine ausdrücklich bestätigte Löschaktion, keine Update-Migration. Ein gewöhnliches Update führt ihn niemals aus.

## Reguläre Version ab 0.3.5

`0.3.5` schließt die Vorabreihe `0.3.5-beta.1` bis `0.3.5-beta.5` ab. Der Beta-Zusatz entfällt; es wird keine zusätzliche Funktionsänderung oder Datenmigration allein durch den Versionsabschluss eingeführt. HTTP-API 3.28.0, MCP 3.29.0 und die Fachregeln bleiben gegenüber beta.5 unverändert.

Weitere Fehlerkorrekturen folgen als 0.3.6, ein größerer Funktionsausbau beispielsweise als 0.4.0. Vorabstände der nächsten Zielversion erhalten wieder einen ausdrücklich gekennzeichneten Zusatz, etwa 0.3.6-beta.1. Ein Sprung auf 1.0.0 ist ein eigener Versionsentscheid. Frühere Beta-Einträge und datierte Prüfnachweise bleiben unverändert historisch.

Eine reguläre Softwareversion bestätigt keine fachliche Anlagenabnahme oder Vollständigkeit einzelner Kundendokumentationen. Unbekannte Artikel, nicht veröffentlichte Herstellerunterlagen und manuelle Dateiprüfungen bleiben reguläre offene Aufgaben.

App, Schnittstelle und Fachregeln werden getrennt geführt. Eine App-Version erhöht nicht automatisch API-/MCP-Version oder Datenbankschema. OpenAPI 3.1.0 bezeichnet das Format, nicht die API-Version. Tatsächlich installierte Werte stehen unter [Einstellungen → System](VERSIONIERUNG.md#versionsanzeige).

Paket/Lock, README und aktuelle Release Notes gemeinsam pflegen. Fachliche Änderungen im Changelog und passender Produktanleitung beschreiben. API-/MCP-Referenz aus dem Quellvertrag erzeugen und prüfen; erzeugte Dateien nicht von Hand ändern.

Quellstand, getestetes Abbild, lokale Aktivierung, GitHub-main und Online-Deployment sind getrennte Zustände. Kein Push beweist den Zustand bestehender Volumes. Vor einer Aktivierung bestehende Daten sichern und getrennt wiederherstellen. Datierte interne Nachweise bleiben in der privaten Ablage; öffentliche Versionshistorie im [Changelog](../CHANGELOG.md) und den [Release Notes](RELEASE_NOTES.md).

<a id="versionsanzeige"></a>
## Versionsanzeige

Einstellungen → System zeigt die tatsächlich laufende Software-, MCP- und API-Version. Software stammt aus package.json, API/MCP aus services/interfaceVersions.js. Ein geänderter Quellstand oder GitHub-Push ändert keine laufende Installation. OpenAPI 3.1.0 bezeichnet das Vertragsformat und ist keine edoku-API-Version.
