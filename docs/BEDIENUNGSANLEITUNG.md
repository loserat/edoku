# Bedienungsanleitung

## Dosen im Dokumentationsumfang auswählen

Unter Doku-Assistent → Einstellungen → Materialauswahl stehen zusätzlich „Schalter- und Gerätedosen“ (z. B. KAISER, PRIMO) sowie „Abzweig- und Verbindungsdosen“ (z. B. Spelsberg, WISKA, Hensel). Ein Häkchen bedeutet **nicht dokumentieren**. Beide sind zunächst abgewählt. Auswahl speichern; neue Übernahmen, Recherche und neu erzeugte Gerätelisten folgen dieser Auswahl. Bereits gespeicherte Positionen, Dateien und Freigaben bleiben erhalten. Zum Wiederaufnehmen die jeweilige Option abwählen und speichern; vorhandene PDF-Ausgaben bei Bedarf neu erzeugen. Brandschutz-/Funktionserhaltsdosen und aktive Geräte werden nicht pauschal ausgeschlossen.


Im Doku-Assistenten unter **Dokumentationsumfang** Verbindungsklemmen, Kabel/Leitungen und Befestigungsmaterial projektbezogen ausnehmen und speichern. Dies steuert neue Übernahme, Recherche und erzeugte Gerätelisten; vorhandene Daten und Freigaben bleiben erhalten. [Details und Aktivierungsstand](DOKU_ASSISTENT.md).

Neuer Quellstand 0.2.0-beta.6: [Projekte starten inhaltlich leer](DOKU_ASSISTENT.md). Bestehende Projekte bleiben erhalten; den tatsächlich aktivierten lokalen Stand beachten.

**Mit edoku vom leeren Projekt zur geordneten Elektro-Bestandsdokumentation.**

Diese Anleitung erklärt die tägliche Nutzung der Anwendung: Projekte bearbeiten, Unterlagen zuordnen, Dokumente prüfen und Ausgaben erstellen. Sie richtet sich an Anwenderinnen und Anwender. Installation, Servereinrichtung und technische Administration sind kein Bestandteil dieser Anleitung.

Textstand: **27.11.2026**, Oberfläche `0.3.1`. Die bisherigen Screenshots zeigen den Stand vom 17./18.11. mit künstlichen Testprojekten; einzelne Spalten und Menüpositionen haben sich inzwischen geändert. Firmennamen, Geräte und Fortschritt in diesen Aufnahmen sind Beispiele. Auf schmalen Bildschirmen können Tabellen innerhalb ihres Bereichs seitlich gescrollt werden.

In **Export** und **Einstellungen** stehen die jeweiligen Reiter direkt unter der Hauptnavigation. Die Leiste ist mittig ausgerichtet und verwendet normale Schriftstärke. Bei wenig Platz seitlich scrollen, um weitere Reiter zu erreichen. Die aktive Auswahl bleibt hervorgehoben. Unter **Anhänge → Messprotokolle** öffnet „MessPilot kennenlernen“ die externe Produktseite in einem neuen Tab; Unterlagen werden weiterhin bewusst in edoku hinzugefügt und einzeln geprüft.

## Inhalt

[Mit dem Doku-Assistenten arbeiten](#mit-dem-doku-assistenten-arbeiten)

1. [Anmelden und orientieren](#1-anmelden-und-orientieren)
2. [Projekt auswählen oder anlegen](#2-projekt-auswählen-oder-anlegen)
3. [Stammdaten erfassen](#3-stammdaten-erfassen)
4. [Leistungsbereiche festlegen](#4-leistungsbereiche-festlegen)
5. [Dokumentenmatrix prüfen](#5-dokumentenmatrix-prüfen)
6. [Gerätelisten bearbeiten](#6-gerätelisten-bearbeiten)
7. [Anhänge und Nachweise verwalten](#7-anhänge-und-nachweise-verwalten)
8. [Brandschutz dokumentieren](#8-brandschutz-dokumentieren)
9. [PDF-Dokumentation erzeugen und prüfen](#9-pdf-dokumentation-erzeugen-und-prüfen)
10. [Gesamt-PDF und ZIP erstellen](#10-gesamt-pdf-und-zip-erstellen)
11. [Trennstreifen und Ordnerrücken drucken](#11-trennstreifen-und-ordnerrücken-drucken)
12. [Projektpakete und Archiv verwenden](#12-projektpakete-und-archiv-verwenden)
13. [Darstellung und Einstellungen](#13-darstellung-und-einstellungen)
14. [Konten und Rollen verstehen](#14-konten-und-rollen-verstehen)
15. [Häufige Fragen und Fehlermeldungen](#15-häufige-fragen-und-fehlermeldungen)
16. [Checkliste vor der Weitergabe](#16-checkliste-vor-der-weitergabe)

## Mit dem Doku-Assistenten arbeiten

Der Assistent zeigt offene Punkte des aktuell geöffneten Projekts. Material und bestätigte Angaben ergänzen, Vorschläge tatsächlich ansehen und Dateien einzeln manuell übernehmen. Ein externer MCP-Agent folgt edokus Aufgabensteuerung; die GUI startet keinen eigenen KI-Dienst. [Aktueller Ablauf](DOKU_ASSISTENT.md).

### Projektübersicht

Unter **Übersicht** steht der Name des geöffneten Projekts über seinem Dokumentationsstand. Der Gesamtfortschritt zählt vorhandene Angaben und freigegebene Unterlagen; bei offenem Umfang erscheint zunächst keine Prozentzahl. **Dein nächster Schritt** führt zu einer passenden Aktion. Warten Dateien auf die Einzelprüfung, öffnet **Dateien prüfen** direkt die entsprechende Ansicht im Doku-Assistenten.

Die Kennzahlen für Dateien zur Prüfung, offene Unterlagen, Gerätepositionen und vorhandene Einzel-PDFs sind direkt verlinkt. Unter **Vollständigkeit nach Bereich** zeigen die Zeilen die erfassten und fehlenden Angaben; jede Zeile öffnet ihren Bearbeitungsbereich. Projektdaten und Leistungsbereiche sind daneben sichtbar. PDF-Ausgabe und fachliche Abnahme bleiben getrennt vom Dokumentationsfortschritt. Die Übersicht verändert keine Projektdaten und gibt keine Datei frei.

## 1. Anmelden und orientieren

1. Die von deiner Organisation bereitgestellte edoku-Adresse im Browser öffnen.
2. Mit dem zugewiesenen Benutzernamen und Passwort anmelden. Bei vergessenen Zugangsdaten den zuständigen Systemadmin ansprechen.
3. Unter **Projekte** ein Projekt auswählen. Links oben steht der aktuell geöffnete Projektname. Vor Änderungen und vor jedem Export diesen Namen prüfen.
4. Unter **Übersicht** den Erfassungsstand und den nächsten Arbeitsschritt ansehen.

| Bereich | Wofür du ihn nutzt |
| --- | --- |
| Projekte | Projekt öffnen, Stammdaten und Leistungsbereiche bearbeiten, Archiv und Pakete aufrufen |
| Übersicht | Offene Angaben und Nachweise erkennen, zum nächsten Arbeitsschritt wechseln |
| Anhänge | Pläne, Messprotokolle, Bedienungsanleitungen, Fotos und Nachweise verwalten |
| Gerätelisten | Gerätepositionen je ausgewähltem Leistungsbereich erfassen |
| Export | Dokumentenmatrix, PDF-Vorschau, Gesamt-PDF, ZIP und Druckhilfen |
| Einstellungen, Zahnrad | Darstellung und – abhängig von deiner Rolle – globale Vorgaben und Konten |
| Benutzermenü | Angemeldetes Konto ansehen und abmelden |


**Bei neuen Projekten:** Zunächst erscheint „Dokumentationsumfang noch offen“. Wähle die Leistungsbereiche und erfasse eine Materialliste vollständig oder konkrete Geräte bzw. Schotts. Das funktioniert auch manuell ohne MCP. Erst dann erscheinen Gesamtprozent und Farbbalken im Menü „Übersicht“. Leere Vorlagen und Stammdaten allein reichen nicht; der Stammdatenstand bleibt separat sichtbar.

**So liest du den Fortschritt:** Der Prozentwert beschreibt den Erfassungsstand hinterlegter Angaben. Er bestätigt weder die fachliche Richtigkeit noch die Eignung eines Nachweises. „Bearbeitet“ bei einem Arbeitsschritt ist ebenfalls keine fachliche Freigabe. „Nicht ausgewählt“ beim Brandschutz bedeutet, dass dieser Leistungsbereich aktuell nicht zum gewählten Umfang gehört.

**Speichern:** Viele Eingabeformulare speichern automatisch. Der Zustand steht direkt am betroffenen Formular oder zuletzt bearbeiteten Feld; nur **Gespeichert** bestätigt den erfolgreichen Vorgang. Nach einer Änderung auf **Gespeichert** warten. Dialoge und Aktionen mit **Speichern**, **Import speichern** oder **Erzeugen** müssen ausdrücklich bestätigt werden. Bei einer Fehlermeldung die Seite nicht sofort schließen; siehe [Fehlerhilfe](#15-häufige-fragen-und-fehlermeldungen).

## 2. Projekt auswählen oder anlegen

1. **Projekte** öffnet **Alle Projekte** mit dem Dokumentationsstand deiner eigenen Projekte. Suche sowie Aktiv-/Archivfilter grenzen die Liste ein. Der aktuell geöffnete Eintrag ist gekennzeichnet.
2. **Öffnen** oder einen Projektnamen links wählen, um Stammdaten und Leistungsbereiche zu bearbeiten. **Doku-Assistent** führt direkt zu den Aufgaben; bei wartenden Dateien führt **Dateien prüfen** unmittelbar zur manuellen Einzelprüfung. Statusabrufe selbst wechseln kein Projekt.
3. Für ein neues Projekt das **Plus** mit der Bezeichnung **Neues Projekt anlegen** wählen. Zunächst öffnet sich die Namenseingabe. Erst „Projekt anlegen“ erstellt das Projekt.
4. Den vorgegebenen Namen durch einen eindeutigen Projektnamen ersetzen und eine Projektnummer eintragen.
5. Nach dem Speichern den Projektkopf kontrollieren.


Das Umbenennen eines Projekts wählt kein anderes Projekt aus. Für parallele Arbeiten nach Möglichkeit jeweils klar prüfen, welches Projekt im Browser geöffnet ist.

Die Gesamtübersicht verwendet die bestehende Fortschrittsberechnung. Bei neuen Projekten ohne festgelegten Umfang erscheint **Umfang noch offen**, kein Prozentwert. Fehlende Angaben/Unterlagen, Rückfragen und wartende Einzelprüfungen bleiben getrennt sichtbar. „Unterlagen vollständig“ bestätigt keine fachliche Abnahme. Statuswerte laden nur für die sichtbaren Zeilen, höchstens zwei gleichzeitig; **Aktualisieren** liest sie erneut. Eine nicht erreichbare Statusprüfung erscheint als nicht verfügbar, niemals als abgeschlossen. Lange Listen sind seitenweise und innerhalb der Tabelle scrollbar; gelöschte Projekte bleiben im bisherigen Archivbereich erhalten.

## 3. Stammdaten erfassen

Unter **Projekte** nach Auswahl des Projekts die Angaben für Projektkopf und Ausgaben pflegen:

1. Projektname, Projektnummer, Auftraggeber, Liegenschaft und Baumaßnahme ausfüllen.
2. Auftragsangaben und Gewerk ergänzen.
3. Unter **Objektstruktur → Stockwerke** die tatsächlich vorhandenen Geschosse auswählen. Sonderfälle unter **Weitere Stockwerke** eintragen.
4. Ausführende Firma, Anschrift, Bearbeiter sowie Ort und Datum ergänzen.
5. Auf die Speicherbestätigung warten und anschließend in der Übersicht prüfen, ob Pflichtangaben fehlen.


Sinnvolle, eindeutige Projektangaben erleichtern später die Zuordnung der PDFs. Vorlagenwerte und Musterfirmen durch die tatsächlichen Angaben ersetzen.

## 4. Leistungsbereiche festlegen

1. Unter **Projekte** das Projekt auswählen und rechts zu **Leistungsbereiche** gehen.
2. Alle zum Auftrag gehörenden Bereiche auswählen, beispielsweise Elektroinstallation, Sicherheitsbeleuchtung oder Brandschutzabschottungen.
3. Die **Aktive Auswahl** kontrollieren und die Speicherbestätigung abwarten.
4. Anschließend Gerätelisten und Dokumentenmatrix prüfen: Der gewählte Umfang beeinflusst die angebotenen Listen und Dokumente.


Bereiche nach dem tatsächlichen Auftrag auswählen. Einen benötigten Bereich nicht abwählen, nur um fehlende Unterlagen aus dem Fortschritt zu entfernen. Beim Abwählen etwaige Hinweise und Bestätigungen sorgfältig lesen.

## 5. Dokumentenmatrix prüfen

Unter **Export → Matrix** legst du fest, welche Einträge zur Dokumentation gehören.

1. Den Titel und den zugehörigen Leistungsbereich jeder relevanten Zeile prüfen.
2. Über **Ausgabe** die gewünschte Ausgabe auswählen.
3. **Pflicht**, Dokumenttyp und **Quelle** beachten. Ein manuell zu liefernder Nachweis entsteht nicht automatisch durch Anklicken.
4. Die angezeigten Ausgabekapitel kontrollieren. Übergeordnete Kapitel für ausgewählte Gerätelisten und Anhänge werden automatisch ergänzt.


**Kapitel** ist die aktuelle Ausgabenummer; **Original** bezeichnet die ursprüngliche Vorlagenzuordnung. Kapitelüberschriften ohne eigene Datei sind Struktur, keine zusätzlichen Einzel-PDFs. Nach Änderungen des Umfangs die PDFs neu erzeugen und die Exportliste erneut prüfen.

## 6. Gerätelisten bearbeiten

Die **Summenansicht** zeigt die Listenübersicht. Ihr Zähler in der Seitenauswahl addiert die Gerätepositionen der dort angezeigten Listen; er zählt Listenzeilen, keine Stückzahlen innerhalb einer Position.

1. **Gerätelisten** öffnen und links beziehungsweise in der Bereichsauswahl den passenden Leistungsbereich wählen.
2. Die Positionen des tatsächlichen Bestands erfassen: Hersteller, System, Typ, Beschreibung und die für die Liste benötigten technischen Angaben.
3. Nur tatsächlich optionale Felder leer lassen. Vorhandene Musterpositionen fachlich prüfen und entsprechend bearbeiten.
4. Falls erforderlich weitere Positionen hinzufügen. Eine einzelne Position über den zugehörigen Papierkorb entfernen; zuvor die richtige Zeile prüfen.
5. Nach der Speicherbestätigung in der PDF-Vorschau die ausgegebene Liste kontrollieren.


**Bedienungsanleitung zuordnen:** Die passende PDF unter **Anhänge → Bedienungsanleitungen** importieren. Danach in der Gerätezeile die Anleitung auswählen. Das **Plus** neben der Auswahl führt zum passenden Anhangsbereich. Zuordnung und späteren Kapitelverweis in der PDF prüfen; eine verfügbare Auswahl allein bestätigt noch keine passende Anleitung.

**Vorlagen:** Das Drei-Punkte-Menü bietet Werkzeuge für die jeweilige Liste. Vorlagen bewusst verwenden und die vorhandenen Positionen vorher prüfen, da das Laden einer Vorlage Positionen ersetzen kann. Globale Vorlagen verwaltet der Systemadmin.

**LV-Position anzeigen:** In der jeweiligen Liste das Drei-Punkte-Menü öffnen und **LV-Position anzeigen** abwählen. Das blendet die Spalte nur am Bildschirm aus. Die Einstellung gilt pro Konto, Projekt und Liste in diesem Browser; ohne verfügbaren Browserspeicher nur bis zum Neuladen. LV-Werte bleiben gespeichert und die PDF-Ausgabe unverändert. Zum Bearbeiten der LV-Werte die Spalte wieder einblenden.

**Kunden-PDF:** Neu erzeugte Gerätelisten zeigen Hersteller, Typ und das zugehörige Datenblattkapitel. Strukturierte EAN/GTIN und Bestell-/Artikelnummern erscheinen als zusätzliche Spalten, wenn vorhanden. Die Spalte „Datenblatt · Kapitel“ nennt das tatsächliche Kapitel des zugeordneten, lesbaren und im aktuellen Export enthaltenen Datenblatts, identisch zum Inhaltsverzeichnis. Ohne passenden freigegebenen Bezug steht „–“; ein noch offener Vorschlag zählt nicht. Gemeinsame Originale können bei mehreren Geräten dieselbe Kapitelnummer tragen. Beschreibungen, Einbaustatus, interne Quellen und System-/LV-Angaben bleiben außerhalb des Kunden-PDFs. Verschieben, Umnummerieren, Ausschließen oder Entfernen eines verknüpften Datenblatts macht die bisher erzeugte Geräteliste veraltet. Dann die Gerätelisten unter Export → PDF-Dokumentation neu erzeugen. Die gespeicherten Angaben und GUI-Verknüpfungen bleiben erhalten. Frühere erzeugte Geräte-PDFs werden als veraltet markiert; unter Export → PDF-Dokumentation die Gerätelisten neu erzeugen. Originaldateien und Freigaben bleiben erhalten.

## 7. Anhänge und Nachweise verwalten

1. **Anhänge** öffnen und zuerst die passende Kategorie wählen, etwa Stromlaufpläne, Messprotokolle, Bedienungsanleitungen oder Nachweise.
2. Über **Datei** die gewünschte Datei auswählen und **Importieren** öffnen.
3. Im Importdialog Titel und die angebotenen Zuordnungen prüfen. Mit **Import speichern** abschließen.
4. Die Datei in der Liste beziehungsweise Kachelansicht wiederfinden. Über **Bearbeiten** Metadaten und Zuordnungen ergänzen; über **Vorschau** den tatsächlichen Inhalt ansehen.
5. Bei PDF-Anhängen anschließend in Matrix und Export prüfen, ob sie an der richtigen Stelle aufgenommen werden.


Die Aufnahme zeigt eine leere Kategorie des Testprojekts. Im eigenen Projekt erscheinen importierte Dateien als Einträge. Dateiname und Titel allein beweisen nicht, dass die richtige Revision oder der richtige Plan ausgewählt wurde.

**Brandschutzbilder** gehören in die Kategorie **Brandschutz**. Die Zuordnung zu einer Schottung und zu Foto 1 oder Foto 2 erfolgt im Bearbeitungsdialog. Bereits belegte Fotoplätze anderer Anhänge sind nicht frei verfügbar.

## 8. Brandschutz dokumentieren

1. Den Leistungsbereich **Brandschutzabschottungen** auswählen, wenn er zum Auftrag gehört.
2. Unter **Übersicht → Arbeitsschritte → Brandschutz prüfen** die Fachseite öffnen.
3. Mit **Brandschottung hinzufügen** einen Eintrag anlegen beziehungsweise einen vorhandenen bearbeiten.
4. Geschoss, Raum, Bauteil, Abschottungssystem, Hersteller, Zulassung, Feuerwiderstand und weitere erforderliche Angaben erfassen. **Aktiv** kennzeichnet berücksichtigte Schottungen.
5. Unter **Anhänge → Brandschutz** die passenden Fotos importieren und der richtigen Schottung als Foto 1 beziehungsweise Foto 2 zuordnen.
6. Warnungen prüfen und die Brandschutz-PDF neu erzeugen.


Ein eingetragener Verweis auf ein fehlendes oder nicht zugreifbares Foto erzeugt eine Warnung. Die Meldung nennt das betroffene Fotofeld; sie zählt Fotoverweise, nicht PDF-Seiten. Ein leeres optionales Fotofeld erzeugt keine solche Dateiwarnung. Ob ein Foto fachlich erforderlich ist und die richtige Ausführung zeigt, muss weiterhin verantwortlich geprüft werden. Im Screenshot ist der Beispielseintrag noch nicht ausgefüllt.

Fehlende Bilder nachliefern und zuordnen; einen berechtigten Hinweis nicht durch Entfernen des Verweises verdecken. Mehr dazu: [Brandschutzfotos prüfen](BEDIENUNGSANLEITUNG.md#fotos-und-brandschottungsfotos).

Der Agent sucht zuerst passende Herstellerformulare oder Muster im Systemnachweis. Ein als Vorlage oder unvollständiger Entwurf gekennzeichnetes Formular erfüllt keine fertige Pflichtbestätigung, auch wenn du es zur Ablage manuell übernimmst. Fehlende Angaben und DUMMY-Daten bleiben sichtbar. [Recherche- und Formularablauf](DOKU_ASSISTENT.md).

Der Agent kann aus einer offiziellen Produktseite kompakt passende PDF-Links ermitteln. Die anschließende Artikel-/Variantenprüfung und deine manuelle Einzelprüfung bleiben erforderlich. [Hersteller-Linkermittlung](API_MCP.md).

## 9. PDF-Dokumentation erzeugen und prüfen

1. **Export → PDF-Dokumentation** öffnen.
2. Mit **Alles generieren** die internen Dokumente neu erzeugen. Einzelaktionen für Inhaltsverzeichnis, Formulare, Gerätelisten und Brandschutz stehen zusätzlich zur Verfügung.
3. Im **Inhaltsbaum** eine Datei auswählen und die Vorschau prüfen.
4. Projektkopf, Kapitel, Geräteangaben, Fotos, Textumbrüche und Anlagen kontrollieren.
5. Nach Änderungen an Quelldaten erneut erzeugen. Bereits vorhandene PDFs ändern sich durch einen reinen Seitenaufruf nicht.


**Alles generieren** erzeugt interne Dokumente. Externe Messprotokolle, Pläne oder andere manuelle Nachweise müssen trotzdem bereitgestellt werden. Die erzeugten Formulartexte benötigen eine fachliche Prüfung.

## 10. Gesamt-PDF und ZIP erstellen

### Zuerst den Umfang prüfen

Unter **Export → Exporteinstellungen** die vorhandenen und fehlenden Dateien prüfen. **Exportliste prüfen** aktualisiert Reihenfolge und Dateistatus; es beschafft keine fehlenden Unterlagen.

| Anzeige | Bedeutung |
| --- | --- |
| Geplante Einzel-PDFs | Für den ausgewählten Umfang erwartete PDF-Dateien |
| Vorhandene Einzel-PDFs | Tatsächlich verfügbare Einzeldateien |
| Fehlende Einzel-PDFs | Geplante, aber nicht vorhandene Dateien |
| Fehlerhaft / veraltet | Dateien, die geprüft beziehungsweise neu erzeugt werden müssen |
| Fehlende Pflicht | Noch fehlende als Pflicht gekennzeichnete Unterlagen |
| Vorhandene PDF-Seiten | Tatsächliche Seiten der vorhandenen PDFs; eine mehrseitige Datei zählt entsprechend |
| Strukturüberschriften | Gliederungseinträge ohne eigene PDF-Datei |


Gesamt-PDF und separate Druckhilfen erhöhen den Zähler für Einzel-PDFs nicht zusätzlich. Im Beispiel bestehen **33 Einzel-PDFs aus 35 Seiten**; die Zahlen sind deshalb unterschiedlich.

### Danach die Ausgabe erstellen

1. **Export → ZIP-Export** öffnen.
2. **Finalen Export vorbereiten** auswählen. Interne Dokumente werden aktualisiert; Gesamt-PDF, ZIP und Reihenfolgeprotokoll werden erstellt.
3. Die Ergebnisnachricht lesen. Bei **Unvollständiger Export** die genannten Dateien oder Fotos ergänzen beziehungsweise Zuordnungen korrigieren und erneut erzeugen.
4. Gesamt-PDF über **Vorschau** kontrollieren. Die benötigten Dateien über **Download** herunterladen.
5. In **EXPORT_REIHENFOLGE.txt** die Reihenfolge und Hinweise auf ausgelassene oder fehlende Quellen prüfen.


**„Bereit“ beschreibt die Verfügbarkeit der Datei. Es bedeutet nicht, dass die Dokumentation vollständig ist.** Im gezeigten Testprojekt wurden Gesamt-PDF und ZIP erstellt, obwohl 15 geplante PDF-Dateien fehlen. Das Ergebnis ist ein Teilstand und darf nicht als vollständig freigegeben werden. Verbindlich sind auch die Exportmeldung, die Dateiprüfung und das Reihenfolgeprotokoll.

Die Untermenüs von **Doku-Assistent**, **Export** und **Einstellungen** bleiben beim Scrollen unter der Hauptnavigation sichtbar. Auf schmalen Fenstern lassen sich die Menüpunkte innerhalb der Leiste horizontal scrollen.

## 11. Trennstreifen und Ordnerrücken drucken

### Trennstreifen

Unter **Export → Trennstreifen** stehen Druckvorschau und Einstellungen direkt nebeneinander; auf kleinen Bildschirmen untereinander.

1. **240 × 105 mm · Einzelstreifen** oder **A4 quer · 2 Streifen je Blatt** wählen. Bei ungerader Anzahl bleibt die letzte A4-Hälfte leer.
2. Kapitel aus dem aktuellen Dokumentationsplan einzeln auswählen; **Alle** und **Keine** erleichtern größere Druckaufträge. Die ursprüngliche Kapitelnummerierung und Reihenfolge bleiben erhalten.
3. Kapitelüberschrift innen, Titel am Registerrand, Projektname/-nummer und Firmenlogo nach Bedarf einschalten. Das Logo stammt aus **Einstellungen → Firma** und muss als lesbare PNG-/JPG-Datei vorliegen. Links bleibt Platz für die Lochung, der Registerrand wird gedreht beschriftet. Rahmen/Falzlinie und zusätzliche A4-Schnittlinien lassen sich abwählen.
4. Mit den Pfeilen durch die Vorschauseiten wechseln. Die Anzahl gewählter Streifen und benötigter Druckseiten aktualisiert sich direkt.
5. **PDF erzeugen** wählen und die tatsächliche Druckdatei über **Erzeugtes PDF öffnen** prüfen. Mit **100 % / tatsächlicher Größe** drucken und vor einer größeren Serie einen Probeausdruck machen.

Die Vorschau ist ein Layoutschema; Schriftumbruch und Bilddarstellung können im PDF abweichen. Einstellungen werden erst beim Erzeugen gespeichert. **Änderungen verwerfen** stellt die gespeicherten Werte wieder her und wählt alle Kapitel. Die Kapitelauswahl gilt nur für den aktuellen Druckauftrag und wird nicht dauerhaft gespeichert. Ohne ausgewähltes Kapitel wird kein PDF erzeugt; eine veraltete Auswahl wird vor dem Ersetzen vorhandener Ausgaben abgewiesen. Frühere PDF-Ausgaben bleiben in der Ausgabehistorie erhalten.

### Ordnerrücken auf Klebeetiketten

Bei **Quer zum Rücken** ist jedes Etikett als gerahmte Tabelle aufgebaut: Logo, Projektname, Projektangaben und Ordnernummer haben feste Hauptabschnitte. Jede gewählte Projektangabe erhält darin eine eigene Zeile mit Bezeichnung und Wert. Logo und Texte bleiben mittig; abgewählte Etiketten bleiben vollständig leer.

Die vorhandenen Profile sind selbstklebende A4-Ordneretiketten, keine Einsteckschilder. Etikettenmaße, Bogenränder, Feldabstände und Ausrichtung müssen zum tatsächlich verwendeten Bogen passen. Weitere Maße oder Herstellerprofile erst nach Prüfung der jeweiligen Druckvorlage verwenden.

1. **Export → Ordnerrücken** öffnen.
2. Das zum vorhandenen Klebeetikettenbogen passende Avery-Zweckform-Format direkt über die Blattbogen-Symbole wählen. Avery-Nummer und Maß stehen neben dem Symbol; das gewählte Feld ist blau markiert. Mit Tab und Pfeiltasten lässt sich die Auswahl ebenfalls bedienen:

   | Vorlage | Etikettenmaß | Rücken je A4-Bogen |
   | --- | --- | --- |
   | L4760 / 38x192-R | 38 × 192 mm · schmal, kurz | 7 |
   | L4761 / 61x192-R | 61 × 192 mm · breit, kurz | 4 |
   | L4758 / 38x297-R | 38 × 297 mm · schmal, lang | 5 |
   | L4759 / 61x297-R | 61 × 297 mm · breit, lang | 3 |

   Die langen Rücken liegen nebeneinander und reichen über die gesamte A4-Höhe. Das Griffloch erscheint in der Vorschau als gestrichelter Kreis; es wird nicht mitgedruckt. Beschriftung und Tabellenrahmen enden 3 mm vor dem Loch. Logo und Texte werden auf der nutzbaren Fläche darüber mittig gesetzt. Quelle: [Avery-Zweckform-Vorlagenübersicht](https://www.avery-zweckform.com/tipp/vorlagen-ordnerruecken).
3. Unter **Textausrichtung** das Symbol **Längs** oder **Quer** wählen. Quer ist am aufgestellten Ordner waagerecht lesbar. Die Vorschau folgt der Auswahl unmittelbar; die eigentliche Druckdatei ändert sich erst mit „PDF erzeugen“. Logo und sämtliche Texte sind in beiden Richtungen immer mittig ausgerichtet. **Firmenlogo drucken** verwendet das unter Einstellungen → Firma hinterlegte PNG-/JPG-Logo; ohne druckbares Logo steht mehr Textbreite zur Verfügung.
4. **Manuell** oder **Automatisch** wählen. Bei automatischer Berechnung den Wert **Seiten je Ordner** passend zur tatsächlichen Ablage setzen; Standard ist 80.
5. Unter **Beschriftung** die gewünschten Angaben auswählen. Links aktualisieren sich Layoutschema, Ordnerzahl und benötigte A4-Bögen direkt. Die Vorschau zeigt sofort den **gesamten Blattbogen mit allen Etiketten**; ein Ansichtswechsel ist nicht erforderlich. Je nach physischer Etikettenlage und Beschriftungsrichtung wird ausschließlich die Bogenansicht automatisch zur Leserichtung gedreht. **+ / −** vergrößern oder verkleinern die Ansicht, **Einpassen** zeigt den Bogen vollständig im verfügbaren Platz. Beim Ändern der Druckrichtung oder des Formats passt sich die Vorschau neu an; die tatsächliche PDF-Ausrichtung bleibt erhalten.
6. Im Blattbogen bereits verbrauchte Etiketten **anklicken und abwählen**. Graue Felder mit „Leer lassen“ bleiben im PDF vollständig leer. Die Ordnernummern verteilen sich fortlaufend auf die übrigen Felder und bei Bedarf auf den nächsten Bogen. Mit **Alle Felder nutzen** die Auswahl zurücksetzen. Felder lassen sich auch mit Tab und Leertaste/Enter bedienen.
7. **PDF erzeugen** wählen. Die Ansicht bleibt mit Zoom, aktuellem Bogen und abgewählten Etiketten stehen; die Rückmeldung erscheint direkt daneben. Anschließend über **Erzeugtes PDF öffnen** die tatsächliche Druckdatei prüfen. Etiketten mit 100 % / tatsächlicher Größe drucken und einen Probeausdruck prüfen.

**Änderungen verwerfen** stellt die zuletzt gespeicherten Werte wieder her und gibt alle Druckfelder frei. Die Feldauswahl gilt nur für den aktuellen Druckauftrag; innerhalb der geöffneten Ansicht bleibt sie nach „PDF erzeugen“ erhalten. Beim Formatwechsel oder vollständigen Neuladen sind alle Felder wieder nutzbar. Andere Bögen lassen sich über die Pfeile einstellen. Vollständig abgewählte Bögen bleiben im PDF als leere Seiten enthalten. Änderungen an den Feldern erzeugen und verändern noch kein PDF; Einstellungen werden weiterhin beim Erzeugen gespeichert. Die Layoutvorschau zeigt Bogenpositionen und Beschriftung vereinfacht, keine verbindliche Typografie des Druck-PDFs. Auf kleinen Bildschirmen stehen Vorschau und Einstellungen untereinander. Vergrößerte Etiketten lassen sich innerhalb der Vorschau scrollen; die übrige Seite wird dadurch nicht breiter.


Die automatische Anzahl berücksichtigt vorhandene PDF-Seiten. Fehlende Dateien werden nicht geschätzt. Papier, ein-/beidseitiger Druck und tatsächliche Ordnerkapazität können die benötigte Anzahl verändern. Trennstreifen und Ordnerrücken sind eigenständige Druckhilfen.

## 12. Projektpakete und Archiv verwenden

### Drei unterschiedliche Zwecke

| Du möchtest … | Verwende … |
| --- | --- |
| Die erzeugte Dokumentation an jemanden weitergeben | Gesamt-PDF und Dokumentations-ZIP unter Export |
| Ein bearbeitbares Projekt übertragen | Projektpaket unter Projekte → Import / Pakete |
| Alle Projekte, Konten, Einstellungen und historische Dateien absichern | Eine vollständige Sicherung durch die zuständige Administration |

### Projektpaket erstellen

1. Das richtige Projekt öffnen und **Projekte → Import / Pakete** aufrufen.
2. Festlegen, ob Uploads, generierte PDFs und finale PDFs enthalten sein sollen. Für eine ZIP-Datei **ZIP-Datei erzeugen** aktiv lassen.
3. **Projekt exportieren** wählen.
4. Den Eintrag unter **Letzte Exporte** prüfen und Manifest beziehungsweise ZIP herunterladen.
5. Hinweise auf fehlende Quellen oder separat aufbewahrte historische Ausgaben beachten. Ein Paket kann trotz vorhandener ZIP unvollständige Quellen enthalten.


### Projektpaket importieren

Der zuständige Administrator muss das entpackte Paket zuerst im vorgesehenen Importbereich deines Kontos bereitstellen. Der Bildschirm ist **kein ZIP-Upload**.

1. Unter **Importordner** den bereitgestellten Paketnamen eingeben.
2. **Validieren** wählen und alle Hinweise lesen.
3. Nur bei passendem Prüfergebnis **Projekt importieren** wählen.
4. Das importierte Projekt öffnen und Stammdaten, Anhänge, Fotos und Exporte kontrollieren.

Bei bereits vorhandener Projektkennung entsteht eine neue Kennung; vorhandene Projekte werden nicht überschrieben. Das Paket enthält keine Konten oder Passwörter und ersetzt keine vollständige Sicherung. Details zum Verfahren stehen unter [Projektarchive](BEDIENUNGSANLEITUNG.md#projektpakete-und-archive).

### Archivstatus

Unter **Projekte → Alle Projekte** findest du bei jedem aktiven Projekt **Archivieren**. Du kannst dieselbe Aktion auch oben bei den geöffneten Projektdaten wählen. Prüfe den Projektnamen im Bestätigungsfenster und bestätige bewusst. Danach erscheint das Projekt unter **Archiviert** beziehungsweise **Projekte → Archiv**.

Mit **Wieder aktivieren** in der Übersicht oder im Archiv holst du das Projekt zurück in die aktive Liste. Dabei wird nicht automatisch ein anderes Projekt geöffnet. Archivieren ändert nur den Status: Daten, Dateien und Freigaben bleiben erhalten. Archivierte Projekte lassen sich weiterhin öffnen. Als gelöscht markierte Projekte können über diese Aktion nicht wieder aktiviert werden.

Bei einem inzwischen geänderten Projektstand bleibt die Aktion gesperrt: **Projektliste neu laden**, aktuellen Status prüfen und erneut bewusst entscheiden. Lesekonten haben keine Archivaktionen.

Unter **Projekte → Archiv** findest du archivierte beziehungsweise als gelöscht markierte Projekte. Dieser Status ist von einem exportierten Projektpaket zu unterscheiden. Die Anwendung beschreibt gelöschte Projekte als Statusmarkierung; für die Datensicherung trotzdem ein geeignetes Paket beziehungsweise eine Vollsicherung verwenden.

## 13. Darstellung und Einstellungen

Für den schnellen Wechsel zwischen heller und dunkler Darstellung das **Mond-/Sonnensymbol** im Kopfbereich verwenden.

Unter **Einstellungen → Theme** stehen Presets und eigene Farb-, Größen- und Formwerte zur Verfügung. Eigene Änderungen mit **Theme speichern** bestätigen. **Zurücksetzen** und Preset-Wechsel bewusst verwenden, da sie eigene Darstellungswerte ersetzen können.


Globale Einstellungen und Vorlagen gelten systemweit, Firmendaten für den Mandanten und persönliche Erstellerangaben für den jeweiligen Benutzer. Diese Änderungen mit dem zuständigen Systemadmin abstimmen.


**In der Vorschau vom 18.11.2026** gibt es den eigenen Tab **Projektordner** für die gespeicherten Ordner-Vorgaben. Systemadmins erreichen **Benutzer** auch über das Benutzermenü und **Sicherheitsprotokoll** über die Einstellungsleiste. Im Protokoll führt dieselbe Leiste zurück zu den anderen Bereichen.


## 14. Konten und Rollen verstehen

| Rolle | Möglichkeiten |
| --- | --- |
| Nur lesen | Eigene Projekte und vorhandene Dateien ansehen |
| Benutzer | Eigene Projekte bearbeiten, Unterlagen und Pakete erzeugen oder importieren |
| Systemadmin | Zusätzlich Konten, globale Einstellungen und Vorlagen verwalten |

Welche Schaltflächen verfügbar sind, hängt von der Rolle ab. Systemadmin-Rechte bedeuten keinen direkten Zugriff auf die Projektdateien anderer Konten.

Neue Konten und Passwortprobleme bearbeitet der Systemadmin unter **Einstellungen → Benutzer**. Neue Passwörter benötigen mindestens 12 Zeichen. Ein erfolgreicher Passwortreset beendet vorhandene Anmeldungen des betroffenen Kontos. Ein eigener Passwortwechsel für normale Benutzer ist derzeit noch nicht vorgesehen.

Die Selbstregistrierung ist standardmäßig geschlossen. Sie wird nicht für die normale Nutzung eines zugewiesenen Kontos benötigt. Nach der Arbeit auf gemeinsam genutzten Geräten über das Benutzermenü abmelden. Details für Kontoverantwortliche: [Benutzerverwaltung](BEDIENUNGSANLEITUNG.md#konten-und-berechtigungen).

### Aktive Anmeldungen

Unter **Einstellungen → Benutzer / Mein Profil → Aktive Anmeldungen** oder direkt im Benutzermenü siehst du deine angemeldeten Browser. **Dieses Gerät** markiert die aktuelle Sitzung. Systemadmins können unter **Alle Benutzer** zusätzlich die Sitzungen anderer Konten sehen und nach Benutzer oder Firma suchen.

**Abmelden** beendet genau die ausgewählte Sitzung. **Hier abmelden** beendet die aktuelle. **Alle anderen abmelden** betrifft ausschließlich deine übrigen Sitzungen; dieses Gerät und API-/MCP-Zugänge bleiben bestehen. Die Aktionen verlangen eine Bestätigung und sind gegen fremde Formularaufrufe geschützt. Benutzer mit Nur-lesen-Rolle dürfen ihre eigenen Anmeldungen ebenfalls beenden.

Geräte- und Browserangaben sind grobe Hinweise des Browsers. Ältere Anmeldungen können unbekannte Angaben haben; die letzte Aktivität wird erst mit neuer Erfassung verfügbar und höchstens alle fünf Minuten gespeichert. Kein Standort, keine IP-Adresse und keine rohe Browserkennung werden dafür gespeichert. **Aktualisieren** lädt den Stand neu; es gibt keine automatische Dauerabfrage.

## 15. Häufige Fragen und Fehlermeldungen

| Beobachtung | Bedeutung und nächster Schritt |
| --- | --- |
| „Unvollständiger Export“, obwohl PDF und ZIP bereitstehen | Die Dateien existieren, aber Quellen fehlen oder wurden nicht übernommen. Exporteinstellungen und Reihenfolgeprotokoll prüfen, Unterlagen ergänzen, erneut erzeugen. |
| „Brandschutz-Fotoverweis … fehlt“ | Eingetragene Fotodatei ist nicht erreichbar. Richtige Datei nachliefern und der betroffenen Schottung zuordnen; anschließend PDFs neu erzeugen. |
| 100 % oder „Bearbeitet“, aber Inhalt ist fachlich falsch | Die Anzeige bewertet hinterlegte Angaben beziehungsweise den Arbeitsstand. Inhalte und Nachweise separat prüfen. |
| Änderung wird nicht gespeichert | Meldung lesen und Eingaben zunächst erhalten. Verbindung und Anmeldung prüfen; fehlgeschlagene Änderungen nicht als gespeichert behandeln. |
| Konflikt oder veralteter Bearbeitungsstand | In einem anderen Fenster wurde zwischenzeitlich gespeichert. Eigene offene Eingaben notieren, aktuellen Stand laden und Änderungen bewusst zusammenführen. |
| Eine PDF zeigt alte Angaben | Nach der Speicherbestätigung die passende PDF beziehungsweise den finalen Export erneut erzeugen. |
| Datei erscheint im falschen Kapitel oder fehlt | Kategorie, Geräte-/Schottungszuordnung, Leistungsbereich und Matrixauswahl prüfen. Danach Exportliste aktualisieren. |
| Die Anleitung eines Geräts ist nicht auswählbar | PDF unter Anhänge → Bedienungsanleitungen importieren; dann die richtige Gerätezeile öffnen und Zuordnung prüfen. |
| Geräteliste oder Fachbereich fehlt | Zuerst aktives Projekt und dessen gewählte Leistungsbereiche prüfen. |
| Tabellenfelder sind abgeschnitten | Im Tabellenbereich horizontal scrollen; gegebenenfalls ein breiteres Browserfenster verwenden. |
| Bearbeiten ist nicht möglich | Aktives Konto und Rolle prüfen; bei „Nur lesen“ den Systemadmin ansprechen. |
| Passwort vergessen | Den zuständigen Systemadmin um einen Reset bitten. |
| Import erwartet einen Ordner statt einer ZIP | Entpacktes Paket durch die Administration bereitstellen lassen, Paketnamen eingeben, validieren und anschließend importieren. |

## 16. Checkliste vor der Weitergabe

- Richtiges Projekt und richtige Projektnummer ausgewählt.
- Musterangaben ersetzt; Auftraggeber, Objekt, Bearbeiter und Datum geprüft.
- Leistungsbereiche und Ausgabeumfang entsprechen dem tatsächlichen Auftrag.
- Geräte, Pläne, Nachweise und Brandschutzbilder passen zum Bestand.
- Fehlende Pflichtunterlagen und Dateiwarnungen geklärt.
- PDFs nach der letzten Änderung neu erzeugt und inhaltlich geprüft.
- Kapitel, Reihenfolge, Seiten und Gesamt-PDF kontrolliert.
- Exportmeldung und Reihenfolgeprotokoll gelesen; Teilstände ausdrücklich gekennzeichnet.
- Fachlich verantwortliche Person hat die Dokumentation geprüft und freigegeben.
- Benötigte Ausgaben gesichert beziehungsweise übergeben.

[Zurück zur Projektübersicht im README](../README.md) · [Weitere Dokumentation](README.md)

## Dokumentationsstand und Erklärungen

Die Übersicht und der Doku-Assistent trennen den Stand der Angaben von freigegebenen Unterlagen. Offene Angaben und Unterlagen stehen direkt am Fortschritt; die Aufschlüsselung lässt sich über „Details zum Stand“ öffnen. Der schmale Farbbalken im Menü „Übersicht“ zeigt den daraus berechneten Dokumentationsstand ohne sichtbare Prozentzahl. Das Erzeugen von PDFs erhöht diesen Stand nicht. Neue Anforderungen können den Wert wieder verringern; 100 Prozent sind keine fachliche Anlagenabnahme.

Erklärungen aus Leistungsbereichen enthalten fünf Abschnitte: Projekt und Firma, eigener Leistungsumfang, technische Grundlagen, Erklärung zur Ausführung und Unterzeichnung. Fehlende Angaben bleiben sichtbar. Eigene Texte und ausgeschaltete Bereichsformulare werden erhalten. Messungen, Inbetriebnahme, Unterschriften und Freigaben werden nicht automatisch bestätigt. Neue Texte erscheinen bei der nächsten bewussten Formularerzeugung im Export; vorhandene PDFs bleiben erhalten.


## Abnahme- und Einweisungsprotokolle

Beim Erzeugen der Dokumentation bereitet edoku Protokolle in den bestehenden Kapiteln Abnahme und Einweisung vor. Sind aktive Einweisungs- bzw. ausdrücklich als Abnahmeprotokoll geführte Fachunterkapitel vorhanden, erhalten diese eigene Vorlagen. Technische Abnahmebescheinigungen (beispielsweise für Blitzschutz) bleiben eigenständige Originalnachweise und werden nicht in VOB-Protokolle umgedeutet. Anderenfalls dient das bestehende Hauptkapitel als allgemeines Protokoll. Projektname/-nummer, Auftraggeber, Liegenschaft, Firmenstammdaten und vorhandener Leistungsumfang werden übernommen. Unbekannte Angaben bleiben als **Offen** sichtbar. Ein allgemeines Projekt-/Druckdatum wird nicht als Abnahme- oder Einweisungstermin übernommen.

Die Vorlagen tragen **ENTWURF**. Termin, Teilnehmende, tatsächlicher Umfang, Ergebnis, Mängel/Vorbehalte und Unterschriften werden erst bei der Durchführung ergänzt. Auswahlkästchen bleiben leer. Das Einweisungsprotokoll bestätigt keine Abnahme. Beim Abnahmeprotokoll ist der VOB/B-Bezug nur bei entsprechender vertraglicher Vereinbarung anzuwenden. Es handelt sich um edokus eigene Vorlagen, nicht um amtliche VHB-Formblätter. Orientierung: [VOB/B, insbesondere § 12](https://www.bmwsb.bund.de/SharedDocs/downloads/Webs/BMWSB/DE/veroeffentlichungen/bauen/vob-teil-b.pdf?__blob=publicationFile&v=1), [VHB Bund, Formblatt 442](https://www.fib-bund.de/Inhalt/Vergabe/VHB/VHB_2017_Lesefassung_2023.pdf).

**Vorhandenes Original verwenden:** Unter **Anhänge → Abnahmeprotokolle** bzw. **Einweisungsprotokolle** die PDF hochladen und das passende **Protokoll im Export** auswählen. Bei nur einem passenden Ziel ist es vorausgewählt. Das Original ersetzt ausschließlich dieses Protokoll; andere Kapitel bleiben erhalten. Mehrere Original-PDFs werden vollständig übernommen. Eine erneute Dokumentationserzeugung stellt den Entwurf nicht wieder davor. Wird der Export des Originals ausgeschaltet, kann die Vorlage wieder verwendet werden. Fehlende Originale werden angezeigt und nicht still ersetzt.

Vom Agenten vorgeschlagene Dateien bleiben bis zur tatsächlichen Sichtung und manuellen Einzelprüfung im Doku-Assistenten unübernommen. Dort bei Bedarf die Zielzuordnung korrigieren. Dateientscheidungen und Originale bleiben erhalten. Unterschriften auf eingescannten bzw. visuell ausgefüllten Originalen erscheinen mit der Originalseite. Kryptografische PDF-Signaturen können beim Zusammenführen in eine Gesamt-PDF nicht als unverändert gültig zugesagt werden; die unveränderte Originaldatei zusätzlich aufbewahren und verwenden.


### Vereinfachtes Projektmenü

Unter **Projekte** zeigt die seitliche Navigation nur die Projektauswahl; Stammdaten und Leistungsbereiche sind direkt rechts bearbeitbar. Der frühere Menüpunkt „Hersteller & Systeme“ entfällt. Gespeicherte Hersteller-/Systemzuordnungen werden für Dokumentation, Export und MCP weiterverwendet; sie werden durch die Menüvereinfachung nicht gelöscht.

### Kompakte PDF-Dokumentation

Unter Export → PDF-Dokumentation steht links die Inhaltsliste mit Kapiteln und Dokumenten. Die Suche findet Dokumenttitel oder zeigt ein vollständiges passendes Kapitel; beim Leeren wird der vorherige Kapitelzustand wiederhergestellt. Das Minuszeichen klappt alle Kapitel ein. Eine Auswahl aktualisiert die Vorschau direkt; Öffnen zeigt dieselbe PDF in einem neuen Tab. Vorhandene Dokumente und fehlende PDFs bleiben unterscheidbar. Auf schmalen Bildschirmen steht die begrenzte scrollbare Liste über der Vorschau. Die Erzeugen-Schaltflächen behalten ihre bisherigen Funktionen; die Suche ändert keine Exportauswahl oder Projektdaten.


## Installation für einen neuen Test zurücksetzen

Als Systemadmin **Einstellungen → System → Werkseinstellungen** öffnen. Die Seite zeigt, wie viele Projekte und weitere Konten betroffen sind. Passwort erneut eingeben, **ALLES LÖSCHEN** schreiben und die Folgen bestätigen. Danach **Installation zurücksetzen** wählen.

Alle Projektdaten, Dateien, Geräte, Aufträge, Antworten, Freigaben und bisherigen API-/MCP-Schlüssel werden entfernt. Eigene Einstellungen und Vorlagen starten mit Standardwerten. Nur dein eigener Systemadmin-Zugang bleibt erhalten. edoku prüft vorher eine Sicherung samt Wiederherstellung und startet neu. Die Seite meldet den tatsächlichen Erfolg oder einen Prüf-Abbruch. Danach mit dem bisherigen Zugang anmelden und für MCP neue Schlüssel anlegen. Neue Dateien weiterhin einzeln manuell prüfen und freigeben.

Eine geschützte letzte Reset-Sicherung bleibt auf dem Server; externe Sicherungen und die Installationskonfiguration werden nicht gelöscht. Ein Projektarchiv genügt hierfür nicht. [Betriebs- und Wiederherstellungshinweise](UPDATE.md#werkseinstellungen-und-starthelfer-ab-040).


### Erster Einstieg ohne Projekt ab 0.4.2

Nach Werkseinstellungen oder einer neuen Installation ist die Projektauswahl leer. Auch Anmeldung, Neustart und der Besuch der Einstellungen legen nichts an. Unter „Lege dein erstes Projekt an“ einen Namen und bei Bedarf eine Nummer eingeben und bewusst „Projekt anlegen“ wählen. Danach folgen Stammdaten und Materialliste. Alternativ ein Projektpaket importieren oder den Agenten ausdrücklich über MCP ein Projekt anlegen lassen. API-/MCP-Zugänge lassen sich bereits vorher in den globalen Einstellungen einrichten.

<a id="konten-und-berechtigungen"></a>
## Konten und Berechtigungen

Systemadmins verwalten Konten, Rollen und Integrationsschlüssel unter Einstellungen. Jedes Konto hat eigene Projekte; ein API-/MCP-Schlüssel erhält nur die ausgewählten Rechte und Projekte. Viewer dürfen lesen. Dateien eines Agenten werden weiterhin ausschließlich in der GUI einzeln geprüft und freigegeben. [Zugriffsschutz](SICHERHEIT.md).

Unter **Einstellungen → Benutzer** zeigt die Kontenliste Name, Login, Rolle, Firma und Status. Mit Suche und Alle/Aktiv/Gesperrt filtern. **Benutzer hinzufügen** öffnet einen zentrierten Dialog: Login, Name, Passwort, Mandant und Rolle wählen. Ein zugeordnetes Konto sieht die Projekte dieser Firma. Nur lesen erlaubt anzusehen; Benutzer dürfen bearbeiten; Systemadmins zusätzlich Konten und globale Systemeinstellungen verwalten. Die frühere Rolle Admin behält Benutzerrechte.

Unter **Einstellungen → Firma** werden Firmenname, Anschrift, Kontakt und Logo des Mandanten gepflegt. Der Verwalter einer eigenen Firma benötigt dafür keine globalen Systemadminrechte. Neu zugeordnete Mitglieder verwenden die Firmendaten gemeinsam; Lesekonten ändern sie nicht. Bestehende Konten erhalten zunächst getrennte Mandanten, damit bisherige Projekte nicht ungefragt geteilt werden. Die spätere Übertragung bereits verwendeter Konten oder Projekte ist eine eigene Entscheidung, kein automatischer Wechsel.

Die Firmenanschrift kann über **Einzelne Felder** eingegeben werden: Straße, Hausnummer, Adresszusatz, Postleitzahl, Ort und optionales Land. Eine Vorschau zeigt den Adressblock für neue PDF-Ausgaben. **Freie Anschrift** unterstützt beispielsweise Postfächer und abweichende internationale Reihenfolgen. Bestehende freie Anschriften bleiben unverändert; beim Wechsel werden sie als Referenz angezeigt und bewusst in die Felder übertragen.

Mit **Firmendaten speichern** Kontakt und Anschrift gemeinsam übernehmen. **Verwerfen** stellt die zuletzt gespeicherten Eingaben wieder her. Hier wird nicht automatisch gespeichert. Bei einer zwischenzeitlichen Änderung durch einen anderen Benutzer bleiben die eigenen Eingaben sichtbar; vor erneutem Bearbeiten den aktuellen Stand laden und vergleichen. Bereits erzeugte PDFs werden durch die Änderung nicht ersetzt.

Unter **Einstellungen → Benutzer → Mein Profil** oder im Benutzermenü über **Mein Profil** persönliche Angaben und eine eigene PNG-/JPG-Unterschrift hinterlegen. Im eigenen Profil erscheinen keine persönlichen Angaben oder Unterschriften eines Kollegen. Das Firmenlogo stammt aus dem Mandanten. Beim Erzeugen eigener Formulare im Export kann **Meine Unterschrift in Formulare einfügen** ausdrücklich gewählt werden. Standard ist aus; Herstellerunterlagen und hochgeladene Originale werden nicht unterschrieben oder verändert. Eine nicht lesbare Unterschrift führt zu einer Fehlermeldung. Ein Unterschriftsbild ersetzt keine fachliche Prüfung oder dokumentierte Durchführung.

**Bearbeiten** öffnet Rolle, Passwort und Kontostatus. Das eigene Systemadmin-Konto kann dort weder gesperrt noch herabgestuft werden. Ein neues Passwort beendet bestehende Anmeldungen dieses Kontos. Beim Schließen werden eingegebene Passwörter aus dem Dialog entfernt. Selbstregistrierung bleibt eine gesonderte Einstellung: Schalter ändern und **Speichern**. Suche und Filter ändern keine Konten. Unter **Log** nach Aktion/Benutzer suchen und nach Ergebnis filtern; ein Detailfenster zeigt die technischen Kennungen, ohne Logeinträge zu verändern.

Unter **Anhänge** befindet sich über der Dateiliste ein breites Feld **Dateien hier ablegen**. Zuerst Kategorie und Projekt beachten; das Feld zeigt die Zielkategorie, erlaubte Dateiformate und das gemeinsame Größenlimit. Dateien auf dieses Feld ziehen oder über die Dateiauswahl wählen. **Auswahl prüfen** zeigt die Auswahl im Importdialog. Erst **Import speichern** lädt die Dateien hoch. Falsche Formate, leere Dateien und zu große Auswahlen bleiben mit einer Meldung in der Auswahl. Agentenvorschläge benötigen weiterhin die manuelle Einzelprüfung unter Dateien prüfen.

## API und MCP verbinden

Unter **Einstellungen → API & MCP → Verbindung** stehen Serverversionen, Werkzeuganzahl und die Zahl eigener aktiver Zugänge. Die Remote-Adresse lässt sich direkt kopieren; der Status daneben zeigt nur die serverseitige Aktivierung. **Verbindung einrichten** führt durch Betriebsart, Zugang und Konfiguration. Die eigentliche Verbindung startet anschließend im externen MCP-Client.

**Diagnose öffnen** zeigt ein zentriertes Fenster. Ohne Zugangsauswahl wird nur der Server geprüft; mit eigenem Zugang zusätzlich dessen Rechte, auf Wunsch für ein ausgewähltes Projekt. **Prüfung starten** verändert keine Daten und legt keinen Schlüssel an. Das Ergebnis ersetzt keinen Verbindungstest im externen Client.

Unter **Zugänge** zeigt **Details ansehen** die erlaubten Projekte und Rechte. **Zugang hinzufügen** öffnet die bewusste Anlage; bestehende Schlüssel werden nicht verändert. Neue Schlüssel einmal kopieren und privat aufbewahren. Widerrufen benötigt weiterhin eine ausdrückliche Bestätigung. **Werkzeuge** bietet Suche und Filter mit direkt lesbaren Beschreibungen. **Erweitert** enthält die bisherigen Serverfreigaben für Systemadmins. Dateien bleiben ausschließlich unter **Dateien prüfen** manuell einzeln freizugeben.

## Sicherheit und Update-Prüfung

Unter **Einstellungen → System → Sicherheit & Updates** wählen Systemadmins die neuen Vorgaben und anschließend **Vorgaben speichern**. Diese Felder verwenden bewusst kein Auto-Save. Die bisherigen allgemeinen Vorgaben bleiben separat. Meldet edoku einen inzwischen geänderten Stand, Seite neu laden und die gewünschte Auswahl erneut treffen.

**Stärkere Passwörter fordern** gilt nur beim Anlegen oder Ändern eines Passworts. Eine erweiterte Mindestlänge von 15 bis 64 Zeichen wählen. Eine kleine lokale Liste sperrt einige offensichtliche vollständige Kennwörter. Es gibt keine Online-Abfrage des Passworts oder erzwungene Mischung aus Sonderzeichen/Ziffern. Bestehende Passwörter bleiben gültig; ohne erweiterten Modus gilt weiter mindestens 12 Zeichen. Eine Längenprüfung ist kein umfassender Nachweis, dass ein Passwort unbekannt oder nicht kompromittiert ist.

**Gültigkeit neuer Anmeldungen** bietet eine Stunde, acht Stunden, 24 Stunden, sieben oder 14 Tage. Dies ist die gesamte Gültigkeitsdauer ab Anmeldung, kein Inaktivitätszeitgeber. Laufende Sitzungen behalten ihre bisherige Ablaufzeit. API-/MCP-Schlüssel haben weiterhin ihre eigenen Rechte und Laufzeiten unter API & MCP.

**Automatisch nach Updates suchen** kann für sechs Stunden, täglich oder wöchentlich eingeschaltet werden. Die Prüfung läuft auf dem gestarteten edoku-Server; bei ausgeschalteter Anwendung läuft kein Zeitplan. **Version & Updates öffnen** führt zu manueller Prüfung und Release Notes. Die Statusanzeige unterscheidet unbekannten Stand, keine neuere Release, neue Version und Prüfungsfehler. Ein Fehler ist keine Bestätigung, dass der Server aktuell ist.

Diese Funktion liest offizielle GitHub-Releaseinformationen, lädt oder installiert keine Software. Ein Versionswechsel bleibt ein getrennter Schritt mit vollständiger Sicherung und Wiederherstellungsprobe. Projektdateien und Zugangsdaten werden bei der Prüfung nicht übertragen. Hintergrundprüfung ist anfangs ausgeschaltet; ihre Aktivierung ändert keine Dateifreigabe.

## Log

**Einstellungen → Log** ist für Systemadmins verfügbar und zeigt sicherheitsrelevante Aktivitäten mit Zeitpunkt, Benutzer und Ergebnis. Die Suche erfasst den gesamten geprüften Verlauf, einschließlich älterer archivierter Einträge. Zeitraum, Bereich und Benutzer auswählen und **Anwenden** wählen; Enter im Suchfeld funktioniert ebenfalls. Die Ergebnisbuttons wenden die aktuelle Auswahl direkt an. **Zurücksetzen** entfernt die Filter.

Jeweils 50 Einträge erscheinen mit **Ältere** und **Neuere**; vorhandene Filter bleiben erhalten. **Neueste** oder **Aktualisieren** lädt die aktuellen Treffer ab Anfang. **Details** öffnet ein zentriertes Fenster. **Zugehörige Einträge anzeigen** sucht Versuch und Ergebnis derselben Anfrage über deren Kennung. Versuche und Ergebnisse bleiben getrennte Originaleinträge; ein Versuch allein bestätigt keinen Erfolg.

Das Log wird beim Lesen vollständig auf seine Verkettung geprüft. Eine Lesestörung erscheint ausdrücklich und wird nicht als leeres Protokoll dargestellt. Suchen, Filtern und Aktualisieren verändern keine Einträge. Es gibt keine automatische Hintergrundaktualisierung und keine Löschfunktion in dieser Ansicht. Formularinhalte und Zugangsdaten gehören nicht zu den gespeicherten Logmetadaten.

<a id="oberflaeche-und-darstellung"></a>
## Oberfläche und Darstellung

Unter Einstellungen lassen sich helle/dunkle Darstellung, Farben und Abstände anpassen. Die Systemseite zeigt App-, MCP- und API-Version getrennt. „Werkseinstellungen“ ist als roter Verwaltungsbutton gekennzeichnet und führt zuerst zur geschützten Resetansicht; der Button allein löscht keine Daten.

Unter Projekte führt **Alle Projekte** links zur Gesamtübersicht. Nach Auswahl eines einzelnen Projekts sind rechts die Stammdaten, Stockwerke und Leistungsbereiche direkt bearbeitbar. „+“ öffnet eine bewusste Neuanlage mit Namen. Das Anklicken des Links oder erneutes Laden erzeugt kein Projekt.

<a id="fotos-und-brandschottungsfotos"></a>
## Fotos und Brandschottungsfotos

Unter Anhänge normale Fotos und Brandschottungsfotos getrennt zuordnen. Eine Kategorie allein ordnet kein Bild einem Schott zu. Verknüpfte Schottbilder und deren Kennungen erhalten; fehlende oder unlesbare Fotos bleiben im Export sichtbar offen. Ein Produktdatenblatt ersetzt weder Montageanleitung noch Systemnachweis oder ausgefüllte Übereinstimmungsbestätigung.

<a id="projektpakete-und-archive"></a>
## Projektpakete und Archive

Unter Import / Pakete ein vorhandenes Paket zunächst prüfen und anschließend bewusst importieren. Projektpaket und vollständige Installationssicherung erfüllen unterschiedliche Zwecke. Archivierte Projekte bleiben erhalten. Vor Aktualisierung oder Reset eine vollständige Sicherung mit getrennter Wiederherstellungsprobe durchführen. [Update und Sicherung](UPDATE.md).

## Leistungsbereiche in den Einstellungen verwalten

Unter **Einstellungen → Leistungsbereiche** durchsucht und filtert die Liste die Bereiche des geöffneten Projekts. **Bearbeiten** öffnet ein zentriertes Fenster. Oben werden Bezeichnung und aktive Projektauswahl bearbeitet; darunter stehen Abnahme, Einweisung, Konformität, CE, DGUV und Errichter als direkte Formularreiter bereit.

**Änderungen speichern** übernimmt die Eingaben ausdrücklich; **Abbrechen** schließt ohne Speicherung. Formularauswahl und Texte gelten je Bereich für alle Projekte dieses Systems. Die aktive Bereichsauswahl gehört nur zum geöffneten Projekt. Ein leerer individueller Text verwendet wieder den Standard. Unveränderte Texte werden nicht neu geschrieben und bereits erzeugte PDFs bleiben erhalten; neue Texte werden erst bei erneuter bewusster Formularerzeugung verwendet.

**Bereich hinzufügen** legt einen eigenen Bereich an. **Standardbereiche ergänzen** fügt nur fehlende Vorgaben hinzu. Ein bereits in Listen, Matrix oder Systemzuordnungen verwendeter Bereich lässt sich zum Schutz der Bezüge nicht umbenennen. **Bereich entfernen** fragt ausdrücklich nach und entfernt die Bereichsauswahl nur aus diesem Projekt; globale Formulartexte und vorhandene Dateien bleiben erhalten. Die Verwaltung ist Systemadmins vorbehalten, andere Benutzer können die Ansicht lesend öffnen. Wird ein älterer Stand beim Speichern zurückgewiesen, den aktuellen Stand neu laden und die gewünschte Änderung erneut prüfen.

## Theme-Editor

Unter **Einstellungen → Theme** zeigt das Design Studio Vorlagenkarten und die Reiter **Vorlagen**, **Farben**, **Form & Abstände** und **Schrift**. Alle bisherigen Vorlagen einschließlich Kontrast- und alternativer Statusfarben bleiben verfügbar. Farbwerte lassen sich mit Farbauswahl oder Hex-Eingabe ändern; Formen, Schatten, Abstände und Schrift über Zahlenfelder.

Die separate Live-Vorschau verwendet ausschließlich Beispieldaten. Ihre Schalter **Hell/Dunkel** dienen nur dem Vergleich und ändern weder die gespeicherte Standarddarstellung noch die persönliche Browserauswahl. **Standarddarstellung** legt die systemweite Vorgabe beim Speichern fest. Der Schalter in der Topbar bleibt die persönliche Browserauswahl. **Verwerfen** stellt die beim Öffnen geladenen Werte wieder her. Erst **Theme speichern** übernimmt die Einstellungen systemweit; Projekte und Dateifreigaben bleiben unverändert. Systemadmins bearbeiten das Theme, andere Konten öffnen die Ansicht lesend.

## Benutzerprofile und E-Mail-Adressen

Systemadmins öffnen **Einstellungen → Benutzer**. Die Liste zeigt die persönliche Kontakt-E-Mail und lässt sich nach Name, Login und Adresse durchsuchen. **Bearbeiten → Erstellerdaten** enthält Name für Dokumente, Funktion, Telefon und Kontakt-E-Mail des gewählten Kontos. **Konto & Zugriff** bündelt getrennt Rolle, Passwort und Kontostatus. Änderungen werden ausdrücklich gespeichert. Abbrechen verwirft den Kontaktentwurf; Fehler lassen ihn im Fenster stehen. Ein veralteter Profilstand erfordert erneutes Laden, damit neuere Angaben nicht überschrieben werden.

**Kontakt-E-Mail ist keine Änderung des Logins.** Eine Kennung wie „admin“ bleibt gültig. Die Adresse dient den persönlichen Ersteller- und Dokumentangaben; damit wird kein E-Mail-Versanddienst eingerichtet. Die Firmenadresse bleibt separat unter Firma. Nach der Neuanlage eines Kontos öffnet sich die Kontaktbearbeitung direkt.

**Mein Profil** ist auch ohne Zugriff auf die Benutzerliste erreichbar. Dort werden eigene Angaben und die eigene Unterschrift gepflegt. Konten mit der Rolle Nur Lesen bleiben schreibgeschützt. Unterschriften anderer Benutzer werden in der Benutzerverwaltung weder angezeigt noch bearbeitet; die eigene Unterschrift bleibt bei der PDF-Erzeugung ausdrücklich auswählbar. Bestehende Firmen-/Profilinformationen und Dateifreigaben bleiben erhalten.

## Einheitliche Listen und Dialoge

Gerätelisten und Anhänge lassen sich direkt in der jeweiligen Liste durchsuchen. Die Trefferzahl bezieht sich auf sichtbare Zeilen; ausgeblendete Positionen werden nicht gelöscht und bleiben beim Speichern erhalten. Suche und Sortierung speichern keine Daten. Tabellen können innerhalb ihres Listenfensters gescrollt werden.

Anhang-Bearbeitungsfenster behalten Schließen und die unteren Aktionen erreichbar. **Abbrechen** verwirft dort ungespeicherte Änderungen. Fehler bleiben zum Nachlesen sichtbar. Im Doku-Assistenten nennen Statuszeilen die nächste Handlung; Artikelentscheidungen ersetzen keine Dateifreigabe. Neue Dateien werden weiterhin ausschließlich unter **Dateien prüfen** einzeln gesichtet und manuell freigegeben.

## Große Gerätelisten und Abschluss

Ab mehr als 100 Positionen verwendet die Gerätebearbeitung Seiten mit je höchstens 50 Positionen. Die Suche läuft über die gesamte ausgewählte Liste. Änderungen pro Position mit „Speichern“ übernehmen, bevor du die Seite wechselst. Bei einem Konflikt bleiben die Eingaben sichtbar: eigenen Text sichern, den aktuellen Stand neu laden und vergleichen. Ein neuer Eintrag erscheint am Listenende und öffnet direkt seine Bearbeitung. Links wechseln **Aktiv** und **Alle** zwischen den dokumentierten und allen Listen; das Suchfeld findet Listennamen. Rechts zeigt die Übersicht Hersteller, Typ, Beschreibung und vorhandene Unterlagen. **Bearbeiten** öffnet die vollständigen Felder zentriert, längere Beschreibungen sind mehrzeilig. **Speichern** aktualisiert die Zeile ohne Seitenreset. **Abbrechen** fragt bei ungespeicherten Eingaben nach. Auf dem Smartphone stehen die Positionen als Karten untereinander. Auch kleinere Projekte erreichen diese Ansicht über **Kompakte Ansicht**. Dokumentbezüge werden in dieser Ansicht nicht verändert.

Unter Doku-Assistent → Ausgabe zeigt „Was fehlt bis zur Ausgabe?“ die vorhandenen Prüfungen und direkte Links zu offenen Aufgaben, Artikeln und Dateien. Eine technisch erzeugte PDF ersetzt keine fehlenden Unterlagen und keine fachliche Abnahme. Im Dateiprüffenster bietet „Vergleichen“ verwandte Dateien desselben Auftrags; zwei Originale lassen sich nebeneinander prüfen. Die Freigabe erfolgt weiterhin nur in der Einzelprüfung.

Unter Einstellungen → Sicherung sehen Systemadmins den letzten bereitgestellten Betriebsnachweis und den freien Platz auf dem Anwendungsdateisystem. Ohne Nachweis bleibt der Status offen. Host- und Docker-Speicher sind getrennt zu beurteilen.


### Kompaktes Dateiprüffenster

Unter **Doku-Assistent → Dateien prüfen** stehen fertige PDFs und offene Quellen-/Artikelentscheidungen gemeinsam in einer Liste. **Datei prüfen** öffnet die PDF, **Quelle auswählen** bzw. **Artikel zuordnen** öffnet die vorhandenen belegten Optionen. Die Suche erfasst beide Arten; **Übernommen** zeigt bereits entschiedene Dateien. Eine Quellen- oder Artikelwahl gibt keine Datei frei. Technische Probleme erscheinen getrennt als Status. Links aus Aufgaben und Datenblättern führen zu diesem Prüfplatz. Nach der letzten Entscheidung schließt sich der Prüfbereich und die Liste aktualisiert sich.

Unter **Doku-Assistent → Dateien prüfen** öffnet sich die Einzelprüfung zentriert. Die PDF startet vollständig eingepasst; über **Breite** lässt sie sich größer lesen, **Einpassen** zeigt wieder die ganze Seite. Seitenpfeile und **Original** stehen direkt über der Vorschau. Die rechte Seitenleiste bietet **Datei**, **Zuordnung**, **Quelle** und **Vergleich**. Am Desktop bleiben die Einzelentscheidung und die Reiter erreichbar, während längere Angaben innerhalb der Seitenleiste scrollen. Auf schmalen Bildschirmen stehen Vorschau und Angaben untereinander.

Erst nach eigener Sichtung und Bestätigung lässt sich diese eine Datei freigeben. Bei Browserbelegen ist zusätzlich die eigene Quellenprüfung erforderlich. Technische Prüfsperren bleiben verbindlich und werden nicht durch eine Sichtungsbestätigung aufgehoben. Ablehnen und Zurückziehen öffnen die jeweilige Begründung; ohne Absenden wird keine Entscheidung gespeichert.


### Werkseinstellungen bewusst öffnen

Nur Systemadmins sehen unter **Einstellungen → System** ganz unten **Erweitert**. Der Bereich ist zunächst geschlossen. Erst nach dem Öffnen erscheint **Werkseinstellungen → Zurücksetzen …**. Dieser Link öffnet die gesonderte Vorschau und löscht noch nichts. Passwort und ausdrückliche Löschbestätigung bleiben erforderlich.

### Abmelden und Fehlermeldungen

Über das Benutzermenü **Abmelden** beendet edoku deine aktuelle Anmeldung. War die Seite beispielsweise nach einem Update nicht mehr aktuell, erscheint **Abmelden bestätigen** mit deinem Namen. **Jetzt abmelden** beendet nur diese Sitzung; **Angemeldet bleiben** kehrt zur Übersicht zurück. Andere Geräte bleiben angemeldet.

Zentrale Fehlerseiten erklären den nächsten Schritt direkt in einer kompakten Karte. Bei abgelaufener Sicherheitsprüfung die angebotene Seite neu laden und die Aktion bewusst wiederholen. Fehlgeschlagene Speichervorgänge werden nicht automatisch erneut gesendet. Bei fehlender Anmeldung führt der Rückweg zur Anmeldung; interne technische Details erscheinen nicht auf der Fehlerseite.

### Anmeldung

Benutzername oder E-Mail und das bestehende Passwort eingeben, dann **Anmelden** wählen. Über **Anzeigen** neben dem Passwort lässt sich die Eingabe kurz sichtbar machen; **Verbergen** verdeckt sie wieder. Beim Absenden und Verlassen der Seite wird die Anzeige zurückgesetzt. Fehlermeldungen erscheinen direkt in der Anmeldekarte. Passwortmanager können die bestehenden Felder weiterhin ausfüllen; die Anmeldung funktioniert auch ohne JavaScript.

**Registrieren** erscheint nur bei aktivierter Selbstregistrierung. Andernfalls legt die Systemadministration neue Konten an. Die geänderte Gestaltung setzt keine Zugangsdaten zurück und aktiviert die Registrierung nicht automatisch.


## Gestaltung neu erzeugter PDFs

Textdokumente, Formulare und technische Tabellen verwenden gemeinsame Schriftrollen sowie Projektkopf und lokale Seitenzählung. Tabellen und Formularfelder führen lange Angaben vollständig fort. Große technische Tabellen können mehrere Seiten benötigen. Register und Ordnerrücken behalten ihr gewähltes Papierformat und die eingestellten Druckpositionen.

Die Anlagenübersicht verwendet die erfassten Projektdaten und Gerätelisten. Fehlende Ausführungs- oder Prüfangaben sind zu ergänzen; eine optisch fertige Seite ersetzt diese Nachweise nicht. Bestehende individuelle Formulareinstellungen werden weiter berücksichtigt.

Das Softwareupdate verändert keine vorhandenen PDFs oder Dateifreigaben. Die neue Gestaltung gilt bei der nächsten ausdrücklich gestarteten Erzeugung. Bereits übernommene Hersteller- und unterschriebene Originaldateien werden nicht umgestaltet. Neue Dateivorschläge bleiben ausschließlich unter „Dateien prüfen“ manuell einzeln freizugeben.

### Kompakte Erklärungen und Kapiteltitel

Konformitätserklärungen werden vollständig und einseitig ausgegeben. Falls eigene Texte, Schriftgrößen oder sehr lange Projektangaben nicht lesbar auf eine Seite passen, erscheint ein Hinweis. Dann die Angaben oder Formulareinstellungen prüfen; es wird kein Text abgeschnitten. Andere normale Dokumente dürfen weiterhin mehrere Seiten haben.

Deckblätter und Inhaltsverzeichnis verwenden bei fehlenden übergeordneten Kapiteln die passende Standardbezeichnung. Eigene Kapiteltitel werden beibehalten. Bereits erzeugte PDFs ändern sich nicht von selbst; für das neue Layout erneut erzeugen.

### Artikelnummern und EAN/GTIN nutzen

In Gerätelisten → Bearbeiten optional Hersteller-Bestellnummer, EAN/GTIN, Kennungsart und Quellhinweis erfassen. Ziffern als Text inklusive führender Nullen übernehmen. Produkt oder Verpackung nur bei bekanntem Bezug wählen, sonst „Noch unklar“. Ungültige neue Prüfziffern werden beim Speichern abgewiesen; Eingaben bleiben sichtbar. Eine Kennung bestätigt keinen tatsächlichen Einbau.

Unter Doku-Assistent → Datenblätter sind Kennungen und Konflikte sichtbar. Bei offenen Artikeln kann „Websuche · Reichelt + ausschreiben.de“ ergänzende Fundstellen öffnen. Der Link übermittelt nur Hersteller und öffentliche Produktkennung; es wird nicht automatisch gesucht. Herstellerseite und Original-PDF bleiben anschließend regulär zu prüfen. Dokumente ausschließlich unter „Dateien prüfen“ einzeln freigeben.

Neu strukturierte GTIN erscheint nur mit Zuordnung „Produkt“ im Kunden-Geräte-PDF; Verpackungs-/unklare GTIN und Quellhinweis bleiben intern. Bestehende ältere EAN-/Artikelnummerfelder werden nicht automatisch umgeschrieben. Frühere Geräte-PDFs vor aktuellem Export neu erzeugen.


### Frühere Katalogdateien

Frühere Katalogoriginale und ihre gespeicherten Entscheidungen bleiben im Bestand. Sie ersetzen kein Datenblatt und zählen nicht zur Datenblattabdeckung. Neue Kataloge oder Katalogseiten werden als Datenblattersatz abgewiesen; für den Artikel wird ein eigenes Herstellerdatenblatt gesucht.

### Bibliotheks-Datenblätter

Herstellerbibliotheken können eine eigene Datenblattkarte mit Dokumentnummer und Typ bereitstellen. In der Einzelprüfung zeigt „Quelle“ die gebundene Dokumentnummer und bei vollständiger technischer Auswertung die gelesene Seitenzahl. Quelle, Original-PDF und richtige Gerätezuordnung selbst prüfen. Eine technische Vollständigkeitsmeldung bestätigt weder den tatsächlichen Einbau noch eine fachliche Abnahme. Browserbelege benötigen weiterhin die zusätzliche manuelle Quellenbestätigung. Jede neue Datei einzeln freigeben.


## Echte Datenblätter statt Katalogseiten

Der Assistent sucht ausschließlich Herstellerdatenblätter als Datenblattunterlagen. Kataloge und Katalogseiten sind kein Ersatz, auch wenn dort die Artikelnummer steht. Kann die Dokumentart nicht bestätigt werden, bleibt die Position offen. Eine passende Bibliotheks-Veröffentlichung ist zulässig, wenn sie ausdrücklich ein echtes Datenblatt und denselben Artikel belegt. Quellen-/Artikel-/Variantenprüfung und manuelle Einzelprüfung bleiben erforderlich.

Erkannte historische Katalogvorschläge werden als unzulässig gekennzeichnet und können zurückgezogen werden. Die Sichtungscheckbox ist dafür gesperrt. Bestehende Originale und Freigabeentscheidungen bleiben im Verlauf erhalten; Kataloge zählen nicht zur Datenblattabdeckung und werden nicht als Datenblatt exportiert. Nach geänderter Kapitelstruktur erzeugte Gerätelisten vor dem Export neu erstellen.

## Gerätepositionen löschen und zurückholen

Unter **Gerätelisten** das Papierkorb-Symbol der gewünschten Position wählen. Die Vorschau zeigt, welche Dokumentzuordnungen gelöst werden und ob offene Vorgänge die Löschung sperren. Grund prüfen, die konkrete Position bestätigen und **In den Papierkorb** wählen. Andere Positionsnummern, Originaldateien und Freigabeentscheidungen bleiben erhalten. Ungespeicherte Eingaben vor dem Wechsel speichern.

Über **Gerätelisten → Papierkorb** lässt sich eine entfernte Geräteposition ausdrücklich wiederherstellen. Der Verlauf bleibt sichtbar. Bei inzwischen geänderten Artikelbezügen, Positionskonflikten oder einem Projektreset schützt edoku den aktuellen Stand. Offene Anforderungen, Dateivorschläge und Rückfragen zuerst im Doku-Assistenten klären; diese werden nicht automatisch mitgelöscht. Neue Dateien bleiben ausschließlich unter **Dateien prüfen** manuell einzeln freizugeben.

## Betriebskarteien

Unter **Projekte → Projekt auswählen → Betriebskarteien öffnen** werden BK01 und BK02 gemeinsam gepflegt. Kopfdaten gelten für alle Anlagenkarten. Auftraggeber, hausverwaltende Dienststelle und nutzende Verwaltung sind getrennte Rollen. EMIS-/LINFOS-Kennungen sind optional; die Anlagen-Nr. ist keine Projekt- oder Artikelnummer.

1. Gemeinsame Kopfdaten prüfen und ergänzen.
2. Anlagen mit jeweils eindeutiger Anlagen-Nr. und Bezeichnung hinzufügen. Dieselbe Zuordnung steht in BK01 und BK02.
3. Je Anlage technische Angaben und bei Bedarf mehrere Prüf-/Wartungsaufgaben erfassen. Fristen und Zuständigkeiten werden projektspezifisch festgelegt. Eine gesetzlich gekennzeichnete Frist benötigt eine Grundlage; es wird keine bereits erfolgte Prüfung bestätigt.
4. Speichern oder direkt **BK01 Vorschau / BK02 Vorschau** wählen; Änderungen werden davor gespeichert. Lange Inhalte erhalten lesbare Fortsetzungen. BK02 enthält eine Karte je Anlage.
5. **BK01/BK02 zur Einzelprüfung** stellt eine fertige PDF unter **Dateien prüfen** bereit. Erst dort einzeln sichten, Zuordnung prüfen und übernehmen. Eine Vorschau ist keine Freigabe. Gleiche gespeicherte Fassungen werden nicht erneut vorgeschlagen.

BK01 ist die Bestandsliste betriebstechnischer Anlagen. BK02 ist die tabellarische Anlagenbeschreibung; die ausführliche Funktions-/Betriebsbeschreibung bleibt eine eigene Unterlage. Ihre Kapitelnummer wird aus der aktuellen Exportstruktur übernommen. Vorhandene ausgefüllte Originale können mit Kategorie **Betriebskarteien** und dem konkreten BK01-/BK02-Ziel zugeordnet werden. Eine neue freigegebene Fassung ersetzt im Export die alte; Originaldatei und bisherige Entscheidung bleiben erhalten.

Für alte Projekte bleiben Kapitel und Titel beim Update unverändert. Mit **BK01 und BK02 einrichten** lassen sich fehlende Ziele bewusst ergänzen beziehungsweise vorhandene Ziele aktivieren. Vorhandene Kapitel, Nummern und Originale bleiben erhalten; bei mehreren gleichartigen Zielen zuerst die Matrix eindeutig zuordnen. Neue Standardprojekte erhalten die vollständigen BK-Titel. Nicht gespeicherte Eingaben bleiben bei Fehlern im Browser stehen; Änderungen in einem anderen Fenster erfordern erneutes Laden und Abgleichen. Lesekonten können gespeicherte Karten ansehen und als Vorschau öffnen, aber keine Daten oder Vorschläge ändern.
