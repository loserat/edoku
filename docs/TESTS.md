# Tests

## Artikelprüfung 0.8.29

Die Bibliotheks- und Artikelkopfregressionen prüfen englische Technical-Data-Karten, vollständige Modelllisten, ältere Dokumentköpfe, abweichende Dokument-IDs, Nachbarartikel, Diagrammzeilen unter gemeinsamem Zellbudget, Layout-Hüllen und Quellen-/GTIN-Konflikte. Getrennte API-/MCP-Fixtures prüfen zusammengefasste Typ-/Bestellnummern gegen eigenständige PDF-Felder und erzeugen ausschließlich offene Vorschläge. Falsche Originalnummern, fehlende Zusätze, doppelte Belege und abgeschnittene Layouts müssen scheitern; Geräte, Anhänge und Sichtungsnachweise bleiben unverändert. Echte Herstelleroriginale werden zusätzlich ausschließlich in privaten getrennten Testprojekten nachgeprüft.


## Ausschließlich echte Datenblätter 0.8.22

`datasheets-only.test.js` und die umgestellten Katalogregressionen prüfen die verbindliche Dokumentart: Katalog-/Auszugslabel und PDF-Köpfe schlagen umbenannte Datenblattbeschriftungen; Artikelkennungen wie „Catalog No.“ bleiben gültig. API/MCP erzeugen nur echte Datenblattvorschläge als pending. Unklare Dokumentart, alte Katalogparameter, historische Katalogfreigaben und neue Wiederverwendung bleiben gesperrt. Historische Dateien/Freigaben werden nicht verändert und zählen nicht als Datenblattabdeckung/-export. Getrennte Tests erhalten die regulären längeren Bibliotheks-Datenblätter. Alle Altzustände sind ausdrücklich synthetische Fixtures.

## Datenblattkapitel in Gerätelisten 0.8.21

`scripts/device-datasheet-chapters.test.js` prüft tatsächliche PDF-Texte gegen das Inhaltsverzeichnis, gemeinsame Originale, manuelle Altverknüpfungen, Umnummerierung, Verschiebung und Exportausschluss. Fehlende/defekte Dateien, interne/unfreigegebene Unterlagen, geänderte Typen/Varianten und doppelte Bezüge ergeben keine falsche Kapitelangabe. Vorhandene Geräte-PDFs werden bei geänderten Bezügen als veraltet erkannt; Neuerzeugung stellt den Gleichstand her. Materialfilter und gespeicherte Originaldaten bleiben erhalten. Alle Projekte und Freigabeangaben dieser Regression sind synthetisch. Zusammen mit Exportzählungs-, Layout-, Material- und kompakten PDF-Tests: 61 gezielte Tests erfolgreich.

## Dosen-Materialauswahl 0.8.20

`material-exclusions.test.js` ergänzt getrennte Dosenklassifizierung, geschützte technische Negativfälle, unveränderte Altregeln, ältere GUI-Formulare/Clients, echte API-/MCP-Auswahl, Aufnahme-/Recherchegrenzen, tatsächliche PDF-Listen und Wiederaufnahme mit erhaltenen Positionen sowie vorhandener künstlicher Einzeldateifreigabe. Alle Tests nutzen künstliche Daten; echte Freigaben werden nicht simuliert.


## Herstellerübergreifende Quellenbindung 0.8.19

Produktregel V25 ergänzt sichtbare Artikelnummern unmittelbar vor dem eigenen Produktkopf. Nummer, Produktadresse und tatsächlich veröffentlichter PDF-Pfad müssen exakt zusammenpassen. Versteckte Felder, Metadaten und Zubehörköpfe zählen nicht. Eigene unmittelbar beschriftete Modell-/SKU-/GTIN-Köpfe können einen grafischen Herstellerbeleg weiterhin nur zusammen mit derselben Artikel-/GTIN-Angabe im Original bestätigen. Andere Varianten und Nachbarwerte bleiben gesperrt.

Die belegte Rittal-Punktformatierung gilt für DK-, SK- und VX-Kennungen mit unverändertem Familienpräfix und allen sieben Ziffern. Große Tabellen mit ausschließlich anderen vollständigen Kennungen blockieren eine anderweitig exakt gebundene Produktseite nicht. Enthält eine große Tabelle eine eigene vollständige Kennungszelle, bleibt die bestehende Auswertungsgrenze wirksam.

Bestehende Daten, Quellen und Freigaben bleiben erhalten. Nur passend betroffene ältere Befunde werden einmal wieder prüfbar; Netz-, Varianten- und Identitätskonflikte werden nicht geöffnet. Jede neue Datei bleibt bis zur manuellen Einzelprüfung offen. API 3.36.0 / MCP 3.37.0 unverändert gegenüber 0.8.18.


## Bibliotheks-Datenblätter und längere PDFs 0.8.18

`scripts/library-datasheets.test.js` prüft synthetische eigene Bibliothekskarten, Dokument-ID/Teil, ganze Modelle, Veröffentlichungsart, echte Anker, Nachbarkarten und Mehrdeutigkeit. Echte 16-seitige Test-PDFs werden vollständig gelesen. Spätere falsche Modell-/Dokumentköpfe, ein 65-seitiges PDF und Text-/Tabellenlimits bleiben gesperrt. Reguläre API und echter MCP erzeugen ausschließlich offene unveränderte Dateivorschläge. Wiederverwendung eines ausschließlich synthetischen freigegebenen Bibliotheksoriginals prüft neue Zielbezüge erneut und erhält Freigabe/Bytes; andere Varianten werden abgewiesen. Die normale exakt gebundene Produktseite nutzt denselben vollständigen längeren Leser. Volltextausgabe, neue Benutzerentscheidungen oder eine automatische Freigabe sind nicht Teil des Weges.

Tests mit dem tatsächlichen LK/S4.3-Original sowie Build-, Sicherungs-/Wiederherstellungs- und Aktivierungsnachweise werden getrennt vom synthetischen Vertragstest geführt. Keine privaten Herstelleroriginale oder Projektdaten im öffentlichen Repository.

## Katalog-Prüfweg 0.8.17 – 08.12.2026

`scripts/catalogue-verification.test.js` prüft mit synthetischen Originalen die veröffentlichte eigene Katalog-ID/Teil-/Ankerbindung, leere wiederholte Tabellenzellen, vollständige eigene Modell-/Bestellnummerzeile, Nachbarvarianten, Mehrdeutigkeit, Hersteller-/Variantengrenzen und begrenzte Indexierung jenseits der ersten zwölf Seiten. API und echter MCP erzeugen einen gemeinsamen offenen Originalvorschlag mit drei Gerätebezügen, ohne Geräte oder vorhandene Dateientscheidungen umzuschreiben. Identische Wiederholung bleibt derselbe Vorschlag. Wiederverwendung einer ausschließlich synthetischen freigegebenen Datei prüft neue Zeilen erneut; unpassende Varianten bleiben gesperrt. Vorschau startet auf einer Fundseite und kann direkt zwischen Fundseiten sowie normal im vollständigen Original blättern.

30 gezielte Katalog-/Kennungs-/Import-/Quellen-/Exporttests erfolgreich. Drei konkrete ABB-Artikel zusätzlich im getrennten API-/MCP-Test mit erneut geladenem unverändertem 54-seitigem Original und tatsächlichem Browserbeleg erkannt. Der HTTP-Transport spielt dabei den erfassten Beleg und Originalbytes wieder ein; kein erfolgreicher unabhängiger Abruf der dynamischen HTML-Seite oder Änderung eines echten Onlineprojektes behauptet. Browserherkunft bleibt manuell zu bestätigen. Gesamtprüfung des jeweiligen Builds, Sicherung und lokale/Online-Aktivierung werden getrennt nachgewiesen.

## Artikelkennungen 0.8.16 – 08.12.2026

Gezielte Tests prüfen: GTIN-Längen und Prüfziffern, führende Nullen/Originalwert, Verpackung/unklar, Konflikte, begrenzte Suchbegriffe ohne private Projektdaten, tatsächlicher Material-/API-/MCP-Weg, GUI-Einzelpositionsspeicherung, unveränderte Dokumentbezüge, Hersteller-GTIN-Widerspruch, bestehende Quellen-/PDF-Grenzfälle und kompakte Exporte. Kein automatischer Dateifreigabeweg und kein echter Plattform-/ABB-Erfolg aus synthetischen Tests abgeleitet. Gesamtprüfung und tatsächliche lokale Aktivierung werden getrennt nachgewiesen.

## Kompakte Exporte 0.8.15 – 08.12.2026

Die gezielte Regression umfasst **53 bestandene Tests**: sämtliche Standard-Konformitätstexte auf genau einer Seite, vollständige Texte und Unterzeichnung, verständliche Ablehnung überlanger Inhalte ohne Änderung der Eingaben, reine Hersteller-/Typ-Listen mit optionalen strukturierten Kennungen und Sperre älterer erzeugter Geräte-PDFs. GUI-Unterlagenbezüge bleiben erhalten. Fehlende Standard-Kapiteltitel werden in Plan, Deckblatt und Inhaltsverzeichnis geprüft; eigene Titel und Eingabedaten bleiben unverändert.

Der synthetische PDF-Katalog deckt weiterhin alle normalen Generatorfamilien einschließlich langer/leer gelassener Inhalte, Fotos und kalibrierter Druckprofile ab. Messprüfungen kontrollieren vollständige Inhalte und Satzgrenzen; gerenderte Seiten ergänzen die Sichtprüfung. Gesamtprüfung und lokale Sicherungs-/Wiederherstellungsnachweise werden getrennt geführt. Ein Papierausdruck und die fachliche Abnahme einer Anlage sind damit nicht verifiziert.

## Prüfstand 0.8.14 – 08.12.2026

Gemeinsames PDF-Design mit dokumentgerechten Text-, Formular- und Tabellenprofilen. Der getrennte synthetische Prüfkatalog umfasst **35 PDFs mit 65 Seiten**: sämtliche normalen Generatorfamilien, lange Inhalte, leere Listen, Fotos, beide Trennstreifenformate und vier Avery-Profile in beiden Textausrichtungen. Alle Katalogseiten werden gerendert und betrachtet. Originalbytes, Dateiübernahmeobjekte und tatsächliche Inhaltsverzeichnis-Linkziele werden geprüft.

Die Gesamtprüfung im Docker-Abbild umfasst **765 bestandene Anwendungstests**, zwei zusätzliche Vertrags-/Dokumentationsprüfungen, neun Sicherungsprüfungen und acht MCP-Starterprüfungen. Ein optionaler Wiederholungstest mit privat bereitgestelltem OBO-Original ist ausgelassen; keine Fehler. Fünf native APFS-Wartungstests auf macOS sind separat erfolgreich. Quellprüfung und API-/MCP-Vertrag bleiben aktuell.

Neue Regressionen prüfen vollständige Textmarker auch über mehrere Seiten, einheitliche Standardtitel, eigene Schriftgrößen/Schalter/Ränder, unveränderte Eingabedaten und Revisionsschutz materialgefilterte Anlagenübersichten sowie das Ausbleiben stiller Textkürzung und von Text in der Fußzone. Messung und Sichtprüfung ergänzen sich; ein Papierausdruck und die tatsächliche Avery-Druckkalibrierung sind damit nicht verifiziert.

Das Update gestaltet keine vorhandenen Hersteller-, unterschriebenen oder freigegebenen Originale um. Lokale Aktivierung erfordert weiterhin aktuelle vollständige Sicherung und getrennte Wiederherstellungsprobe; konkrete Betriebsnachweise bleiben intern. BK01/BK02 werden inhaltlich nicht vorweggenommen.

## Prüfstand 0.8.13 – 08.12.2026

Der Stand wurde mit getrennten Testdaten geprüft und lokal nach vollständiger Sicherung sowie getrennter Wiederherstellungsprobe aktiviert. HTTP-API **3.33.0**, MCP **3.34.0**, Produktprüfung **V22** und Linkermittlung **V7** gehören dazu.

| Prüfung | Ergebnis |
| --- | --- |
| Node-Anwendungstests | **752 bestanden**, null Fehler; ein optionaler Wiederholungstest mit privat bereitgestelltem OBO-Original übersprungen |
| Zusätzliche Node-Vertrags-/Dokumentationstests | **2 bestanden** |
| Python-Sicherungsprüfungen und Sicherungsstatus | **8 + 1 bestanden** |
| MCP-Startertests | **8 bestanden** |
| Native APFS-Wartung auf macOS | **5/5 bestanden** |
| Quellprüfung und Dokumentationsvertrag | `npm run check` und `npm run docs:check` erfolgreich |

Die neuen Regressionen prüfen ausgewählte Artikel in Herstellertabellen, vollständige Artikelnummern mit Bindestrichen, eng gebundene Artikel-/GTIN-Belege auf späteren PDF-Seiten und begrenzte Exportantworten einschließlich älterer Wiederholungsbelege und lückenloser Seitenabfragen. Mehrdeutige Tabellen, Nachbarartikel und widersprüchliche Varianten bleiben gesperrt.

Zwei echte Herstelleroriginale wurden über den tatsächlichen Remote-MCP-Transport in **getrennten synthetischen Projekten** als offene Vorschläge angelegt. Diese Probe erzeugte keine Vorschläge im Liveprojekt und keine Dateifreigaben. Browser-Quellenbestätigung und manuelle Einzelprüfung bleiben erforderlich. Die lokale Aktivierung erhielt sämtliche Zeilen aller **21 Datenbanktabellen**, Dateien, Rechercheoriginale, Zugänge und Dateientscheidungen. Der tatsächliche Online-Nachtest wird getrennt dokumentiert; diese technischen Nachweise ersetzen keine fachliche Anlagenabnahme.

## Prüfstand 0.8.12 – 08.12.2026

Der bereinigte Stand wurde mit getrennten Testdaten geprüft und anschließend lokal aktiviert und als gesund verifiziert. HTTP-API **3.32.0**, MCP **3.33.0**, Produktprüfung **V21** und Linkermittlung **V6** gehören zu diesem Stand.

| Prüfung | Ergebnis |
| --- | --- |
| Node-Anwendungstests | **741 bestanden**, null Fehler; ein optionaler Wiederholungstest mit privat bereitgestelltem OBO-Original übersprungen |
| Zusätzliche Node-Vertrags-/Dokumentationstests | **2 bestanden** |
| Python-Sicherungsprüfungen und Sicherungsstatus | **8 + 1 bestanden** |
| MCP-Startertests | **8 bestanden** |
| Native APFS-Wartung auf macOS | **5/5 bestanden**; Linux-Auslassungen wurden damit separat geprüft |
| Quellprüfung und Dokumentationsvertrag | `npm run check` und `npm run docs:check` erfolgreich |

Ein echtes Walther-Original wurde über den tatsächlichen Remote-MCP-Transport in einem **getrennten synthetischen Projekt** als offener Dateivorschlag (`pending`) angelegt. Diese Probe erzeugte keinen Vorschlag im Liveprojekt und keine Dateifreigabe; die manuelle Einzelprüfung einschließlich zusätzlicher Quellenbestätigung bleibt erforderlich.

Vollständige Sicherungen und getrennte Wiederherstellungsproben begleiteten die lokale Aktivierung. Alle **21 Datenbanktabellen** einschließlich sämtlicher Zeilen sowie persistente Dateien, Rechercheoriginale, Zugänge, Verbindungskonfiguration und bestehende Dateientscheidungen blieben erhalten. Ein Online-Rollout ist ein eigener, separat zu prüfender Schritt.

Das sind technische Prüf- und lokale Betriebsnachweise. Sie belegen keine vollständige Browserpraxis, fachliche Anlagenabnahme oder allgemeine Beschaffbarkeit von Herstelleroriginalen. Konkrete Betriebsbelege und private Instanzdetails bleiben intern.

## Frühere Prüfstände und versionsbezogene Testabdeckung

Die folgenden Abschnitte halten frühere Prüfergebnisse und die damals eingeführte Testabdeckung fest. Ihre Versions-, Mengen- und Bereitstellungsangaben sind **historisch** und ersetzen nicht den oben genannten Prüfstand. Hinweise zu zusätzlich erforderlichen Praxisprüfungen bleiben gültig. Die allgemeinen [Standardprüfungen](#standardprüfungen) folgen darunter.

### Projektarchiv ab 0.8.2

`project-lifecycle.test.js` testet die echten GUI-Wege für ein fremd zum aktuell geöffneten ausgewähltes eigenes Projekt und das aktuell geöffnete Projekt: Archivieren/Wiederaktivieren, korrekter Filter, unveränderte Projektauswahl, Originaldatei-Hashes, alle übrigen Datenbanktabellen einschließlich Geräte/Vorschläge/Freigaben/Zugänge, Mandanten-/Besitzerbindung, CSRF, Viewer, veraltete Revisionen, Wiederholungen und Ausschluss gelöschter Projekte. Die vorhandene Mandantenprüfung verwendet die tatsächlich gerenderten projektbezogenen Aktionsfelder; beide Aktionen müssen im Audit erscheinen.

Im Browser zusätzlich: zentrierte Bestätigung mit Projektname, Abbrechen/Escape ohne POST, bewusste Aktion, Archivfilter, Wiederaktivierung aus dem Archiv, paralleles zweites Fenster mit sichtbarem Konflikt und breite/schmale Hell-/Dunkel-Ansichten. Produktionsdaten nicht als Testbestand verwenden.

### Konfliktrücksetzung ab 0.8.1

`area-settings-gui.test.js` provoziert einen echten konkurrierenden SQLite-Commit und prüft unmittelbar vor dem Senden der 409-JSON-Antwort, dass die globalen Formularbytes bereits wiederhergestellt sind. Fremde Projektänderungen, ursprüngliche Formatierung und Rohmetadaten bleiben erhalten; keine Wartezeit zur Kaschierung einer verspäteten Rücksetzung.

### Listen und Abschluss ab 0.8.0

`device-editor.test.js` prüft die begrenzte Seitenausgabe mit 1.000 künstlichen Positionen, Suche außerhalb der sichtbaren Seite, gezieltes Speichern, erhaltene Fremdpositionen/Metadaten/Nullwerte/Dokumentbezüge sowie abgewiesene Altstände. `readiness-gui.test.js` prüft offene und ungültige Sicherungsnachweise, Abschlussdarstellung ohne Änderung der Fortschrittslogik, belegte Vergleichsbezüge und geschützte echte GUI-Wege ohne Dateifreigabe. `test_backup_status.py` prüft die Ableitung eines minimalen Nachweises aus zusammenpassenden Sicherungs-/Wiederherstellungsbelegen und das Abweisen unvollständiger Proben.

Ergänzend im Browser: Seitensuche, zwei aufeinanderfolgende Zeilenspeicherungen, Navigation mit ungespeicherten Eingaben, Konflikt ohne Datenverlust, zwei getrennte PDF-Vorschauen sowie breite/schmale Hell-/Dunkel-Ansichten tatsächlich bedienen. Safari und VPS getrennt vom lokalen Chromiumlauf ausweisen.

### Performance und Refactoring ab 0.7.1

`pdf-responsive.test.js` prüft konkurrierend geänderte Projektrevisionen vor der PDF-Veröffentlichung und die Bereinigung unvollständiger temporärer Dateien. `assessment-reuse.test.js` vergleicht wiederverwendete und eigenständige vollständige Pläne, neue Angaben und getrennte Benutzer. `dependency-lookup.test.js` prüft die ursprüngliche First-Match-Semantik bei überlappenden und doppelten Aufgaben-/Anforderungskennungen. `request-timing.test.js` prüft datensparsame technische Zeitmeldungen, ausgeschaltete Diagnose und fehlertolerantes Protokollieren.

`npm run build:ui` erzeugt `public/js/app.js` aus `src/browser/`; generiertes Bundle nicht von Hand bearbeiten. `npm run check` vergleicht die erzeugbare Ausgabe mit dem eingecheckten Bundle. Browsertests müssen Reihenfolge, Dialogfokus, Autosave und Suche nach dem Refactoring tatsächlich bedienen.

`npm run benchmark -- /tmp/edoku-performance` ist ein manueller Vergleichslauf mit passenden Node-Abhängigkeiten in einer getrennten Testumgebung. Er erzeugt ausschließlich künstliche temporäre Konten/Projekte mit 10/100/1000 Positionen, misst acht Wiederholungen nach zwei Aufwärmaufrufen sowie echte lokale MCP-Werkzeugaufrufe und konkurrierende Bereitschaftsabfragen während der PDF-Erzeugung. Median/P95, Antwortgröße und PDF-Seiten-/Inhaltsprüfsummen landen in `measurements.json`. Grenzen: kleine lokale Stichprobe, keine Internet-/VPS- oder Mehrbenutzer-Lastabnahme; 1000-Positionen-Fälle prüfen Lesen und PDF-Ausgabe, keine Aufhebung bestehender Formulargrößenlimits. Benchmark nicht parallel zu anderen Lasttests ausführen. Echte Runtime-Verzeichnisse nicht einbinden. Der Lauf gehört nicht zu `npm test`.

### Einheitliche Oberfläche ab 0.7.0

`gui-consistency.test.js` liest die wesentlichen GUI-Wege mit isolierten künstlichen Projekten, Konten, Schlüsseln und Dateientscheidungen. Der Test prüft erhaltene Bestandsdaten, unveränderte Original-PDFs und die weiterhin ausstehende Einzeldateiprüfung. Browserprüfungen ergänzen das: breite und schmale Hell-/Dunkel-Ansichten, eigene Theme-Werte, Suche/Sortierung ohne POST, Speicherung einschließlich ausgeblendeter Zeilen, dauerhaft sichtbare Fehler, bewusste Formulare sowie erreichbare Dialogaktionen und Vorschauen. Chromium-Nachweise sind keine Safari-Abnahme; tatsächliche Browser und Grenzen im jeweiligen internen Prüfnachweis nennen.

### Benutzerprofile ab 0.6.3

`user-profile.test.js` prüft Profilrevisionen, gezielte Kontaktänderungen, getrennte Konten, erhaltene Signaturen und unbekannte Rohmetadaten, No-op, Validierung, parallele Änderungen, Signaturwechsel und Legacykompatibilität. `user-profile-gui.test.js` prüft echte GUI-HTTP-Wege mit isolierten künstlichen Daten, Login-/Session-/Schlüssel-/Projekt-/Freigabeerhalt, zwei Kontaktadressen, Rollen/CSRF, alte Stände, Signaturprivacy und unlesbare Fremdprofile. Tatsächlicher Browserlauf zusätzlich: E-Mail-Suche, Profil-/Zugriffstrennung, eigenes Profil ohne Adminliste, alte Links, Abbrechen ohne Speicherung, inline Fehler, bewusster Save und schmale Ansichten. Keine echten Kontakte oder Unterschriften in Tests verwenden.

### Theme-Editor ab 0.6.2

`theme-editor-gui.test.js` prüft den echten HTTP-Speicherweg mit getrennten künstlichen Daten: lesendes Öffnen, vorhandene Designfelder, erhaltene übrige Einstellungen/Konten/Schlüssel/Dateientscheidungen, Nullwerte und Rollen/CSRF. `theme-settings.test.js` prüft zusätzlich korrekt gerenderte Nullwerte. Tatsächlicher Browserlauf: Vorlagen und vier Reiter, isolierte Hell-/Dunkel-Vorschau ohne Änderung von globalen Styles oder Browserauswahl, Hex-Synchronisierung, ungültige Felder, Verwerfen, genau ein bewusster Speichern-POST und schmale Ansichten. Keine echten Theme-Einstellungen zu Testzwecken speichern.

### Leistungsbereichseditor ab 0.6.1

`area-settings.test.js` prüft gezielte Patches, unveränderte effektive Vorgaben, Roh-/Legacy-Metadaten, Textleerung, Addieren/Entfernen, ergänzende Standards, Namenskonflikte und geschützte Umbenennungen. `area-settings-gui.test.js` prüft den echten HTTP-Weg mit getrennten künstlichen Daten: lesende Ansicht, gezielte Änderungen, erhaltene fremde Zuordnungen, Rollen, CSRF sowie veraltete Projekt-/Vorlagenstände. Tatsächliche Browserbedienung zusätzlich bei breiter und schmaler Ansicht prüfen: Filter, zentriertes Fenster, Reiter, Speichern, Fehler und Abbrechen. Keine echten Projektformulare zu Testzwecken absenden.

### Systemvorgaben ab 0.6.0

Neue getrennte Tests prüfen Passwort-Basisverhalten, optionale Länge/Unicode/Vollwert-Sperrliste, unveränderte Altlogins und konsistente neue Sitzungsabläufe. Richtlinientests prüfen fehlende Dateien ohne Schreibzugriff, veraltete Parallelformulare, ungültige und beschädigte Konfiguration. Updateprüfungen verwenden Fake-GitHubantworten und steuerbare Timer für Quellenbindung, Stable/Beta-Vergleich, Cache/Singleflight, Fehlerzustände, Intervall und Shutdown-Abbruch; keine echten Hersteller-/GitHubabfragen. HTTP-/Browserprüfungen verwenden ausschließlich künstliche Konten und bestätigen ausdrücklich gespeicherte Vorgaben sowie erhaltene Konten/Sitzungen/Dateientscheidungen.

### Log-Verlauf ab 0.5.3

`scripts/audit-paging.test.js` prüft echte Segmentrotation, mehr als 200 Originale, exklusive Seitenbezüge, neue Einträge zwischen Seiten, kombinierte Filter, unbekannte Cursor, Manipulation und unveränderte Dateien bei Lesezugriffen. Bestehende Auditprüfungen bleiben erhalten. `scripts/audit-log-query.test.js` prüft Eingabegrenzen, Berliner Tagesgrenze, vergangene Zeitfenster und filtererhaltende Links. Render- und getrennte Browserprüfungen umfassen ausschließlich lesende GET-Filter, Zugriffsschutz, verwandte Einträge und schmale Darstellung.

### API-/MCP-Oberfläche ab 0.5.1

`scripts/mcp-settings-gui.test.js` ergänzt die bestehenden Integrationsprüfungen: zentrierte Diagnose-/Zugangsdialoge, nur eigene Schlüsselmetadaten, einmalige Schlüsselanzeige, unveränderter Bestand nach lesenden Diagnose-/Katalogabrufen sowie weiterhin gesperrte Schreibaktionen für Lesekonten. Die vorhandenen Server-, Rechte-, Remote- und Einrichtungsprüfungen gelten weiter. Ein getrennter Browserlauf mit künstlichen Daten prüft Bereichswechsel, Tastatur, Dialogbedienung und schmale Darstellung. Die UI-Diagnose meldet keine ungeprüfte externe Clientverbindung.

### Projektübergreifende Statusübersicht ab 0.4.9

`scripts/projects-overview.test.js` prüft offenen Umfang ohne Prozentwert, wartende Einzelprüfungen und vollständige Unterlagen ohne erfundene fachliche Abnahme. Eine angemeldete HTTP-Prüfung mit mehreren künstlichen Konten verifiziert ausschließlich eigene Projekte, fremde/fehlende Projektkennungen, Statusabrufe ohne Projektwechsel und den unveränderten Stand von Projekten, Revisionen und Dateivorschlägen. Direkte Einstiege zur Dateiprüfung verwenden feste erlaubte Ziele, keine beliebigen Weiterleitungsadressen.

`scripts/project-navigation.test.js` erhält die bisherigen Bearbeitungs-/Versionsschutzprüfungen über den ausdrücklichen Projekteditor. Ersteinrichtung ohne automatische Projektanlage bleibt in `project-onboarding.test.js` geprüft. Ein getrennter Chromium-Lauf umfasst Suche, Archivfilter, Seitenwechsel, höchstens zwei gleichzeitige Abrufe für zwölf sichtbare Zeilen, Rückfragen/Dateizähler, Verbindungsfehler ohne falschen Fortschritt und schmale Darstellung bei 320/390 Pixeln. Statusabrufe erzeugen keine PDFs und geben keine Dateien frei.

### Release-Prüfstand 0.4.7 – 03.12.2026

Im fertigen, bereinigten Docker-Abbild mit künstlichen Daten: **542 Anwendungstests, 541 bestanden, ein optionaler Herstellerabruf übersprungen, null Fehler**. Zusätzlich je acht Sicherungs-/MCP-Startertests, zwei Vertrags-/Dokumentationsprüfungen und fünf native macOS-Wartungstests erfolgreich. Unter Linux werden ausschließlich die macOS-spezifischen Wartungsprüfungen erwartungsgemäß übersprungen. Quellprüfung und erzeugter API-/MCP-Vertrag aktuell.

Neue Regressionen prüfen klare Aufgabenarten, direkte Kandidatenauswahl, erhaltene „Keiner passt“-/„Weiß ich nicht“-Entscheidungen, Frageantworten im richtigen Auftrag, Fehlerspeicherung ohne Weiterschalten und geschützte Gerätebezüge. Browserquellenbestätigung und Dateieinzelfreigabe bleiben getrennt. Das Werkzeugmenü wird gegen vorzeitigen Fokusverlust, unbeabsichtigtes Autosave sowie Tab-/Escape-/Außenklickverhalten geprüft.

29 gezielte Exportprüfungen umfassen weiterhin echte PDF-Positionen, alle vier Avery-Profile, Textausrichtung, Logo, Griffloch und ausgelassene Felder. Die native Symbolauswahl überträgt genau einen Wert je Gruppe und erhält gespeicherte Einstellungen. Ein getrennter Chromium-Test mit künstlichen Daten prüft Klicks, Pfeiltasten, Rücksetzen, Dunkeldarstellung und die Ansichten bei 320/1440 Pixeln ohne überlaufende Einstellungsfelder.

Die lokale Aktivierung wurde mit vollständiger Vor-/Nachsicherung und getrennten Starts beider Versionen auf Wiederherstellungen geprüft. Alle 17 Tabellen, Projektdateien und Freigaben beim Wechsel unverändert. Kein Test erteilt für echte Projektdateien eine Freigabe. Lokaler Nachweis, GitHub-CI und Online-Deployment sind getrennte Zustände. Safari-Alltagsprüfung, tatsächlicher Etikettendruck und fachliche Anlagenabnahme bleiben offene Praxisprüfungen.

### Quellenprüfung V19 und auftragsübergreifende Dateiansicht

`scripts/source-verification-v19.test.js` prüft große fremde gegenüber relevanten Produkttabellen, vollständige Artikelzeilen mit Original-Link, getrennte Artikelnummern, fremdsprachige Anleitungsbeschriftung, englische Gira-Bestellzeilen, grafische Herstellerkennzeichnung mit strengem Zubehör-Herkunftsbeleg und begrenzte Wiederaufnahme alter Fehler. Gegenproben umfassen fremde Artikel, Nachbar-PDFs, doppelte Zeilen, Varianten und Herstellerkonflikte.

Ein künstlicher konkurrierender Versionswechsel muss als HTTP-409-Konflikt erhalten bleiben. Tabellenlimits und mehrdeutige Treffer dürfen nicht als angeblich unlesbare PDF erscheinen. Zwei künstliche Aufträge desselben Projekts erscheinen als eine Dateiliste mit einem Leerzustand, korrekten auftragsgebundenen Einzelprüflinks und derselben Darstellung nach Fragmentaktualisierung. Kein Test erteilt für reale Projektdateien eine Freigabe.


### Werkseinstellungen – Quellstand 0.4.0

**498 Anwendungstests, 497 bestanden, ein optionaler Herstellerabruf übersprungen, null Fehler**. Zusätzlich 8 Sicherungs- und 8 MCP-Startertests, 2 Vertrags- sowie 5 native macOS-Wartungstests bestanden. 244 JavaScript-Dateien und 54 Templates geprüft; API-/MCP-Vertrag aktuell.

Elf neue Tests prüfen mit getrennten künstlichen Daten: Adminrolle, Passwort/CSRF/Bestätigung, Sicherung und getrennte Wiederherstellung, vollständige Leerung mit einzigem eigenem Admin, Entzug alter Sitzungen/Schlüssel, leeren Startbestand, automatischen Neustart, Prüf-Abbruch ohne Löschen, Fortsetzung unterbrochener Löschungen, manipulierte Sicherung, Symlinks und Speichermangel. Statusseite unterscheidet Erfolg von Prüf-Abbruch. Eigene Reset-Sicherungen wachsen nicht bei jedem erfolgreichen Test weiter; fremde Betriebsbackups bleiben erhalten.

Keine tatsächlichen Kundendaten gelöscht, keine Datei als Benutzer freigegeben. Lokales Produktabbild, Aktivierung und tatsächliche Browserabnahme bleiben gesonderte Schritte.

### Reguläre Version 0.3.5

Release-Kandidat 0.3.5 in einer bereinigten Kopie mit neutralen Laufzeitvorgaben geprüft: **487 Anwendungstests, 486 bestanden, ein optionaler Herstellerabruf übersprungen, null Fehler**. Zusätzlich acht Sicherungs- und acht MCP-Startertests bestanden. Zwei Vertrags-/Dokumentationstests erfolgreich; fünf APFS-Wartungstests unter Linux erwartungsgemäß übersprungen und zusätzlich auf macOS vollständig bestanden. Quellprüfung: 240 JavaScript-Dateien und 53 Templates; erzeugte API-/MCP-Referenz aktuell.

Der Versionsvergleich erkennt 0.3.5 als neuer als 0.3.5-beta.5 und meldet dieselbe reguläre Version nicht erneut als Update. API 3.28.0, MCP 3.29.0, 72 REST-Operationen und 61 Werkzeuge gegenüber beta.5 unverändert. Die Tests verwenden künstliche Daten und beweisen keine fachliche Anlagenabnahme oder uneingeschränkte Beschaffbarkeit aller Herstellerunterlagen. Auslieferungsabbild, lokale Aktivierung und Veröffentlichung sind zusätzliche getrennte Nachweise.

### Durchgehende Materialbearbeitung über MCP

Quellstand 0.3.5-beta.5: **487 Anwendungstests, 486 bestanden, ein optionaler Skip, null Fehler**, zusätzlich acht Sicherungs- und acht MCP-Startertests. Quellprüfung: 240 JavaScript-Dateien und 53 Templates; Vertragsprüfung erfolgreich. Der abschließende gezielte Lauf enthält drei bestandene Tests einschließlich tatsächlich ausgeführter alternativer Quellenabrufe. Die beiden Gesamtdurchläufe benötigen 61 bzw. 62 Werkzeugaufrufe und übertragen 146.563 bzw. 152.808 Antwortbytes; größte einzelne MCP-Antwort 6.578 Bytes. Das sind gemessene Testwerte, keine allgemeine Token- oder Laufzeitgarantie.

`scripts/continuous-material-flow.test.js` beginnt über echte MCP-Aufrufe mit einem neuen leeren Projekt und einer neuen künstlichen Liste aus zehn Zeilen. Geprüft werden doppelte Artikel, drei Materialausschlüsse, eindeutige und fehlende Identitäten, Hersteller-Linkermittlung, echte PDF-Extraktion und Variantenprüfung, ein Quellenfehler, ein Nichtfund, ein einzelnes Frageziel und eine gespeicherte Antwort. Zwei Durchläufe verwenden entweder unmittelbar die gelieferten Folgepläne oder eine neue MCP-Verbindung nach der Antwort. Alle eindeutig passenden PDFs müssen als `pending` bereitstehen; offene Dateiprüfungen und einzelne Fehler dürfen unabhängige Arbeit nicht stoppen. Bestehende andere Testprojekte und das geöffnete GUI-Projekt bleiben unverändert. Kein Testagent sichtet oder genehmigt diese Dateien.

Nur der externe HTTP-Transport wird durch ausdrücklich künstliche Herstellerseiten/PDFs ersetzt. Fachprüfung, PDF-Worker, HTTP-API, MCP-Transport, Versionsschutz und Speicherung sind echt. Ein weiterer Test schützt vor falschen/überholten Gerätebezügen, gemischten Artikeln, fremden Projekten, unzulässigen Quellen, übergroßen Folgeaufrufen und veralteten ETags. Anzahlen und tatsächliche Antwortbytes werden gemessen; Modell-Tokens werden ohne Modellaufruf ausdrücklich nicht behauptet. Das ist ein deterministischer MCP-Gesamttest und keine Garantie, dass beliebige externe Agenten oder Herstellerseiten jederzeit störungsfrei funktionieren.

### Allgemeine Hersteller- und PDF-Prüfung V18

Quellstand 0.3.5-beta.3 (02.12.2026): **477 Anwendungstests, 476 bestanden, ein optionaler Herstellerabruf übersprungen, null Fehler**. Zusätzlich acht Sicherungs- und acht MCP-Startertests bestanden; Quellsyntax (236 JavaScript-Dateien / 53 Templates), Vertragsgenerator und `docs:check` erfolgreich. Getrennte künstliche Testdaten, keine echten Dokumentfreigaben.

`scripts/general-product-check.test.js` ergänzt elf Fälle für erst zur Laufzeit erzeugte Hersteller-/Artikelkennungen, administrativ geprüfte Domains/juristische Namen, widerrufene Profile und Cachetrennung, eigene Produktzeilen/-spalten/Eigenschaftsblöcke, Einheiten, widersprüchliche Varianten, Nachbarartikel und Layoutgrenzen. Echtes HTTP/MCP und der reale PDF-Worker prüfen den Vorschlagsweg einschließlich separat gebundenem Kompatibilitätsoriginal; es entsteht ausschließlich pending. Gespeicherte Quellenregistrierungsfehler werden nach belegter Registrierung einmal wieder angeboten und nach identischem neuem Fehlversuch wieder geschlossen.

Die gezielte Suite umfasst 47 bestandene Tests. Diese Zahlen sind keine Aussage zur Erreichbarkeit beliebiger realer Herstellerseiten oder zur Erkennung sämtlicher PDF-Layouts. Build, lokale Aktivierung und Online-Veröffentlichung bleiben getrennte Nachweise.

### Gesamtablauf und gezielte Statusprobleme

`scripts/completion-flow.test.js` prüft zusammengesetzte Problemschlüssel über HTTP und echtes MCP einschließlich Rückgabe eines ausführbaren Detailabrufs, Projektgrenze, ungültigen Zielkombinationen und unveränderter Datenbankzeilen bei Leseaufrufen. Künstliche beantwortete Strukturfragen bleiben mit Historie erhalten, verdrängen keine unabhängige Artikelrecherche und erzeugen ohne unterstützten Bearbeitungsvorgang kein endloses `continue`. Keine fachliche Erfüllung oder Dateifreigabe wird aus der technischen Blockereinordnung abgeleitet.

### Konsolidierter Prüfstand 0.3.4

Der endgültige lokale Docker-Code mit HTTP-API 3.23.0, MCP 3.24.0 und Produktprüfung V16 wurde mit 455 Anwendungstests geprüft: 454 bestanden, ein optionaler Skip, null Fehler. Zusätzlich acht Sicherungs-, acht MCP-Starter-, Quellsyntax- und Vertragsprüfungen erfolgreich. Die Prüfung umfasst die nachfolgenden aktuellen Ergänzungen; frühere Zahlen bleiben ausdrücklich historische Nachweise.

Der vollständige Lauf verwendet getrennte künstliche Daten. Echte Dateivorschläge, Sicherung/Wiederherstellung, lokale Installation, GitHub-Prüfung und Online-Deployment sind zusätzliche voneinander getrennte Nachweise. Erfolgreiche Tests bedeuten keine fachliche Anlagenabnahme oder uneingeschränkte Beschaffbarkeit aller Herstellerunterlagen. Gedruckte Etiketten-/Trennstreifenmaße weiterhin am eigenen Drucker prüfen.

### Telegärtner-Produkttabellen V16

`scripts/telegaertner-table.test.js` prüft gestapelte aktuelle/alte Bestellnummern anhand künstlicher mehrzeiliger Tabellen. Positive Fälle je eigener Produktzeile und exakter Altartikelnummer; Gegenfälle mit Teilnummern, fremdem Hersteller, fehlender Produkt-/Quellenbindung, Verpackungszeilen, fehlenden Barcodes, widersprüchlichen Paarungen und doppelten Artikelzeilen. Varianten dürfen keine Nachbarfarben oder Ausführungen übernehmen. Gezielte Wiederaufnahme nur für passende V15-Prüfsperren.

Der getrennte API-/MCP-Test erzeugt ein künstliches Original-PDF und durchläuft den tatsächlichen PDF-Leser. Unpassende Varianten und fremde Artikel bleiben gesperrt; ein passendes Dokument erzeugt ausschließlich pending. Vorhandene Geräte und Anhänge bleiben identisch. Keine Freigabe über API/MCP.

### Browser-Originale mit beobachtetem Quellenbeleg

API 3.23.0 / MCP 3.24.0: getrennte künstliche API-/MCP-/GUI-Fälle prüfen PDF-Hash, exakte Quellenadressen, öffentliche Herstellerziele, Belegalter und aktive Inhalte. Fremde Artikel/Varianten bleiben abgewiesen; passende Originale erzeugen nur pending. Ohne zusätzliche manuelle Quellenbestätigung keine GUI-Übernahme. Geänderte gespeicherte Belege bleiben gesperrt; spätere Einzelprüfung nutzt das ursprüngliche Original mit unverändertem Beobachtungszeitpunkt. Vollständige Browsertexte werden nicht in Standardantworten ausgegeben. Details und aktuelle datierte Nachweise bleiben intern.

### Zusätzliche Dialogkorrektur in der noch unveröffentlichten 0.3.4

Nach letzter bestätigter Einzelentscheidung ohne verbleibende Vorschläge schließt das Prüffenster und lädt die Arbeitsliste einmal als Fragment. `review-navigation.test.js` führt die tatsächlichen Frontendskripte aus und prüft Freigabe/Ablehnung/Zurückziehen, eigenständige Rückkehr zur Liste, offene frühere Dateien, fehlende Zähler, fehlerhafte Speicherantworten sowie fremde Nachrichtenquellen und Aktualisierungsfehler. Der echte GUI-HTTP-Test kontrolliert nach der letzten Einzelprüfung `remainingPending=0` und `nextUrl=null`. 14 gezielte Navigations-/Arbeitsflächen-/Original-/Zurückziehungsprüfungen bestanden. Künstlicher Browsertest: erste Datei führt zur zweiten mit leerer Sichtungsbestätigung; letzte Entscheidung schließt das Fenster, entfernt den iframe und aktualisiert den Dateizähler auf null. Keine realen Dateien für Tests freigegeben. Die vollständige Suite sowie Sicherung/Wiederherstellung bleiben Voraussetzung für eine lokale Aktivierung.

### Basisabnahme 0.3.4 vor der Dialogkorrektur

Der Quellstand **0.3.4** wurde am 01.12.2026 mit künstlichen Daten in einem isolierten Node-22-Container erneut geprüft: **443 Anwendungstests, 442 bestanden, ein optionaler Hersteller-Downloadtest übersprungen, null Fehler**. Zusätzlich zwei Vertragsgenerator-, acht Sicherungs- und acht MCP-Startertests bestanden. Quellsyntax (225 JavaScript-Dateien / 53 Templates), generierte Referenz und Paket-/Lock-Konsistenz geprüft; alle Fachdateien und Abhängigkeiten gegenüber beta.22 unverändert. Kein reales Projekt und keine echte Datei wurde für diese Prüfungen freigegeben.

Die Versionsanhebung verändert gegenüber 0.3.3-beta.22 ausschließlich Paket-/Lock-Version und Produktdokumentation. Fachlogik, Schnittstellen, Abhängigkeiten und Datenbankschema bleiben gleich. Die 443 Anwendungstests des finalen beta.22-Abbilds ergaben 442 bestanden, einen optionalen Hersteller-Downloadtest übersprungen und null Fehler; zusätzliche Sicherungs-/Starter-/Quell-/Vertragsprüfungen bestanden. Dies bleibt ein datierter Vorversionsnachweis.

Für 0.3.4 sind Paket-/Lock-Konsistenz, unveränderte Fachdateien, Quellsyntax, erzeugter API-/MCP-Vertrag und der Anwendungslauf in einer getrennten künstlichen Umgebung erneut geprüft. Aktueller Schnittstellenumfang: 72 HTTP-Operationen und 61 MCP-Werkzeuge (23 Lesen / 38 Schreiben). Ein bestandener Quelltest ist kein gebautes oder aktiviertes 0.3.4-Abbild. Physische Druckprüfung, vollständige Browser-/Barrierefreiheitsabnahme und fachliche Anlagenfreigabe bleiben getrennt.

Die Ordnerrücken-Tabellenansicht prüft feste Hauptabschnitte, tatsächliche Textpositionen je Informationszeile, ausgeblendete Angaben und unveränderte Tabellengeometrie bei deaktiviertem Logo. Der unabhängige Layoutkern wird ohne edoku-/DOM-/PDF-Umgebung in Node und einem isolierten Browserkontext geladen; gleiche Ausgaben, unveränderte Eingaben und Parametergrenzen werden geprüft. Die datierten Release-Nachweise unten bleiben historische Prüfstände.

### Geprüfter Quellstand 0.3.3-beta.12

Der bereinigte Veröffentlichungsstand vom 30.11.2026 wurde getrennt mit künstlichen Daten geprüft: 422 Anwendungstests, davon 421 bestanden und ein bestehender optionaler Hersteller-Downloadtest übersprungen; keine Fehler. Zusätzlich zwei API-/MCP-Dokumentationstests, fünf Speicherpflegetests, acht Sicherungstests und acht MCP-Startertests bestanden. Syntax für 213 JavaScript-Dateien / 50 Templates und generierter Vertrag aktuell.

Browser- und PDF-Prüfungen der betroffenen Oberflächen erfolgten in getrennten künstlichen Umgebungen. Der Stand ist keine tatsächliche Druckabnahme, Safari-Vollabnahme oder fachliche Anlagenfreigabe. Quellprüfung, gebautes Abbild, lokale Aktivierung und Online-Deployment getrennt nachweisen.

Die Ordnerrücken-Prüfung umfasst eingebettete Firmenlogo-Bildressourcen, Abschalten des Logos, beide tatsächlichen PDF-Textrotationen und Textkoordinaten innerhalb der gewählten Etiketten für alle vier Formate. Lange Titel und fehlende Logo-Dateien dürfen keine zusätzlichen Etiketten/Seiten erzeugen. GUI-POST speichert Textausrichtung und Logooption unter dem bestehenden Formularschutz.

`scripts/export-counting.test.js` prüft die Ordnerrücken-Feldauswahl über den echten GUI-POST einschließlich CSRF-/Projektversionsschutz. Abgewählte Felder bleiben in allen vier Avery-Formaten auch über mehrere Bögen ohne PDF-Inhalt; Ordnernummern bleiben vollständig und fortlaufend. Ungültige Auswahl erhält Einstellungen und vorhandenes PDF. Die Auswahl wird nicht dauerhaft gespeichert; bestehende Projektinhalte bleiben erhalten.

`scripts/review-original-verification.test.js` reproduziert mit künstlichen PDFs einen veränderten Herstellerdownload nach der Einreichung. Der echte GUI-Weg muss die gesichtete Originaldatei mit gleicher Prüfsumme übernehmen können; fehlende Sichtung, ein verfälschter Prüfnachweis und eine andere Geräteposition bleiben gesperrt. Keine echte Datei wird dabei gesichtet oder freigegeben.

`scripts/source-blockers-v13.test.js` prüft Produktkopf und zeilengebundene Original-Links einschließlich fremder Nachbarartikel, markengebundene Quellen, vollständige Modellcode-Suffixe, Original-PDF-Kennzeichnungen, einmalige Wiederaufnahme älterer Befunde und unveränderte HTTP-/Adresssperren. Der API-/MCP-Test mit künstlichen Daten verwendet die echte PDF-Extraktion und weist nach, dass neue Dateien ausschließlich offene Vorschläge bleiben. Reale Herstellerquellen zusätzlich in getrennten Prüfumgebungen kontrollieren; deren Erreichbarkeit ist keine dauerhafte Zusage.

Automatisierte Prüfungen verwenden künstliche Projekte oder getrennte Kopien. Keine aktive Datenbank oder echte Uploadordner an Testcontainer binden. Technische Tests ersetzen keine fachliche Anlagenfreigabe, Druckabnahme oder Prüfung der tatsächlichen Installation.

`scripts/diagnosis-fixes.test.js` prüft stabile Fortschrittswerte beim Aufteilen identischer Artikelziele, zielbezogene Einzelabrufe über API und echten MCP, ausführbare Folgepläne trotz historischer Referenzsperre und eine nur nach eindeutiger Benutzerbestätigung zulässige Herstellerkorrektur. Positive Zubehör-PDF-Prüfung mit echter Textextraktion erzeugt ausschließlich einen Vorschlag. Falsche Varianten, widersprüchliche Hersteller, ungeprüfte Herkunft, manipulierte Belege und unklare/negative Antworten bleiben gesperrt. Kein Zugriff auf aktive Projekte.

`node --test scripts/attachment-photo-types.test.js` prüft getrennte Fotolisten ohne lesende Bestandsänderung, GUI-Wechsel der Fotoart, Sperre für verknüpfte Schottfotos sowie erhaltene Datei- und Mehrfachbezüge nach Änderungen über GUI und einen echten MCP-Aufruf. Die vorhandene Brandschutz-Fotoprüfung und der PDF-/ZIP-Ende-zu-Ende-Test bleiben ergänzende Exportprüfungen.


### Remote-MCP ab 0.3.3-beta.1

`npm run test:remote-mcp` prüft mit künstlichen Konten den echten HTTP-Transport: Default aus, HTTPS-/Proxy-/Host-/Origin-Prüfung, reine Bearer-Anmeldung, ungültige und abgelaufene/widerrufene Schlüssel, Rollenwechsel, beide SDK-Protokollwege, 23/61 Werkzeuge, Rechte-/Projektgrenzen, ETags, lokale Dateipfadsperre, Bodylimit und verbotene Batches. Lang laufende und abgebrochene Aufrufe bleiben bis Arbeitsende begrenzt. GUI-Tests prüfen Adminschalter und erhaltene Schlüssel; bestehende API-/Assistententests sichern weiterhin die manuelle Einzelprüfung.

Der Katalogtest prüft ab MCP 3.16.1 bereits den ersten Remote-Abruf auf 61 beziehungsweise 23 eindeutige Werkzeuge ohne Folgeseiten, unveränderte Schemas gegenüber STDIO, die Grenze von 128 KiB, bestehende Cursor und weiterhin kleine lokale Seiten. Zusätzlich im tatsächlichen Codex-Client den vollständigen Online-Katalog prüfen; ein Testhelfer, der Folgeseiten automatisch zusammenführt, reicht dafür nicht.

HTTPS-Terminierung wird im Integrationstest durch einen vertrauten Testproxy nachgebildet. Das ersetzt keine Zertifikats-/Proxy-/Verbindungsprüfung auf dem Ziel-VPS. Browserprüfung der Remote-Konfiguration und tatsächlicher Online-Rollout werden getrennt nachgewiesen.

### Nachweis zur Versionsanhebung 0.3.1

Die Versionsanhebung ändert Paket-/Lock-Version und Dokumentation, keine Fachlogik oder Abhängigkeiten. Der identische beta.10-Funktionsstand wurde mit 365 Anwendungstests, acht Sicherungstests und zwei Vertragsprüfungen geprüft. Für 0.3.1 Paketkonsistenz, unveränderte Fachdateien, Syntax, `docs:check` und gezielte Vertrags-/Startprüfungen nachweisen. Eine erneute fachliche oder Browserabnahme wird daraus nicht abgeleitet.

## Standardprüfungen

`scripts/obo-plm-dimensions.test.js` prüft OBO-PLM-Maßtabellen, Artikel-/Quellenbindung, fehlende Einheiten, abweichende Achsen/Werte, fremde oder widersprüchliche Seiten, technische statt erfundener Datenfragen, gezielte V9-Wiederaufnahme und echte API-/MCP-Aufrufe mit erhaltenen Bestandsfreigaben. Optional kann ein privat bereitgestelltes Original-PDF über `EDOKU_OBO_TEST_PDF` gegen seine bekannte Prüfsumme erneut geprüft werden; es gehört nicht zum öffentlichen Repository oder Docker-Abbild.


`scripts/firestop-documentation.test.js` prüft automatische herstellerunabhängige Anforderungen im echten API-/MCP-Weg sowie die GUI-Arbeitsliste, schreibfreie Abrufe bestehender Aufträge, Systemwechsel und Deaktivierung, erhaltene Bestandsfreigaben, Kennungskonflikte mit atomarem Rollback sowie getrennte Kanal-/Funktionserhalt-Fakten statt unpassender Schottmaße. Bestätigte, unbekannte und veraltete Einbaufakten werden getrennt behandelt.


`scripts/zz330-verification-v9.test.js` prüft Handelsname und Produktüberschrift mit Leerzeichen/Markenzeichen, ähnliche Nummern und falsche Produkte, widersprüchliche Namen, Hersteller-/Quellenbindung, Sicherheitsdatenblatt-Abgrenzung, Varianten-/Systemschutz und gezielte Wiederaufnahme alter ZZ330-Sperren. Der echte API-/MCP-Test erzeugt ausschließlich einen offenen Vorschlag im künstlichen Projekt; bestehende Freigabe und Sichtung bleiben erhalten, Systempflichten weiterhin offen.

`scripts/firestop-capture.test.js` prüft den tatsächlichen HTTP-/MCP-Weg für Schottanlage, gezieltes Lesen und Ergänzen: Benutzer-/Projektgrenzen, Rechte, Belegpflicht, Versionskonflikte, konkurrierende Änderungen, Wiederholungsschlüssel, atomare Fehler, erhaltene Foto-/Bestandsfelder und unveränderte bestehende Dateifreigaben. Schema und GUI-Rundlauf prüfen strukturierte Millimeterwerte und unbekannte Angaben. Alle Einbaudaten und Dateien dieser Tests sind künstlich.

```bash
npm ci
npm run check
npm run docs:check
npm run test:maintenance
npm test
```

Node.js 22, Python 3 und die Paketabhängigkeiten werden benötigt. Native Datenbankabhängigkeiten müssen zur Plattform passen. Für Docker dieselbe bereinigte Quellversion verwenden; keine fremden Betriebssystem-Binärdateien als `node_modules` einbinden. Mac-/APFS-Wartungstests werden auf anderen Plattformen ausdrücklich übersprungen; daraus folgt kein nativer Mac-Prüfnachweis.

## Abdeckung

`publisher-verification-v8.test.js` prüft veröffentlichte unquoted HTML-Links und Täuschungsfälle, begrenzte HTML-Projektion, den konkreten PDF.js-Wrapper einschließlich fremder Ziele, Rittal-Schreibweisen, Herstellergrenzen, gezielte Wiederaufnahme und korrekte Fehlerzuständigkeit. Hinzu kommen manueller Verbrauchsmaterial-Ausschluss ohne Datenlöschung sowie der getrennte Vorschlag nach Zurückziehen mit unverändertem Original und neuer Sichtungspflicht. Die explizite Speicherumstellung wird auf künstlichen Daten samt Fremdschlüsseln geprüft.

`npm test` prüft unter anderem API/MCP und Rechte, Projektgrenzen, Material-/Aufgabensteuerung, Artikel-/PDF-Prüfung, manuelle Dateientscheidungen, Löschung/Wiederherstellung, Export, Anmeldung, SQLite und Bestandsschutz. Die Sicherungsprüfungen laufen anschließend mit. `test:maintenance` prüft Vertragsgenerierung und Wartungswerkzeuge.

Die Versionsanzeige wird gegen Paketversion, tatsächliche OpenAPI-Antwort und echten MCP-Handshake verglichen. Dateiprüfung umfasst gesperrte Freigabe ohne Sichtung, einzelne Entscheidung und nächste Datei mit erneut leerer Sichtungsbestätigung. Bereits entschiedene Dateien und andere Projekte müssen erhalten bleiben.

## Oberfläche und Bereitstellung

Suche, Filter, Dialoge, Tastaturbedienung und schmale Ansichten im Browser prüfen. Für erforderliche Fensterbreiten `document.documentElement.scrollWidth <= innerWidth` nachweisen. Lange Versions-/Artikelnamen nicht abschneiden. Nach Softwareupdates tatsächlich laufende Version und ausgelieferte Dateien prüfen; ein bestandener Quelltest belegt keinen Rollout.

Sicherung getrennt wiederherstellen und mit passendem Abbild starten, bevor eine bestehende Installation gewechselt wird. Integrität, Fremdschlüssel, Projekt-/Dateibestand und Entscheidungen vor/nach vergleichen. Keine künstliche Sichtung oder Freigabe als realer Benutzer ausführen. [Sicherung und Wiederherstellung](UPDATE.md), [Update](UPDATE.md).

[GitHub-Prüflauf für main](https://github.com/loserat/edoku/actions/workflows/local-beta.yml). Lokale Tests, GitHub-Prüfung und tatsächliche Online-/Fachabnahme sind getrennte Aussagen. Persönliche Testlogs und Betriebsnachweise gehören nicht in die öffentliche Dokumentation.

## Stabile Gerätebezüge und Folgeaufgaben

`stable-device-workflow.test.js` prüft Speichern mit Positionslücken, Sortierung/Löschung, Nummernreserve und Vorlagen, eindeutige Reparaturvorschau, Mehrdeutigkeit, Versionskonflikte, veränderte PDF-Bytes, unveränderte Originalfreigaben und Reparaturprotokoll. API und echter MCP-Transport werden mit künstlichen Projekten geprüft. Dazu gehören gezielte Artikel-/Positionsfilter, Ursachen/Wiederaufnahmebedingungen und optionale kompakte Folgeantworten einschließlich Rechtebegrenzung. Reale Projektdateien werden dabei weder gesichtet noch freigegeben.

Auf macOS und Linux getrennt passende native Abhängigkeiten verwenden. Ein zu kleiner temporärer Testbereich kann die reguläre Speicherreserve auslösen (HTTP 507); die Produktionsgrenze hierfür nicht herabsetzen. Linux-Läufe ersetzen keine Mac-/APFS-Prüfungen.

## Materialausnahmen und alte Doppelbezüge

`material-scope-duplicates.test.js` prüft alle drei manuellen Materialabschlüsse über API und echten MCP-Transport: gespeicherte Belege, Zeilenziele, zusätzliche Leserechte, Versionskonflikte, atomare Fehlerfälle, zurückgestellte Antworten, aktive Geräte und unveränderte Wiederholungen. Wiederaufnahme und neuere Antworten dürfen alte Entscheidungen nicht still überschreiben. Quellzeilen, Geräte, Dateistatus und historische Wartezustände bleiben erhalten; erledigte Materialfragen werden aus aktuellen Sperren entfernt.

Die Referenzprüfung umfasst gültige Anker, alte/aktuelle Doppelbezüge, mehrere reale Instanzen, Variantenkonflikte und mehrere alte Ursprünge mit demselben Ziel. Gemischte Reparatur-/Entfernungsaktionen werden ohne verschobene Indizes angewendet. Originalbytes, ursprüngliche Freigabe und vollständiges Vorher-/Nachher-Protokoll werden verglichen; manipulierte Bytes und veraltete Vorschauen werden abgewiesen. Batchgrenzen bleiben wirksam. Keine tatsächlichen Benutzerfreigaben werden dabei simuliert.

## Fortschritt, Blocker und Erklärungs-PDFs

`documentation-progress.test.js` prüft getrennte Daten-/Originalzähler, Unabhängigkeit von generierten PDFs, Rundung unter 100 bei offenen Pflichten, offene Fakten sowie einen echten API-/MCP-Ablauf mit gleichzeitigem technischen Blocker und Dateivorschlag. Ein unabhängiger weiterer Artikel muss wieder `continue` liefern; Geräte und Dateientscheidungen bleiben unverändert. `navigation-progress.test.js` prüft Anmeldung, Projektgrenzen, Dashboardgleichheit und unmittelbare Revisionsänderungen.

`declaration-pdf.test.js` prüft Standard-/Individualtexte, wiederholtes Zusammenführen, mehrere Leistungsbereiche, fehlende Angaben, erhaltene Vorgängerdateien und vollständige mehrseitige Inhalte. PDF-Seiten zusätzlich visuell mit künstlichen Daten prüfen. Keine echten Projektdateien für Tests freigeben oder neu erzeugen.

## Herstellerprüfung V11

`online-verification-v11.test.js` prüft veröffentlichte Fränkische-Indexpfade, erhaltene Downloadlabels, exakte verlinkte Produktseiten ohne Vorgänger-Gleichsetzung, englische Katalognummern und negative Hersteller-/Variantenfälle. Ein echter API-/MCP-Test belegt den gezielten Link-Folgeaufruf, unveränderte Geräte/Dateien und erhaltene ursprüngliche Recherchebelege. Ein erneut gespeicherter V11-Blocker darf keine Wiederholungsschleife erzeugen. Reale Originalquellen zusätzlich getrennt vom Projekt nachprüfen, keine Testfreigaben im Bestand erzeugen.

## Selbstständige Agentenabläufe

`node --test scripts/context-free-workflow.test.js` prüft erledigte Sammelfragenteile, ausdrücklich weiter notwendige Bestätigungsfragen, einmalige Quellenabgleiche, Befund-/Versionskonflikte, neue Evidenz statt Wiederholung und kleine bestätigte Schreibantworten bei großen Aufträgen. Verwendet ausschließlich getrennte künstliche Projekte. Werkzeugaufrufe und Antwortbytes werden gemessen; ohne Modellaufruf werden keine Modell-Tokens geschätzt. Ein solcher Protokolltest ist kein Nachweis einer erfolgreichen Recherche beliebiger echter Herstellerunterlagen oder einer fachlichen Anlagenabnahme.


## Trennstreifen und Druckvorschau

`npm run test:exports` umfasst `separator-printing.test.js`: eigenständiger Node-/Browserkern, tatsächliche Papiermaße, Kapitelreihenfolge und Auswahlfehler; echte native/A4-PDFs einschließlich ungerader Resthälfte, langer Titel, optionaler Logos/Projektangaben und unterdrückter Fußzeile. Fehler müssen vorhandene Dateien unverändert lassen; erfolgreiche Neuausgabe muss die Vorgängerdatei erhalten. Der GUI-Test prüft Anmeldung, CSRF-/Projektversion, Auswahl vor Speicherung, gespeicherte Optionen ohne dauerhafte Kapitelauswahl und unveränderte Projektdaten.

Zusätzlich die Oberfläche mit künstlichen Daten in schmalen und hohen Ansichten prüfen: Vorschauseiten, Auswahl aller/keiner Kapitel, direkt wirksame Beschriftung, Verwerfen, getrennt scrollbare Optionen und erreichbare Ausgabeaktion. Erzeugte PDFs rendern und visuell prüfen; Browser-/Exporttests ersetzen keinen Probeausdruck am tatsächlich verwendeten Drucker.


## Aufrechte Ordnerrücken-Vorschau

`export-counting.test.js` prüft die eigenständige Vorschaugeometrie für beide Avery-Formate und beide Beschriftungsrichtungen: aufrechte Einzelflächen, Original-Feldnummern, gültige Bogengrenzen und unveränderte Druckprofile. Vorhandene PDF- und GUI-Tests prüfen weiter Druckpositionen, ausgelassene Felder und gespeicherte Druckoptionen.

Im Browser zusätzlich den sofort sichtbaren vollständigen Bogen, direkte Feldauswahl, Zoom/Einpassen und Größenwechsel prüfen. Die Inhalte müssen aufrecht bleiben, die Auswahl eines verbrauchten Feldes muss dieselbe Original-Feldnummer betreffen. Zoom darf keine Speicherung auslösen; die GUI darf keinen Dropdown zum Ansichtswechsel enthalten. Überbreite Vergrößerungen müssen im Vorschaufenster erreichbar bleiben, ohne horizontalen Seitenüberlauf; Verwerfen und Neuaufruf stellen den vollständigen Blattbogen wieder her. PDF-Ausrichtung bleibt unabhängig von der Ansicht.


## Fixierte Untermenüs

Export und eine lange Einstellungsseite tatsächlich vertikal scrollen und im Browser prüfen, dass das Untermenü unterhalb der sichtbaren Hauptleiste bleibt. Große und schmale Fenster sowie einen Größenwechsel bei gescrollter Seite prüfen; bei mehrzeiliger Kopfzeile dürfen die Leisten nicht überlappen. Horizontaler Menüscrollbereich, ausreichender Abstand für Sprungziele und unveränderte Tabwechsel beachten. Sicherheitsprotokoll verwendet dieselbe Einstellungsleiste. Reine Browserprüfung mit künstlichen Daten, keine echten Einstellungen zur Layoutprüfung speichern.


## Assistenten-Untermenü und Fragmentaktualisierung

`documentation-workflow.test.js` prüft die Untermenüs aller fünf Assistentenansichten außerhalb der Arbeitsfläche, genau eine Leiste und die aktive Markierung. Arbeitslistenfragmente müssen aktuelle Zähler mitliefern und dürfen weder Dateisichtung noch Freigabe auslösen. Zusätzlich im Browser den Settings-Dialog, einen künstlichen Dateivorschlag und die Aktualisierung nach einer Einzelentscheidung ohne Seitenneuladung prüfen. Menü bei Scrollen und Fenstergrößenwechsel sichtbar halten; keine zusätzliche Leiste im Prüf-Frame. Reale Daten bleiben dabei unangetastet.


## Lange Avery-Ordneretiketten

`export-counting.test.js` prüft zusätzlich L4758 / 38 × 297 mm und L4759 / 61 × 297 mm: tatsächliche A4-PDFs über mehrere Bögen, Drucktexte und Logos innerhalb belegter Spalten, leere abgewählte Felder, Rotation und mittige Ausrichtung in beiden Leserichtungen, proportionale Tabellenzeilen sowie unveränderte Profile. Der echte GUI-POST muss beide Formatkeys speichern, nach erneutem Öffnen auswählen und PDFs des gewählten Formats erzeugen. Vorschau und PDF nutzen denselben Kern; keine stille Rückkehr zum Kurzformat. Technische Prüfungen ersetzen keinen physischen Probeausdruck.

Die Langformat-Tests prüfen zusätzlich tatsächliche Text- und Logo-Mittelpunkte relativ zur nutzbaren Fläche sowie Textgrenzen vor der Griffloch-Sicherheitszone. Die Lochmarkierung folgt der rotierten Vorschau, wird im PDF aber nicht gedruckt.


## Abnahme und Einweisung

`project-protocols.test.js`: echte zweitseitige Protokoll-PDFs mit vorausgefüllten Projekt-/Firmendaten und offenen Ereignis-/Signaturfeldern. Allgemeines Projekt-Datum nicht als Termin verwenden. Fachunterkapitel und allgemeine Kapitelvorlage ohne Duplikate, mehrere mehrdeutige Ziele und falsche Dateitypen prüfen. Original-PDF bei Regeneration und tatsächlichem Gesamt-PDF-Export vorziehen, Quellbytes unverändert erhalten, fehlendes Original nicht durch Entwurf verdecken. Echter GUI-Upload sowie Agentenvorschlag und künstliche manuelle Einzelprüfung mit getrennten Fixture-Daten; ungeprüfter Vorschlag ersetzt keine Vorlage, Übernahme ohne Sichtung bleibt gesperrt.

## Schneider-Produktkopf V14

`scripts/schneider-product-header.test.js` prüft Artikelüberschrift, Herkunft und exakt gebundenen PDF-Endpunkt inklusive falscher Nachbarartikel/Suffixe, fremder Hosts, Skripte und fehlender Links. API/MCP-Integration mit künstlichen Daten prüft Linkermittlung, echte PDF-Extraktion, Ablehnung eines fremden Artikels sowie ausschließlich offene Dateivorschläge bei erhaltenen Geräten und Anhängen.

## Kandidatenauswahl

`scripts/article-candidates.test.js` nutzt ausschließlich künstliche Daten für Kandidatenbegrenzung, vertrauenswürdige Herstellerquelle, ETags, Benutzer-/Projekt-/Scope-Grenzen, idempotente Wiederholung, Unknown-/None-Entscheidungen und deren Historie, geschützte Altbezüge, sichere Wiederanwendung einer gespeicherten Wahl, alte Artikelziele und begrenzte Kandidatenrecherche. API und echter MCP werden aufgerufen; falsches Original muss blockieren und eine andere explizit gewählte passende Unterlage ausschließlich pending bleiben. GUI-Tests prüfen die eigenständige Entscheidung, CSRF-/Projektbezug und null Dateifreigaben. Der frühere Katalogumfang ist im aktuellen Vertrag gezielt auf 61 (23 Lesen / 38 Schreiben) angehoben; historische Testnachweise bleiben unverändert.


`source-routing.test.js` prüft Hersteller-Hostgrenzen, einmalige gezielte Wiederaufnahme, historische Strukturzuordnung ohne Inhalts-/Importbestätigung, erhaltene NIEDAX-Maßkonflikte sowie OBO-Zusatzoriginale durch HTTP/MCP und die gesonderte GUI-Einzelfreigabe. Geänderte Zusatzbytes dürfen keine Übernahme erlauben; vorhandene Gerätewerte und historische Antworten bleiben erhalten. Alle Testdaten sind künstlich.

### Umfang vor Gesamtfortschritt

`scripts/documentation-progress.test.js` prüft den leeren Start ohne Gesamtwert, unvollständige/vollständige Materialerfassung, manuelle Geräte und Schotts, leere Vorlagen, historische Muster sowie die Rücknahme des Umfangs. `scripts/navigation-progress.test.js` prüft die tatsächlichen GUI-, Status- und MCP-Antworten, den Übergang zum bekannten Umfang, Projektwechsel und den Navigationscache. Ein Browser-Skripttest kontrolliert, dass ein alter Prozentwert entfernt und erst bei bekanntem Umfang wieder angezeigt wird. Tests verwenden ausschließlich getrennte künstliche Projekte; Lesen und Anzeige erteilen keine Dateifreigabe.

### Feinere Materialgruppen

`material-exclusions.test.js` prüft die getrennten Klemmenarten, Schraubsicherungen, Kabelschuhe/Pressverbinder, Schaltermaterial, Verlegesysteme und Kleinverbrauchsmaterial einschließlich negativer System-/Brandschutzfälle. API und echter MCP speichern neue Optionen, bewahren alte Werte/Dateien und sperren neue ausgeschlossene Positionen. Alte dreiwertige Clients und gespeicherte Regelversion 1 bleiben kompatibel; CSRF, Projektversion und Historie werden geprüft. Neue GUI-Auswahl ist auch ohne Auftrag verfügbar. Tests laufen mit künstlichen Daten und begrenzten Containerressourcen, nicht auf den aktiven Projekten.

## Projektauswahl und öffentliche Startdateien

`scripts/project-navigation.test.js` prüft die gemeinsame Bearbeitungsansicht, Projektwechsel und Schutz alter Formulare, eine reine GET-Neuanlage ohne Seiteneffekt sowie den ausschließlich für Systemadmins sichtbaren Reset-Link. Die Integration-Fixture generiert `data/`, `config/` und `templates/` aus den Code-Defaults; lokale ignorierte Originale sind keine Testdaten. Die vollständige Veröffentlichung wird zusätzlich aus einem bereinigten Git-Baum geprüft.

## Mandanten und persönliche Unterschriften

`tenant-core.test.js`, `tenant-sharing.test.js` und `creator-profile.test.js` prüfen getrennte Altübernahme, gezielte Firmenzuordnung, gemeinsame Originalprojekte, Fremdmandanten-/Viewer-/Tokenbegrenzung sowie persönliche Daten und Dateisichtungen. Hintergrundexporte prüfen Anforderer und Rechteentzug erneut. `signature-pdf.test.js` prüft optionale echte Rasterbilder und unveränderte externe Originale. `audit-log-gui.test.js` und `attachment-drop.test.js` decken Logdarstellung, unveränderte Ereignisse und den bewusst bestätigten geschützten Dateiimport ab. Alle fachlichen Tests verwenden künstliche Daten. Browsernachweise und Betriebs-/Wiederherstellungsproben separat dokumentieren.

## Betriebskarteien BK01/BK02

`scripts/betriebskarteien.test.js` prüft gemeinsame projektbezogene Daten ohne erfundene Rollen/Fristen, stabile Anlagenkennungen, eindeutige Ziele einschließlich alter Titel und importierter Originale, tatsächliche Kapitelverweise, mehrseitige Tabellen und vollständig lesbare lange Inhalte. Isolierte GUI-Tests prüfen Speicherung mit Versionsschutz, echte PDF-Vorschau, offene Vorschläge ohne Dubletten, Lesekonten und synthetische manuelle Einzelübernahme unter Erhalt der bisherigen Originale. Keine realen Projektdaten oder Dateifreigaben werden in Tests verwendet.
