# edoku

**Elektrodokumentation vorbereiten, Unterlagen prüfen und geordnet übergeben.**

edoku bringt Projektstammdaten, Gerätelisten, Herstellerunterlagen und Nachweise in eine gemeinsame Struktur. Du siehst, was noch fehlt, prüfst die Dokumente in der Vorschau und erstellst daraus eine PDF-/ZIP-Dokumentation. Arbeite direkt im Browser oder lass einen externen Agenten über MCP bei der Vorbereitung helfen.

[**Bedienung**](docs/BEDIENUNGSANLEITUNG.md) · [**Installation**](INSTALL.md) · [**Agenten verbinden**](#mit-einem-agenten-arbeiten) · [**Änderungen**](docs/RELEASE_NOTES.md)

**Version 0.8.29** · Selbst gehostet · Docker · SQLite

[![Prüfung für main](https://github.com/loserat/edoku/actions/workflows/local-beta.yml/badge.svg?branch=main)](https://github.com/loserat/edoku/actions/workflows/local-beta.yml)

## Einblick in die Anwendung

| Projektstand im Blick | Dokumentation zur Übergabe vorbereiten |
| --- | --- |
| [![Projektübersicht mit Dokumentationsstand und nächsten Arbeitsschritten](docs/screenshots/uebersicht.jpg)](docs/screenshots/uebersicht.jpg) | [![Exportansicht mit Vorschau und Download für Gesamt-PDF und ZIP](docs/screenshots/zip-export.jpg)](docs/screenshots/zip-export.jpg) |

Die Beispielansichten zeigen ausschließlich künstliche Daten. Die Oberfläche wurde seit diesen Aufnahmen weiterentwickelt. [Weitere Ansichten](docs/screenshots/README.md) · [Beispiel-PDF ansehen](docs/beispiele/edoku-beispieldokumentation.pdf)

## Was edoku zusammenbringt

| Bereich | Dein Nutzen |
| --- | --- |
| **Projekte und Fortschritt** | Projekte durchsuchen, gemeinsam in einer Firma bearbeiten und archivieren. Fehlende Angaben, Unterlagen und wartende Prüfungen bleiben getrennt sichtbar. Ist der Umfang noch unbekannt, erscheint kein Gesamtprozentwert. |
| **Geräte und Material** | Positionen nach Leistungsbereichen ordnen, Artikel und Varianten zuweisen und passende Dokumente verknüpfen. Große Listen lassen sich durchsuchen und gezielt bearbeiten. |
| **Doku-Assistent** | Nächste Aufgaben, Rückfragen, Artikelentscheidungen und technische Blocker direkt aufrufen. Vorhandene Antworten, Ausschlüsse und geprüfte Unterlagen weiterverwenden. |
| **Anhänge und Brandschutz** | Pläne, Messprotokolle, Original-PDFs und Fotos zuordnen. Normale Fotos und Brandschottungsfotos unterscheiden; erforderliche Brandschutzunterlagen aus dem Projektstand ableiten. |
| **PDF und ZIP** | Dokumentenmatrix, Inhaltsverzeichnis, Deckblätter, Formulare und Listen zu einer geordneten Ausgabe zusammenführen. Abnahme- und Einweisungsprotokolle vorbereiten; zugeordnete externe Original-PDFs im Export vorrangig verwenden. |
| **Ordner und Beschriftung** | Trennstreifen und Ordnerrücken mit Vorschau gestalten. Firmenlogo, Textausrichtung und einzelne Druckfelder wählen; vier Avery-Klebeetikettenformate unterstützen. |

Firmendaten und Logo gehören zum **Mandanten** – der gemeinsamen Firma. Persönliche Erstellerdaten, Kontakt-E-Mail und Unterschrift gehören zum jeweiligen Benutzer. Eine Unterschrift wird nur nach ausdrücklicher Auswahl bei der PDF-Erstellung eingefügt. Rollen, eigene API-Schlüssel sowie helle und dunkle Themes ergänzen den Arbeitsbereich.

## Vom Projekt zur Dokumentation

1. **Umfang festlegen:** Projekt anlegen, Stammdaten erfassen und Leistungsbereiche wählen.
2. **Inhalte zusammentragen:** Geräte, Material, Anhänge und belegte Angaben ergänzen – in der GUI oder mit einem verbundenen Agenten.
3. **Offene Punkte klären:** Artikel vergleichen, fehlende Angaben beantworten und vorgeschlagene Dateien unter **Dateien prüfen** einzeln sichten und manuell freigeben.
4. **Ausgabe kontrollieren:** Matrix, Pflichtunterlagen und PDF-Vorschau prüfen; anschließend Gesamt-PDF, Kapitel-ZIP und Reihenfolgeprotokoll erzeugen.

> Eine vorgeschlagene Datei ist noch keine freigegebene Unterlage. Agenten können Dateien vorschlagen, aber keine manuelle Einzelfreigabe übernehmen. Fehlende Quellen, unklare Varianten und technische Prüfsperren bleiben offen, bis sie geklärt sind.

Die [bebilderte Bedienungsanleitung](docs/BEDIENUNGSANLEITUNG.md) erklärt die einzelnen Schritte. [Doku-Assistent und Dateiprüfung](docs/DOKU_ASSISTENT.md) beschreiben die Zusammenarbeit genauer.

## Lokal starten

Für eine **neue Installation in einem eigenen Verzeichnis** benötigst du Docker und einen freien Port `3000`:

```bash
git clone --branch main https://github.com/loserat/edoku.git edoku
cd edoku
```

Vor dem ersten Start den [eigenen Erstzugang und die Dateirechte](INSTALL.md#eigener-erstzugang-und-bestehende-konten) privat einrichten. Danach:

```bash
docker compose up -d --build
```

Öffne anschließend [localhost:3000](http://localhost:3000). Im Produktionsmodus wird ohne eigene Erstzugangsdaten keine neue Datenbank angelegt.

**Bestehende Installation aktualisieren?** Zuerst vollständig sichern und die getrennte Wiederherstellung prüfen. Die [Update-Anleitung](docs/UPDATE.md) beschreibt den Weg mit Datenerhalt. Für einen VPS stehen [Coolify und HTTPS](docs/COOLIFY.md) zur Verfügung; die [Installation](INSTALL.md) erklärt auch den Betrieb ohne Docker.

## Mit einem Agenten arbeiten

Der integrierte **MCP-Server** verbindet edoku mit Codex oder einem anderen kompatiblen Client. edoku berechnet die nächsten Aufgaben aus dem Projektbestand; der externe Agent führt die Schritte aus. edoku selbst startet keinen KI-Agenten.

1. Unter **Einstellungen → API & MCP** den Zugang aktivieren und einen eigenen Schlüssel mit passenden Rechten anlegen; möglichst auf die gewünschten Projekte begrenzen.
2. Den Client über den lokalen Adapter oder den optionalen HTTPS-Zugang verbinden. [Einrichtung und Verbindungsprüfung](docs/CODEX_DOCKER_MCP.md).
3. Materialliste und Zielprojekt im Agentenchat bereitstellen, zum Beispiel mit diesem Auftrag:

> Erstelle aus dieser Materialliste die Dokumentation. Arbeite selbstständig weiter und frage nur nach tatsächlich fehlenden Angaben. Dateien ausschließlich zur manuellen Einzelprüfung vorschlagen.

Der Agent beginnt mit `edoku_next_action`, nutzt vorhandene Informationen und recherchiert Herstellerunterlagen. edoku prüft Produktseite, Original-PDF sowie Artikel-/Variantenpassung. Offene Dateifreigaben oder blockierte Einzelartikel halten unabhängige Aufgaben nicht auf. Gespeicherte Entscheidungen unterstützen die Fortsetzung in einem neuen Chat.

**HTTP-API 3.37.0 · MCP 3.38.0 · 61 Werkzeuge** – 23 lesende und 38 schreibende Funktionen. Die nutzbaren Werkzeuge hängen von den jeweiligen Zugriffsrechten ab. Remote-MCP ist standardmäßig ausgeschaltet und benötigt HTTPS sowie einen privaten Bearer-Schlüssel; OAuth wird nicht angeboten. Für Herstellerrecherche braucht der Agent zusätzlich Zugriff auf die Quellen.

[Ablauf und Berechtigungen](docs/API_MCP.md) · [Werkzeugreferenz](docs/api/README.md) · [Produktprüfung](docs/PRODUKTPRUEFUNG.md)

## Daten, Prüfung und Grenzen

- **Deine Daten bleiben bei deiner Installation.** Projekte, Konten, Originaldateien, individuelle Einstellungen und Sicherungen gehören nicht ins öffentliche Repository. Beim Einsatz externer Agenten sind deren Datenzugriffe gesondert zu berücksichtigen.
- **Export und Sicherung erfüllen unterschiedliche Aufgaben.** PDF und Dokumentations-ZIP dienen der Übergabe, ein Projektpaket der Weiterbearbeitung und eine Vollsicherung dem Erhalt der gesamten Installation. Die fünf Laufzeitordner `data/`, `config/`, `storage/`, `output/` und `templates/` zusammen sichern. [Datenerhalt und Wiederherstellung](docs/UPDATE.md).
- **Vollständigkeit hängt von den Belegen ab.** Nicht verfügbare Originale, unklare Artikel und fehlende Ausführungsangaben können Rückfragen oder technische Klärung erfordern. Messwerte, Einbaudaten, Termine und Freigaben werden nicht erfunden.
- **Die fachliche Prüfung bleibt erforderlich.** Erzeugte PDFs und bestandene Softwaretests ersetzen weder Anlagenabnahme noch tatsächliche Druckprüfung. [Prüfumfang und Grenzen](docs/TESTS.md) · [Sicherheit](docs/SICHERHEIT.md).

## Dokumentation und Mitmachen

| Du möchtest … | Hier geht es weiter |
| --- | --- |
| edoku bedienen | [Bedienungsanleitung](docs/BEDIENUNGSANLEITUNG.md) · [Doku-Assistent](docs/DOKU_ASSISTENT.md) |
| installieren oder aktualisieren | [Installation](INSTALL.md) · [Coolify](docs/COOLIFY.md) · [Updates](docs/UPDATE.md) |
| eine Integration entwickeln | [HTTP-API](docs/API.md) · [API und MCP](docs/API_MCP.md) · [Erzeugte Referenz](docs/api/README.md) |
| den Code kennenlernen | [Architektur](docs/TECHNIK.md) · [Tests](docs/TESTS.md) · [Versionierung](docs/VERSIONIERUNG.md) |
| Änderungen nachlesen | [Release Notes](docs/RELEASE_NOTES.md) · [Changelog](CHANGELOG.md) · [Alle Anleitungen](docs/README.md) |

Die Anwendung verwendet Node.js/Express, EJS, JavaScript, CSS und SQLite. Für die Entwicklung Prüfungen in einer getrennten Umgebung mit künstlichen Daten ausführen:

```bash
npm run check
npm test
```

Fehler und Verbesserungsvorschläge sind als [GitHub-Issue](https://github.com/loserat/edoku/issues) willkommen. Beschreibe Programmstand, Schritte und erwartetes Verhalten. Screenshots vorher auf private Inhalte prüfen; keine Zugangsdaten oder echten Projektarchive hochladen.

**Lizenz:** Noch nicht festgelegt.
