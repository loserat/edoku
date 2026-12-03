# Doku-Assistent

## Klar mitarbeiten

Jede Aufgabe benennt kurz die benötigte Mitwirkung: **Artikel klären**, **Quelle prüfen**, **Datei prüfen**, **Angabe ergänzen** oder **Technisches Problem**. Offene Artikelentscheidungen lassen sich direkt aus der Aufgabenliste öffnen. Gespeicherte „Weiß ich nicht“-/„Keiner passt“-Antworten bleiben erhalten und werden ohne neue Belege nicht wieder als offene Auswahl angeboten.

Im Artikeldialog stehen **Aktuelle Angabe** und **Hersteller-Vorschlag** nebeneinander. „Zuordnung bestätigen“ klärt die Artikelbezeichnung; dies ist weder eine Einbaubestätigung noch eine Dateifreigabe. Unter „Belege“ bleiben Originalzitate und Recherchevermerke zugänglich. Im eingebetteten Dialog führt die bestätigte Entscheidung nach erfolgreichem Neuladen zur nächsten noch unbeantworteten sichtbaren Auswahl. Bei Speicherfehlern bleibt die Eingabe bestehen. Angaben können entsprechend mit „Antwort speichern & weiter“ bearbeitet werden.

Bei einer Browserquelle sagt die Dateiprüfung ausdrücklich **Quelle selbst prüfen** und zeigt Herstellerseite und Original-PDF direkt an. Prüfe beides, bestätige die Quellenprüfung und sichte die PDF sowie ihre Artikelzuordnung. Die anschließende Freigabe gilt weiterhin nur für diese eine Datei. Technische Sperren werden dadurch nicht aufgehoben.


**Aufgaben, Dateien prüfen, Datenblätter, Ausgabe, Verlauf und Einstellungen** stehen direkt unter der Hauptnavigation in einer kompakten, zentrierten Untermenüleiste. Sie bleibt beim Scrollen sichtbar und lässt sich auf schmalen Fenstern horizontal scrollen. Die Zähler aktualisieren sich nach einer Dateientscheidung zusammen mit der Arbeitsliste, ohne die Seite neu zu laden. „Einstellungen“ öffnet weiterhin den projektspezifischen Assistentendialog.

Die Aufgabenübersicht zeigt eine flache Liste. Über „Jetzt bearbeiten“, „Wartet“ oder „Alle Aufgaben“ im Auswahlfeld die passende Ansicht wählen; die Suche grenzt Artikel oder Aufgaben gezielt ein. Die nächste verfügbare Aktion ist direkt in ihrer Zeile hervorgehoben. Lange Listen scrollen innerhalb des Listenbereichs. Einstellungen und Punktbearbeitung öffnen in einem eigenen Dialog ohne verschachtelte Aufklappbereiche. Die Einstellungen erscheinen in einem kompakten, mittig platzierten Fenster. Bei geringer Bildschirmhöhe scrollt dessen Inhalt; die Schließen-Schaltfläche bleibt erreichbar.

Die Dateiprüfung öffnet mittig mit großer PDF-Vorschau. Rechts wechseln **Datei**, **Zuordnung** und **Details** zwischen den Angaben; verschachtelte Klappmenüs entfallen. Titel, Kategorie und ausgewählte Geräte sind direkt sichtbar. **Ablehnen** und **Zurückziehen** öffnen einen eigenen Begründungsschritt, aus dem sich zur Prüfung zurückkehren lässt. Quelle, Artikelprüfung, Anforderungsbezüge und Prüfsumme bleiben unter Details erhalten. Nach einer Entscheidung geht es zur nächsten Datei in der Prüfreihenfolge; jede neue Datei erfordert erneut deine Sichtung und Einzelfreigabe.

Nach der letzten gespeicherten Einzelentscheidung schließt sich das Prüffenster automatisch und die Dateiliste aktualisiert sich. Bleibt ein Speichervorgang erfolglos oder eine andere Datei ungeprüft, wird die Prüfung nicht fälschlich abgeschlossen.

Bei einem mit Browserbeleg eingereichten Original kennzeichnet edoku die Herkunft als beobachtete Browserquelle. Öffne und prüfe zusätzlich die Herstellerseite und den Original-Link und bestätige **„Browserquelle und Original-Link selbst geprüft“**. Die Artikel-/Variantenprüfung des PDFs ist davon getrennt; der Browserbeleg ist keine unabhängige Herkunftsbestätigung durch den Server. Ohne deine erforderlichen Einzelbestätigungen wird keine Datei übernommen.

Mehrere Hinweise zur Gerätezuordnung derselben Unterlage werden gemeinsam dargestellt. Eine gespeicherte Zurückstellung an einer zugehörigen Frage bleibt in der Anzeige wartend. Das verändert keine gespeicherten Anforderungen, Dateientscheidungen oder Regeln des Agenten. Jede Datei weiterhin einzeln sichten und manuell freigeben.

Ab 0.3.3-beta.8 bleiben blockierte Einzelaufgaben sichtbar, ohne unabhängig bearbeitbare Unterlagen oder die nächsten Nutzerfragen zu verdrängen. Umfangsfragen je Artikel beantworten; eine zusammengefasste Chatdarstellung erzeugt keine zusätzliche fachliche Pflicht. Der Fortschritt zählt dieselbe Materiallücke nur einmal und bleibt beim Aufteilen derselben Fragen gleich. Historische Herstellerkorrekturen brauchen eine ausdrückliche zielbezogene Bestätigung; Dateien bleiben weiterhin manuell einzeln freizugeben.

Ein Agent kann tatsächlich ausgeführte Schotts mit `edoku_add_firestop` erfassen und über `edoku_patch_firestop` gezielt ergänzen. Vorher Bestand abgleichen, Benutzerbeleg speichern und den Leistungsbereich Brandschutzabschottungen aktivieren. Die Materialposition des Schaums bzw. Steins ersetzt keinen physischen Schotteintrag. Nicht bekannte Systemwahl, Wandaufbau, Feuerwiderstand oder Einbaudaten bleiben offen. [Felder, Versionsschutz und Ablauf](API_MCP.md#tatsächliche-schotts-erfassen).

Der Doku-Assistent zeigt die offenen Aufgaben des aktuell geöffneten Projekts. Es gibt im Assistenten keine Projektwahl. Material ergänzen, notwendige Angaben beantworten und vorgeschlagene Dateien einzeln prüfen stehen im Vordergrund. Ein externer Agent kann über [MCP](API_MCP.md) mitarbeiten; edoku startet selbst keinen KI-Dienst.

## Arbeitsliste

Die Kopfzeile zeigt das aktuelle Projekt. Oben ist die nächste verfügbare Aktion direkt erreichbar: zuerst eine Datei einzeln prüfen, danach fehlende Angaben ergänzen oder Unterlagen und Zuordnungen ansehen. Diese Anzeige ordnet vorhandene GUI-Aktionen; die fachlichen Abhängigkeiten und der Agentenablauf werden weiterhin von edoku berechnet.

Die flache Arbeitsliste enthält Dateien, fehlende Angaben und Unterlagen-/Zuordnungsaufgaben. „Jetzt bearbeiten“ blendet wartende Punkte aus, „Wartet“ zeigt Zurückstellungen und „Alle Aufgaben“ den gesamten offenen Bestand. Suche und Filter verändern keinen Aufgabenstatus. Sind nur wartende Punkte übrig, nennt die Übersicht dies ausdrücklich; eine leere Ansicht bestätigt keine vollständige Dokumentation. Details und Einstellungen öffnen in eigenen Dialogen.

Verbindungsklemmen, Kabel/Leitungen und Befestigungsmaterial lassen sich projektbezogen ausnehmen. Das steuert neue Materialübernahme, Recherche und erzeugte Gerätelisten; gespeicherte Positionen und frühere Dateientscheidungen bleiben erhalten. Technische Systemteile nicht pauschal als Verbrauchsmaterial behandeln.

Eine Materialliste im Agentenchat bereitstellen. „Material hinzufügen“ beziehungsweise „Auftrag formulieren“ ergänzt Text im bestehenden Auftrag; dies startet keinen eigenen Hintergrundagenten. Tatsächliche Einbauangaben belegen, fehlende Angaben offenlassen. Antworten werden im Auftrag gespeichert und beeinflussen den nächsten Plan.

Gerätekennungen bleiben beim Sortieren und Speichern erhalten. Lücken nach einer Löschung sind beabsichtigt; vorhandene Dokumentzuordnungen dürfen dadurch nicht auf andere Geräte wechseln. Bereits veraltete Bezüge können über MCP nach einer gezielten Vorschau und Originalprüfung repariert werden. Mehrdeutige Zuordnungen bleiben offen, bestehende Dateifreigaben unverändert.

## Dateien einzeln prüfen

1. Einen Vorschlag öffnen und das tatsächliche PDF oder Bild lesen.
2. Quelle, Artikel-/Variantenpassung, Kategorie und Zuordnung prüfen und bei Bedarf korrigieren.
3. Die Sichtung ausdrücklich bestätigen und genau diese Datei übernehmen oder begründet ablehnen.

Keine Sammelfreigabe und keine vorausgewählte Sichtungsbestätigung. API und MCP können keine Datei freigeben. Ein Vorschlag ist noch kein Projektanhang und erfüllt noch keine Dokumentpflicht.

Nach einer Entscheidung folgt die nächste offene Datei hinter der aktuellen Position, ohne automatischen Rücksprung zum Anfang. Frühere übersprungene Dateien bleiben offen und sind über die Dateiliste erreichbar. Jede nächste Datei benötigt eine neue Sichtung und Einzelbestätigung. Der Wechsel ohne vollständiges Neuladen ändert diese Bedingungen nicht.

Die Dateiansicht zeigt die Anzahl wartender Einzelprüfungen und einen direkten Einstieg. Die Arbeitsliste und die nächste Aktion aktualisieren sich nach einer Entscheidung. Quelle und Zuordnung sind in der Einzelprüfung erreichbar; eine begründete Ablehnung hat einen eigenen Bearbeitungsschritt.

Gegenstandslose offene Vorschläge lassen sich mit Begründung zurückziehen. Das ist keine Ablehnung wegen des Inhalts und keine Freigabe. Originale und Verlauf bleiben erhalten; bereits entschiedene Vorschläge sind geschützt.

## Angaben, Wartezustände und Ausgabe

Notwendige Angaben im Dialog des jeweiligen offenen Punkts beantworten. Zurückstellen benötigt Grund und gegebenenfalls eine Wiederaufnahmebedingung; es erfüllt keine Pflichtunterlage. Ein neuer passender Beleg kann die Bearbeitung wieder ermöglichen. Einzelne Blocker und offene Freigaben sperren keine unabhängigen Artikelrecherchen.

Dateien, Datenblätter, Ausgabe und Verlauf haben eigene Ansichten. Geräte besitzen getrennte Zuordnungen für Anleitung und Datenblatt. Vor Hintergrundexport werden Pflichtangaben, Dateifreigaben und passende Gerätebeziehungen geprüft. Projekttexte können intern bleiben; unvollständige Entwürfe erfüllen keine Pflicht. Ein technisch erzeugter Export ersetzt keine fachliche Abnahme.

Für Brandschutzabschottungen werden ausgefüllte Übereinstimmungsbestätigung, passende Montageanleitung und Zulassungs-/Prüfnachweis systembezogen betrachtet. Herstellerformular vor Eigenformular; System, Einbau und tatsächliche Abmessungen nicht erfinden. Anforderungen anderer Brandschutzarten nicht pauschal übertragen.

[Produktprüfung](PRODUKTPRUEFUNG.md) · [Bedienungsanleitung](BEDIENUNGSANLEITUNG.md) · [API/MCP](API_MCP.md).

Beantwortete Materialausnahmen können über API/MCP gezielt abgeschlossen werden: nicht verwendet, ausdrücklich ausgenommen oder nur Materialnachweis. Nicht bekannte Angaben bleiben offen. Alte doppelte Gerätebezüge lassen sich nur nach eindeutiger Vorschau und Prüfung des freigegebenen Originals bereinigen. Vorherige Entscheidungen bleiben nachvollziehbar; jede neue Datei benötigt weiterhin deine manuelle Einzelprüfung. [Ablauf](API_MCP.md).

### Brandschutz automatisch vervollständigen

Mit aktivem Bereich Brandschutzabschottungen erscheinen die notwendigen Unterlagen automatisch im Auftrag: ausgefüllte Übereinstimmungsbestätigung, Montageanleitung und passender Zulassungs-/Prüfnachweis. Hersteller und System bestimmen die konkreten Dokumente, nicht die grundsätzliche Aufgabenliste. Für bestätigte Brandschutzkanäle und Funktionserhalt führt edoku getrennte Pflichten.

Fehlt die Systemangabe, bleibt die Aufgabe sichtbar und edoku fragt gezielt danach; andere Artikel werden weiterbearbeitet. Bereits gespeicherte Antworten und Zurückstellungen bleiben gültig. Systemwechsel löschen keine alten Unterlagen oder Freigaben. Ein Entwurf oder eine leere Herstellervorlage gilt nicht als fertige Bestätigung. Jede neue Datei muss weiterhin einzeln vom Benutzer gesichtet und freigegeben werden.

### Fehlende Angabe oder technischer Fehler?

Der Assistent gibt dem Agenten ein konkretes Feldziel, den bekannten Stand und die passende Quelle vor. Bestehende Antworten zuerst nutzen, Herstellerdaten nachschlagen, verbleibende Benutzerfragen bündeln. Eine nicht lesbare PDF-Maßtabelle ist eine technische Sperre; belegte Maße müssen deshalb nicht erneut eingegeben werden. Abweichende Originalangaben bleiben dagegen zu klären. Testpositionen bestätigen keinen Einbau. Jede Datei weiterhin einzeln sichten und freigeben.

## Angaben, Originale und Ausgabe

In der Übersicht sind Angaben und freigegebene Unterlagen getrennt gezählt. Die PDF-Ausgabe ist ein eigener Schritt. Erzeugte Dateien erhöhen den inhaltlichen Fortschritt nicht. Technische Prüfsperren sind als solche gekennzeichnet; eine Benutzerantwort ersetzt keine Softwarekorrektur. Der Agent meldet konkrete Blocker mit Zuständigkeit, statt allein auf eine offene Dateifreigabe zu verweisen. Andere bearbeitbare Artikel werden weiter bearbeitet. [Berechnung und MCP-Folgeplan](API_MCP.md#fortschritt-und-eindeutige-wartegründe).

## Artikel und Unterlagen auswählen

Bei mehrdeutigen Angaben kann der Agent bis zu drei belegte Optionen vorlegen. Der direkte Einstieg führt zu einem zentrierten Vergleich von aktueller Projektangabe und Hersteller-Vorschlag mit Artikelnummer und Quellenlinks. „Zuordnung bestätigen“ klärt die Artikelidentität, ohne allein damit den tatsächlichen Einbau zu bestätigen. Originalzitate und Recherchevermerke bleiben unter „Belege“ erhalten. Du kannst auch „Keiner passt“ oder „Weiß ich nicht“ speichern. Empfehlung und Quellenbeleg helfen beim Vergleich, ersetzen keine Entscheidung.

Die Auswahl ist keine Dateifreigabe. Danach prüft edoku das Original-PDF wie bisher; erst die gesonderte manuelle Einzelprüfung übernimmt die Datei. Bei technischen Fehlern zeigt edoku den offenen Prüfbefund. Frühere Antworten und Änderungen bleiben in der Auswahlhistorie erhalten. Bestehende Dateien und Anforderungen werden durch eine andere Artikelwahl nicht still überschrieben; solche Bezüge müssen vorher gesondert geklärt werden. Andere Artikel können unabhängig weiterbearbeitet werden.


### Nach der letzten Dateientscheidung

Sind nach einer erfolgreichen Einzelentscheidung keine Vorschläge des Auftrags mehr offen, schließt sich das Prüffenster automatisch. Arbeitsliste und Dateizähler aktualisieren sich ohne komplette Seitenneuladung. Eine direkt geöffnete Prüfansicht kehrt stattdessen zur Dateiliste zurück. Sind frühere übersprungene Dateien noch offen, bleiben diese gezielt erreichbar; es wird nicht automatisch wieder zur ersten Datei gesprungen. Fehler oder ein unklarer Speicherstatus schließen die Prüfung nicht automatisch.

## Materialauswahl ab 0.4.4

In den Einstellungen des aktuellen Projekts unter **Materialauswahl → Nicht dokumentieren** lassen sich neun Gruppen unabhängig wählen: Verbindungsklemmen (z. B. WAGO), Verteiler-/Reihenklemmen, Kabel/Leitungen, Befestigungsmaterial, Schraubsicherungen, Kabelschuhe/Pressverbinder, Schaltermaterial, Verlegesysteme und Kleinverbrauchsmaterial. Die Auswahl gilt für neue Übernahme, Herstellerrecherche und erzeugte Gerätelisten. Vorhandene Daten und Dateientscheidungen bleiben erhalten.

Bestehende Klemmenauswahl wird zunächst in beide Klemmenarten übernommen. Andere neu hinzugekommene Gruppen sind zunächst ungewählt. Technische Tragsystemteile sind nicht automatisch gewöhnliches Befestigungsmaterial; Brandschutzpflichten bleiben geschützt. Einzelne bereits manuell ausgenommene Positionen bleiben ausgenommen. Nach einer Auswahländerung PDFs neu erzeugen; alte Exporte werden nicht rückwirkend geändert.

### Mehrere Aufträge im aktuellen Projekt

„Dateien prüfen“ zeigt eine gemeinsame Dateiliste über die Aufträge desselben geöffneten Projekts. Ein Folgeauftrag erzeugt keinen zweiten Projektblock und keine zusätzliche Leeranzeige. Statusfilter, Suche und die Links zur manuellen Einzelprüfung bleiben erhalten. Die Datenblattabdeckung wird ebenfalls nur einmal für den aktuellen Projektbestand angezeigt. Aufträge, Quellen und bisherige Dateientscheidungen werden dadurch nicht zusammengelegt oder gelöscht.
