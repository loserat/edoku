# edoku

**Elektrodokumentation mit Doku-Assistent, API und MCP.**

edoku verbindet Projektstammdaten, Gerätelisten, Brandschutz und technische Unterlagen zu einer geordneten PDF-/ZIP-Dokumentation. Du arbeitest in der Weboberfläche oder verbindest einen Agenten wie Codex über den integrierten **MCP-Server**. edoku gibt den Projektaufbau und die nächsten Aufgaben vor; der Agent ergänzt belegte Informationen und schlägt passende Herstellerunterlagen vor.

**Version `0.8.10`** · HTTP-API `3.31.0` / MCP `3.32.0` · **61 MCP-Werkzeuge** · Docker und SQLite.

[![Prüfung für main](https://github.com/loserat/edoku/actions/workflows/local-beta.yml/badge.svg?branch=main)](https://github.com/loserat/edoku/actions/workflows/local-beta.yml)

> Jede neue Datei bleibt ein Vorschlag, bis du sie in der GUI einzeln angesehen und manuell freigegeben hast. Ein Agent kann diese Freigabe nicht übernehmen. Softwaretests ersetzen keine fachliche Anlagenabnahme.

Die Firma bildet einen Mandanten mit gemeinsamen Projekten, Firmendaten und Logo. Erstellerdaten und optionale Unterschrift gehören zur jeweiligen Person; die Unterschrift wird nur nach ausdrücklicher Auswahl in eigene Formulare eingefügt. Neue Benutzer lassen sich gezielt einer Firma zuordnen. Bestehende Konten und Projekte werden nicht ungefragt zusammengelegt.

## Mit einem Agenten über MCP arbeiten

1. **edoku starten und Zugriff einrichten:** Unter Einstellungen → API/MCP die Integration aktivieren und einen eigenen API-Schlüssel mit den benötigten Rechten anlegen. Möglichst auf die gewünschten Projekte begrenzen.
2. **MCP-Client verbinden:** Codex oder einen anderen Client über den lokalen edoku-MCP-Adapter oder direkt per HTTPS-URL anbinden. Serveradresse, Schlüssel und freigegebenen Dokumentordner ausschließlich in der privaten Clientkonfiguration speichern. [Einrichtung mit Docker und Codex](docs/CODEX_DOCKER_MCP.md).
3. **Materialliste bereitstellen:** Dem Agenten das Zielprojekt und die neue Materialliste geben. Er beginnt mit `edoku_next_action`, folgt edokus Aufgabensteuerung und bündelt notwendige Rückfragen im Chat.

Der Agent kann Material zuordnen, Geräte und Leistungsbereiche pflegen, Herstellerdatenblätter und erforderliche Anleitungen recherchieren, PDFs auf Artikel-/Variantenpassung prüfen lassen und Dateien zur manuellen Prüfung vorschlagen. Gespeicherte Fakten und Entscheidungen erlauben die Fortsetzung in einem neuen Chat. Offene Freigaben blockieren keine unabhängige Recherche.

Quellen- und Datenblattprüffehler können einen gezielten Folgeaufruf liefern. Damit hält der Agent den Befund fest und arbeitet mit anderen Artikeln weiter. Fehlende Unterlagen oder unklare Varianten bleiben sichtbar; passende PDFs benötigen weiterhin deine manuelle Einzelprüfung.

Die Produktprüfung berücksichtigt auch eindeutig zugeordnete Telegärtner-Tabellen mit aktueller und alter Bestellnummer in derselben Zelle. Varianten bleiben an die jeweilige Produktzeile gebunden; die manuelle Einzeldateifreigabe bleibt erforderlich.

Der MCP-Adapter verwendet dieselbe geschützte HTTP-API wie andere Integrationen. 23 Werkzeuge lesen, 38 bearbeiten im Rahmen des API-Schlüssels. Gezieltes Löschen, Wiederherstellung und Projektreset haben eigene Schutzregeln und benötigen einen ausdrücklichen Auftrag. **edoku startet selbst keinen eingebauten KI-Agenten.** Der Client führt die von edoku berechneten Schritte aus und benötigt für Recherchen Zugriff auf die Herstellerquellen. Für den VPS gibt es einen standardmäßig ausgeschalteten Remote-Zugang unter `/mcp` mit bestehendem Bearer-API-Schlüssel. OAuth wird nicht angeboten. [Remote-Einrichtung](docs/CODEX_DOCKER_MCP.md#remote-mcp-auf-dem-vps).

[Anbindung und Ablauf](docs/API_MCP.md) · [Manuelle Dateiprüfung](docs/DOKU_ASSISTENT.md).

## Einstieg

**Für Anwender:** [Bedienungsanleitung](docs/BEDIENUNGSANLEITUNG.md) · [Funktionsüberblick](#funktionen) · [Vereinfachter Doku-Assistent](docs/DOKU_ASSISTENT.md).

**Für Betrieb und Entwicklung:** [Installation](INSTALL.md) · [Coolify](docs/COOLIFY.md) · [Dokumentationsübersicht](docs/README.md) · [Release Notes](docs/RELEASE_NOTES.md).

[**Siebenseitiges Beispiel-PDF auf GitHub ansehen**](https://github.com/loserat/edoku/blob/main/docs/beispiele/edoku-beispieldokumentation.pdf)

## Aktueller Funktionsumfang

- **Projektübersicht:** Alle eigenen Projekte mit Dokumentationsstand, fehlenden Angaben/Unterlagen, Rückfragen und wartenden Einzelprüfungen. Suche, Aktiv-/Archivfilter und direkte Einstiege; unbekannter Umfang bleibt ohne Prozentwert.
- **Aufgabensteuerung:** Materialquelle, eindeutige Artikel, gespeicherte Antworten und Ausschlüsse berücksichtigen. Konkrete nächste Aktionen und technische Blocker getrennt liefern; Angaben, freigegebene Originale und PDF-Ausgabe getrennt zählen.
- **Artikel- und Dokumentauswahl:** Aktuelle Projektangabe und bis zu drei belegte Alternativen direkt vergleichen; Quellen und Originalbelege sind erreichbar. Nach einer gespeicherten Entscheidung folgt die nächste offene Auswahl. „Keiner passt“ und „Weiß ich nicht“ bleiben gespeichert. Artikelzuordnung, tatsächlicher Einbau, technische PDF-Prüfung und manuelle Dateifreigabe bleiben getrennt.
- **Herstellerunterlagen:** Produktseite, Original-PDF, Artikelnummer und Variante prüfen. Bereits gespeicherte geprüfte Originale bei der manuellen Freigabe berücksichtigen; eine Quellenregistrierung allein bestätigt keinen Artikel.
- **Anhänge und Prüfung:** Kompakte scrollbare Dateilisten, getrennte Fotos und Brandschottungsfotos, zentrierte Dialoge und klare Prüfreihenfolge. Jede Datei weiterhin einzeln sichten und manuell freigeben.
- **Abnahme und Einweisung:** automatisch vorbereitete Protokollvorlagen; passende hochgeladene Original-PDFs haben im Export Vorrang. Termine, Ergebnisse und Unterschriften werden nicht erfunden.
- **Ordneretiketten:** Format und Textausrichtung direkt über Symbole auswählen. A4-Layoutvorschau, manuelle oder seitenbasierte Anzahl, frei wählbare Druckfelder sowie Firmenlogo und mittige Beschriftung längs oder quer zum Rücken. Unterstützte Klebeetikettenmaße: 61 × 192, 38 × 192, 61 × 297 und 38 × 297 mm; Griffloch bei Langformaten freihalten.

Die Entwicklungsnachweise verwenden künstliche Daten oder getrennte Kopien. Sie ersetzen keine fachliche Anlagenabnahme oder tatsächliche Druckprüfung. Quellstand, Tests, Docker-Abbild, lokale Aktivierung und Online-Deployment sind getrennte Zustände. Für bestehende Installationen gilt die [Update-Anleitung](docs/UPDATE.md); aktuelle Prüfungen und Grenzen stehen unter [Tests](docs/TESTS.md).

## Einblick

| Projekt und nächster Arbeitsschritt | Export prüfen, bevor er versendet wird |
| --- | --- |
| [![Projektübersicht mit Erfassungsstand und Arbeitsschritten](docs/screenshots/uebersicht.jpg)](docs/screenshots/uebersicht.jpg) | [![Exportprüfung mit getrennten Datei- und Seitenzählern sowie fehlenden Unterlagen](docs/screenshots/zip-export.jpg)](docs/screenshots/zip-export.jpg) |

Aufnahmen der Anwendung, ausschließlich mit künstlichen Testdaten. Das Beispiel enthält bewusst fehlende Unterlagen: **33 vorhandene von 48 geplanten Einzel-PDFs, 35 tatsächliche Seiten**. Ein erstellter Export ersetzt keine Vollständigkeitsprüfung. [Screenshots und Herkunft](docs/screenshots/README.md).

## Vom Projekt zur Dokumentation

Der **Doku-Assistent** zeigt offene Punkte eigener Aufträge direkt. Der verbundene MCP-Agent recherchiert Herstellerunterlagen und stellt echte Rückfragen im Chat. Vorbereitete Dateien bleiben außerhalb der Projektanhänge, bis du sie einzeln geöffnet, gesichtet und ausdrücklich übernommen hast. Dauerhafte PDF-/ZIP-Aufträge warten auf fehlende Angaben und Dateientscheidungen. edoku startet selbst keinen KI-Prozess. [Ablauf und Grenzen](docs/DOKU_ASSISTENT.md).

1. **Projekt auswählen oder anlegen:** Stammdaten, Auftraggeber und Objektstruktur erfassen.
2. **Leistungsbereiche festlegen:** Passende Gerätelisten und Dokumentvorgaben auswählen.
3. **Inhalte ergänzen:** Geräte erfassen, Pläne und Nachweise importieren, Brandschutzfotos zuordnen.
4. **Matrix und PDFs prüfen:** Ausgabeumfang, Kapitel, Pflichtunterlagen und Vorschau kontrollieren.
5. **Export erstellen und freigeben:** Gesamt-PDF, Kapitel-ZIP und Reihenfolgeprotokoll prüfen; fehlende Quellen ergänzen und erneut erzeugen.

Die [bebilderte Bedienungsanleitung](docs/BEDIENUNGSANLEITUNG.md) erklärt jeden Schritt, die Zähler, häufige Fehler und den Unterschied zwischen Dokumentations-ZIP, Projektpaket und Vollsicherung.

## Funktionen

| Bereich | Was edoku unterstützt |
| --- | --- |
| Projekte | Mehrere eigene Projekte, Arbeitskontext, Stammdaten, Stockwerke und Archivstatus |
| Dokumentenmatrix | Ausgabeauswahl, Pflichtkennzeichnung und gemeinsame Kapitelstruktur |
| Gerätelisten | Positionen je Leistungsbereich, Hersteller/System/Typ, Vorlagen und Zuordnung von Bedienungsanleitungen |
| Anhänge | Pläne, Messprotokolle, Nachweise, PDFs und Bilder nach Kategorien |
| Brandschutz | Schottungen, Foto-1-/Foto-2-Zuordnung und Warnungen bei fehlenden referenzierten Dateien |
| PDF und ZIP | Inhaltsverzeichnis, Deckblätter, Formulare, Listen, Gesamt-PDF, Kapitelordner und Reihenfolgeprotokoll |
| Druckhilfen | Separate Trennstreifen sowie Ordnerrücken für vier Avery-Formate (L4758, L4759, L4760, L4761) |
| Konten | Eigene Projektbereiche, Rollen, Kontosperre und standardmäßig geschlossene Registrierung |
| Oberfläche | Helle/dunkle Darstellung, gemeinsame Navigation und konfigurierbare Themes |
| Betrieb | Eingebettetes SQLite, fünf dauerhafte Datenordner, Sicherheitsprotokoll und geprüfte Sicherungswerkzeuge |

## Lokal mit Docker starten

Für eine **neue lokale Testinstallation in einem neuen Verzeichnis**. Vor dem ersten Start den [eigenen Erstzugang und die Dateirechte](INSTALL.md#eigener-erstzugang-und-bestehende-konten) einrichten. Docker startet im Produktionsmodus und legt ohne eigene Zugangsdaten keine neue Datenbank an:

```bash
git clone --branch main https://github.com/loserat/edoku.git edoku-test
cd edoku-test
# Jetzt den Erstzugang gemäß INSTALL.md privat einrichten.
docker compose up -d --build
```

Danach [http://localhost:3000](http://localhost:3000) öffnen. Der Port muss frei sein. Die Einrichtung eines eigenen Erstkontos und die Alternative ohne Docker stehen in [INSTALL.md](INSTALL.md). Öffentlich erreichbare Neuinstallationen mit einem eigenen Erstkonto einrichten; Anleitung: [Coolify](docs/COOLIFY.md).

**Vorhandene Installation?** Zuerst [Update und Datenerhalt](docs/UPDATE.md) lesen und vollständig sichern. Ein neuer Checkout darf die bestehende Datenablage nicht ersetzen. Keine Volumes oder Datenbankdateien zum Zurücksetzen löschen.

## Coolify und Datenbank

Der mehrstufige Docker-Build enthält Node.js 22, die SQLite-Anbindung und Python für Sicherungswerkzeuge. Beim ersten Start einer echten Neuinstallation entsteht `storage/app.db`. Beide SQLite-Stufen werden für neue Installationen aktiviert; bestehende Installationen wechseln nach geprüfter Sicherung ausdrücklich.

Für Coolify **Dockerfile** mit internem Port `3000` oder die separate `docker-compose.coolify.yml` verwenden. HTTPS, eigene Erstzugangsvariablen und dauerhafte Volumes einrichten. Der Healthcheck `/ready` prüft die tatsächliche SQLite-Bereitschaft. Lokal ergänzt `/api/v1` echte Projektzugriffe mit begrenzbaren API-Schlüsseln und einem lokalen MCP-Adapter. Schreibfunktionen umfassen wiederholungssichere Projektanlage, Stammdaten, Gerätepositionen, Bereichs-/System-/Dokumentauswahl und dauerhafte PDF-/ZIP-Aufträge. Jede vorgeschlagene Datei verlangt weiterhin deine Einzelfreigabe in der GUI. Lokale und entfernte Anbindung verwenden denselben Vertrag. Die tatsächlich laufende Version jeder Installation separat prüfen. Die bisherige Demo-API unter `/api` bleibt getrennt erhalten.

[Coolify einrichten](docs/COOLIFY.md) · [SQLite verstehen](docs/TECHNIK.md#lokale-projektspeicherung) · [API und MCP einrichten](docs/API.md)

## Daten erhalten und sichern

Strukturierte Projektdaten, Konten und Sitzungen liegen in SQLite. Fotos, Anhänge und Ausgabedateien bleiben Dateien; globale Vorgaben und Vorlagen bleiben dateibasiert. Zusammen gehören **`data/`, `config/`, `storage/`, `output/` und `templates/`** zur Sicherung. Historische gemeinsame Ausgaben bleiben separat erhalten. Alte Projekt-JSON-Dateien sind nach SQLite-Aktivierung kein aktueller Spiegel.

| Zweck | Richtiger Weg |
| --- | --- |
| Fertige Unterlagen weitergeben | [Gesamt-PDF und Dokumentations-ZIP](docs/BEDIENUNGSANLEITUNG.md#10-gesamt-pdf-und-zip-erstellen) |
| Ein Projekt zur Weiterbearbeitung übertragen | [Projektpaket mit Manifest und Prüfsummen](docs/BEDIENUNGSANLEITUNG.md#projektpakete-und-archive) |
| Ganze Installation einschließlich Konten und Altbestand absichern | [Vollsicherung und getrennte Wiederherstellung](docs/UPDATE.md) |

Eine Kopie auf einem weiteren Datenträger und regelmäßige Wiederherstellungsproben bleiben erforderlich. Private Projekte, Kontodaten, Sicherungen und Laufzeitdateien gehören nicht ins Repository.

## Geprüft und noch offen

- **Automatisiert:** Anwendungstests mit künstlichen Projekten sowie Vertrags-, Sicherungs-, Starter- und Syntaxprüfungen. Die datierten Abnahmen und zusätzlichen Regressionstests stehen unter [Prüfumfang und Grenzen](docs/TESTS.md); ein Testlauf belegt keinen Online-Rollout.
- **Historisch:** Paketprüfung vom 17.11.2026 und damalige Projekt-/Onlineprüfungen sind zeitgebundene Nachweise; sie belegen keinen aktuellen Online- oder Sicherheitsstand.
- **Historisch mit Projektkopien:** Acht bestehende Projekte vor/nach SQLite-Stufe 2 technisch verglichen, einschließlich 249 tatsächlicher PDF-Seiten, Projektpaketen und Rückimporten. Originalbestand erhalten.
- **Historischer Online-Test:** HTTPS, Anmeldung, Speichern/Wiederladen, Erhalt über einen Containerwechsel sowie PDF-/ZIP-Erzeugung auf der Testinstanz geprüft. Das künstliche Projekt meldet 15 fehlende PDF-Quellen; der Export ist fachlich unvollständig. Der Download wurde in dieser Runde nicht unabhängig geprüft.
- **Offen:** Fachliche Abnahme, externe Sicherungsorganisation, physische Druckprüfung, weitere Browser-/Barrierefreiheitsfälle, eigener Benutzer-Passwortwechsel und eine vollständige Betriebs-/Sicherheitsabnahme.

Die Nachweise sind datiert. Ein lokaler Testlauf ist kein GitHub-CI-Lauf. [Prüfumfang](docs/TESTS.md) · [Online-Prüfstand](docs/TECHNIK.md) · [Offene Punkte](docs/TESTS.md)

## Entwickeln und mitmachen

Node.js/Express, EJS, Vanilla JavaScript und CSS bilden die Anwendung. Details stehen in [Technik](docs/TECHNIK.md). Tests in einer getrennten Umgebung mit neutralen Startdaten ausführen, da Exporttests Dateien erzeugen:

```bash
npm run check
npm test
```

Tester und Mitentwickler sind willkommen. Bei Fehlern bitte Schritte, erwartetes Ergebnis, tatsächliche Meldung und Programmstand in einem [Issue](https://github.com/loserat/edoku/issues) angeben. Screenshots vorher auf private Daten prüfen; keine Passwörter oder echten Projektarchive hochladen.

## Weiterführende Dokumentation

[Bedienung](docs/BEDIENUNGSANLEITUNG.md) · [Dokumentationsübersicht](docs/README.md) · [Benutzerverwaltung](docs/BEDIENUNGSANLEITUNG.md#konten-und-berechtigungen) · [Sicherheit](docs/SICHERHEIT.md) · [Brandschutzfotos](docs/BEDIENUNGSANLEITUNG.md#fotos-und-brandschottungsfotos) · [Changelog](CHANGELOG.md)

**Lizenz:** Noch nicht festgelegt.

## API, MCP und Wartung

Zentraler Einstieg: [API-/MCP-Übersicht](docs/API_MCP.md), [automatisch geprüfter Vertrag](docs/api/README.md), [Architektur und Refactoring](docs/TECHNIK.md), [Speicherpflege auf dem Mac](docs/SICHERHEIT.md). `npm run docs:check` erkennt veraltete Schnittstellendokumentation; `npm run test:maintenance` prüft die neuen Wartungswerkzeuge.

Brandschutzpflichten werden automatisch und herstellerunabhängig aus dem Projektstand abgeleitet; offene Systeme werden gezielt geklärt. Der externe MCP-Agent bearbeitet die Aufgaben, jede neue Datei bleibt bis zur manuellen Einzelprüfung ein Vorschlag. [Ablauf und Voraussetzungen](docs/API_MCP.md#automatische-brandschutzpflichten).

## Quellcode und lokale Daten

Das Repository enthält den Anwendungscode, künstliche Tests und die freigegebenen Produktanleitungen. edoku erzeugt fehlende Dateien in `data/` und `config/` aus seinen Code-Defaults. Projekte, individuelle Einstellungen, Herstellerprofile, Dateien, Zugänge, Sicherungen und interne Arbeitsberichte bleiben lokal. Vorhandene Installationsdaten werden bei einem Update nicht aus dem Repository ersetzt. GitHub ist keine Sicherung dieser Daten.
