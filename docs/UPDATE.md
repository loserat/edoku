# Update und Datenerhalt

## Projektarchiv 0.8.2

Keine Datenmigration und kein automatischer Statuswechsel. Archivieren und Wiederaktivieren erfolgen nur durch die bewusste GUI-Aktion. Alte ungebundene Statusformulare werden abgewiesen; Projektliste neu laden. Vor lokaler Aktivierung weiterhin vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen.

## Konfliktschutz 0.8.1

Keine Migration. Vorbereitete globale Formulartexte werden bei einem abgewiesenen Projektcommit bereits vor der Antwort zurückgesetzt. Vollständige Sicherung und getrennte Wiederherstellungsprobe bleiben vor der lokalen Aktivierung erforderlich.

## Listen und Abschluss 0.8.0

Keine Datenbankmigration und keine Schlüsseländerung. Vor Aktivierung weiterhin vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen. Offene Bearbeitungsformulare vorher abschließen; neue große Listen speichern Positionen einzeln und weisen veraltete Stände zurück.

Die optionale Sicherungsanzeige liest ausschließlich `config/installationBackupStatus.json` (maximal 16 KiB, reguläre Datei, festes Schema). Der Betriebsnachweis wird nur von der Administration nach zusammenpassenden verifizierten Installationsbelegen mit `python3 scripts/create-backup-status.py --evidence /privater/nachweisordner --output config/installationBackupStatus.json` erstellt. Der Nachweisordner enthält `post-verified.json`, `post-backup-restore.json`, `restore-post.json` und `restore-report-post.json`; das zugeordnete vollständige Sicherungsmanifest wird erneut geprüft. Ein Statusbeleg ist keine Sicherung und enthält keine Pfade, Zugangsdaten oder Datenbankinhalte. Nicht manuell als erfolgreich markieren. Auf anderen Installationen bleibt die Anzeige ohne eigenen Betriebsnachweis offen.

## Performancepflege 0.7.1

Keine Datenmigration, keine neuen Tabellen/Indizes und kein Neuschreiben bestehender Konten oder Dokumententscheidungen. Die gemeinsame Bewertung gilt nur innerhalb derselben lesenden Anfrage. Jede neue Anfrage prüft aktuellen Projekt-/Freigabestand erneut. Vor Aktivierung vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen. Offene Eingabeentwürfe vor dem Update speichern. Ändert sich das Projekt während eines großen Gerätelisten-PDFs, wird die veraltete Ausgabe vor Veröffentlichung zurückgewiesen; anschließend mit dem aktuellen Stand neu erzeugen.

## Oberfläche 0.7.0

Keine Datenmigration oder Änderung von Konten, Projekten, Zugängen und Dateifreigaben. Vorhandene Theme-Werte werden weiterverwendet; die Oberfläche bindet mehr Bedienelemente an diese Werte. Offene Eingabeentwürfe vor einem Update speichern. Vor lokaler Aktivierung vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen. Installation, GitHub-Veröffentlichung und Online-Aktivierung getrennt prüfen.

## Benutzerprofile 0.6.3

Bestehende persönliche Erstellerdateien, Kontaktangaben und Unterschriften bleiben erhalten. Keine Umdeutung der bisherigen Loginkennung zur Kontakt-E-Mail, keine Änderung von Passwörtern oder laufenden Anmeldungen. Ehemalige Erstellerlinks öffnen Mein Profil im Benutzerbereich. Die neuen Speicherwege verlangen einen aktuellen Profilstand; alte Formulare sollen vor erneuter Bearbeitung neu geladen werden. Vor lokaler Aktivierung vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen.

## Theme-Editor 0.6.2

Keine Datenmigration und kein automatisches Umstellen gespeicherter Themes. Änderungen wirken zunächst ausschließlich in der Vorschau; erst bewusstes Speichern übernimmt das Theme systemweit. Die persönliche Hell-/Dunkel-Auswahl dieses Browsers bleibt separat. Vor lokaler Aktivierung vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen.

## Leistungsbereiche 0.6.1

Keine Datenmigration: bestehende Auswahl, globale Formulartexte und Freigaben bleiben erhalten. Der neue Editor speichert nur den bewusst bearbeiteten Bereich und die veränderten Formularfelder. Bei zwischenzeitlich geändertem Projekt-/Vorlagenstand den aktuellen Stand neu laden; ein fehlgeschlagenes Speichern erhält den Eingabetext im Fenster. Bereichsübergreifende Texteffekte werden sichtbar benannt. Vor lokaler Aktivierung vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen.

## Systemvorgaben 0.6.0

Neue optionale Vorgaben unter System bleiben zunächst beim bisherigen Verhalten: Basispasswortregel, 14 Tage für neue Anmeldungen, automatische Releaseprüfung aus. Konfiguration wird erst beim bewussten Speichern als config/systemPolicy.json angelegt; ein Prüfstatus erst nach einer ausgelösten Prüfung unter storage/system/update-status.json. Beide gehören zur vollständigen Installationssicherung. Keine SQL-Migration und kein Neuschreiben bestehender Konten/Schlüssel.

Hintergrundprüfung liest nur stabile GitHub-Releaseinformationen. Sie ist kein Installer. Vor einem Versionswechsel vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen. Bei aktivierter Hintergrundprüfung ist der Prüfstatus regulär veränderliche Betriebsmetadaten; dies bei einer bytegenauen Wiederherstellungs-/Betriebsprüfung berücksichtigen, ohne Abweichungen an Projektdaten oder Freigaben zuzulassen. Unlesbare neue Richtlinien werden nicht still durch Defaults ersetzt.

## Log-Ausbau 0.5.3

Log erhält Filter über den gesamten geprüften Verlauf und begrenzte Seiten. Originaldateien und bestehende Archivsegmente werden nicht umgeschrieben. Keine Datenmigration oder Rechteänderung. Vor lokaler Aktivierung vollständige Sicherung und getrennte Wiederherstellungsprobe; bestehende Protokolle müssen unverändert lesbar bleiben.

## Ablagefeld 0.5.2

Anhänge erhalten ein breites Drag-and-drop-Zielfeld. Der bestehende ausdrücklich bestätigte Uploadweg bleibt unverändert. Keine Datenmigration oder neue automatische Dateiübernahme. Lokale Aktivierung weiterhin erst nach vollständiger Sicherung und getrennter Wiederherstellungsprobe.

## Oberfläche 0.5.1

Die API-/MCP-Einstellungen erhalten eine kompakte Übersicht und zentrierte Diagnose-/Zugangsfenster. Keine Datenmigration, keine Neuanlage oder Änderung bestehender Schlüssel allein durch das Update. Schnittstellen und manuelle Dateifreigabe bleiben unverändert. Lokale Aktivierung benötigt wie bisher eine vollständige Sicherung und getrennte Wiederherstellungsprobe; Veröffentlichung und Online-Aktivierung sind eigene Schritte.

## Mandanten und persönliche Profile ab 0.5.0

Vor dem Wechsel eine vollständige Sicherung einschließlich SQLite, Originalen, Erstellerlogo, aktiver Umgebung und passendem Abbild erstellen und getrennt wiederherstellen. Der neue Stand ergänzt Mandanten-/Mitgliedschafts-/Projektzuordnungen und Belege tatsächlicher Exportanforderer. Vorhandene Konto-/Projektzeilen, Originalpfade, Dateientscheidungen und Zugänge bleiben erhalten. Bestehende Konten werden nicht automatisch zusammengelegt.

Die bisherigen Firmenwerte werden je bestehendem Konto in dessen zunächst getrennten Mandanten übernommen; persönliche Altangaben bleiben im persönlichen Profil verfügbar. Globale Originalkonfiguration und Bilder bleiben erhalten. Neue Konten starten mit leerer eigener Firma oder werden bei der Anlage bewusst einem vorhandenen Mandanten zugeordnet. Persönliche Signaturen bleiben optional und sind bei der PDF-Erstellung zunächst ausgeschaltet. API/MCP verwenden weiterhin bestehende Schlüssel, nun innerhalb der mandantisch zugänglichen Projekte und bisherigen Rechte. API 3.31.0, MCP 3.32.0; keine zusätzliche Dateifreigabefunktion.

Nach Aktivierung Anmeldung, Firma/Ersteller, Projekte, Freigaben und Versionsanzeige prüfen. Ein Update führt keinen Reset aus; Rückkehr zum vorherigen Stand ausschließlich mit geprüftem Wiederherstellungsplan. Veröffentlichung und Online-Aktivierung bleiben eigene Schritte.

## Lokale Oberflächenpflege 0.4.10

Die Benutzerverwaltung erhält Suche, Statusfilter und einen zentrierten Anlagedialog. Konten und Berechtigungen werden unverändert weiterverwendet; keine Datenmigration. Vor lokaler Aktivierung vollständig sichern und getrennt wiederherstellen, anschließend Anmeldung und Kontenanzeige prüfen.

## Lokaler Ausbau 0.4.9

„Projekte“ öffnet jetzt die Gesamtübersicht eigener Projekte. Einzelne Projektdaten bleiben über die Auswahl links oder „Öffnen“ erreichbar; Neuanlage führt weiterhin ausdrücklich in den Projekteditor. Statusabrufe ändern die Projektauswahl nicht. Keine neue Datenmigration, keine Änderung der bisherigen Fortschrittsregeln oder der API-/MCP-Versionen. Konten, Projektdaten, Originale, Verlauf und manuelle Einzeldateifreigaben erhalten. Lokale Aktivierung und öffentlicher Release bleiben getrennt.

## Version 0.4.7

0.4.7 bündelt die verständlichere Mitwirkung im Doku-Assistenten, das bedienbare Gerätelisten-Werkzeugmenü und die direkte Symbolauswahl für Ordneretiketten. Gegenüber 0.4.5 keine neue Datenmigration oder Abhängigkeit. HTTP-API 3.30.0 und MCP 3.31.0 mit 61 Werkzeugen bleiben unverändert; eine neue Schlüsselanlage ist für dieses Update nicht erforderlich. Bei älteren Installationen zusätzlich die nachstehenden versionsbezogenen Hinweise beachten.

Vor Aktivierung die vollständige bestehende Installation einschließlich passendem Abbild und tatsächlicher Umgebung sichern und getrennt wiederherstellen. Keine neuen Startdaten über die vorhandenen fünf Datenverzeichnisse kopieren. Danach Anmeldung, Projekte, Freigaben und Version unter Einstellungen → System prüfen. Neue Dateien bleiben manuell einzeln freizugeben; ein gewöhnliches Update führt keinen Reset aus.

Der reguläre GitHub-Release trägt den Tag `v0.4.7`. Der Tag ist für die Updateanzeige maßgeblich; die Prüfung installiert keine neue Version automatisch. Für einen reproduzierbaren Neubau die Quellen dieses Tags verwenden. Die Veröffentlichung aktualisiert keine bereits laufende Installation; ein konfiguriertes Hosting kann Änderungen an main unabhängig davon automatisch bereitstellen.

## Werkseinstellungen und Starthelfer ab 0.4.0

Das Update selbst löscht keine Daten. Erst die bestätigte Aktion unter Einstellungen → System → Werkseinstellungen setzt die gesamte Installation zurück. Eigener Systemadmin bleibt, alle alten Sitzungen und API-/MCP-Schlüssel verfallen. Anschließend Schlüssel neu erstellen und gewünschte MCP-Verbindungen neu konfigurieren. Jede neue Datei bleibt ein manueller Einzelvorschlag.

Docker verwendet jetzt `node scripts/start.js`, lokal `npm start`. Bei einem bewusst überschriebenen Startbefehl ebenfalls den Starthelfer verwenden. Beim direkten Aufruf `node server.js` beendet ein bestätigter Reset die App mit Code 75; dann den Prozess manuell neu starten. Der Starthelfer startet nur nach diesem speziellen Code erneut; normale Fehler bleiben beim bisherigen Prozess-/Containerverwalter.

Vor dem Löschen werden `data`, `config`, `storage`, `output` und `templates` vollständig gesichert und in einem getrennten Ordner wiederhergestellt und geprüft. Ausreichend Platz für Sicherung plus temporäre Wiederherstellung ist erforderlich. `storage/.factory-reset/<Vorgang>/backup` enthält danach die jüngste Reset-Sicherung mit Manifest; ältere eigene Reset-Sicherungen werden erst nach erfolgreichem Abschluss ersetzt. Externe Installationssicherungen und `.env`/Compose bleiben erhalten. Die Sicherung enthält private Daten und Zugangshashes: nicht veröffentlichen.

Bei Prüf-Abbruch vor Beginn der Löschung startet der unveränderte Bestand wieder; die Bestätigungsseite meldet den Fehler. Nach Beginn einer unterbrochenen Löschung sperrt edoku den Teilbestand und setzt beim nächsten Start aus der überprüften Sicherung fort. Beschädigte Sicherungen und unsichere Verknüpfungen werden nicht übergangen. Ab 0.4.1 sind relative interne Verknüpfungen als unverfolgte Linkmetadaten in Sicherung und Wiederherstellungsprobe enthalten. Für eine vollständige Rückkehr zum alten Stand die Anwendung stoppen, die fünf Bereiche aus derselben Reset-Sicherung gemeinsam in eine getrennte Installation kopieren, SQLite/Manifest prüfen und erst dann diese Wiederherstellung aktivieren. Kein einzelnes altes DB-File über einen neuen Bestand kopieren.

Der Reset setzt einen einzelnen App-Prozess je Laufzeitbestand voraus. Mehrere gleichzeitig schreibende Instanzen mit denselben Ordnern sind kein unterstützter Resetbetrieb. Manuell außerhalb der fünf Bereiche abgelegte Dateien oder Host-Downloadordner werden nicht gelöscht.

## Regulärer Versionsstand 0.3.5

0.3.5 schließt die Reihe 0.3.5-beta.1 bis beta.5 ab und führt die Anwendung ohne Beta-Zusatz. API 3.28.0 / MCP 3.29.0, weiterhin 72 REST-Operationen und 61 Werkzeuge. Gegenüber beta.5 ausschließlich Versions-/Releasepflege, keine neue Migration oder Abhängigkeit. Gegenüber älteren Ständen gelten zusätzlich die nachfolgenden historischen Upgradehinweise.

Bestehende Datenpfade, Konten, Quellen, Historie und manuelle Dateieinzelfreigaben erhalten. Vor Aktivierung vollständige aktuelle Sicherung einschließlich passendem Abbild erstellen und getrennt wiederherstellen/starten. Danach tatsächliche Softwareversion, Anmeldung und MCP-Verbindung prüfen. Eine reguläre Versionsnummer allein aktualisiert keine laufende Installation und veröffentlicht keinen GitHub-Release. Für die automatische Updateanzeige ist ein veröffentlichter stabiler Versions-Tag maßgeblich; ein Commit auf main allein reicht nicht.

## Lokaler Teststand 0.3.5-beta.1

API 3.24.0 / MCP 3.25.0 ergänzt einen gezielten Problemschlüsselabruf und eine korrekte Zuständigkeit für nicht ausführbare alte Strukturziele. Keine Datenmigration, keine Änderung bestehender Antworten/Freigaben und keine neue Abhängigkeit. Neue MCP-Eingabefelder benötigen gegebenenfalls eine frische Clientverbindung. Sicherung und getrennte Wiederherstellungsprobe bleiben vor einer Aktivierung erforderlich.

## Versionsstand 0.3.4

0.3.4 fasst die 0.3.3-Beta-Entwicklung bis beta.22 und die anschließenden Korrekturen an Dateiprüfung, Browseroriginalen und Produkttabellen zusammen. HTTP-API 3.23.0 / MCP 3.24.0, Produktprüfung V16, weiterhin 61 Werkzeuge. Gegenüber beta.22 keine neue Migration oder Abhängigkeit; frühere Prüfcaches werden durch die Regelversion getrennt. Nur gezielt korrigierte ältere Prüfblocker werden erneut angeboten. Gespeicherte Quellen, Dateientscheidungen und Originale bleiben erhalten. Von älteren Ständen kommende Installationen müssen zusätzlich die nachfolgend beschriebenen vorhandenen Upgrade-Schritte beachten.

Vor Aktivierung vollständig sichern und getrennt wiederherstellen. Bestehende Datenordner und eigene Konfiguration erhalten; keine neutralen Startdaten darüberkopieren. Danach Einstellungen → System, Anmeldung, API-/MCP-Verbindung und erhaltene Projekte prüfen. Eine Agentenauswahl ersetzt keine manuelle Dateifreigabe. Quellstand, gebautes Abbild und tatsächliche Aktivierung getrennt dokumentieren; ein Versionswechsel oder Push allein aktualisiert keinen laufenden Container.

Bestehende Installationen bewusst mit geprüfter Sicherung und Wiederherstellungsprobe aktualisieren. Daten, Konten und Dateientscheidungen erhalten; tatsächliche laufende Version nach dem Wechsel prüfen.


## Optionaler Remote-MCP-Transport ab 0.3.3-beta.1

Der neue Konfigurationswert `remoteMcpEnabled` wird bei bestehenden Einstellungen als `false` gelesen, ohne diese beim Start umzuschreiben. Keine Datenmigration und keine Änderung bestehender Schlüssel, Passwörter, Projektzuordnungen oder Dateientscheidungen. Node-HTTP-Adapter wird durch den normalen Docker-/Paketbuild installiert; bestehende lokale Adapter bleiben kompatibel.

Vor Aktivierung aktuelle vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen. Remote danach ausdrücklich als Systemadmin einschalten, HTTPS/Proxy prüfen und zunächst mit rein lesender Verbindung testen. Bei Rückkehr auf einen alten Stand den zusätzlichen Konfigurationswert auf einer gesicherten Kopie entfernen: frühere Versionen prüfen unbekannte Konfigurationsfelder streng. [Remote-Einrichtung](CODEX_DOCKER_MCP.md#remote-mcp-auf-dem-vps).

## Update-Erkennung mit 0.3.2 prüfen

Die GUI unter **Einstellungen → Updates** liest den neuesten stabilen Release von `loserat/edoku` über GitHub. Maßgeblich ist dessen Versions-Tag, nicht der letzte Commit auf main. Entwürfe und Vorab-Releases gehören nicht zu diesem stabilen Kanal. „Updates prüfen“ meldet eine neuere Version; es führt weder einen Download noch eine Installation oder Migration aus.

Für den Erkennungstest die bestehende lokale 0.3.1 laufen lassen und nach Veröffentlichung von v0.3.2 die Prüfung aufrufen. Erwartet wird „Neue Version verfügbar: 0.3.2“. 0.3.2 unterscheidet sich von 0.3.1 nur durch Paket-/Lock-Version und Dokumentation, nicht durch Fachlogik oder Abhängigkeiten. Der eigentliche Wechsel benötigt weiterhin die nachfolgend beschriebene Sicherung und Wiederherstellungsprobe.

## Versionswechsel auf 0.3.1

0.3.1 bündelt die vorbereiteten Brandschutz- und OBO-Prüfverbesserungen aus beta.9/beta.10. API/MCP bleiben bei 3.15.0; die App-Version allein ist kein Datenbankupgrade. Gegenüber beta.8 und den vorbereiteten beta.9/beta.10 wird keine neue Migration eingeführt. Für ältere Installationen gilt weiterhin der unten beschriebene ausdrückliche Vorschlagsspeicher-Upgrade.

Vor dem Wechsel vollständige Sicherung prüfen und eine getrennte Wiederherstellung erproben. Bestehende Konfiguration, Konten, Projektpfade und Dateientscheidungen übernehmen; keine neutralen Test- oder Startdaten darüberkopieren. Danach Softwareversion unter Einstellungen → System, API-Version und MCP-Verbindung prüfen; nach dem Serverwechsel den MCP-Client neu verbinden. Neue Dateien bleiben manuell einzeln freizugeben.

Ein Versionsstand in der Dokumentation beweist keine lokale Aktivierung, Veröffentlichung oder Online-Aktualisierung.

## Programm und Daten

Compose bindet fünf bestehende Verzeichnisse nach `/app/` ein:

| Verzeichnis | Inhalt |
| --- | --- |
| `data/` | Startdaten und globale Vorgaben |
| `config/` | Einstellungen, Formulare und Vorlagen |
| `storage/` | SQLite-Datenbank mit Konten, Sitzungen, Projektregister und aktivierten Projektinhalten; Uploads, neue projektgebundene Ausgaben und Sicherheitsprotokoll |
| `output/` | Frühere Ausgaben und gemeinsamer historischer Bestand |
| `templates/` | Dokumentvorlagen |

Alle fünf Ordner gehören gemeinsam zur Vollsicherung. Ein [Projektpaket](BEDIENUNGSANLEITUNG.md#projektpakete-und-archive) enthält keine vollständige Installation. Lokale Änderungen an bereits versionierten Einstellungsdateien unter `config/` nicht durch einen Checkout überschreiben. Keine neuen Startdaten oder Testkopien über vorhandene Laufzeitordner kopieren.

## Geprüfter Ablauf

1. Laufenden Container, tatsächlich verwendete Abbild-ID, Ports und die fünf eingebundenen Datenpfade festhalten. Das bisherige Abbild erhalten.
2. Den neuen Quellstand in einem getrennten sauberen Checkout mit neutralen Startdaten vorbereiten. [Programmprüfungen](TESTS.md) ohne reale Datenanbindungen ausführen. Erst danach eine konsistente Kopie der aktuellen Installation fachlich und technisch prüfen.
3. Vollsicherung einschließlich aktuellem Programmabbild erstellen und prüfen:

   ```bash
   python3 scripts/installation_backup.py create --container edoku_v1
   python3 scripts/installation_backup.py verify --backup /absoluter/sicherungsordner
   ```

   Das Werkzeug hält die Anwendung sauber an, sichert alle fünf Ordner samt SQLite-Betriebsdateien und startet einen zuvor laufenden Dienst wieder. Den ausgegebenen neuen Sicherungspfad festhalten. Eine noch schreibende Datenbank nicht durch einzelnes Kopieren von `app.db` sichern. Weitere Einzelheiten: [Sicherung und Wiederherstellung](UPDATE.md).
4. Vor der Übernahme prüfen, ob sich Originalbestand oder Abbild seit dem Kopientest verändert haben. Bei Abweichungen erneut mit dem aktuellen Stand prüfen. Änderungen am laufenden Dienst nur im freigegebenen Umfang ausführen.
5. Die Anwendung für die Übernahme sauber anhalten. Nur ausdrücklich vorgesehene Datenbankmigrationen mit dem geprüften neuen Abbild ausführen; siehe nächsten Abschnitt. Datenpfade, Ports und Einstellungen erhalten. Danach dieses Abbild starten.
6. HTTP-Erreichbarkeit, Datenbankintegrität, Fremdschlüssel, Lesbarkeit der Projekte und Dateiprüfsummen prüfen. Bisherige Tabellen und Zeilen vergleichen; nur die vorgesehenen Schemaergänzungen dürfen hinzukommen. Operative SQLite-Dateien können sich ändern, obwohl fachliche Daten gleich bleiben. Schreibende Bedien- und Exporttests auf Kopien durchführen.
7. Tatsächlich laufende Abbild-ID, Prüfergebnisse und Sicherungspfad dokumentieren. Nach erfolgreicher Aktivierung eine weitere Vollsicherung erstellen und den anschließenden Wiederanlauf prüfen.

Bestehende PDFs werden durch das Update nicht neu erzeugt. Ein bewusst gestarteter Export aktualisiert interne PDFs und verwendet die aktuelle Kapitelstruktur. Vorhandene Quelllücken bleiben sichtbar.

## SQLite-Stufen bewusst aktivieren

Eine echte Neuinstallation aktiviert Stufen 1 und 2 selbst. Für vorhandene Installationen sind beide Schritte ausdrücklich und zunächst auf Kopien zu prüfen. Der Projektmodus kann JSON, SQLite-Stufe 1 oder SQLite mit Geräteprojektion sein. Den Zustand mit dem passenden neuen Programmabbild abfragen:

```bash
docker compose run --rm --no-deps edoku npm run storage:status -- --root /app
```

Die folgenden Befehle sind **Migrationen**, keine allgemeinen Neustartbefehle. Sie setzen voraus, dass Compose das vorher geprüfte neue Abbild verwendet und weiterhin die richtigen fünf Laufzeitordner einbindet. Erst sichern und Kopien prüfen, dann bei angehaltener Anwendung ausführen:

```bash
docker compose stop edoku
docker compose run --rm --no-deps edoku npm run storage:migrate -- --root /app
docker compose run --rm --no-deps edoku npm run storage:devices -- --root /app
docker compose up -d --no-build
```

`storage:migrate` übernimmt noch nicht erfasste Projektdatensätze in Stufe 1. Bei bereits aktivem SQLite werden vorhandene neuere Datensätze nicht aus alten JSON-Dateien überschrieben. `storage:devices` ergänzt die Geräteprojektion aus dem **aktuellen SQLite-Stand**. Beide Migrationen sind jeweils transaktional; zusammen sind es zwei bewusst getrennte Stufen. Eine JSON-Rückwegkopie mit deaktiviertem SQLite kann nicht ohne ausdrücklichen Datenabgleich wieder aktiviert werden.

Nach einer fehlgeschlagenen Migration zuerst den Fehler und den tatsächlichen Speicherzustand prüfen. Kein beliebiges früheres JSON-Programm gegen die alten Ausgangsdateien starten: Diese enthalten spätere SQLite-Änderungen nicht. Datenmodell, Konflikte, Rückweg und kompatible Stufe-1-Versionen: [SQLite-Projektdaten](TECHNIK.md#lokale-projektspeicherung).

Nach einem Neustart offene Formulare neu laden. CSRF-Geheimnisse sind pro Prozess gültig; Projektversionen verhindern zusätzlich das Speichern veralteter Seiten. Bestehende Login-Sitzungen und Passwörter werden durch das Update nicht zurückgesetzt.

## Wiederherstellung und Rückweg

Eine Vollsicherung zunächst ausschließlich in einen **neuen Ordner** wiederherstellen:

```bash
python3 scripts/installation_backup.py restore --backup /absoluter/sicherungsordner --target /absoluter/neuer/testordner
```

Originalinstallation und Sicherung bleiben unangetastet. Im neuen Testordner das zur Sicherung gehörende Programmabbild verwenden. Start, Anmeldung, Projekte, Dateien und Archive getrennt von der Integritätsprüfung kontrollieren. Genaue Docker-Schritte: [Getrennte Wiederherstellung](UPDATE.md).

Für eine Rückkehr von SQLite zu einem älteren JSON-Programm müssen aktuelle SQLite-Inhalte zuerst in einer neuen Wiederherstellungskopie materialisiert werden. Dafür gibt es `storage:rollback`; die [SQLite-Anleitung](TECHNIK.md#lokale-projektspeicherung) beschreibt Voraussetzungen und Grenzen. Eine alte Datenbank nicht mit neueren Projektdateien mischen. Vor einer tatsächlichen Rückkehr der Hauptanwendung neu entstandene Daten zusätzlich sichern und abgleichen.

## Vorschlagsspeicher für zurückgezogene Originale

Ab 0.3.0-beta.6 kann derselbe PDF-Inhalt nach einer Zurückziehung für einen korrigierten tatsächlichen Gerätebezug als eigener neuer Vorschlag angelegt werden. Der alte Vorgang wird weder wieder geöffnet noch überschrieben. Die frühere Datenbank-Eindeutigkeit pro Auftrag/Inhalt muss dafür ausdrücklich durch einen Index ersetzt werden, der zurückgezogene Vorgänge ausnimmt. Alle bisherigen Zeilen und Fremdschlüssel bleiben erhalten.

Zuerst vollständige Sicherung und getrennte Wiederherstellungsprobe durchführen. Auf der Kopie mit dem neuen Programm prüfen; bestehende Anwendung für den tatsächlichen Schritt anhalten. Der Programmstart führt diese Tabellenumstellung nicht automatisch aus:

```bash
# /app bezeichnet hier ausschließlich die eingebundenen Laufzeitordner der Kopie.
node scripts/proposal-storage.js --root /app
node scripts/proposal-storage.js --root /app --apply
```

Der erste Aufruf ist lesend. Der zweite baut bei Bedarf ausschließlich die Vorschlagstabelle atomar um, vergleicht alle Zeilen und prüft Fremdschlüssel. Bei Fehlern bleibt der alte Tabellenstand erhalten. Identischer Wiederholungsaufruf ändert nichts. Bei Docker das neue Abbild mit diesen Befehlen und den jeweiligen fünf Datenanbindungen verwenden; ein bloßer Image-Wechsel führt den Schritt nicht aus. Erst nach erfolgreicher Prüfung auf der Kopie auf den gesicherten, angehaltenen Originalbestand anwenden. Vorheriges Abbild und vollständige Sicherung erhalten.

## Historischer Bestand, Privatsphäre und Aufräumen

Gemeinsam verwendete alte Ausgaben unter `output/projekte/` bleiben separat historisch erhalten. Eine Speicherumstellung benennt sie weder um noch ordnet sie automatisch einzelnen Projekten zu. Fehlende Logos oder Fotos werden nicht durch erfundene Dateien ersetzt oder aus Originalprojekten gelöscht.

`backups/`, private Inhalte von `storage/`/`output/`, `intern/` und `.env` gehören nicht nach GitHub. Ignore-Regeln entfernen bereits versionierte Dateien nicht automatisch. Vor einem Commit die tatsächlich ausgewählten Dateien prüfen; lokale Änderungen an `config/` sind nicht automatisch veröffentlichbare Vorlagen.

Temporäre Prüfkopien erst nach Sicherung ihrer Nachweise und vollständiger Archivprüfung entfernen. Projekte, Quellen, ZIPs, Sicherungen und historische Bestände erhalten. Keine pauschale Löschung von Docker-Datenträgern oder Runtime-Ordnern. Ein kleineres Nachweisarchiv beweist keinen sofortigen entsprechenden Zuwachs des physisch freien Mac-Speicherplatzes.

## 0.3.3-beta.3

Keine neue Datenmigration oder Schlüsseländerung. Die Fortschrittsanzeige wird aus dem vorhandenen Bestand neu berechnet und ist deshalb nicht direkt mit dem früheren, teilweise PDF-basierten Prozentwert vergleichbar. Bestehende Dateien, Freigaben und Recherchebefunde bleiben erhalten. Alte Formular-Standardtexte werden nur für die Darstellung/erneute Erzeugung aktualisiert; individuelle Texte bleiben unverändert. Vorhandene Erklärungs-PDFs werden nicht automatisch neu geschrieben. API 3.16.0 / MCP 3.17.0 behalten 58 Werkzeuge; Clientverbindung nach tatsächlicher Serveraktualisierung neu laden.

## 0.3.3-beta.4

Keine Datenmigration oder Zugangsänderung. API 3.17.0/MCP 3.18.0 behalten 58 Werkzeuge. Vor Online-Aktivierung Sicherung und separaten Wiederherstellungsstart prüfen. Passende historische V10-Prüfsperren werden ausschließlich berechnet wieder bearbeitbar; gespeicherte Belege/Freigaben bleiben unverändert. Ein neuer V11-Fehler löst keine automatische Wiederholung aus. Dateien weiterhin ausschließlich manuell einzeln freigeben.

## 0.3.3-beta.5 bis 0.3.3-beta.12

Diese Stände erweitern Aufgaben-/Quellenprüfung und Oberfläche ohne zusätzliche Bestandsmigration oder neue Freigaberechte. Die Softwareversion allein löst keine Migration aus. Ältere Installationen mit noch nicht aktiviertem Vorschlagsspeicher benötigen weiterhin den oben ausdrücklich beschriebenen Upgrade-Schritt.

Bestehende Einstellungen, Quellen, Konten, Projektpfade und Dateientscheidungen übernehmen. Neue Druckoptionen werden mit Standardwerten gelesen; bestehende Projekt-PDFs werden nicht beim Update neu erzeugt. Unter Ordneretiketten beziehen sich Änderungen an Text, Logo und Feldauswahl erst auf ein neu erzeugtes Druck-PDF. HTTP-API 3.20.0 / MCP 3.21.0 stellen 58 Werkzeuge bereit; die tatsächlich installierten Werte unter Einstellungen → System kontrollieren und den MCP-Client nach dem Serverwechsel neu verbinden.

Vor Aktivierung Vollsicherung samt bisherigem Abbild erstellen und getrennte Wiederherstellung mit altem sowie neuem Stand prüfen. Danach Daten-/Dateivergleich, gesunden Start und bestehende Anmeldung nachweisen. Öffentliche Produktanleitung, lokaler Sicherungsnachweis und tatsächlich aktivierter Stand sind getrennt zu führen. Neue Dateien weiterhin ausschließlich manuell einzeln freigeben.


### Lokaler Teststand 0.3.5-beta.2

API 3.25.0 / MCP 3.26.0 und Produktprüfung V17 ergänzen einen optionalen Kompatibilitätsbeleg; keine Datenbankmigration oder neue Abhängigkeit. Historische Strukturziele werden aus dem aktuellen Bestand neu zugeordnet, ohne Fragen/Antworten zu löschen oder fachlich zu schließen. Nur konkret behobene ältere Recherchefälle werden einmal wieder angeboten. Bestehende Dateien/Freigaben/Zugänge bleiben erhalten. Quellprüfung, getestetes Docker-Abbild und Aktivierung getrennt ausweisen; vor einem lokalen Wechsel vollständige Sicherung und getrennte Wiederherstellungsprobe. MCP-Verbindung für das ergänzte Eingabeschema neu laden.

### Quellstand 0.3.5-beta.3

API 3.26.0 / MCP 3.27.0 und Produktprüfung V18 ergänzen allgemeine Produktbelege und administrative Publisherprofile. Keine Datenmigration, keine neue Abhängigkeit; bestehende Domainlisten, Daten, Historie und Einzelentscheidungen bleiben gültig. Neue Caches werden durch Regelversion und relevante Profile getrennt. Nur belegte frühere Quellenregistrierungsfehler mit gespeichertem Vertrauensstand können einmal neu bearbeitet werden; keine pauschale Wiederholung alter Sperren. Quellstand ist keine Aktivierung: vor einem lokalen Wechsel bleiben Sicherung und getrennte Wiederherstellungsprobe erforderlich.

### Quellstand 0.3.5-beta.4

API 3.27.0 / MCP 3.28.0, Aufgabenvertrag 2.12. Gezielte optional belegte Fragenarchivierung bei Geräteentfernung; bestehende Löschungen/Wiederherstellungen ohne Fragepatches bleiben unverändert gültig. Keine Migration und keine Abhängigkeitsänderung. Keine vorhandene Frage wird beim Update archiviert oder gelöscht. Aktivierung nur nach Sicherung und getrennter Wiederherstellungsprobe; Clients für neue Eingabefelder frisch verbinden.

### Quellstand 0.3.5-beta.5

API 3.28.0 / MCP 3.29.0 ergänzt optionale gezielte Folgeaufrufe für Datenblatt-Quellenfehler und abgewiesene Produktprüfungen. Bestehende Fehlerrückgaben und Werkzeuge bleiben gültig; kein automatisches Speichern eines Fehlversuchs, keine neue Dateifreigabe. Keine Migration, keine neue Abhängigkeit und keine Änderung bestehender Recherchehistorien beim Update. Client zuerst den gelieferten `recovery.call`, danach die reguläre `continuation` verwenden lassen. Quellstand und isolierte Tests sind von lokaler Aktivierung und Online-Veröffentlichung getrennt; vor einer Aktivierung bleiben Sicherung und getrennte Wiederherstellungsprobe erforderlich.


## Leerer Projektstart ab 0.4.2

Ohne Projekt wird kein automatischer Platzhalter mehr erzeugt. Bestehende Daten und frühere Projekte werden durch das Update nicht pauschal gelöscht. Nach Reset bleibt die Installation auch nach Anmeldung/Neustart ohne Projekt; die GUI führt zur bewussten Erstanlage. Globale Einstellungen und Schlüsselverwaltung funktionieren ohne Projekt.
