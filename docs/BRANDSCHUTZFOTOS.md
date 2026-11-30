# Brandschutzfotos prüfen

Stand: 06.11.2026. Warnlogik ergänzt am 03.11.2026.

## Fotoarten unter Anhänge

- **Fotos:** allgemeine Projekt- und Anlagenbilder ohne Schottzuordnung.
- **Brandschottungsfotos:** Bilder von Abschottungen, die als Foto 1 oder Foto 2 einem Schott zugeordnet werden können.
- **Brandschutz:** Zulassungen, Anleitungen und weitere Unterlagen; keine neue allgemeine Bildsammlung.

Beim Import entscheidet der gewählte Bereich über die Fotoart. Beide Fotobereiche akzeptieren neue Bilddateien, keine PDFs. Im Bearbeitungsdialog lässt sich die Fotoart eines noch nicht verknüpften Bildes wechseln; nur bei Brandschottungsfotos erscheinen die Schottfelder. Ein verknüpftes Bild bleibt gegen versehentliches Umordnen zu normalen Fotos geschützt.

Bereits verknüpfte Bilder sowie ältere Bilder in der Kategorie Brandschutz werden unter Brandschottungsfotos angezeigt. Das ist eine lesende Einordnung: keine automatische Datenmigration, Umbenennung oder Dateifreigabe. Nicht verknüpfte ältere Bilder in Fotos bleiben normale Fotos; ihre tatsächliche Verwendung lässt sich ausdrücklich ändern.

Die Bilddokumentation im Brandschutz-PDF verwendet weiterhin die konkreten Fotoverweise am Schott. Die Fotoart allein erzeugt keine Zuordnung oder PDF-Seite. Normale Fotos erhalten durch diese Trennung keinen neuen automatischen PDF-Export. Vorhandene Dateien, Freigaben und frühere Ausgaben bleiben erhalten.

Die Anwendung prüft Dateiverweise aktiver Brandschottungen. Ein nicht leerer Fotoverweis muss auf eine vorhandene, zugreifbare Datei im erlaubten Projektbereich zeigen. Leere optionale Fotofelder erzeugen keine Dateiwarnung; inaktive Schottungen werden nicht berücksichtigt. Der Hinweis zählt betroffene Fotofelder: Zwei Verweise auf dieselbe fehlende Datei erscheinen als zwei betroffene Fotoverweise.

## Sichtbare Hinweise

- **Brandschutz:** Hinweis mit Schottungskennung, Geschoss/Raum und betroffenem Foto 1/2.
- **Dashboard und Export:** Hinweis, sobald der Brandschutzbereich gewählt oder die Bilddokumentation ausdrücklich für den Export aktiviert ist. Er bleibt auch sichtbar, wenn innerhalb eines gewählten Brandschutzbereichs die Bild-PDF abgewählt wurde.
- **PDF:** Ein eingetragener, aber fehlender Dateiverweis erhält den Text „Fotodatei fehlt - Dateiverweis prüfen“. Ein tatsächlich leeres optionales Feld bleibt „Kein Bild hinterlegt“.
- **Finaler Export:** Die Meldung zählt fehlende PDF-Dokumente und fehlerhafte Fotoverweise getrennt. Ein Export mit Fotowarnungen wird nicht als vollständig ausgewiesen, auch wenn alle geplanten Einzel-PDFs vorhanden sind.
- **ZIP:** `EXPORT_REIHENFOLGE.txt` enthält einen eigenen Abschnitt mit den betroffenen Schottungen, Fotofeldern und Dateiverweisen.

PDF-Dateianzahl und PDF-Seitenzahl bleiben eigene Zähler. Fotos werden nicht als zusätzliche Einzel-PDFs oder Seiten gezählt. Vor der finalen Paketbildung wird die Verfügbarkeit erneut geprüft. Lesende Seitenaufrufe aktualisieren die Warnanzeige ohne Speicherung der Projekt- oder Exportdateien.

## Fehlende Fotos zuordnen

Die betroffene Schottung öffnen, eine passende Bilddatei hochladen und Foto 1 bzw. Foto 2 zuordnen. Nach Neuladen wird der Dateiverweis erneut geprüft. Anschließend die Dokumentation erneut erzeugen, damit die tatsächlichen Bilder auch in den PDFs enthalten sind. Bereits erzeugte Pakete werden durch einen reinen Seitenaufruf nicht verändert.

Es werden keine Fotos gelöscht, Dateiverweise automatisch entfernt oder historische Ausgaben einem Projekt zugewiesen. Fremde Pfade und externe Symlinks bleiben gesperrt. Eine erreichbare Datei ist kein Nachweis, dass das Bild die richtige Schottung zeigt; Programmsymbole, Musterbilder und die fachliche Eignung prüft weiterhin die verantwortliche Person. Die Prüfung hier bewertet den Dateizugriff, nicht jedes denkbare Bildformat oder die Ausführung vor Ort.

## Prüfnachweise

`npm run test:photos` prüft aktive/inaktive Datensätze, leere Felder, unveränderte Quelldaten, Pfad-/Symlinkgrenzen, unveränderte PDF-Zähler, Exportstatus und ZIP-Hinweise, zwischenzeitlich verschwundene/wiederhergestellte Dateien sowie echte HTTP-Seiten und Exportmeldungen. Die HTML-Ausgabe maskiert freie Texte.


Automatisierte Prüfungen mit künstlichen Daten: `npm run test:photos`. Sie ersetzen keine fachliche Bewertung tatsächlicher Fotos oder Abschottungen. [Tests](TESTS.md).
