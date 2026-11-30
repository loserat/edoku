# Tests

## Geprüfter Quellstand 0.3.3-beta.12

Der bereinigte Veröffentlichungsstand vom 30.11.2026 wurde getrennt mit künstlichen Daten geprüft: 422 Anwendungstests, davon 421 bestanden und ein bestehender optionaler Hersteller-Downloadtest übersprungen; keine Fehler. Zusätzlich zwei API-/MCP-Dokumentationstests, fünf Speicherpflegetests, acht Sicherungstests und acht MCP-Startertests bestanden. Syntax für 213 JavaScript-Dateien / 50 Templates und generierter Vertrag aktuell.

Browser- und PDF-Prüfungen der betroffenen Oberflächen erfolgten in getrennten künstlichen Umgebungen. Der Stand ist keine tatsächliche Druckabnahme, Safari-Vollabnahme oder fachliche Anlagenfreigabe. Quellprüfung, gebautes Abbild, lokale Aktivierung und Online-Deployment getrennt nachweisen.

Die Ordnerrücken-Prüfung umfasst eingebettete Firmenlogo-Bildressourcen, Abschalten des Logos, beide tatsächlichen PDF-Textrotationen und Textkoordinaten innerhalb der gewählten Etiketten für beide Formate. Lange Titel und fehlende Logo-Dateien dürfen keine zusätzlichen Etiketten/Seiten erzeugen. GUI-POST speichert Textausrichtung und Logooption unter dem bestehenden Formularschutz.

`scripts/export-counting.test.js` prüft die Ordnerrücken-Feldauswahl über den echten GUI-POST einschließlich CSRF-/Projektversionsschutz. Abgewählte Felder bleiben in beiden Avery-Formaten auch über mehrere Bögen ohne PDF-Inhalt; Ordnernummern bleiben vollständig und fortlaufend. Ungültige Auswahl erhält Einstellungen und vorhandenes PDF. Die Auswahl wird nicht dauerhaft gespeichert; bestehende Projektinhalte bleiben erhalten.

`scripts/review-original-verification.test.js` reproduziert mit künstlichen PDFs einen veränderten Herstellerdownload nach der Einreichung. Der echte GUI-Weg muss die gesichtete Originaldatei mit gleicher Prüfsumme übernehmen können; fehlende Sichtung, ein verfälschter Prüfnachweis und eine andere Geräteposition bleiben gesperrt. Keine echte Datei wird dabei gesichtet oder freigegeben.

`scripts/source-blockers-v13.test.js` prüft Produktkopf und zeilengebundene Original-Links einschließlich fremder Nachbarartikel, markengebundene Quellen, vollständige Modellcode-Suffixe, Original-PDF-Kennzeichnungen, einmalige Wiederaufnahme älterer Befunde und unveränderte HTTP-/Adresssperren. Der API-/MCP-Test mit künstlichen Daten verwendet die echte PDF-Extraktion und weist nach, dass neue Dateien ausschließlich offene Vorschläge bleiben. Reale Herstellerquellen zusätzlich in getrennten Prüfumgebungen kontrollieren; deren Erreichbarkeit ist keine dauerhafte Zusage.

Automatisierte Prüfungen verwenden künstliche Projekte oder getrennte Kopien. Keine aktive Datenbank oder echte Uploadordner an Testcontainer binden. Technische Tests ersetzen keine fachliche Anlagenfreigabe, Druckabnahme oder Prüfung der tatsächlichen Installation.

`scripts/diagnosis-fixes.test.js` prüft stabile Fortschrittswerte beim Aufteilen identischer Artikelziele, zielbezogene Einzelabrufe über API und echten MCP, ausführbare Folgepläne trotz historischer Referenzsperre und eine nur nach eindeutiger Benutzerbestätigung zulässige Herstellerkorrektur. Positive Zubehör-PDF-Prüfung mit echter Textextraktion erzeugt ausschließlich einen Vorschlag. Falsche Varianten, widersprüchliche Hersteller, ungeprüfte Herkunft, manipulierte Belege und unklare/negative Antworten bleiben gesperrt. Kein Zugriff auf aktive Projekte.

`node --test scripts/attachment-photo-types.test.js` prüft getrennte Fotolisten ohne lesende Bestandsänderung, GUI-Wechsel der Fotoart, Sperre für verknüpfte Schottfotos sowie erhaltene Datei- und Mehrfachbezüge nach Änderungen über GUI und einen echten MCP-Aufruf. Die vorhandene Brandschutz-Fotoprüfung und der PDF-/ZIP-Ende-zu-Ende-Test bleiben ergänzende Exportprüfungen.


## Remote-MCP ab 0.3.3-beta.1

`npm run test:remote-mcp` prüft mit künstlichen Konten den echten HTTP-Transport: Default aus, HTTPS-/Proxy-/Host-/Origin-Prüfung, reine Bearer-Anmeldung, ungültige und abgelaufene/widerrufene Schlüssel, Rollenwechsel, beide SDK-Protokollwege, 22/58 Werkzeuge, Rechte-/Projektgrenzen, ETags, lokale Dateipfadsperre, Bodylimit und verbotene Batches. Lang laufende und abgebrochene Aufrufe bleiben bis Arbeitsende begrenzt. GUI-Tests prüfen Adminschalter und erhaltene Schlüssel; bestehende API-/Assistententests sichern weiterhin die manuelle Einzelprüfung.

Der Katalogtest prüft ab MCP 3.16.1 bereits den ersten Remote-Abruf auf 58 beziehungsweise 22 eindeutige Werkzeuge ohne Folgeseiten, unveränderte Schemas gegenüber STDIO, die Grenze von 128 KiB, bestehende Cursor und weiterhin kleine lokale Seiten. Zusätzlich im tatsächlichen Codex-Client den vollständigen Online-Katalog prüfen; ein Testhelfer, der Folgeseiten automatisch zusammenführt, reicht dafür nicht.

HTTPS-Terminierung wird im Integrationstest durch einen vertrauten Testproxy nachgebildet. Das ersetzt keine Zertifikats-/Proxy-/Verbindungsprüfung auf dem Ziel-VPS. Browserprüfung der Remote-Konfiguration und tatsächlicher Online-Rollout werden getrennt nachgewiesen.

## Nachweis zur Versionsanhebung 0.3.1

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

Sicherung getrennt wiederherstellen und mit passendem Abbild starten, bevor eine bestehende Installation gewechselt wird. Integrität, Fremdschlüssel, Projekt-/Dateibestand und Entscheidungen vor/nach vergleichen. Keine künstliche Sichtung oder Freigabe als realer Benutzer ausführen. [Betrieb](BETA_BETRIEB.md), [Update](UPDATE.md).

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
