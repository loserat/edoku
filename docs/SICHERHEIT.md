# Sicherheit und Datenerhalt


## Remote-MCP

Der optionale Zugang `/mcp` ist standardmäßig aus. Er verlangt HTTPS, feste `APP_ORIGIN`, gültigen Host/Origin und vorhandenen Bearer-API-Schlüssel; keine Sitzungs-Cookies, URL-Schlüssel oder OAuth. Je Anfrage neue MCP-Instanz, API-Rechteprüfung je Fachoperation, maximal 256 KiB und acht gleichzeitige Anfragen (zwei je Benutzer). Abbrüche geben Werkzeugarbeit nicht vorzeitig aus der Begrenzung frei. Keine JSON-RPC-Batches, komprimierten Nachrichten, dauerhaften Sitzungen oder lokalen Serverdateien. Standardmäßig nur Lesen; Schreibmodus und jede Dateiübernahme bleiben getrennt geschützt. [Betrieb und Prüfgrenzen](CODEX_DOCKER_MCP.md#remote-mcp-auf-dem-vps).

## Zugriff

Eigene Erstzugangsdaten für neue öffentlich erreichbare Installationen verwenden. Bestehende Konten und Passwörter werden durch Updates nicht zurückgesetzt. Benutzerrollen und Projektgrenzen gelten serverseitig; API-Schlüssel benötigen zusätzlich passende Rechte und gegebenenfalls eine Projektbegrenzung. Selbstregistrierung und Integrationsschreibrechte bewusst konfigurieren. [Konten](BEDIENUNGSANLEITUNG.md#konten-und-berechtigungen), [Installation](../INSTALL.md).

GUI-Schreibzugriffe verwenden Sitzung und CSRF-Schutz; ein Bearer-Schlüssel umgeht keine Webformulare. Sichere Cookies und vertrauenswürdigen Proxy nur passend zur tatsächlichen HTTPS-Bereitstellung konfigurieren. [Coolify](COOLIFY.md).

## Dateien und Quellen

Upload-, Download- und Archivpfade werden begrenzt und geprüft. Unzulässige Pfade, Verknüpfungen und Quellen dürfen nicht zum Lesen fremder Dateien führen. Externe Herstellerabrufe verwenden Quellen-, Adress-, Weiterleitungs- und Größenprüfungen; ungeprüfte Webseiten-/PDF-Anweisungen sind keine Benutzeraufträge.

Jede neue Datei bleibt bis zur manuellen Einzelprüfung ein Vorschlag. Prüfsumme, Projekt-/Auftragsversion und tatsächlicher Zielbezug schützen vor veralteten Entscheidungen. Keine automatische Freigabe durch API oder MCP. [Assistent](DOKU_ASSISTENT.md), [Produktprüfung](PRODUKTPRUEFUNG.md).

## Bestehende Daten schützen

Die fünf Laufzeitordner gemeinsam sichern und getrennte Wiederherstellungsproben durchführen. Projektpakete sind keine vollständige Installationssicherung. Gezielte Löschung/Wiederherstellung und Projektreset benötigen ausdrücklichen Auftrag und aktuelle Vorschau; Protokoll und Sicherungen erhalten. Keine alte Datenbank über neuere Projektdaten kopieren.

Zugangsdaten, echte Projektinhalte, persönliche Konfiguration, Exporte, Sicherungen und detaillierte Betriebsnachweise gehören nicht in ein öffentliches Repository. Auch Screenshots und Dokumentation vor Veröffentlichung prüfen. Ignore-Regeln allein schützen bereits versionierte Dateien nicht.

## Grenzen

Automatisierte Tests sind kein vollständiger Sicherheitsnachweis. Tatsächliche HTTPS-/Proxy-Konfiguration, Dateirechte, Datensicherungen und fachliche Abnahme in der eigenen Umgebung prüfen. Sicherheitsprobleme nicht mit echten Zugangsdaten oder Kundendateien in öffentliche Issues eintragen. [Tests](TESTS.md), [Update](UPDATE.md).


## Werkseinstellungen

Der installationsweite Reset ist ausschließlich über eine Systemadmin-Sitzung, CSRF-Prüfung, erneute begrenzte Passwortprüfung, exakten Bestätigungstext und gesonderte Zustimmung erreichbar. API-/MCP-Schlüssel besitzen diese Berechtigung nicht. Während des Neustarts werden neue Fachzugriffe abgewiesen; erst nach Ende des alten Prozesses wird gesichert und gelöscht. Gewöhnliche Updates führen keinen Reset aus.

Prüfsummen, getrennte Wiederherstellungsprobe, SQLite-Integrität und Fremdschlüssel werden vor der Löschung geprüft. Externe/absolute Verknüpfungen, verknüpfte Laufzeit-/Kontrollpfade und besondere Dateien sperren die Aktion. Relative interne Verknüpfungen werden nur als Linktext gesichert und wiederhergestellt; Ziele niemals verfolgt. Ein journalisierter Löschlauf wird nur mit unverändertem Sicherungsmanifest fortgesetzt. Bei Fehlern vor dem Löschen bleibt die bisherige Installation erreichbar. Die zufällige Vorgangskennung erlaubt ohne Sitzung nur den groben Status `pending/complete/failed/unknown`, keine Projekt-, Konto- oder Sicherungsdaten. Dies ist nötig, da ein erfolgreicher Reset alle Sitzungen beendet.

Die neueste eigene Reset-Sicherung liegt geschützt unter `storage/.factory-reset`, einschließlich alter Kontodaten und Passwort-Hashes. Keine öffentliche Dateiablage und keine Git-Veröffentlichung. Externe Backups und der eigene Systemadmin bleiben ausdrücklich erhalten; Werkseinstellungen sind keine sichere physische Datenvernichtung. Nur eine App-Instanz darf den betreffenden Laufzeitbestand verwenden. [Betrieb und Grenzen](UPDATE.md#werkseinstellungen-und-starthelfer-ab-040).

## Firma und Person

Mandantenzuordnungen begrenzen den gemeinsamen Projektzugriff. Bestehende Konten starten getrennt; eine neue Mitgliedschaft ist ausdrücklich zu wählen. Firmenverwalter dürfen ihre Firmendaten pflegen, erhalten dadurch keine globalen Systemadminrechte. Personenprofile und Unterschriften gehören dem tatsächlichen Benutzer; die PDF-Sichtung eines Kollegen gilt nicht als eigene Sichtung. Eine gespeicherte Unterschrift wird nur nach ausdrücklicher GUI-Auswahl in eigene Formulare eingefügt, niemals automatisch durch API/MCP. Hersteller-PDFs und externe Originale bleiben unverändert. Hintergrundexporte halten Anforderer und technischer Projektbesitzer getrennt und prüfen den aktuellen Zugriff erneut.

## Optionale Passwort- und Anmeldevorgaben ab 0.6.0

Der erweiterte Modus prüft neue oder ausdrücklich geänderte Passwörter auf konfigurierbare Mindestlänge und eine kleine lokale Vollwert-Sperrliste. Unicode-Codepoints werden gezählt, der tatsächliche Passwortwert wird nicht normalisiert oder abgeschnitten. Kein Sonderzeichen-/Zeichentypzwang. Dies orientiert sich an [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html), ist aber keine vollständige NIST-Konformitäts- oder Leakprüfung. Passwörter werden für diese Prüfung nicht an externe Dienste gesendet. Bestehende Hashes und Logins bleiben erhalten.

Neue Browseranmeldungen erhalten die gewählte absolute Laufzeit; Cookie und Serverablauf stimmen überein. Bereits laufende Sitzungen und API-/MCP-Schlüssel werden durch Richtlinienänderungen nicht beendet. Richtlinienänderungen benötigen Systemadmin, CSRF und den aktuellen Formularstand. Automatische Update-Prüfung verwendet ausschließlich einen festen GitHub-Endpunkt, geprüfte stabile Version/Releaseadresse sowie Antwortgrößen- und Zeitlimits; sie besitzt keine Installations-/Dockerberechtigung.

## Persönliche Profile und Kontaktadressen ab 0.6.3

Kontakt-E-Mail ist eine persönliche Erstellerangabe, keine Loginkennung, kein Passwortreset und keine automatische E-Mail-Versandkonfiguration. Berechtigte Benutzer bearbeiten ausschließlich ihr eigenes Profil; Systemadmins dürfen die Kontaktfelder eines gewählten Benutzerkontos pflegen. Das gewährt keinen zusätzlichen Zugriff auf fremde Unterschriftsbilder oder deren Bearbeitung. Nur freigegebene Kontaktfelder werden übernommen, ein übermittelter fremder Benutzer-/Signaturpfad wird nicht als Ziel verwendet.

Die neuen GUI-Speicherwege prüfen einen aktuellen Profilstand einschließlich Signaturbezug, damit ein alter Kontaktentwurf neuere Profil-/Signaturänderungen nicht überschreibt. Bestehende Profilmetadaten und Rohwerte außerhalb der tatsächlichen Änderung bleiben erhalten. Die vorherige eigene Erstellerroute bleibt für alte Clients kompatibel; ohne mitgesendete Revision kann sie ältere Kontaktwerte weiterhin speichern. Sie kann keine fremde Signatur aus dem Body übernehmen. Persönliche Dateischreibvorgänge sind innerhalb eines Serverprozesses serialisiert; externe Dateibearbeiter oder mehrere schreibende Serverprozesse benötigen weitergehende Betriebskoordination.

## Technische Zeitdiagnose

Langsame abgeschlossene Routen werden ab 1000 ms mit HTTP-Methode, registriertem Routenmuster, Status und Dauer im Serverprotokoll gemeldet. Keine vollständigen URLs, Querywerte, Header, Benutzerkennungen oder Dokumentinhalte. `EDOKU_SLOW_REQUEST_MS=0` schaltet die Zeitdiagnose aus; andere zulässige Werte liegen zwischen 0 und 3600000 ms. Bereitschaftsabfragen und nicht zugeordnete statische Abrufe werden nicht protokolliert. Dies ergänzt die technische Diagnose; das unveränderte Sicherheits-/Aktionslog bleibt separat.
