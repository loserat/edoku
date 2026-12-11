# Changelog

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


## 0.8.25 – Artikelkennungen und eigene Datenblattlabels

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


## 0.8.20 – Dosen getrennt im Dokumentationsumfang auswählen

Materialregel `documentation_material_exclusions_v3` ergänzt `deviceBoxes` (Schalter-/Gerätedosen) und `junctionBoxes` (Abzweig-/Verbindungsdosen). Beide Werte sind optional; `true` nimmt die Gruppe aus neuer Materialübernahme, Recherche und erzeugten Gerätelisten aus. Beide sind für neue und bestehende Projekte zunächst `false`; vorhandene Projekte werden beim Lesen nicht verändert. Aktive Geräte, Unterverteiler, Brandschutz und Funktionserhalt bleiben geschützt; eine Marke oder unbekannte Zahlenkennung allein führt nicht zum Ausschluss.

Die GUI bietet zwei unabhängige Checkboxen mit Herstellerbeispielen. Erst eine tatsächliche Auswahländerung speichert Regelversion 3 samt Vorher-/Nachher-Historie. Alte Regelversionen 1/2 bleiben gültig. Ältere API-/MCP-Clients sowie bereits offene Formulare der Version 2 behalten die neuen Werte bei, wenn sie diese nicht übergeben. Neue Formulare verwenden Version 3. Bestehende Gerätepositionen, Originaldateien und Freigaben werden nicht gelöscht oder automatisch umentschieden; Ausschalten einer Option nimmt die erhaltenen Positionen wieder in Recherche und neu erzeugte Listen auf.


## 0.8.19 – Herstellerübergreifende Quellenbindung

Produktregel V25 ergänzt sichtbare Artikelnummern unmittelbar vor dem eigenen Produktkopf. Nummer, Produktadresse und tatsächlich veröffentlichter PDF-Pfad müssen exakt zusammenpassen. Versteckte Felder, Metadaten und Zubehörköpfe zählen nicht. Eigene unmittelbar beschriftete Modell-/SKU-/GTIN-Köpfe können einen grafischen Herstellerbeleg weiterhin nur zusammen mit derselben Artikel-/GTIN-Angabe im Original bestätigen. Andere Varianten und Nachbarwerte bleiben gesperrt.

Die belegte Rittal-Punktformatierung gilt für DK-, SK- und VX-Kennungen mit unverändertem Familienpräfix und allen sieben Ziffern. Große Tabellen mit ausschließlich anderen vollständigen Kennungen blockieren eine anderweitig exakt gebundene Produktseite nicht. Enthält eine große Tabelle eine eigene vollständige Kennungszelle, bleibt die bestehende Auswertungsgrenze wirksam.

Bestehende Daten, Quellen und Freigaben bleiben erhalten. Nur passend betroffene ältere Befunde werden einmal wieder prüfbar; Netz-, Varianten- und Identitätskonflikte werden nicht geöffnet. Jede neue Datei bleibt bis zur manuellen Einzelprüfung offen. API 3.36.0 / MCP 3.37.0 unverändert gegenüber 0.8.18.




## 0.8.18 – Bibliotheks-Datenblätter und vollständige längere PDF-Prüfung

Ein Herstellerdatenblatt aus einer Bibliothek kann mit `libraryDocumentId` geprüft werden. Die eigene veröffentlichte Karte muss Datenblattart, vollständiges Titelmodell, Dokument-ID und Originalanker eindeutig nennen. Dokumentteil und gleiche Dokument-/Modellköpfe im PDF bleiben bindend. Suchtext, Nachbarkarten, ID-Präfixe, andere Typvarianten und die Umbenennung eines Datenblatts zu einem Katalog ersetzen diese Belege nicht.

Der neue vollständige Leser prüft höchstens 64 Seiten innerhalb fester Text-/Tabellen-/Zeitgrenzen. Er gilt für Bibliotheks-Datenblätter und automatisch für längere Datenblätter einer bereits exakt bestätigten Produktseite. Die reguläre Hersteller-/Artikel-/Variantenprüfung liest weiterhin die tatsächlich extrahierten Originalseiten. Kürzungen oder überschrittene Grenzen führen zu einer Sperre. Vollständigkeit wird im Prüfbericht und in der Prüfansicht ausgewiesen; Originaldateien bleiben unverändert.

App 0.8.18, HTTP-API 3.36.0, MCP 3.37.0, Produktregel V24. Bestehende Daten, Quellen und Freigaben erhalten; keine Datenmigration oder automatische Dateifreigabe. Browserbeobachtungen benötigen weiterhin zusätzliche manuelle Quellenbestätigung. Veröffentlichung und Online-Aktivierung werden getrennt nachgewiesen.

## 0.8.17 – Artikelbezogene Katalogprüfung

Ein veröffentlichter Herstellerkatalog kann mit `catalogueId` als Originalquelle geprüft werden. Die eigene Dokumentkarte muss Katalog-ID und exakten PDF-Link belegen. Edoku indexiert höchstens 128 Seiten / zwei Millionen Zeichen und prüft auf höchstens zwölf Fundseiten die beschriftete eigene Typ-/Bestellnummerzeile. Fehlende wiederholte linke Tabellenzellen dürfen leer bleiben; benachbarte Varianten, fremde Bestellnummern oder mehrdeutige Zeilen bestätigen keinen Artikel. Vorhandene Produkt-GTIN und Bestellnummer dürfen nicht widersprechen.

Der vollständige unveränderte Katalog bleibt gespeichert. Die Prüfansicht startet auf einer Fundseite und bietet direkte Seitenwechsel. Prüfbericht und Oberfläche unterscheiden Artikelzeilenprüfung von einer vollständigen fachlichen Katalogsichtung. Mehrere belegte Geräte können demselben Originalvorschlag zugeordnet werden. Wiederverwendung einer bereits freigegebenen Katalogdatei benötigt eine erneute aktuelle Zeilenprüfung für neue Geräte; bestehende Freigaben werden nicht übertragen oder geändert.

App 0.8.17, HTTP-API 3.35.0, MCP 3.36.0, Produktregel V23. Browserbeobachtung bleibt eine schwächere Quellenklasse und verlangt zusätzlich die manuelle Quellenbestätigung. Keine automatische Dateifreigabe und keine Datenmigration. Lokale Aktivierung und Online-Bereitstellung werden getrennt nachgewiesen.

## 0.8.16 – Artikelkennungen und gezielte Datenblattsuche

Optionale Hersteller-Bestellnummer, EAN/GTIN, Kennungsart (Produkt, Verpackung, noch unklar) und interner Quellhinweis stehen in Materialimport, Gerätebearbeitung, API und MCP zur Verfügung. Originalschreibweise und führende Nullen bleiben erhalten. Neue GTIN-Eingaben benötigen eine gültige Länge und Prüfziffer; das bestätigt keine Produktregistrierung oder verbaute Variante.

Der Datenblattstand und der nächste Arbeitsschritt liefern begrenzte Suchbegriffe: Hersteller/Bestellnummer, Produkt-GTIN, vollständiger Typ. Abweichende Kennungen bleiben als Konflikt sichtbar. Verpackungs- und ungeklärte GTIN werden nicht als Produktbeweis oder neue Kunden-PDF-Spalte benutzt. Eine gespeicherte Produkt-GTIN, die einem eindeutig eigenen Hersteller-GTIN widerspricht, sperrt die Prüfung. Keine Lockerung der Quellen-, Original-PDF- oder Variantenprüfung.

Im Datenblattbereich führt eine ausdrücklich externe Websuche zu Treffern auf ausschreiben.de. Nur öffentliche Hersteller-/Artikelkennungen gehen in den Link; Projekte, Quellhinweise und Materiallisten werden nicht übertragen. Keine automatische Plattformabfrage oder pauschale Herstellerfreigabe.

App 0.8.16, HTTP-API 3.34.0, MCP 3.35.0, Aufgabenvertrag 2.13 und Geräte-PDF-Profil 5. Vorhandene Artikelkennungen, Quellen, Dokumentzuordnungen und Freigaben bleiben erhalten; keine Datenmigration oder automatische Dateifreigabe.

## 0.8.15 – Kompakte PDFs und richtige Kapiteltitel

Konformitätserklärungen werden vor der Ausgabe vollständig vermessen und auf einer Seite gesetzt. Schriftgrößen und Erklärungstexte bleiben erhalten. Zu umfangreiche eigene Angaben führen zu einem verständlichen Hinweis statt abgeschnittenem Text oder einer zweiten Seite. Andere normale Text-PDFs verwenden engere Abstände; Schreibflächen und kalibrierte Etiketten-/Registerpositionen bleiben erhalten.

Gerätelisten-PDFs zeigen nur Hersteller und Typ sowie vorhandene strukturierte EAN/GTIN oder Bestell-/Artikelnummern. Beschreibungen, interne Bemerkungen, Einbaustatus, LV-Positionen und Unterlagenverweise erscheinen dort nicht. Gespeicherte Daten und GUI-Verknüpfungen bleiben erhalten. Frühere erzeugte Geräte-PDFs werden als veraltet erkannt und müssen für den aktuellen Export neu erzeugt werden.

Fehlende übergeordnete Kapitel erhalten in Deckblättern und Inhaltsverzeichnis ihre Standardbezeichnung. Eigene gespeicherte Kapiteltitel haben Vorrang. Bestehende Dateien, Quellen und Freigaben bleiben erhalten; keine automatische Neuerzeugung beim Update. App 0.8.15, Geräte-PDF-Profil 4; HTTP-API 3.33.0 und MCP 3.34.0 unverändert.

## 0.8.14 – Einheitliche PDF-Gestaltung

Neu erzeugte Textseiten, Erklärungen, Protokolle, Inhaltsverzeichnisse und technische Listen verwenden gemeinsame Schriftrollen, Projektköpfe, Abstände und lokale Seitenzählung. Formulare behalten passende Schreibflächen; Tabellen erhalten gemessene Zeilen und vollständige Fortsetzungen langer Angaben. Brandschutzseiten zeigen lesbare Datenfelder und bei Bedarf eine eigene Fotoseite. Kalibrierte Register- und Etikettenpositionen bleiben erhalten.

Standardtexte sind knapp und kennzeichnen fehlende Nachweise klar. Die Anlagenübersicht basiert auf erfassten Projektdaten und Gerätepositionen. Eigene gespeicherte Texte/Größen/Schalter bleiben erhalten. Hersteller-PDFs und unterzeichnete Originale werden nicht neu gesetzt. Bestehende Dateien, Quellen und Freigaben bleiben gültig; jede neue vorgeschlagene Datei benötigt weiter die manuelle Einzelprüfung. BK01 und BK02 bleiben eigenständige Unterlagen für die gesonderte Vorlagenklärung.

App 0.8.14; HTTP-API 3.33.0 und MCP 3.34.0 unverändert. Keine Datenmigration oder automatische PDF-Neuerzeugung beim Update.


## 0.8.13 – Produktseiten und kompakte Exportaufträge

Eindeutige ausgewählte Artikel in beschrifteten Hersteller-Tabellenfragmenten und vollständige Produkt-/PDF-Pfade mit internen Bindestrichen werden erkannt. Ganze Artikelkennung, Original-Link sowie Hersteller-/PDF-/Variantenprüfung bleiben erforderlich; Browserbelege benötigen weiterhin die zusätzliche manuelle Quellenbestätigung.

API und MCP liefern Exportliste, Einzelstatus und Schreibantworten kompakt, auch für alte gespeicherte Wiederholungsergebnisse. Bytebewusste Seiten liefern einen tatsächlichen Folgeoffset. Vollständige gespeicherte Berichte und bisherige GUI-Wege bleiben erhalten; aktuelle Detailabrufe sind klar von historischen Snapshots getrennt. Das Antwortlimit wird nicht angehoben.

App 0.8.13, HTTP-API 3.33.0, MCP 3.34.0, Produktprüfung V22 und Herstellerlinks V7. Bestehende Daten, Quellen und Freigaben bleiben erhalten; keine Datenmigration oder automatische Dateifreigabe.


## 0.8.12 – Herstellerquellen und zuverlässige Fortsetzung

- Vollständige Modellkennungen einschließlich unmittelbar verbundener Präfix-/Suffixbestandteile unterscheiden; Produktprüfung V21 trennt frühere Prüfcaches von aktuellen Prüfungen.
- Eindeutig beschriftete eigene Artikelköpfe in Original-PDFs erkennen; ähnliche Kennungen, gemischte Artikelköpfe und unbestätigte Varianten weiterhin sperren.
- Tatsächliche Browserbelege mit sicher nachgeladenem Herstelleroriginal und exakt gebundenem PDF-Hash auch über Remote-MCP prüfen; beobachtete Herkunft und zusätzliche manuelle Quellenprüfung sichtbar halten.
- Bekannte Umlaut-/Transliterationsformen registrierter Hersteller kontrolliert erkennen; Administratorprofile und Quellensperren erhalten.
- Tatsächlich veröffentlichte ABB-Library-Downloadlinks ohne PDF-Dateiendung als Kandidaten ermitteln; Original-, Artikel- und Variantenprüfung bleiben erforderlich.
- Eigene veröffentlichte Produktdownloads vor Zubehör-Datenblättern auffindbar halten, auch wenn der Original-Link keinen sichtbaren Text trägt.
- Vorhandene Identitätsfragen trotz gefüllter Grundbezeichnung wiederverwenden, wenn die konkrete Variante weiterhin ungeklärt ist.
- Eindeutig dynamische Hersteller-Downloads als technische Leselücke statt bewiesenen PDF-Nichtfund ausweisen.
- Remote-MCP durch seine authentifizierten Arbeits-/Bodygrenzen schützen; zusätzliche GUI-IP-Schreibgrenze nicht auf MCP-Leseaufrufe anwenden.
- Bestehende Daten, Quellenhistorie und Dateifreigaben erhalten. Keine automatische Artikelentscheidung oder Dateifreigabe.

## 0.8.11 – Werkseinstellungen unter Erweitert

Der Reset-Einstieg steht für Systemadmins am Ende von Einstellungen → System unter dem standardmäßig geschlossenen Bereich „Erweitert“. Er liegt außerhalb der normalen Einstellungsformulare und ist erst nach bewusstem Öffnen sichtbar. Das Öffnen löscht und speichert nichts; Passwort, Vorschau und ausdrückliche Löschbestätigungen bleiben unverändert. Keine Änderung an Resetlogik, Daten, API/MCP oder Datenbankschema.

## 0.8.10 – Sicher abmelden und klare Fehlerseiten

Alte Logout-Formulare, etwa nach einem Serverupdate, führen zu einer kurzen Abmeldebestätigung mit frischer Sicherheitsprüfung. GET meldet niemanden ab; erst der ausdrücklich bestätigte POST beendet die aktuelle Sitzung. Andere Anmeldungen, Projekte und Dateifreigaben bleiben erhalten. Fremde Herkunft bleibt gesperrt.

Zentrale HTML-Fehlerseiten verwenden eine kompakte Karte mit passender Erklärung und sicherem Rückweg. Fehler 403/404/409/412/413/429/500/503 werden verständlich eingeordnet; interne Pfade oder technische Ausnahmeinhalte bleiben verborgen. Fehlgeschlagene Schreibanfragen werden nicht automatisch wiederholt. JSON-Antworten, API/MCP und Datenbankschema unverändert.

## 0.8.9 – Projektübersicht

Die Übersicht bündelt den Dokumentationsstand in einem ruhigen Projekt-Dashboard. Angaben, freigegebene Unterlagen, offene Dateiprüfungen, Gerätepositionen und erzeugte Einzel-PDFs sind klar getrennt. Direkt verlinkte Statuszeilen ersetzen die ausklappbaren Details und die lange Schrittkachel-Liste. Projektdaten und Leistungsbereiche bleiben sichtbar.

Bei ausstehenden Dateiprüfungen führt die nächste Aktion direkt zu „Dateien prüfen“. Neue Projekte zeigen weiterhin „Dokumentationsumfang noch offen“ ohne Gesamtprozent. Kleine Bildschirme, dunkle Themes und Nutzung ohne JavaScript werden unterstützt. Fortschrittsberechnung, technische Produktprüfung, Dateifreigaben, API/MCP und Datenbankschema unverändert.

## 0.8.8 – Kompakte Gerätelisten

Listen stehen in einer durchsuchbaren Seitenleiste mit Aktiv-/Alle-Auswahl. Große Projekte starten automatisch in der kompakten Ansicht; kleinere Projekte können sie über „Kompakte Ansicht“ öffnen. Rechts zeigen lesbare Gerätezeilen Hersteller, Typ, Beschreibung und zugeordnete Unterlagen. Auf schmalen Bildschirmen werden daraus Karten.

„Bearbeiten“ öffnet ein zentriertes Fenster mit vollständigen Feldern. Speichern aktualisiert die Position ohne Seitenreset; Abbrechen schützt ungespeicherte Eingaben. Fehler lassen Eingaben sichtbar, neue Positionen öffnen sich direkt zur Bearbeitung. Suche über die gesamte Liste, Seiten mit höchstens 50 Positionen, stabile Nummern und Konfliktschutz bleiben erhalten. Dokumentbezüge, API/MCP, Datenbankschema und manuelle Dateifreigaben unverändert.

## 0.8.7 – Herstellerquellen und PDF-Annahme

- Produktüberschriften ohne H1 und ausgewählte GTIN-Datenblätter korrekt zuordnen; Nachbarartikel und widersprüchliche Varianten bleiben gesperrt.
- Veröffentlichte Download-Dateinamen und Browserbelege auf Hersteller-CDNs unterstützen, mit unverändertem Originalhash und zusätzlicher manueller Herkunftsprüfung.
- Familienunterlagen nur mit exakter eigener beschrifteter Typenzeile bestätigen. Ausfallseiten bleiben Quellenfehler.
- Verschlüsselte oder ungültige Originale im Vorschlags-/Exportleser eindeutig als technische Sperre ausweisen. Keine Originale entschlüsseln oder umschreiben.
- Bestehende Daten, Quellenhistorie und Dateifreigaben erhalten. API/MCP können weiterhin ausschließlich Dateivorschläge anlegen.


## 0.8.6 – Aktive Anmeldungen

Unter Einstellungen → Benutzer / Mein Profil sowie im Benutzermenü zeigt „Aktive Anmeldungen“ die angemeldeten Browser mit Benutzer, Firma, grobem Gerät/System, Anmeldezeit, letzter Aktivität und Gültigkeit. Benutzer sehen nur ihre eigenen Sitzungen, Systemadmins können zusätzlich nach Benutzern und Firmen suchen. Listen sind seitenweise begrenzt und bleiben auf schmalen Bildschirmen lesbar.

Einzelne Anmeldungen oder alle anderen eigenen Sitzungen lassen sich bewusst beenden. Das aktuelle Gerät wird markiert; das Beenden anderer Sitzungen lässt es angemeldet. API-/MCP-Zugänge und Dateifreigaben bleiben getrennt. Bestehende Anmeldungen bleiben gültig; fehlende historische Geräte-/Aktivitätsangaben werden nicht erfunden. Neue Logins speichern ausschließlich grobe Browser-/Systemlabels und eine auf fünf Minuten gedrosselte Aktivität, keine IP-Adressen oder rohe Browserkennung. Zusatzdaten werden mit der Sitzung gelöscht. API-/MCP-Verträge unverändert.

## 0.8.5 – Klarer Anmeldebildschirm

Anmeldung und Registrierung verwenden eine kompakte zentrierte Karte mit ruhigem Hintergrund, klaren Eingabefeldern und sichtbaren Rückmeldungen direkt am Formular. Die bisherige große Einführungsfläche entfällt; die vorhandene Fußmarke bleibt bei aktiviertem Branding erhalten und überlagert keine Felder oder Hinweise.

Das Passwort lässt sich bewusst anzeigen und wieder verbergen. Beim Absenden oder Verlassen der Seite wird es wieder verdeckt. Benutzername/Passwort, Browser-Autovervollständigung, Anmeldung ohne JavaScript, Registrierungsfreigabe und sämtliche serverseitigen Schutzregeln bleiben erhalten. Keine Änderung von Konten, Projektdaten, Dateifreigaben, API/MCP oder Datenbankschema.

## 0.8.4 – Ruhigeres Fenster zur Dateiprüfung

Das zentrierte Prüffenster nutzt einen kompakten Dateikopf, eine größere PDF-Fläche und eine klar abgegrenzte Seitenleiste. Reiter für Datei, Zuordnung, Quelle und Vergleich sowie der feste Entscheidungsbereich bleiben am Desktop erreichbar. Allgemeine Hinweise werden kurz bei der Einzelentscheidung angezeigt; unklare Browserquellen und technische Prüfsperren bleiben ausdrücklich hervorgehoben.

Die PDF-Vorschau startet mit einer vollständig eingepassten Seite. „Einpassen“, „Breite“ und der Original-Link sind direkt erreichbar. Die Vorschau folgt Größenänderungen; beim Seitenwechsel beginnt die Ansicht oben. Die Entscheidung bleibt manuell pro Datei, mit unverändertem serverseitigem Quellen-/Artikel-, Versions- und Freigabeschutz. Keine Änderung von API/MCP, Projektdaten oder bereits erzeugten PDFs.

## 0.8.3 – Firmenanschrift mit Vorschau

Unter Einstellungen → Firma lassen sich Straße, Hausnummer, Adresszusatz, Postleitzahl, Ort und optionales Land einzeln eingeben. Die Vorschau zeigt sofort den formatierten Adressblock. Für Postfach- und internationale Sonderanschriften bleibt die freie Eingabe verfügbar. Bestehende Anschriften werden nicht automatisch zerlegt oder verändert.

Firmendaten werden bewusst gemeinsam gespeichert; Verwerfen setzt den letzten gespeicherten Stand zurück. Zwischenzeitliche Firmen- oder Mandantenänderungen werden erkannt, ohne den Entwurf zu überschreiben. Die vorhandene Anschrift bleibt die Quelle für neu erzeugte PDFs; vorhandene Dokumente, Logos, persönliche Profile, Daten und Dateifreigaben bleiben erhalten. Keine Änderung des API-/MCP-Vertrags oder Datenbankschemas.

## 0.8.2 – Projektarchiv direkt bedienen

Projektübersicht und geöffnete Projektdaten bieten „Archivieren“ beziehungsweise „Wieder aktivieren“ mit einer zentrierten Bestätigung und eindeutigem Projektnamen. Im Archiv steht die Wiederaktivierung ebenfalls direkt bereit. Nach der Aktion ist der passende Aktiv-/Archivfilter ausgewählt; das aktuell geöffnete Projekt wird nicht automatisch gewechselt.

Die Statusänderung prüft Rechte, Mandant, Besitzer und die Revision des konkreten Zielprojekts. Veraltete Formulare, mehrdeutige Projektkennungen und gelöschte Projekte werden abgewiesen. Nur der Status und die zugehörigen Metadaten ändern sich; Geräte, Quellen, Dateien, Historie und Einzeldateifreigaben bleiben erhalten. Beide Aktionen werden protokolliert. Keine Änderung des API-/MCP-Vertrags oder Datenbankschemas.

## 0.8.1 – Konfliktrücksetzung vor der Antwort

Beim Leistungsbereichseditor wird die SQLite-Transaktion vor der HTTP-Antwort ausdrücklich abgeschlossen. Scheitert sie an einer zwischenzeitlichen Projektänderung, werden vorbereitete globale Formulartexte vor der Fehlerantwort wiederhergestellt. Damit sieht auch ein Client in einem anderen Prozess nach einem 409 bereits den zurückgesetzten Stand. Konkurrierende Projektdaten und bestehende Freigaben bleiben erhalten.

Der Regressionstest prüft die ursprünglichen Dateibytes direkt an der Antwortgrenze statt erst nach Rückkehr des Aufrufs. Fachlogik, API/MCP und Datenbankschema unverändert.

## 0.8.0 – Große Listen und klarer Dokumentationsabschluss

Große Gerätelisten laden höchstens 50 Positionen je Seite. Die Suche erfasst die gesamte gewählte Liste. Jede Position lässt sich gezielt speichern; andere Seiten, Zusatzfelder, Mengen und Dokumentbezüge bleiben erhalten. Veraltete Projektstände oder geänderte Positionen werden abgewiesen. Ungespeicherte Eingaben bleiben bei Fehlern sichtbar; Navigation warnt vor dem Verwerfen.

Die Ausgabeansicht bündelt offene Voraussetzungen, Herstellerunterlagen und manuelle Dateiprüfungen mit direkten Wegen zur Bearbeitung. Eine vorhandene Ausgabe wird als veraltet gekennzeichnet, wenn sie nicht zum aktuellen Projektstand gehört. Die bestehende Fortschrittsberechnung bleibt unverändert.

Verwandte Vorschläge desselben Auftrags lassen sich anhand einer gemeinsamen Anforderung oder Gerätezuordnung vergleichen: Quelldaten, Dokumentrevision, Dateiprüfsummen und zwei unabhängig bedienbare Original-PDF-Vorschauen. Ein solcher Bezug bestätigt keine neue Version oder fachliche Passung. Keine automatische Ablösung oder Übertragung von Freigaben.

Systemadmins sehen unter „Sicherung“ einen datensparsamen Betriebsnachweis, wenn die Administration ihn nach vollständiger Sicherung und getrennter Wiederherstellungsprobe bereitgestellt hat. Ohne gültigen Nachweis bleibt der Status offen. Die Webanwendung erhält keinen Docker-Zugriff und führt weder Wiederherstellung noch automatische Löschung aus.

HTTP-API 3.31.0, MCP 3.32.0, Datenbankschema, Zugänge und manuelle Einzeldateifreigaben bleiben erhalten. Neue GUI-Speicherwege verwenden die vorhandene Projektberechtigung und Revisionsprüfung.

## 0.7.1 – Performance und Wartbarkeit

Der Doku-Assistent verwendet pro lesender Anfrage einen gemeinsamen geprüften Projektbestand und bereitet dieselben Daten nicht mehrfach auf. Die vollständige Bewertung wird innerhalb der Anfrage wiederverwendet; es gibt keinen anfragenübergreifenden Cache für Aufgaben, Rechte oder Dateifreigaben. Die Planung ordnet Abhängigkeiten über einen Index im Arbeitsspeicher zu und überspringt unnötige Rückfragenberechnungen für bereits geklärte Fakten. Reihenfolge und fachliche Ergebnisse bleiben erhalten.

Große Gerätelisten-PDFs geben zwischen Zeilengruppen Rechenzeit für andere Anfragen frei. Seitenmaße, Inhalt und Satzreihenfolge bleiben gleich. Die Listensuche verwendet wiederverwendbare Suchtexte, die bei Feldänderungen gezielt ungültig werden. Filtern verändert keine Daten.

Export-Routen und gemeinsamer GUI-Kontext sind aus der Serverdatei ausgelagert. Der gemeinsame Browsercode wird aus getrennten Quellen für Theme, Dialoge, automatisches Speichern, Gerätelisten und Kernsteuerung reproduzierbar zusammengesetzt; im Browser bleibt es bei einem Skriptabruf. `npm run check` erkennt ein veraltetes Bundle. Ein manueller synthetischer Benchmark misst GUI, HTTP/MCP und PDF-Erzeugung. Langsame Anfragen können ohne Inhalte, Zugangsdaten oder konkrete Benutzer-/Projektkennungen protokolliert werden.

HTTP-API 3.31.0, MCP 3.32.0, Datenbankschema, Rechte und manuelle Einzeldateifreigaben bleiben unverändert. Große Bearbeitungsformulare und bestehende Anfragegrößenlimits bleiben bestehen; diese Version führt keine serverseitige Seitenteilung der Gerätelisten ein.

## 0.7.0 – Einheitliche Oberfläche und klare Rückmeldungen

Gemeinsame Schrift-, Farb-, Rahmen- und Größenwerte verbinden Projekte, Einstellungen, Gerätelisten, Anhänge, Doku-Assistent und Export. Gespeicherte Themes gelten auch für die überarbeiteten Bereiche. Zentrierte Dialoge erhalten erreichbare Aktionen, Tastaturbedienung und passende Scrollbereiche; schmale Ansichten berücksichtigen lange Projektnamen und größere Eingabefelder.

Gerätelisten und Anhänge zeigen kompakte Zeilen, lokale Suche und Trefferzahlen. Filtern blendet Zeilen nur aus: sämtliche Positionen bleiben beim Speichern erhalten. Die Suche selbst speichert keine Daten. Automatische Speicherhinweise erscheinen direkt beim betroffenen Formular oder Feld; ausdrücklich zu bestätigende Formulare bleiben getrennt. Fehler bleiben sichtbar, bis sie geschlossen oder durch einen neuen Zustand ersetzt werden. Abbrechen im Anhang-Bearbeitungsfenster verwirft den ungespeicherten Entwurf.

Der Doku-Assistent zeigt Status und nächste Handlung kompakter; Originalbelege und technische Prüfbefunde bleiben erreichbar. Die PDF-Erstellung erhält eine ruhigere Werkzeugleiste. Dateifreigaben bleiben ausschließlich unter **Dateien prüfen** und erfordern weiterhin eine manuelle Einzelprüfung. PDF-Inhalte, Druckmaße, Fortschrittsregeln, HTTP-API 3.31.0, MCP 3.32.0 und Datenbankschema bleiben unverändert.

## 0.6.3 – Benutzerprofile, Erstellerdaten und Kontakt-E-Mail

Erstellerdaten sind direkt in die Benutzerverwaltung integriert. Unter **Mein Profil** pflegt jeder berechtigte Benutzer seine persönlichen Angaben und eigene Unterschrift; Systemadmins bearbeiten beim jeweiligen Konto Name für Dokumente, Funktion, Telefon und Kontakt-E-Mail. Kontaktadresse und Loginkennung bleiben getrennt. Firmenlogo und Firmendaten gehören weiterhin zum Mandanten. Der separate Ersteller-Menüpunkt entfällt; bisherige Direktlinks öffnen das eigene Profil.

Profile werden bewusst gespeichert. Veraltete Formulare werden abgewiesen, Fehler behalten den Eingabeentwurf; Abbrechen verwirft nicht gespeicherte Änderungen. Persönliche Unterschriften und vorhandene Profilinformationen bleiben erhalten; Administratoren erhalten keinen zusätzlichen Zugriff auf fremde Unterschriften. Konten, Passwörter, Anmeldungen, Projekte und Dateifreigaben bleiben unverändert.

## 0.6.2 – Theme-Editor mit direkter Vorschau

Neu gestaltetes Design Studio mit visuellen Vorlagenkarten, klaren Reitern für Farben, Formen/Abstände und Schrift sowie einer separaten Hell-/Dunkel-Vorschau. Hex-Werte lassen sich direkt eingeben. Entwürfe verändern nur die Vorschau; die restliche Oberfläche und die persönliche Browserdarstellung bleiben erhalten. **Verwerfen** stellt die geladenen Werte wieder her; **Theme speichern** übernimmt die Gestaltung bewusst systemweit. Vorhandene Vorlagen und alle bisherigen Designfelder bleiben verfügbar. Erlaubte Nullwerte für Radien, Rahmen und Schatten werden jetzt auch nach dem Speichern korrekt dargestellt.

## 0.6.1 – Leistungsbereiche übersichtlich bearbeiten

Einstellungen → Leistungsbereiche erhält eine kompakte Liste mit Suche und Aktiv-/Inaktiv-Filter. Einzelne Bereiche werden in einem zentrierten Fenster bearbeitet; sechs direkt erreichbare Formularreiter ersetzen lange Aufklappbereiche. Änderungen werden bewusst gespeichert, Abbrechen verändert keine Daten.

Bereichsnamen und aktive Auswahl gehören zum geöffneten Projekt. Formularauswahl und Texte gelten weiterhin systemweit je Bereich; die Oberfläche nennt diesen Geltungsbereich ausdrücklich. Nur bearbeitete Felder werden gespeichert: andere Bereiche, unbekannte Vorlageninformationen und bestehende Rohtexte bleiben erhalten. Standardbereiche werden ergänzend hinzugefügt. Verwendete Bereiche können nicht umbenannt werden; veraltete Bearbeitungsstände werden zurückgewiesen. Vorhandene PDFs und manuelle Einzeldateifreigaben bleiben unverändert.

## 0.6.0 – Sicherheitsvorgaben und automatische Update-Prüfung

Systemadmins können unter Einstellungen → System strengere Regeln für neue/geänderte Passwörter und die Gültigkeit neuer Anmeldungen festlegen. Der optionale Passwortmodus nutzt 15–64 Mindestzeichen und eine kleine lokale Sperrliste offensichtlicher vollständiger Kennwörter. Keine erzwungenen Zeichentypen; Passphrasen und Passwortmanager bleiben möglich. Der bisherige Basisschutz bleibt mindestens 12 Zeichen. Vorhandene Passwörter, Konten, Sitzungen und API-Schlüssel werden durch den Versionswechsel oder eine Richtlinienänderung nicht ungültig.

Die automatische Update-Prüfung ist zunächst aus und kann ausdrücklich für alle sechs Stunden, täglich oder wöchentlich eingeschaltet werden. Sie liest ausschließlich offizielle stabile Releaseinformationen aus GitHub; keine Projekt-/Zugangsdaten werden übertragen. Manueller Abruf und Zeitplan teilen sicheren Quellenabruf, kurze Zwischenspeicherung, Fehlerstatus und letzte erfolgreiche Information. Es gibt keine automatische Installation und keinen Docker-Zugriff aus der Anwendung.

Sicherheits-/Updatevorgaben werden bewusst gespeichert, getrennt von den bisherigen allgemeinen Vorgaben. Veraltete Parallelformulare werden abgewiesen. Fehlende neue Konfiguration erzeugt beim Lesen keine Dateien. HTTP-API 3.31.0, MCP 3.32.0 und Datenbankschema unverändert; jede neue Datei weiterhin manuell einzeln freizugeben.

## 0.5.3 – Log mit Suche im gesamten Verlauf

Einstellungen → Log durchsucht den vollständig geprüften Protokollverlauf und zeigt 50 Einträge je Seite. Zeitraum, Bereich, Benutzer und Ergebnis lassen sich kombinieren. Ältere/neuere Seiten erhalten die Filter und verwenden feste Ereignisbezüge, damit neue Einträge dazwischen keine Duplikate verursachen. Details enthalten einen direkten Einstieg zu Versuch und Ergebnis derselben Anfrage. Schmale Ansichten zeigen eine kompakte Liste.

Die bisherige Adresse bleibt erreichbar. Zugriff bleibt Systemadmins vorbehalten. Verkettung und archivierte Segmente werden vor jeder Ausgabe vollständig geprüft; Suchansichten schreiben oder löschen keine Einträge. Keine neuen Protokollinhalte, keine Speicherung von Zugangsdaten, keine Datenmigration. HTTP-API 3.31.0, MCP 3.32.0 und manuelle Einzeldateifreigaben unverändert.

## 0.5.2 – Sichtbares Ablagefeld für Anhänge

Das vorhandene Drag-and-drop erhält ein eigenes, breites Zielfeld über der Dateiliste. Zielkategorie, erlaubte Formate und Größenlimit sind direkt sichtbar. Dateien können weiterhin alternativ über den Dateiauswahldialog gewählt werden. „Auswahl prüfen“ öffnet den bestehenden Importdialog; erst „Import speichern“ lädt hoch. Ablegen allein überträgt keine Datei. Die Listenhöhe berücksichtigt das neue Ablagefeld und mehrzeilige Auswahlinformationen.

Uploadweg, Kategorien, Rechte, Projektschutz und manuelle Einzeldateifreigaben bleiben erhalten. HTTP-API 3.31.0, MCP 3.32.0 und Datenbankschema unverändert.

## 0.5.1 – Übersichtliche API- und MCP-Einstellungen

Kompakte Verbindungsübersicht mit Serverversionen, Werkzeuganzahl, eigener Zugangszahl und direkt kopierbarer MCP-Adresse. Einrichtung, Zugänge, Werkzeuge und erweiterte Servereinstellungen bleiben über eine ruhige Bereichsauswahl erreichbar. Diagnose, Zugangsanlage und Zugangsdetails öffnen in zentrierten Fenstern; Werkzeugbeschreibungen sind direkt lesbar. Die Bereichsauswahl unterstützt Pfeiltasten, Anfang und Ende; Dialoge unterstützen Escape und eigene Scrollbereiche.

Die Diagnose prüft ausschließlich den Server, Schlüsselrechte und gegebenenfalls den Projektzugriff. Sie bestätigt keine Verbindung eines externen MCP-Clients. Bestehende Schlüssel, Berechtigungen, Projekte und Dateientscheidungen bleiben erhalten. HTTP-API 3.31.0, MCP 3.32.0 und Datenbankschema unverändert; jede neue Datei benötigt weiterhin die manuelle Einzelprüfung.

## 0.5.0 – Mandanten, persönliche Ersteller und Zusammenarbeit

Die Firma bildet einen Mandanten mit gemeinsamen Firmendaten, Logo und Projekten. Neue Benutzer können bei der Anlage gezielt derselben Firma zugeordnet werden. Vorhandene Konten erhalten zunächst jeweils einen eigenen Mandanten; bestehende Projekte, Speicherpfade, Zugänge und Freigaben bleiben erhalten. Eigene Firmenverwalter benötigen keine globalen Systemadminrechte. Erstellerdaten und hinterlegte Unterschriften gehören dagegen zur einzelnen Person.

Eine Unterschrift wird nur nach ausdrücklicher Auswahl bei der PDF-Erstellung in eigene Formularfelder eingefügt. Die Auswahl ist zunächst aus; API und MCP signieren nicht. Herstellerunterlagen und externe Originale bleiben unverändert. Sichtung und manuelle Einzeldateifreigabe sind an die tatsächlich angemeldete Person gebunden. Auch Hintergrundexporte bewahren den tatsächlichen Anforderer und prüfen dessen Rechte erneut.

Die Log-Ansicht wird kompakter, mit Suche, Ergebnisfiltern und zentrierten Details. Anhänge lassen sich per Drag-and-drop auswählen; erst der bestätigte Import lädt sie hoch. Benutzerverwaltung und Projekte behalten ihre neuen Listenansichten.

HTTP-API 3.31.0 und MCP 3.32.0 verwenden mandantisch zugängliche Projekte innerhalb der bestehenden Schlüsselrechte; weiterhin 72 Operationen und 61 Werkzeuge. Neue Tabellen ergänzen die Zuordnungen, vorhandene Konto-/Projektzeilen und Dateientscheidungen werden nicht umgeschrieben. Lokale Aktivierung und Veröffentlichung sind getrennte Schritte.

## 0.4.10 – Kompakte Benutzerverwaltung

Ruhige Kontenliste mit Initialen, klaren Rollen und Statuspunkten. Suche und Statusfilter halten auch längere Listen übersichtlich. Benutzer werden in einem zentrierten Dialog angelegt; die Rollenwahl erklärt den jeweiligen Zugriff direkt. Die Selbstregistrierung steht in einer kompakten Zeile und wird weiterhin ausdrücklich gespeichert. Passwortfelder werden beim Schließen eines Benutzerdialogs geleert.

Bestehende Konten, Rollen, Zugänge, eigene Projekte und manuelle Dateifreigaben bleiben erhalten. Keine Änderung an Berechtigungen, API/MCP oder Datenbankschema.

## 0.4.9 – Projektübergreifende Statusübersicht

„Projekte“ öffnet eine kompakte Gesamtübersicht eigener Projekte mit Suche, Aktiv-/Archivfilter und direkten Einstiegen zu Projektdaten oder Doku-Assistent. Fortschritt, fehlende Angaben/Unterlagen und wartende Einzelprüfungen stammen aus derselben bestehenden Projektprüfung. Bei unbekanntem Umfang erscheint kein erfundener Prozentwert; vollständige Unterlagen sind keine fachliche Abnahme.

Statuswerte werden nur für sichtbare Zeilen geladen, höchstens zwei gleichzeitig. Ein Statusabruf wechselt kein Projekt, erzeugt kein PDF und ändert keine Dateientscheidung. Bestehende Projektbearbeitung, Neuanlage und Archiv bleiben erhalten. API/MCP, Fortschrittsregeln und Datenbankschema unverändert.

## 0.4.8 – Ordnerrücken nach dem Erzeugen weiterbearbeiten

„PDF erzeugen“ hält die geöffnete Ordnerrücken-Ansicht einschließlich Zoom, Bogen, Scrollposition und abgewählter Etiketten offen. Die Rückmeldung und der Link zum neuen PDF erscheinen direkt im Einstellungsbereich. Eine laufende Erzeugung sperrt Mehrfachklicks; Fehler erhalten die Auswahl und lösen keine automatische Wiederholung aus. Gespeicherte Einstellungen bilden danach die Rücksetzwerte. Ohne JavaScript führt der normale Formularweg wieder zu Ordnerrücken.

Die Etikettenauswahl bleibt nur in der geöffneten Ansicht erhalten; sie wird nicht dauerhaft in die Projekt-/Systemeinstellungen übernommen. Dateifreigaben, Druckpositionen, API-/MCP-Vertrag und Datenbankschema unverändert.

## 0.4.7 – Direkte Symbolauswahl für Ordnerrücken

Rückenformat und Textausrichtung lassen sich ohne Dropdown direkt wählen. Vier Formatkacheln zeigen den tatsächlichen Avery-Blattbogen mit Artikelnummer, Maßen und Griffloch bei langen Etiketten. Längs-/Quer-Symbole, dezente Auswahlmarkierung und sichtbarer Tastaturfokus ergänzen die bestehende Vorschau. Die Auswahl funktioniert auch ohne JavaScript als reguläres Formular; bestehende Werte, PDF-Positionen, ausgelassene Felder und Dateifreigaben bleiben erhalten.

HTTP-API 3.30.0 und MCP 3.31.0 unverändert. Kein Datenbankschemawechsel; keine Änderung von Druckmaßen oder gespeicherten Projektdaten allein durch das Update.

## 0.4.6 – Verständliche Mitwirkung im Doku-Assistenten

Offene Aufgaben unterscheiden Artikelklärung, Quellenprüfung, Dateisichtung, fehlende Angaben und technische Sperren. Tatsächlich unbeantwortete Artikelentscheidungen sind direkt erreichbar; bereits gespeicherte Antworten werden nicht erneut gefragt. Technische Probleme gelten als wartende Prüfungen und werden nicht als neue Sachentscheidung angeboten.

Die Kandidatenauswahl zeigt aktuelle Projektangabe und Hersteller-Vorschlag nebeneinander. Eine Zuordnungsentscheidung bestätigt keinen tatsächlichen Einbau und gibt keine Datei frei. Recherchevermerke bleiben unverändert unter „Belege“ erhalten. Nach erfolgreicher Entscheidung wird die nächste sichtbare unbeantwortete Auswahl geöffnet; Fehler lassen die Entscheidung offen. Antworten lassen sich im selben Ablauf speichern und mit dem nächsten offenen Punkt fortsetzen.

Bei Browseroriginalen sind die zusätzlich erforderliche Quellenprüfung und die PDF-/Artikelprüfung klar getrennt. Herstellerseite und Original-Link sind direkt erreichbar. Die bestehende manuelle Quellenbestätigung und jede Dateieinzelfreigabe bleiben erforderlich.

Das Gerätelisten-Werkzeugmenü schließt bei pointerbedingtem Fokusverlust nicht vor dem eigentlichen Klick. Innenklicks bleiben bedienbar; Außenklick, Escape und das tatsächliche Verlassen per Tab schließen weiterhin gezielt. „LV-Position anzeigen“ bleibt eine lokale Bildschirmpräferenz und verändert keine Projektdaten oder PDF-Ausgabe.

HTTP-API 3.30.0, MCP 3.31.0, 61 Werkzeuge und bestehende Schutzregeln bleiben unverändert. Kein Datenbankschemawechsel. Lokale Aktivierung und Veröffentlichung sind getrennte Schritte.

## 0.4.5 – Präzisere Quellenprüfung und gemeinsame Dateiliste

Die Produktprüfung V19 trennt große sachfremde Tabellen von relevanten Produkttabellen. Beschriftete Katalogzeilen können Modell und Bestellnummer gemeinsam mit ihrem eigenen Original-Link belegen. Getrennt gesetzte Artikelnummern in Befestigungstabellen sowie englische Gira-Bestellzeilen werden gezielt ausgewertet. Fremde Artikel, Nachbar-PDFs, mehrdeutige Zeilen und tatsächliche Variantenkonflikte bleiben gesperrt.

Veröffentlichte rumänische Montagebezeichnungen werden als Anleitungen erkannt; der PDF-Inhalt wird weiterhin getrennt geprüft. Bei ausdrücklich artikelgebundenem Zubehör ist eine mit Bindestrich geschriebene Herstellerdomain als Herkunft erkennbar. Ein fehlender Herstellertext wird dabei nicht behauptet, und widersprüchliche Hersteller bleiben gesperrt.

Versions-/Berechtigungs-/Speicherkonflikte bleiben echte Fehler ihrer Kategorie. Ein unspezifischer interner Fehler wird nicht mehr als nachgewiesener PDF-Lesefehler bezeichnet. Durch die Korrektur betroffene V18-Sperren werden einmal wieder bearbeitbar; aktuelle Fehlversuche, HTTP-Sperren und echte Konflikte nicht pauschal wiederholt.

„Dateien prüfen“ bündelt Dateien mehrerer Aufträge desselben aktuellen Projekts in einer gemeinsamen Liste mit unveränderten Einzelprüflinks. Eine leere Auswahl erscheint einmal; die Datenblattübersicht wird ebenfalls nicht je Folgeauftrag wiederholt. Keine Zusammenlegung gespeicherter Aufträge oder Dateientscheidungen.

HTTP-API 3.30.0 und MCP 3.31.0 bleiben unverändert: keine neuen Eingabefelder oder Rechte, weiterhin 72 REST-Operationen und 61 Werkzeuge. Datenbankschema, Originale, Historie und manuelle Einzeldateifreigaben bleiben erhalten. Quellstand und isolierte Tests sind von lokaler Aktivierung und Veröffentlichung getrennt.

Weitere Oberfläche: Links ausschließlich Projekte auswählen; rechts Stammdaten und Leistungsbereiche gemeinsam bearbeiten. Die Neuanlage fordert zuerst einen Namen, bevor ein Projekt entsteht. Der Verwaltungszugang zu Werkseinstellungen ist als dezenter roter Button mit Symbol dargestellt; Schutz und tatsächliche Resetbestätigung bleiben unverändert.

Öffentlicher Quellstand: installationsbezogene data-/config-JSON und historische Bildserien werden nicht mehr versioniert oder ins Image übernommen; bestehende lokale Originale bleiben erhalten. Sieben Zusatzdokumente in die verbleibenden Produktanleitungen gebündelt. Testumgebungen erzeugen eigene Daten und Einstellungen aus den Code-Defaults und kopieren keine ignorierten Originale. Interne Berichte und Zugangsdaten bleiben lokal.

## 0.4.4 – Feinere projektbezogene Materialauswahl

Eigene Auswahlgruppen für Verteiler-/Reihenklemmen, lose Verbindungsklemmen (z. B. WAGO), Schraubsicherungen, Kabelschuhe/Pressverbinder, Schaltermaterial, Verlegesysteme und Kleinverbrauchsmaterial. Kabel/Leitungen und Befestigungsmaterial bleiben separat. Die gewählten Gruppen gelten für Materialübernahme, Recherche und erzeugte Gerätelisten; Bestand, Quellen und Dateifreigaben bleiben erhalten.

Bisherige Klemmenregeln gelten bei alten Einstellungen weiterhin für Verteilerklemmen; weitere neue Gruppen bleiben zunächst aus. Ältere API-/MCP-Clients mit drei Werten bleiben gültig und überschreiben keine neueren Auswahlgruppen. API 3.30.0, MCP 3.31.0, Materialregel V2; weiterhin 72 REST-Operationen und 61 Werkzeuge. Erkennung von Brandmeldekabeln, NHXMH-J und primären Herstellerpräfixen ergänzt. Brandschutz, vollständige Steuergeräte und technische Systemkomponenten werden nicht pauschal als Kleinmaterial behandelt.

Der Doku-Assistent trägt im Hauptmenü und auf seiner Seite ein hochgestelltes „BETA“. Die App-Version bleibt davon getrennt.

Quellstand vorbereitet; laufende Dokumentationstests verwenden bis zur gesonderten Aktivierung weiterhin ihre bisherige Version.

## 0.4.3 – Gesamtfortschritt erst bei bekanntem Umfang

Neue Projekte zeigen zunächst „Dokumentationsumfang noch offen“. Gesamtprozent und Navigationsbalken erscheinen erst nach Auswahl der Leistungsbereiche und vollständiger Materialerfassung oder vorhandenem relevantem Geräte-/Schottbestand. Manuelle Eingabe funktioniert ohne MCP; leere Vorlagen, ausgeschlossene Materialien und historische Muster legen keinen Umfang fest. Stammdaten bleiben separat sichtbar. Die Gewichtung von Angaben und freigegebenen Originalen bleibt unverändert.

API 3.29.0 / MCP 3.30.0 liefern mit `documentation_inputs_v3` zusätzlich `progress.scope`. Bei unbekanntem Umfang ist `progress.percent=null` und `complete=false`; Clients dürfen daraus weder 0 noch 100 Prozent ableiten. Es bleiben 72 REST-Operationen und 61 Werkzeuge. Keine Datenmigration, keine Änderung bestehender Dateien oder Freigaben. Quellstand und Tests bedeuten keine lokale Aktivierung oder Veröffentlichung.

## 0.4.2 – Leerer Einstieg bis zur bewussten Projektanlage

Anmeldung, Neustart, globale Einstellungen und MCP-Einrichtung erzeugen kein Projekt mehr. Ohne Projekt zeigt die GUI einen geführten Einstieg mit Projektname und optionaler Nummer. Projektbezogene Links führen zur Projektanlage; veraltete Schreibformulare erzeugen keinen Ersatzbestand. Nach Reset bleiben null Projekte, bis ausdrücklich in der GUI, durch Import oder über MCP eines angelegt wird. Bestehende Projekte und manuelle Dateifreigaben bleiben erhalten.

## 0.4.1 – Sichere interne Verknüpfungen beim Reset

Werkseinstellungen sichern relative, innerhalb der Installation liegende Verknüpfungen als Linktext und stellen sie in der Prüfkopie ebenso wieder her. Die Linkziele werden weder gelesen noch kopiert oder gelöscht. Dadurch sperren alte GUI-Vorschauverknüpfungen den Reset nicht mehr. Absolute/externe Links, verknüpfte Laufzeitwurzeln und Kontrollpfade sowie besondere Dateien bleiben gesperrt. Ein Reset wird weiterhin ausschließlich vom Benutzer in der GUI bestätigt; alle neuen Dateien brauchen manuelle Einzelprüfung. API-/MCP-Version und Werkzeugzahl unverändert.

## 0.4.0 – Werkseinstellungen

- Unter Einstellungen → System können aktive Systemadmins die gesamte Installation ausdrücklich zurücksetzen. Aktuelles Passwort, Bestätigungstext und gesonderte Zustimmung sind erforderlich. Der eigene Systemadmin bleibt erhalten; weitere Konten, Sitzungen und API-/MCP-Schlüssel entfallen.
- Projekte, Dateien, Geräte, Materialimporte, Aufträge, Antworten, Freigaben, Historien und eigene Einstellungen/Vorlagen werden geleert. Keine alten Beispielpositionen oder Schotts im neuen Startbestand.
- Vor jeder Löschung: vollständige Sicherung der fünf Laufzeitbereiche, Prüfsummenvergleich, getrennte Dateiwiederherstellung und SQLite-Prüfung. Genau die neueste eigene Reset-Sicherung bleibt erhalten. Externe Betriebsbackups, Quellcode, Umgebungsvariablen und Deployment-Konfiguration bleiben unberührt.
- Neuer Starthelfer für `npm start` und Docker: Schreibzugriffe sperren, laufende Arbeiten beenden, Reset beim Kaltstart ausführen und wieder anmelden. Prüf-Abbruch vor dem Löschen gibt die bisherige Installation wieder frei; begonnene Löschungen werden nur mit gültiger Sicherung fortgesetzt.
- Ausschließlich GUI-Verwaltung, keine neue Agenten-Löschberechtigung. HTTP-API 3.28.0 / MCP 3.29.0, weiterhin 72 REST-Operationen und 61 Werkzeuge. Dateivorschläge bleiben auch im neuen Testlauf manuell einzeln freizugeben.

Quellstand und isolierte Tests sind von lokaler Aktivierung und Veröffentlichung getrennt. Das Hinzufügen der Funktion setzt bestehende Installationen nicht zurück.

## 0.3.5 – 02.12.2026

Regulärer Versionsabschluss der Reihe 0.3.5-beta.1 bis beta.5. Die Anwendung trägt keinen Beta-Zusatz mehr. HTTP-API **3.28.0**, MCP **3.29.0**, Aufgabenvertrag **2.12**, Produktprüfung **V18**; **72 REST-Operationen und 61 MCP-Werkzeuge**. Der Übergang von beta.5 ändert weder Fachlogik noch Abhängigkeiten oder Datenbankschema.

- Allgemeinere Hersteller-/PDF-Prüfung mit eindeutig gebundenen Produktzeilen, -spalten und Eigenschaftsblöcken, administrativ geprüften Herstellerquellen sowie getrennten Artikel- und Variantenbelegen.
- Gezielt ausführbare Fortsetzung bei Datenblatt-Quellenfehlern, Nichtfunden und abgewiesenen PDF-Varianten. Tatsächlichen Befund speichern und unabhängig weiterarbeiten; keine unveränderten Fehlversuche wiederholen.
- Präzisere Statusdetails und historische Strukturzuordnungen; neue Kandidaten und bestätigte Entscheidungen bleiben trotz älterer generischer Zurückstellungen bearbeitbar. Gespeicherte Nichtfunde verhindern Linkschleifen.
- Geschützte Einzelgeräteentfernung kann ausschließlich ausdrücklich ausgewählte beantwortete Einzelgerätefragen mit Originalbeleg mitarchivieren und wiederherstellen. Echte offene Fragen, Pflichtunterlagen und Freigaben bleiben geschützt.
- Korrigierter Prüfstatus in der manuellen Dateiprüfung. Jede neue Datei benötigt weiterhin die tatsächliche manuelle GUI-Einzelprüfung; keine automatische Übernahme.

Releaseprüfung: 487 Anwendungstests (486 bestanden, ein optionaler Skip, null Fehler), zusätzliche 8+8 Sicherungs-/Startertests, zwei Vertrags- und fünf native macOS-Wartungstests erfolgreich. Quell- und Vertragsprüfung bestanden.

Geprüfter Softwarestand, gebautes Abbild, lokale Aktivierung und GitHub-/Online-Veröffentlichung werden getrennt ausgewiesen. Bekannte Hersteller-/Zugriffsgrenzen und notwendige fachliche Entscheidungen bleiben sichtbar; eine reguläre Versionsnummer macht offene Projektunterlagen nicht automatisch vollständig.

## 0.3.5-beta.5 – 02.12.2026

- Quellenfehler, nicht veröffentlichte Datenblätter und abgewiesene PDF-Varianten liefern einen begrenzten, artikelgebundenen Folgeaufruf. Der Agent speichert den tatsächlichen Befund mit aktuellem ETag über das vorhandene Werkzeug und verwendet dessen Folgeplan für unabhängige Artikel. Fehlversuche schreiben keine Rechercheentscheidung automatisch.
- Durchgehender MCP-Test mit neuer künstlicher Materialliste: leere Neuanlage, Ausschlüsse, doppelte Artikel, echte PDF-Prüfung, gezielte Rückfrage, Antwort und Fortsetzung mit/ohne neue Verbindung. Passende Dateien bleiben ausschließlich pending; keine Agentenfreigabe.
- API 3.28.0 / MCP 3.29.0, unverändert 72 REST-Operationen / 61 Werkzeuge. Keine Datenmigration oder neue Abhängigkeit; bestehende Daten, Quellen und Dateientscheidungen bleiben erhalten.

## 0.3.5-beta.4 – 02.12.2026

- Aufgabenvertrag 2.12: Neue Kandidatenauswahl und bestätigte Folgearbeit trotz älterer generischer Zurückstellungen sichtbar halten; Kandidatenentscheidung vor allgemeinem Quellenbericht anbieten. Dokumentierte Nichtfunde verhindern unveränderte Linkschleifen.
- Geräteentfernung um explizite, quellbelegte Mitarchivierung beantworteter Einzelgerätefragen ergänzen. Antworten und Herkunft im Papierkorb erhalten, gezielt wiederherstellen; echte Pflichtbezüge und offene Fragen weiterhin sperren.
- API 3.27.0 / MCP 3.28.0, unverändert 72 REST-Operationen / 61 Werkzeuge. Keine Datenmigration oder neue Abhängigkeit; Dateien weiterhin nur manuell einzeln freigeben.

## 0.3.5-beta.3 – 02.12.2026

- Allgemeine Hersteller-/PDF-Prüfung V18: beschriftete Produktzeilen, Produktspalten und Eigenschaftsblöcke; eigene Artikelwerte, Einheiten und ausdrückliche Kompatibilitätsbelege herstellerunabhängig prüfen. Bewährte Spezialleser bleiben erhalten.
- Administrativ geprüfte Publisherprofile mit Domains und juristischen Herstellernamen; neue Hersteller benötigen hierfür keinen Codezweig. Keine automatische Quellenfreischaltung.
- Kompakte Prüfnachweise, begrenzte interne Tabellengeometrie und gezielter einmaliger Wiederanlauf nach belegter Quellenregistrierung. Widersprüche, Mehrdeutigkeiten und technische Grenzen bleiben offen.
- API 3.26.0 / MCP 3.27.0, weiterhin 72 REST-Operationen und 61 Werkzeuge. Keine Datenmigration oder neue Abhängigkeit; Dateien weiterhin ausschließlich manuell einzeln freigeben.

## 0.3.5-beta.2

- Quellenprüfung V17: verifizierter ISOLED-Shop und streng artikelgebundener OBO-Kompatibilitätszusatzbeleg einschließlich Prüfsumme, Quellenanzeige und Schutz bei später veränderten Originalen.
- NIEDAX-Nenn-/Innenmaßkonflikte fachlich einordnen; keine automatischen Maßkorrekturen oder Umgehung von Prüfungen.
- Aufgabenvertrag 2.11 ordnet alte Strukturfragen vorhandenen Listen/Schottfeldern zu, ohne Antworten, Importstatus oder fachliche Erfüllung umzuschreiben. Unbekannte Strukturen und echte Lücken bleiben offen.
- API 3.25.0 / MCP 3.26.0, weiterhin 72 REST-Operationen und 61 Werkzeuge. Dateien ausschließlich manuell einzeln freigeben.


## 0.3.5-beta.1 – 02.12.2026

- Beantwortete Strukturwünsche ohne unterstützten Bearbeitungsvorgang erzeugen einen konkreten technischen Blocker statt endloser scheinbarer Agentenarbeit. Antwort und Historie bleiben erhalten; unabhängige unterstützte Aufgaben laufen weiter. Kein automatischer Erfüllungsstatus und keine erneute Materialanforderung.
- Statusprobleme gezielt über `section=issues` und den unveränderten `issueKey` abrufen, einschließlich zusammengesetzter Schlüssel. Kompakte Probleme liefern einen ausführbaren Detailabruf; Anforderungsabrufe mit `entryId` bleiben unverändert. HTTP-API 3.24.0 / MCP 3.25.0, weiterhin 72 REST-Operationen / 61 Werkzeuge.
- Vorhandene Originale, Antworten, Daten und Freigaben erhalten. Keine Änderung der Fortschritts- oder PDF-Prüfregeln; neue Dateien weiterhin ausschließlich zur manuellen Einzelprüfung.

## 0.3.4 – 01.12.2026

Diese Version bündelt die 0.3.3-Beta-Entwicklung bis beta.22 und die anschließenden Korrekturen an Dateiprüfung, Herstellerabrufen und Produktbelegen. Software **0.3.4**, HTTP-API **3.23.0**, MCP **3.24.0**, Aufgabenvertrag **2.10**, Produktprüfung **V16**; **72 REST-Operationen und 61 MCP-Werkzeuge** (23 Lesen / 38 Schreiben).

- **Doku-Assistent:** kompakte Aufgabenlisten, gezielte Artikel-/Anforderungsabrufe, klare Quellen- und Technikblocker sowie direkte Folgeaktionen. Vorhandene Antworten, Ausschlüsse und freigegebene Originale zuerst nutzen; unabhängige Artikel trotz einzelner Sperren weiterbearbeiten. Angaben, Originalunterlagen und PDF-Ausgabe getrennt anzeigen.
- **Artikel- und Dokumentauswahl:** bis zu drei belegte Kandidaten mit Herstellerquellen und Unterschieden vergleichen. Auswahl, „Keiner passt“ und „Weiß ich nicht“ dauerhaft zielbezogen speichern; Artikelentscheidung und Dateifreigabe bleiben getrennt.
- **Herstellerunterlagen:** Schneider-Produktkopf und veröffentlichte Datenblatt-Endpunkte gezielt zuordnen. Telegärtner-Tabellen mit gestapelter aktueller/alter Bestellnummer erkennen; Beschreibung und Variante ausschließlich aus der eigenen Produktzeile verwenden. Teiltreffer, Nachbarartikel und widersprüchliche Nummernpaarungen bleiben gesperrt.
- **Browseroriginale:** tatsächlich beobachteten Produktseiten-Ausschnitt zusammen mit unverändertem Original-PDF übergeben. Datei, Hash, Quelle, Aufnahmealter, Artikel und Variante prüfen. Die Herkunft bleibt ausdrücklich eine Clientbeobachtung und benötigt zusätzliche manuelle Quellenbestätigung; keine vorgetäuschte unabhängige Serverbestätigung.
- **Sichere Dateiprüfung:** das tatsächlich gespeicherte Original bei manueller Entscheidung erneut prüfen, ohne es durch neu erzeugte Herstellerbytes auszutauschen. Nach jeder Einzelentscheidung zur nächsten Datei wechseln; nach der letzten schließt sich der Dialog und aktualisiert die Liste. Fehler oder noch offene frühere Dateien schließen nicht fälschlich ab.
- **Oberfläche und Anhänge:** zentrierte, ruhigere Dialoge, eigene Scrollbereiche, getrennte normale Fotos/Brandschottungsfotos und einheitliche fixierte Untermenüs für Export, Einstellungen und Assistent. Projektmenü vereinfacht; vorhandene Hersteller-/Systemzuordnungen bleiben erhalten.
- **Export und Druck:** schmale Inhaltsnavigation mit Suche und großer PDF-Vorschau. Ordnerrücken mit vollständigem A4-Bogen, vier Avery-Profilen, einzeln abwählbaren Feldern, zentriertem Firmenlogo/Text, Quer-/Längsrichtung und freigehaltener Grifflochzone bei Langformaten. Wiederverwendbare Layoutkerne für Rücken und Trennstreifen; Trennstreifen mit Vorschau sowie Kapitel-/Layoutoptionen.
- **Abnahme und Einweisung:** Protokollentwürfe aus vorhandenen bestätigten Angaben vorbereiten. Eindeutig zugeordnete hochgeladene Original-PDFs haben im Export Vorrang; fehlende Ausführungsdaten und Unterschriften bleiben offen.

Bestehende Daten, Zugänge, Historie und Freigaben erhalten. Gegenüber beta.22 keine neue Datenbankmigration oder Abhängigkeit; Upgrade-Schritte älterer Installationen bleiben zu beachten. Jede neue Datei benötigt weiterhin die manuelle Einzelprüfung in der GUI. edoku startet keinen eigenen Rechercheagenten.

**Prüfstand:** endgültiger lokaler Docker-Code mit 455 Anwendungstests geprüft: 454 bestanden, ein optionaler Skip, null Fehler; zusätzliche Sicherungs-, Starter-, Syntax- und Vertragsprüfungen erfolgreich. Technische Tests ersetzen keine fachliche Anlagenabnahme oder einen physischen Probeausdruck. Hersteller-Zugriffssperren, fehlende Originale und unbekannte Einbaudaten können weiterhin Restlücken verursachen. Quellstand, Docker-Build, lokale Aktivierung und Online-Deployment sind getrennte Zustände.

[Prüfungen](docs/TESTS.md) · [Update](docs/UPDATE.md) · [API/MCP](docs/API_MCP.md).

## 0.3.3-beta.22 – 01.12.2026

- Belegte Artikel- und Dokumentalternativen mit höchstens drei Kandidaten je Geräteposition: Unterschiede, Herstellerquelle, optional Original-PDF und begründete Empfehlung. Zentrales Auswahlfenster ohne Klappbereiche.
- Auswahl, „Keiner passt“ und „Weiß ich nicht“ dauerhaft zielbezogen speichern; spätere ausdrückliche Änderungen mit vollständiger Entscheidungshistorie. Sichere Artikelübernahme nur an der bestätigten Position, geschützte Altbezüge bleiben erhalten und gesondert klärbar.
- Reguläre Hersteller-/Artikel-/Variantenprüfung nach der Auswahl unverändert verpflichtend. Fehlversuche bleiben sichtbar; unveränderte Kandidaten werden nicht automatisch wiederholt. Unabhängige Aufgaben laufen weiter. Jede neue Datei bleibt ein eigener manueller Freigabevorschlag.
- API 3.22.0 / MCP 3.23.0: 72 REST-Operationen und 61 Werkzeuge, darunter drei neue Kandidatenwerkzeuge; Aufgabenvertrag 2.10. Bestehende Rechte erforderlich, keine Freigabewerkzeuge und keine Datenbankmigration.

## 0.3.3-beta.21 – 01.12.2026

- PDF-Dokumentation mit kompakter Werkzeugleiste und schmaler Inhaltsnavigation: kleinere Kapitelzeilen, dezente Zähler, keine sichtbaren Speicherpfade und direkte Suche.
- Eigenständig scrollbare Inhaltsliste, klar markierte Dokumentauswahl, Titel und direkter Öffnen-Link an der Vorschau. Vorschauhöhe passt sich dem verfügbaren Fensterplatz an; kleine Bildschirme erhalten eine begrenzte Liste über der Vorschau.
- Exportfunktionen, Inhalte, Struktur und manuelle Dateifreigaben unverändert. API 3.21.0 / MCP 3.22.0 und Produktprüfung V14 unverändert.

## 0.3.3-beta.20 – 01.12.2026

- Schneider-Produktseiten: exakte Artikelnummer direkt unter dem Produkttitel mit identischer Produkt- und veröffentlichter PDF-Adresse verbinden. Eigene Produktdatenblatt-Endpunkte auch in der kompakten Linkermittlung erkennen.
- Ausschließlich passende alte Schneider-Artikelbindungssperren nach der Korrektur wieder bearbeitbar; aktuelle Fehlversuche, fremde Artikel, Quellen und Variantenkonflikte bleiben gesperrt. Produktprüfung V14; API 3.21.0 / MCP 3.22.0 und 58 Werkzeuge unverändert.
- Original-PDF weiterhin vollständig auf Hersteller, Artikel und Variante prüfen. Neue Dateien bleiben offene Vorschläge zur manuellen Einzelprüfung; keine Datenmigration.

## 0.3.3-beta.19 – 01.12.2026

- Separaten Menüpunkt „Hersteller & Systeme“ unter Projekte entfernen. Projektübersicht, Stammdaten und Leistungsbereiche bleiben direkt erreichbar.
- Vorhandene Zuordnungen sowie interne Dokumentations-, Export- und MCP-Funktionen erhalten; keine Datenmigration und keine Änderung von Dateifreigaben. API 3.21.0 / MCP 3.22.0 unverändert.

## 0.3.3-beta.18 – 01.12.2026

- Vorbereitete VOB-Abnahme- und Einweisungsprotokolle mit vorhandenen Projekt-/Firmendaten, Leistungsumfang und leeren Termin-, Ergebnis-, Vorbehalts- und Unterschriftsfeldern. Deutliche Entwurfskennzeichnung, keine erfundenen Ausführungsdaten; VOB/B-Bezug nur bei vertraglicher Vereinbarung.
- Vorhandene aktive Fachprotokolle verwenden; ohne Fachunterkapitel das bestehende Hauptkapitel als allgemeine Protokollvorlage nutzen. Gespeicherte Matrix und Projektstruktur erhalten.
- Eigene Anhangskategorien und eindeutige Protokollzuordnung. Zugeordnete Original-PDFs ersetzen die automatisch erzeugte Vorlage im Export, auch nach erneuter Generierung. Originaldateien und sichtbare Unterschriften erhalten; fehlende Originale nicht durch Entwürfe verdecken.
- API 3.21.0 / MCP 3.22.0: zwei PDF-Kategorien und optionaler Zielbezug `matrixDocumentId` bei Dateivorschlägen; unverändert 58 Werkzeuge / 69 REST-Operationen. Jede Übernahme eines Agentenvorschlags weiterhin ausschließlich nach manueller GUI-Einzelprüfung.

## 0.3.3-beta.17 – 01.12.2026

- Zusätzliche Avery-Zweckform-Klebeetiketten: L4758 / 38 × 297 mm mit fünf und L4759 / 61 × 297 mm mit drei Rücken auf A4. Kurze Profile L4760 / 38 × 192 mm und L4761 / 61 × 192 mm erhalten.
- Formatwahl mit Produktcodes, proportionale Tabellenabschnitte und automatisch lesbare Gesamtbogen-Vorschau für längs und quer beschriftete Etiketten. Bereits bedruckte Felder bleiben einzeln abwählbar.
- Griffloch der Langformate in der Vorschau kennzeichnen und mit 3 mm Sicherheitsabstand vollständig unbedruckt halten. Text, Logo, Rahmen und Ordnernummern auf der Fläche darüber zentrieren.
- Hersteller-Kalibrierungsbögen zur Geometrieprüfung heranziehen; PDF-Positionen, Bogenwechsel und gespeicherte Formatwahl testen. Probeausdruck bei 100 % bleibt erforderlich.
- Bestehende Daten, Zugänge und manuelle Dateieinzelfreigaben erhalten; HTTP-API 3.20.0 / MCP 3.21.0 unverändert.

## 0.3.3-beta.16 – 01.12.2026

- Assistentenbereiche aus den internen Tabs in die gemeinsame fixierte Untermenügestaltung verlegen. Zähler bei Arbeitslistenaktualisierung ohne Seitenneuladung mitführen; Einstellungen und manuelle Dateiprüfung erhalten.

## 0.3.3-beta.15 – 01.12.2026

- Export- und Einstellungsuntermenüs beim Scrollen unter der Hauptleiste halten. Dynamische Kopfzeilenhöhe und Abstand für Sprungziele berücksichtigen; bestehende Tabsteuerung und Einstellungen erhalten.

## 0.3.3-beta.14 – 01.12.2026

- Ordnerrücken dauerhaft als vollständigen Blattbogen anzeigen; Dropdown und Einzelansicht entfernen. Automatische Leserichtung, Zoom, Einpassen und direkte Feldauswahl erhalten.

## 0.3.3-beta.13 – 01.12.2026

- Ordnerrücken-Vorschau standardmäßig als aufrechte Einzelansicht mit Feldwahl, Zoom und Einpassen. Vollständigen Druckbogen automatisch zur Leserichtung drehen; Druckausrichtung, Feldnummern und Freigabe-/Projektdaten unverändert erhalten.

- Trennstreifen mit direkter Layoutvorschau, einzelner Kapitelwahl und separaten Optionen für Innen-/Registertitel, Firmenlogo, Projektangaben und Druckhilfen. Einzelstreifen 240 × 105 mm oder A4 quer mit zwei Streifen je Blatt; Auswahl vor Speicherung und PDF-Austausch prüfen, frühere Ausgaben erhalten.

- Querbeschriftete Ordneretiketten mit festen Tabellenrahmen für Logo, Projektname, Projektangaben und Ordnernummer; jede gewählte Projektangabe mit eigener Bezeichnungs-/Wertzeile. Mittige Ausrichtung und leere verbrauchte Etiketten erhalten.
- Layoutberechnung und Informationszeilen als unabhängigen, in Node und Browser wiederverwendbaren Baustein abtrennen. Vorschau und PDF verwenden dieselben Flächen; Papierpositionierung und Anwendungseinbindung bleiben getrennt.

## 0.3.3-beta.12 – 30.11.2026

- Firmenlogo und sämtliche Texte auf Ordneretiketten in beiden Druckrichtungen immer mittig ausrichten; Logo auch längs mittig über den Text setzen. Zentrierung im tatsächlichen PDF prüfen.

- Ordnerrücken mit ruhigem Firmenlayout, optionalem Erstellerlogo und gespeicherter Textausrichtung längs oder quer zum Rücken. Vorschau und Druck verwenden dieselben Inhaltsflächen; leere Etiketten, fortlaufende Ordnernummern und alte PDF-Ausgaben bleiben erhalten.

## 0.3.3-beta.11 – 30.11.2026

- Ordnerrücken-Felder direkt im A4-Layout einzeln abwählen, damit bereits verbrauchte Etiketten leer bleiben. Ordner fortlaufend auf die übrigen Felder und Folgebögen verteilen; Druckfeldauswahl nur für den aktuellen Auftrag verwenden. Eingaben vor Speicherung und PDF-Austausch prüfen.

## 0.3.3-beta.10 – 30.11.2026

- Ordnerrücken im Export mit A4-Layoutvorschau, kompakter Einstellungsseite, direkter Anzahl-/Bogenberechnung, Bogenwechsel und Rückkehr zu gespeicherten Werten. Bestehende Avery-Druckpositionen und PDF-Ausgabe erhalten; Vorschau und tatsächliche Druckdatei klar trennen.
- Einstellungsdialog im Doku-Assistenten kompakt und mittig anzeigen; Inhalt bei geringer Fensterhöhe separat scrollen und Schließen erreichbar halten.
- Dateiprüfung als zentriertes Fenster mit großer Vorschau und den Bereichen Datei, Zuordnung und Details. Klappmenüs durch klare Begründungsschritte für Ablehnen/Zurückziehen ersetzen; Einzelfreigabe und direkte Folgedatei erhalten.

## 0.3.3-beta.9 – 30.11.2026

- Doku-Assistent mit einer flachen Aufgabenliste mit eigenem Scrollbereich, kompakter Filterauswahl und direkter Aktion je Zeile. Doppelte Datei-Empfehlung und zusätzliche Gruppenleisten entfallen; Fortschritt platzsparend darstellen.
- Einstellungen und Aufgabenbearbeitung in eigenen Dialogen ohne verschachtelte Aufklappbereiche. Hinweise zur selben Unterlage zusammen anzeigen und gespeicherte Zurückstellungen in der Darstellung berücksichtigen; Projektdaten und fachliche Aufgabensteuerung unverändert erhalten.

- Manuelle Freigabe bereits geprüfter Originale auch bei erneut generierten Hersteller-PDFs ermöglichen: exakt gesichtete Datei mit unveränderten Zielen erneut prüfen, nicht durch einen neuen Download ersetzen. Sichtungs-/Prüfsummen-/Versionsschutz erhalten; Prüfung bei Einreichung in der GUI klar benennen.

- Eindeutige Artikelnummern im eigenen OBO-Produktkopf und zeilengebundene Original-Links in Artikeltabellen erkennen; Nachbarartikel und fremde Downloads bleiben gesperrt.
- Deutsche Modellcode-/Bestellnummernfelder, Gira-Bestellzeilen und eindeutige Eltropa-Produktüberschriften im Original-PDF prüfen; Modellcodes einschließlich ihrer Suffixe exakt abgleichen.
- Verifizierte Quellen für SRB, Notifier, Xtralis und Esser ergänzen; veröffentlichte Xtralis-Datei-Endpunkte erkennen. Eine registrierte Quelle ersetzt keine Artikel-/Variantenprüfung.
- Alte passende technische Prüfbefunde einmal erneut bearbeitbar machen; aktuelle Fehlschläge, echte Konflikte und HTTP-Sperren nicht pauschal wiederholen. Unlesbare PDFs und unspezifische Prüffehler als technische Blocker statt fehlender Benutzerangaben behandeln.
- HTTP-Fehler bei vorhandenem Status mit kompakter Diagnose ausgeben. API 3.20.0 / MCP 3.21.0, Produktprüfung V13, Herstellerlinks V3; 58 Werkzeuge / 69 REST-Operationen. Keine Datenmigration oder automatische Dateifreigabe.

## 0.3.3-beta.8 – 30.11.2026

- Nicht ausführbare Validierungen als konkrete Blocker führen, unabhängige Aufgaben fortsetzen und bestätigte Herstellerkorrekturen versioniert und belegt ermöglichen.
- Hersteller-Zubehörabschnitte mit exaktem Artikelabschnitt, PDF-Link und Dateinamen binden; PDF-Artikel und Variante weiterhin prüfen, neue Dateien ausschließlich manuell einzeln freigeben.
- Fortschritt nach eindeutigen fachlichen Zielen berechnen; Sammel-/Einzelfragen nicht zusätzlich zur Materiallücke zählen und doppelte Rundung vermeiden.
- API 3.19.0 / MCP 3.20.0, Aufgabenvertrag 2.9, Produktprüfung V12; weiterhin 58 Werkzeuge und 69 REST-Operationen, keine Datenmigration.

- Kompakter Bearbeitungsdialog für Anhänge mit breitem Titel, eingeklappten Dateidetails und festem Speichern-Bereich.
- Normale Fotos und Brandschottungsfotos in getrennten Listen verwalten; Fotoart im Dialog wählen, Schottzuordnung nur für Schottfotos anzeigen.
- Verknüpfte Schottfotos vor versehentlichem Umordnen schützen und bestehende Fotoverweise bei GUI-/API-/MCP-Metadatenänderungen erhalten. Keine automatische Bestandsmigration oder Dateifreigabe.

## 0.3.3-beta.7 – 29.11.2026

- Anhänge in einem eigenen, an die verfügbare Fensterhöhe angepassten Bereich scrollen; Spaltenüberschriften bleiben sichtbar.
- Scrollposition und Fokus nach dem Bearbeiten erhalten; Dateidialoge werden außerhalb des Scrollbereichs geöffnet. Upload bleibt seinem Formular zugeordnet.
- API 3.18.0 / MCP 3.19.0 und manuelle Dateieinzelfreigabe unverändert; keine Datenmigration.

## 0.3.3-beta.6 – 29.11.2026

- Anhänge als kompakte Dateiliste mit Verwendung, Größe und direkten Vorschau-, Download- und Bearbeitungsaktionen statt Kachelraster.
- Mobile Listenansicht sowie lange Dateinamen und fehlende Originale übersichtlich darstellen; versteckte Bildvorschauen verzögert laden.
- Bestehende Formulare, Daten, Dateientscheidungen und manuelle Einzelprüfung erhalten. HTTP-API 3.18.0 / MCP 3.19.0 unverändert; keine Migration oder neue Berechtigung.

## 0.3.3-beta.5 – 28.11.2026

- Zentrale Aufgabensteuerung gleicht ältere Sammelfragen mit späteren zielgleichen Einzelantworten ab. Bereits erledigte Teilziele werden nicht erneut gefragt; ausdrückliche Bestätigungen und ungeklärte Konflikte bleiben erhalten.
- Einmaliger, versionierter Quellen-/Artikelabgleich für offene Fälle: vorhandene Belege zuerst nutzen, neue Herstellerquellen gezielt suchen und erfolglosen Abgleich über `reviewed` abschließen. Keine unveränderte PDF-Wiederholung; ursprüngliche Befunde und Historie bleiben erhalten.
- Nach erschöpftem Abgleich erfordert die Wiederaufnahme neue Quellen oder eine korrigierte Prüfrichtlinie. Unabhängige Arbeit und vorhandene Originale behalten Vorrang vor Rückfragen und manueller Dateiprüfung.
- Antworten und Überholungen liefern über MCP einen kompakten bestätigten Speicherbeleg statt des gesamten Auftrags. Folgeantworten behalten die nötigen Arbeitsanweisungen. Werkzeugkatalog und Antwortgrößen bleiben begrenzt.

Software **0.3.3-beta.5**, HTTP-API **3.18.0**, MCP **3.19.0**, Aufgabenvertrag **2.8**. Weiterhin **69 REST-Operationen / 58 MCP-Werkzeuge**, keine neue Abhängigkeit, Migration oder Berechtigung. Produktprüfung V11 und manuelle GUI-Einzelfreigabe bleiben verbindlich. Quellstand, Tests, Aktivierung und Veröffentlichung separat nachweisen.

## 0.3.3-beta.4 – 28.11.2026

- Hersteller-Linkprüfung erkennt veröffentlichte Fränkische-Datenblätter auch mit `/index.php/`. Hager-Downloadkennzeichnungen bleiben bei der begrenzten HTML-Aufbereitung erhalten; Produktinfoblätter werden vor allgemeinen Anlagen einsortiert.
- Bei fehlenden passenden PDF-Links liefert die kompakte Suche höchstens zwei ausdrücklich veröffentlichte Produktseiten für exakt die gesuchte Artikelkennung und denselben Ursprung. Ein kompatibler Vorgänger wird nicht zur gleichen Artikelnummer erklärt.
- Original-PDF-Prüfung erkennt die explizite Kennzeichnung „CATALOG NUMBER“ beziehungsweise „CATALOGUE NUMBER“. Hersteller-, Artikel- und Variantenprüfung bleiben verbindlich.
- Folgeplan ergänzt `REFRESH_MANUFACTURER_LINKS` mit einem gezielten Aufruf. Ausschließlich passende alte V10-Link-/Lesesperren und die behobene Katalognummernerkennung werden einmal berechnet wieder bearbeitbar. Originalbefunde bleiben erhalten; ein erneuter V11-Blocker startet keine Wiederholungsschleife.
- Konkrete Fehlercodes haben Vorrang vor allgemeinen Fehlertexten. Fehlende verlinkte Originale, Zeitüberschreitungen und HTML statt PDF sind Quellenprobleme; eine echte technische PDF-Lesesperre bleibt getrennt.

Software **0.3.3-beta.4**, HTTP-API **3.17.0**, MCP **3.18.0**, Aufgabenvertrag **2.7**, Produktprüfung **V11**. Weiterhin **69 REST-Operationen / 58 MCP-Werkzeuge**. Keine neue Abhängigkeit, Datenmigration oder Berechtigung. Keine automatische Dateiübernahme, Bestätigung von Einbaudaten oder Freigabe. Test und Online-Aktivierung getrennt nachweisen.

## 0.3.3-beta.3 – 28.11.2026

- Dokumentationsfortschritt aus benötigten Angaben und freigegebenen Originalunterlagen berechnen. Beide Teile bleiben getrennt sichtbar; erzeugte Deckblätter, Listen und Inhaltsverzeichnisse erhöhen den inhaltlichen Stand nicht. Die Übersicht-Navigation erhält einen schmalen Farbbalken ohne sichtbare Prozentzahl.
- API/MCP-Folgeplan ergänzt kompakte Fortschrittszähler und unterscheidet technische Sperren, fehlende Quellen, Rückfragen und Dateiprüfung. Ein konkreter Blocker mit zuständigem Bearbeiter und gezieltem Detailabruf bleibt sichtbar, auch wenn Dateien auf Einzelprüfung warten. Unabhängige Aufgaben und bestätigte Fakten behalten Vorrang; keine Wiederholung bekannter Fehler ohne neue Belege.
- Erklärungs-PDFs mit klaren Abschnitten für Projekt/Firma, Leistungsumfang, technische Grundlagen, Ausführung und Unterzeichnung. Mehrere Leistungsbereiche und eigene Texte bleiben erhalten; fehlende Angaben sichtbar. Keine automatische Bestätigung von Messungen, Inbetriebnahme oder Unterschriften. Dokumentarten werden nicht mehr als Normen ausgegeben.
- Alte Standardtexte ausschließlich beim Lesen aktualisieren. Eigene Textbausteine und ausgeschaltete Formulare erhalten; gespeicherte Projektdateien nicht automatisch neu erzeugen.

Software **0.3.3-beta.3**, HTTP-API **3.16.0**, MCP **3.17.0**, Aufgabenvertrag **2.6**. Weiterhin **69 REST-Operationen und 58 MCP-Werkzeuge**. Keine neue Abhängigkeit oder Datenmigration, keine erweiterten Zugänge. Jede neue Datei bleibt bis zur manuellen GUI-Einzelprüfung ein Vorschlag. Quellprüfung und tatsächliche Aktivierung sind getrennte Schritte.

## 0.3.3-beta.2 – 28.11.2026

Der direkte Remote-MCP liefert den vollständigen Werkzeugkatalog schon beim ersten `tools/list`-Abruf. Damit erhalten auch Clients ohne Katalog-Folgeseiten alle 58 Werkzeuge im erlaubten Schreibmodus beziehungsweise 22 Lesewerkzeuge. Der vollständige Metadatenkatalog ist auf 128 KiB begrenzt; bei Überschreitung meldet edoku einen Fehler statt eines unvollständigen Katalogs. Bereits begonnene Cursor-Abrufe bleiben kompatibel. Der lokale Adapter behält seine kleinen Katalogseiten; Projekt- und Werkzeugantworten bleiben unverändert kompakt.

Software **0.3.3-beta.2**, HTTP-API unverändert **3.15.0**, MCP **3.16.1**. Keine neuen Werkzeuge, Rechte oder Abhängigkeiten, keine Datenmigration. Bestehende Schlüssel, Projektgrenzen und manuelle GUI-Einzelfreigaben bleiben erhalten. Quellprüfung und tatsächliche Online-Aktivierung werden getrennt nachgewiesen.

## 0.3.3-beta.1 – 27.11.2026

Optionaler direkter Remote-MCP-Zugang unter `/mcp` für HTTPS-VPS: bestehende Bearer-Schlüssel, frische Instanz je Anfrage, Host-/Origin-Prüfung, begrenzte Einzelanfragen und getrennte Benutzerzugriffe. Standardmäßig ausgeschaltet; Aktivierung durch Systemadmin. Nur Lesen als Default, Schreibmodus zusätzlich über `?access=write` sowie bestehende Rechte. GUI ergänzt Remote-Einrichtung, URL und Aktivierungsstatus.

Software **0.3.3-beta.1**, HTTP-API **3.15.0**, MCP **3.16.0**. 69 REST-Operationen und 58 Werkzeuge bleiben erhalten. Der offizielle Node-HTTP-Adapter ergänzt die Abhängigkeiten. Keine Datenmigration, automatische Aktivierung oder Schlüsselerweiterung. Keine lokalen Serverdateien über Remote und kein OAuth; URL/Bearer-fähiger Client erforderlich. Dateien weiterhin ausschließlich manuell einzeln freigeben. VPS-/Produktivaktivierung separat nach Sicherung und Wiederherstellungsprobe.

## Noch nicht veröffentlicht

- API-/MCP-Einstellungen mit fünf kompakten Bereichen, Einrichtungsassistent für Node.js und lokalen Docker, lesender Server-/Schlüssel-/Projektdiagnose und gruppierter Werkzeugübersicht mit maximal zwölf Einträgen pro Abruf. Bestehende Schlüssel und Starter bleiben kompatibel, externer Clientstatus wird nicht vorgetäuscht. Keine zusätzlichen API-/MCP-Rechte oder automatische Dateifreigabe.
- Doku-Assistent mit direkt erreichbarer nächster Aktion und getrennten Gruppen für Dateiprüfungen, fehlende Angaben, Unterlagen/Zuordnungen und Wartezustände. Kompakte Zeilen, Such-/Filterzähler und aufklappbare Ablehnung; bestehende manuelle Einzelprüfung und Vorwärtsnavigation bleiben erhalten.
- Export- und Einstellungsuntermenüs kompakter: 40 Pixel Höhe am Desktop, kleinere Abstände und Einstellungsicons. Zentrierung und normale Schrift bleiben erhalten; auf schmalen Bildschirmen 44 Pixel hohe, seitlich scrollbare Leisten.

## 0.3.2 – 27.11.2026

Kleiner Versions- und Dokumentationsstand für die bestehende Update-Erkennung. Funktionsumfang, Abhängigkeiten, Datenbankschema und API/MCP **3.15.0** mit **58 Werkzeugen** sind gegenüber 0.3.1 unverändert.

Unter **Einstellungen → Updates → Updates prüfen** vergleicht edoku die installierte Version mit dem neuesten stabilen GitHub-Release. Eine lokale 0.3.1 soll den veröffentlichten Release v0.3.2 als neuere Version melden. Ein main-Push allein reicht dafür nicht; die Prüfung lädt und installiert keine Software. Bestehende Daten und Freigaben bleiben erhalten, Dateien weiterhin manuell einzeln freigeben. Eine spätere Installation erfolgt gesondert nach Sicherung und Wiederherstellungsprobe.

## 0.3.1 – 27.11.2026

Export und Einstellungen erhalten eine flache, mittig ausgerichtete Untermenüleiste direkt unter der Hauptnavigation, mit normaler Schriftstärke und seitlich erreichbaren Reitern auf kleinen Bildschirmen. Die Einstellungen verwenden dieselbe Navigation auch im Sicherheitsprotokoll; Rollen und Direktlinks bleiben erhalten. Dezente Icon-Bewegungen respektieren reduzierte Bewegung. Unter Anhänge → Messprotokolle führt ein optionaler Link zu MessPilot, ohne automatische Datenübertragung.

Diese Version bündelt die Verbesserungen der vorbereiteten 0.3.0-beta.9 und beta.10:

- **Automatische Brandschutzpflichten:** edoku leitet herstellerunabhängig passende Unterlagenaufgaben ab; Abschottung, bestätigter Brandschutzkanal und bestätigter elektrischer Funktionserhalt bleiben getrennt.
- **Konkrete nächste Schritte:** fehlende Fakten haben eindeutige Ziele, bekannte Belege werden zuerst genutzt, verbleibende Rückfragen gebündelt. Technische Prüfsperren werden von fehlenden Angaben und Passungskonflikten unterschieden.
- **OBO-PLM-Maßprüfung:** artikelgebundene Millimetertabellen ergänzen den Stammdatenwert. Hersteller-/Artikelbindung, Achsen, Einheiten und widerspruchsfreie Werte bleiben prüfpflichtig.
- **Originalquellen wiederverwenden:** nach passenden Prüfreparaturen das vorhandene Datenblatt erneut prüfen, statt dieselbe Suche zu wiederholen.
- **Datenerhalt und manuelle Einzelprüfung:** keine automatische Dateiübernahme, Unterschrift oder Einbaubestätigung; gespeicherte Originale, Anforderungen und Entscheidungen bleiben erhalten.

Software **0.3.1**, API/MCP unverändert **3.15.0**, Aufgabenvertrag **2.5**, Produktprüfung **manufacturer_pdf_article_variant_v10**, Brandschutzregel **firestop_documents_v2**. Weiterhin **69 HTTP-Operationen / 58 MCP-Werkzeuge** (22 Lesen / 36 Schreiben). Die Versionsanhebung ändert keine Programmlogik oder Abhängigkeiten. Gegenüber beta.8/beta.9/beta.10 keine neue Datenmigration; bei älteren Installationen die weiterhin erforderlichen Schritte der Update-Anleitung beachten.

Der funktional identische beta.10-Stand wurde mit 365 Anwendungstests, acht Sicherungstests und zwei Vertragsprüfungen geprüft, einschließlich des unveränderten OBO-Original-PDFs. Für 0.3.1 sind Paket-/Lock-Konsistenz, unveränderte Fachlogik/Abhängigkeiten, Syntax (190 JS/48 EJS), aktueller Vertrag und acht gezielte Vertrags-/Start-/Betriebsprüfungen nachgewiesen; historische Nachweise werden nicht auf 0.3.1 umetikettiert. Softwaretests ersetzen keine fachliche Anlagenabnahme und keine manuelle Dateiprüfung. Lokale Aktivierung, GitHub-Veröffentlichung und Online-Deployment bleiben gesonderte Schritte.

## 0.3.0-beta.10 – 27.11.2026

Die OBO-PLM-Maßprüfung verbindet den einheitenlosen Stammdatenwert mit der expliziten Millimetertabelle desselben Artikels. Herstellerverknüpfung, Modell, Artikelnummer, Maßachsen und sämtliche Werte bleiben prüfpflichtig. Fremde oder widersprüchliche Tabellen, fehlende Einheiten und abweichende Maße werden weiterhin gesperrt. Nur passende ältere V9-Maßsperren werden gezielt neu geprüft.

edoku benennt fehlende Fakten als konkrete `missingInformation`-Ziele und technische Prüfbefunde als `verification.resolution`. Eine nicht unterstützte Maßtabelle löst keine erneute Benutzerfrage nach bereits belegten Produktmaßen aus. Echte Abweichungen bleiben ein Passungskonflikt. Keine erfundenen Einbaudaten für Testpositionen.

App **0.3.0-beta.10**, API/MCP **3.15.0**, Aufgabenvertrag **2.5**, Produktprüfung **manufacturer_pdf_article_variant_v10**. Weiterhin **69 HTTP-Operationen / 58 MCP-Werkzeuge**. Bestehende Daten, Originale und Freigaben bleiben erhalten; Dateien weiterhin nur manuell einzeln freigeben. Keine Datenmigration, lokale Aktivierung und Veröffentlichung getrennt behandeln.

## 0.3.0-beta.9 – 27.11.2026

Brandschutzpflichten werden herstellerunabhängig automatisch im Auftrag berechnet. Abschottung, bestätigter Brandschutzkanal und bestätigter elektrischer Funktionserhalt erhalten passende, getrennte Unterlagenaufgaben. Der zusätzliche manuelle Anforderungsschritt im MCP entfällt. Systemfragen und Einbauvoraussetzungen bleiben gezielt; unabhängige Datenblattarbeit läuft weiter.

Abrufe bleiben schreibfrei; ausdrückliche Änderungen halten berechnete Kennungen atomar fest. Bestehende Anforderungen, Originale und Freigaben bleiben erhalten. Veraltete Systempflichten werden nicht mehr als aktuell gefordert. Widersprüchliche Kennungen und Anforderungslimits führen zum Konflikt statt zu Teiländerungen. Vorlagen/Entwürfe erfüllen keine Pflicht; neue Dateien weiterhin nur manuell einzeln freigeben.

App **0.3.0-beta.9**, API/MCP **3.14.0**, Aufgabenvertrag **2.4**, Brandschutzregel **firestop_documents_v2**. Weiterhin **69 HTTP-Operationen / 58 MCP-Werkzeuge**. Keine Datenbankmigration. Quellstand und Tests sind von lokaler Aktivierung und Veröffentlichung getrennt.

## 0.3.0-beta.8 – 27.11.2026

Die Hersteller-PDF-Prüfung V9 erkennt das technische ZZ330-Datenblatt über die eindeutige Kombination aus Handelsname, Produktüberschrift und Dokumentart. Die Regel gilt ausschließlich für ZAPP-ZIMMERMANN / ZZ330 ohne zusätzliche Variantenangabe und benötigt weiterhin die bestätigte Produktseite, den dort verlinkten Originaldownload und den Hersteller im PDF. Ähnliche Nummern, widersprüchliche Handelsnamen und Sicherheitsdatenblätter werden darüber nicht akzeptiert. Keine Systemzuordnung oder Freigabe daraus ableiten.

Nur der passende ältere V8-Prüfbefund für ZZ330 wird gezielt wieder bearbeitbar. Neue V9-Sperren, andere Produkte und Quellen-/Variantenfehler bleiben ohne neue Belege gesperrt. API/MCP unverändert **3.13.0**, **69 Operationen / 58 Werkzeuge**. Keine Datenmigration; Dateien weiterhin manuell einzeln prüfen und freigeben. Quellstand, Testvorschlag und lokale Aktivierung getrennt behandeln.

## 0.3.0-beta.7 – 27.11.2026

Einzelne tatsächliche Schotts lassen sich über API/MCP mit Benutzerbeleg anlegen, gezielt lesen und ergänzen. Starke Projektversion, erforderlicher Wiederholungsschlüssel bei Anlage und atomarer Änderungsbeleg schützen den Bestand. Technische Kennung ist keine erfundene Kennzeichnung am Bau. Fotos, unbekannte Bestandsfelder und nicht bearbeitete Einbaudaten bleiben erhalten; keine Lösch- oder Freigabefunktion.

Öffnungsmaße, Bauteildicke, Schotttiefe, Komponenten und Feuerwiderstandsminuten werden strukturiert erfasst; unbekannte Werte bleiben offen. Faktensteuerung nutzt bestätigte Schottangaben und den Einbauort, GUI-Speichern erhält zusätzliche API-Felder. Keine automatische Übertragung alter Chatdaten oder Erfindung physischer Schotts aus Gerätezeilen.

API/MCP **3.13.0**, **69 HTTP-Operationen / 58 Werkzeuge** (22 Lesen / 36 Schreiben). Keine neue Datenbankmigration durch diese Erfassung; der ausdrücklich auszuführende Vorschlagsspeicher-Upgrade aus beta.6 bleibt bei einem Update von beta.5 erforderlich. Dateien weiterhin ausschließlich manuell einzeln freigeben. Quellstand, Tests, lokale Aktivierung und Veröffentlichung getrennt behandeln.

## 0.3.0-beta.6 – 27.11.2026

Herstellerprüfung V8 erkennt veröffentlichte Links ohne Anführungszeichen und den beobachteten, gleichursprünglichen Striebel-&-John-PDF.js-Download. Rittal-Katalogschreibweisen werden gezielt an dieselbe Artikelnummer gebunden. Produktseiten werden vor der bestehenden Größenprüfung auf relevante Struktur, Texte und Links reduziert; Transfer-, PDF-, Adress- und Antwortgrenzen bleiben unverändert. BEGA, Sikora und die deutsche Siteco-Quelle ergänzt. Technische Link-, HTTP- und Vorschlagsfehler erzeugen keine falschen Variantenrückfragen.

Zurückgezogene Originale bleiben unverändert. Ein abweichender gültiger Gerätebezug kann mit aktueller Auftragsversion einen getrennten neuen Dateivorschlag erzeugen, der erneut vollständig manuell zu prüfen ist. Dafür den Vorschlagsspeicher ausschließlich nach Sicherung und Wiederherstellungsprobe ausdrücklich aktualisieren; keine automatische Tabellenmigration beim Start. Manuelle Kategorie **Verbrauchsmaterial (nicht dokumentieren)** nimmt nur ausdrücklich markierte Positionen aus Recherche und erzeugten Listen, ohne Bestand oder Freigaben zu löschen; keine pauschale Sicherungsausschlussregel.

API/MCP **3.12.0**, unverändert **66 HTTP-Operationen / 56 Werkzeuge**. Gezielte Wiederaufnahme konkret behobener V7-Sperren; neue V8-Sperren bleiben ohne neue Erkenntnisse geschlossen. Lokale Aktivierung und Veröffentlichung getrennt prüfen.

## 0.3.0-beta.5 – 27.11.2026

Die bisherige Gerätelisten-Übersicht „Dashboard“ heißt **Summenansicht**. Ihr Zähler in der Seitenauswahl addiert die Gerätepositionen der angezeigten Listen.

Die Kopfzeile reserviert den Scrollleistenplatz auf kurzen und langen Bildschirmseiten gleichmäßig. Moderne Browser gleichen beide Ränder aus; ältere Browser erhalten einen dauerhaften rechten Scrollbereich. Breite Seiten orientieren sich an der verfügbaren Breite, damit kein horizontaler Überlauf entsteht.

Im Werkzeugmenü der Gerätelisten lässt sich die optionale LV-Position ausschließlich in der Bildschirmtabelle ausblenden. Die Auswahl bleibt pro Konto, Projekt und Liste in diesem Browser erhalten; gespeicherte LV-Werte und die erzeugten PDF-Gerätelisten ändern sich dadurch nicht. Umschalten löst kein Auto-Save aus und ist auch für Lesekonten möglich.

Das Menü öffnet per Klick oder Tastatur, schließt mit Escape oder Klick außerhalb und passt auch in schmale Ansichten. Nicht verfügbare Export-/Vorlagenschaltflächen entfallen. API/MCP unverändert **3.11.0**, **66 HTTP-Operationen / 56 Werkzeuge**. Keine Datenmigration oder Änderung der manuellen Einzelprüfung. Quellstand und lokale Aktivierung getrennt prüfen.

## 0.3.0-beta.4 – 26.11.2026

Belegte Materialausnahmen können gezielt als nicht verwendet, vom Dokumentationsumfang ausgenommen oder reiner Materialnachweis abgeschlossen werden. Gespeicherte Benutzerantwort, genaues Zeilenziel, Rechte und Versionen werden geprüft; Nachreichungen bleiben offen. Wiederaufnahme benötigt einen neuen Beleg, frühere Entscheidungen bleiben protokolliert. Bestehende aktive Geräte werden dadurch nicht umgangen.

Die Reparaturvorschau unterscheidet eindeutige Umverknüpfung und Entfernung alter Doppelbezüge neben einem bestätigten aktuellen Anker. Mehrere reale Geräteinstanzen bleiben gesperrt; Originaldatei, Freigabe und vollständiger Vorher-/Nachher-Beleg bleiben erhalten. API/MCP **3.11.0**, unverändert **66 HTTP-Operationen / 56 Werkzeuge**, Agentenvertrag 2.3. Keine automatische Bestandsbereinigung, Migration oder Dateifreigabe. Quellstand, lokale Aktivierung und Veröffentlichung getrennt prüfen.

## 0.3.0-beta.3 – 26.11.2026

Stabile Gerätekennungen beim GUI-Speichern, Sortieren und Entfernen; monotone Nummernreserve verhindert versehentliche Wiederverwendung. Herstelleroriginale behalten ihre manuellen Freigaben. Gezielte Reparatur veralteter Gerätebezüge mit Vorschau, Versionsschutz, Hashprüfung und Protokoll; mehrdeutige Instanzen bleiben offen.

API/MCP **3.10.0**, **66 HTTP-Operationen / 56 Werkzeuge** (22 Lesen / 34 Schreiben), Agentenvertrag 2.2. Blocker nennen Ursache, Zuständigkeit und Wiederaufnahmebedingung. Schreibantworten können kompakte Folgeaufgaben liefern; gezielte Artikel-/Positionsfilter und kürzere gemeinsame MCP-Anweisungen reduzieren Kontextabrufe. Keine automatische Dateifreigabe oder Datenmigration beim Start. Quellstand und lokale Aktivierung getrennt prüfen. [Ablauf und Schutzregeln](docs/API_MCP.md).

## Dokumentation – 25.11.2026

Öffentliche Dokumentation auf Produktanleitungen begrenzt und API-/MCP-Hilfe gebündelt. Persönliche Agentenregeln, Tagesberichte, interne Planungen und konkrete Betriebs-/Fehlerberichte werden nicht mehr mit veröffentlicht. Verweise und generierte Referenz korrigiert; Git-/Docker-Freigabelisten verhindern unbeabsichtigte neue interne Dokumente. Keine Programm-, Versions- oder Datenänderung.

## 0.3.0-beta.2 – 25.11.2026

Einstellungen → System zeigt Software-, MCP- und API-Version kompakt an. Die Softwareversion stammt aus dem installierten Paket; gemeinsame Schnittstellenkonstanten werden von Anzeige, OpenAPI und tatsächlichem MCP-Handshake verwendet. Keine editierbaren Versionsfelder oder zusätzliche Updateabfrage. API/MCP bleiben 3.9.0 mit 64 Operationen/55 Werkzeugen. Bestehende Daten und Freigaben erhalten, Dateien weiterhin ausschließlich manuell einzeln freigeben.

Die Anzeige wurde mit 39 gezielten Integrations-/Vertrags-/Theme-/Startprüfungen und auf Desktop sowie Mobil bis 320 Pixel geprüft. Lokale Aktivierung, GitHub-Prüfung und Online-Deployment bleiben getrennte Nachweise. [Versionsanzeige](docs/VERSIONIERUNG.md#versionsanzeige).

## 0.3.0-beta.1 – 25.11.2026

Gebündelter Ausbau für die nächste öffentliche Beta: integrierte HTTP-API und lokaler MCP-Adapter mit 55 Werkzeugen (22 Lesen/33 Schreiben), zentral berechnete Agentenaufgaben, Materialimport und Artikelzuordnung, Hersteller-PDF-/Variantenprüfung, dauerhafte Fakten und gebündelte Rückfragen. Vereinfachter Doku-Assistent, direkte Einzelprüfung und nächster Dateiwechsel, begründetes Zurückziehen sowie geschützte Lösch-/Wiederherstellungsfunktionen.

API/MCP bleiben **3.9.0**; der App-Versionssprung bündelt die neuen Funktionen und ändert weder Rechte noch Datenbankschema. Alle neuen Dateien weiterhin ausschließlich manuell einzeln in der GUI freigeben. README um klaren MCP-Einstieg erweitert. Private Daten, Schlüssel und lokale Einstellungen gehören nicht zur Veröffentlichung. GitHub-Stand, lokale Installation und tatsächliches Online-Deployment werden getrennt nachgewiesen.

## 0.2.0-beta.13 – 25.11.2026

Kompakte Projektkopfzeile, Zähler direkt in der Navigation und einfache Arbeitsliste ohne wiederholte Projektspalte. Materialregeln, MCP-Verbindung und Brandschutzhinweise bei Bedarf aufklappen. Vorschauhilfe an den bestehenden isolierten Testprüfer angepasst; echte Herstellerprüfung unverändert. 43 gezielte Funktionstests und 46 Browserprüfungen bestanden. Am 25.11.2026 als App 0.2.0-beta.13 nach geprüfter Vor-/Nachsicherung und getrennter Wiederherstellungs-/Startprobe lokal aktiviert. 2.000 geschützte Dateien/16 Tabellen unverändert, API/MCP unverändert 3.9.0. Keine Veröffentlichung. [Umfang und Prüfgrenzen](docs/DOKU_ASSISTENT.md).

## 0.2.0-beta.12 – 24.11.2026

Nach PDF-Freigabe, Ablehnung oder Zurückziehen folgt der nächste offene Vorschlag hinter der aktuellen Datei. Gemeinsame sichtbare Reihenfolge, kein automatischer Umlauf zum Anfang; am Ende Hinweis auf früher übersprungene Dateien. JSON-Wechsel und Formularweg ohne JavaScript erhalten, jede Datei weiterhin einzeln manuell freigeben. Enthält beta.11-Rückziehfunktion; API/MCP unverändert 3.9.0 (64 Operationen/55 Werkzeuge). [Ablauf](docs/DOKU_ASSISTENT.md). Am 24.11.2026 nach ausdrücklicher Freigabe und geprüfter Sicherung/Wiederherstellung lokal aktiviert. Bestand und Dateientscheidungen unverändert; keine Veröffentlichung.

## 0.2.0-beta.11 – 24.11.2026

API/MCP 3.9.0: bis zu zehn offene Dateivorschläge mit Begründung und Beleg atomar zurückziehen. Eigener Status, Originale/Verlauf erhalten, GUI mit direktem Wechsel zur nächsten Datei; zurückgezogene Vorschläge entsperren die gezielte Gerätelöschung, andere fachliche Bezüge bleiben geschützt. 64 Operationen/55 Werkzeuge, keine Datenbankschema-Migration oder Dateifreigabe über MCP. [Ablauf und Grenzen](docs/DOKU_ASSISTENT.md). Als Einzelversion nicht separat aktiviert; seit beta.12 enthalten.

## 0.2.0-beta.10 – 24.11.2026

API/MCP 3.8.2, Produktprüfung V7: belegte Hersteller-/Markenzuordnungen ergänzen, veröffentlichte PDF-Endpunkte ohne Dateiendung erkennen, FRÄNKISCHE-Familienartikel an eigene Typ-/SKU-/GTIN-Zeile binden und beschriftete NIEDAX-/OBO-Varianten exakt prüfen. Reine Katalogmaße sind optional; tatsächliche Ausführungsangaben bleiben notwendig. Konkrete Blocker erzeugen keine zusätzliche allgemeine Reparaturschleife. Bestehende Daten/Freigaben erhalten, neue Dateien nur manuell einzeln freigeben. 63 Operationen/54 Werkzeuge unverändert. [Regeln und Grenzen](docs/PRODUKTPRUEFUNG.md). Am 24.11.2026 nach geprüfter Vollsicherung und getrennter Wiederherstellungsprobe lokal aktiviert. Bestand und Dateientscheidungen unverändert; keine Veröffentlichung.

## 0.2.0-beta.9 – 23.11.2026

API/MCP 3.8.1, PDF-Prüfrichtlinie v6: exakte NIEDAX-RAW-Innen-/Gesamtbreite und bestätigter OBO-Artikelalias mit beschrifteten Längen-/Breitenfeldern. Aktuelle Blocker stellen Zuordnungskonflikte zurück; nur passende neue Prüfmöglichkeiten öffnen alte Blocker. Explizite Muster im Bemerkungsfeld erzeugen keine Recherche-/Gerätefeldfragen. Bestehende Positionen, Quellen und Freigaben erhalten; jede neue Datei weiterhin manuell einzeln prüfen. 63 Operationen/54 Werkzeuge unverändert. [Details](docs/PRODUKTPRUEFUNG.md).

## 0.2.0-beta.8 – 23.11.2026

API/MCP 3.8.0, Agentenvertrag 2.1: zentrale Materialquellerfassung und belegte Gerätezuordnung mit eigener Vollständigkeitsprüfung, unabhängige Aufgaben vor Rückfragen, thematische Fragepakete bis zu drei Fragen und unveränderte Größen-/Freigabegrenzen. 63 Operationen/54 Werkzeuge. Bestehende Daten/Dateientscheidungen bleiben erhalten; keine stille Materialmigration. [Ablauf und Grenzen](docs/API_MCP.md).

## 0.2.0-beta.7 – 23.11.2026

API/MCP 3.7.0: drei projektbezogene Ausschlüsse für Verbindungsklemmen, Kabel/Leitungen und Befestigungsmaterial im Doku-Assistenten. Steuern kompakte Agentenanweisungen, neue Materialübernahme, Artikelrecherche und erzeugte Gerätelisten. Daten, Originalpositionen, Dateien und Freigaben bleiben erhalten; explizite Auswahl mit Verlauf und Versionsschutz. Neue Projekte mit drei aktiven Regeln, alte Kabeldokumentation bleibt bis zur Änderung erhalten. 61 Operationen/52 Werkzeuge unverändert. [Ablauf und Aktivierungsstand](docs/DOKU_ASSISTENT.md).

Die folgenden Versionen sind historische Stände.

## 0.2.0-beta.6 – 23.11.2026

API/MCP 3.6.1: normale Neuanlage übernimmt ausschließlich eingegebene Stammdaten und Struktur. Keine Beispielgeräte, Schotts, Systeme, Dokumente oder Projekthinweise. Leistungsbereichsauswahl startet leer, neue Listen ohne Platzhalterposition. Bestehende Projekte, Vorlagen, Importe und Freigaben erhalten. 61 Operationen/52 Werkzeuge, keine neuen Rechte/Argumente. [Ablauf und Aktivierungsstand](docs/DOKU_ASSISTENT.md).

Die folgenden Versionen sind historische Stände.

## 0.2.0-beta.5 – 22.11.2026

API/MCP **3.6.0**: ein lesendes Werkzeug für höchstens drei PDF-Kandidaten aus offizieller Produktseite und einer eingebundenen Fragmentstufe, ohne HTML-/PDF-Volltext. Produktprüfung **v5** bestätigt die gezielte NIEDAX-KTUM-Auflagelängenzuordnung und lässt andere Maße/Varianten gesperrt. 61 Operationen/52 Werkzeuge (21 lesend, 31 schreibend). Keine Datenmigration; bestehende Daten und manuelle Einzelprüfung erhalten. [Ablauf und Grenzen](docs/API_MCP.md).

Die folgenden Versionen sind historische Stände.

## 0.2.0-beta.4 – 22.11.2026

API/MCP **3.5.0**: kompakte Brandschutz-Recherchehilfe mit Systemarten, Herstellerquellen, Formularreihenfolge und gezielten Faktenchecklisten. Testannahmen bleiben vom tatsächlichen Einbau getrennt. Vorlagen und unvollständige Erklärungsentwürfe erfüllen keine Pflicht, auch nach manueller Übernahme/Umbenennung. GUI zeigt den Status; bestehende Dateien und Freigaben erhalten. 60 HTTP-Operationen/51 MCP-Werkzeuge (20 lesend, 31 schreibend), keine Datenmigration oder neuen Berechtigungsarten. [Ablauf und Grenzen](docs/DOKU_ASSISTENT.md).

Die folgenden Versionen sind historische Stände.

## 0.2.0-beta.3 – 22.11.2026

API/MCP **3.4.0**: kompakte Statusübersicht ohne vollständige Listen, kleine Abschnittsseiten und direkte Anforderungs-/Warteziele in den bestehenden Werkzeugen. Filter vor Seitenauswahl, größenabhängige Seiten mit nextOffset, gezielte Originalbelege und unveränderte HTTP-Defaults. 59 HTTP-Operationen/50 Werkzeuge; keine zusätzlichen Rechte oder Datenmigration. Dateien weiterhin ausschließlich manuell einzeln freigeben. [Vertrag und Prüfstand](docs/API_MCP.md).

Die folgenden Abschnitte sind historische Stände.

## 0.2.0-beta.2 – 22.11.2026

Brandschutz-PDF-Verknüpfung und Herstellerprüfung korrigiert; API/MCP **3.3.1**, weiterhin 59 HTTP-Operationen und 50 Werkzeuge. Aktive Materialpositionen, erhaltene GUI-Zuordnung, Kapitelverweise und Datenblattabdeckung zusammengeführt. Offizielle ZAPP-ZIMMERMANN-Quelle und exakter System-/Komponentenabgleich für Montageanleitungen. Datenmodell und Abhängigkeiten unverändert; Dateien ausschließlich einzeln manuell freigeben. [Prüfablauf und Bereitstellung](docs/DOKU_ASSISTENT.md).

Die folgenden Versionen sind historische Stände.

## 0.2.0-beta.1 – 22.11.2026

- App-Version für das neue Funktionspaket erhöht; API/MCP bleiben 3.3.0 mit 59 HTTP-Operationen und 50 Werkzeugen. Abhängigkeiten und Datenmodell unverändert.
- Informationsfragmente mit Originalbelegen, Kontextbindung, Widersprüchen und Korrekturen führen; Aufgaben nach Voraussetzungen und Nutzen gezielter Rückfragen auswählen. Neuer kleiner Wissensleser, keine automatische Primärfeldänderung oder Dateifreigabe. [Fakten und Abhängigkeiten](docs/API_MCP.md).
- Brandschutz fordert eine ausgefüllte Übereinstimmungsbestätigung sowie Montageanleitung und Systemnachweis je verwendetem System; vorhandene Anforderungen und Entscheidungen erhalten. [Pflichtunterlagen](docs/DOKU_ASSISTENT.md).
- Release Notes, Einstieg, Bedienung, API-/MCP-Anleitungen, Versionsschema, offene Punkte und Tagesabschluss abgeglichen. Historische Nachweise behalten ihren damaligen Stand.
- Funktionaler Stand mit 258 Anwendungstests geprüft; endgültige Versionsprüfung, Sicherung und lokale Aktivierung im [aktuellen Stand](docs/TESTS.md). [Releaseumfang und Grenzen](docs/RELEASE_NOTES.md). Keine automatische Veröffentlichung.

## 21.11.2026 – Einheitliches GUI-/PDF-Fußlogo

- PDF-Fußlogo aus derselben Globus-SVG wie die GUI abgeleitet; bisheriges Laborsymbol ersetzt. Transparenz, Website-Link, Branding-Schalter und Kunden-/Erstellerlogos erhalten.
- Quelle und PNG über Prüfsummen aneinander gebunden. 245 Anwendungstests und acht Sicherungstests bestanden; vierseitiger künstlicher Export visuell geprüft. Gesichert lokal aktiviert, bestehende Daten und Dateifreigaben unverändert. [Nachweis und Pflege](docs/TECHNIK.md).

## 21.11.2026 – Mehrere Hersteller und Systeme (API/MCP 3.1.0)

- Mehrere einzeln adressierbare Zuordnungen je Leistungsbereich in API, MCP und kompakter GUI; Deaktivierung mit Erhalt und Wiederaktivierung. Alte Einzelzuordnungen ohne Startmigration erhalten.
- Gemeinsame Prüfung für GUI/API, kein Überschreiben mehrdeutiger Ziele, Bestandsfelder erhalten und Zusammenfassung aller verwendeten Systeme in PDF-/Exportmetadaten. Kleine dreistufige Katalogseiten und kompakte Schreibbelege bei unveränderten Antwortgrenzen.
- 244 Anwendungstests, acht Sicherungstests, sieben Wartungsprüfungen und künstliche Browserprüfung bestanden. Gesichert lokal aktiviert; 1.329 Dateien/16 Tabellen unverändert. Keine neue Dateifreigabe. [Vertrag, Bedienung und Betriebsnachweis](docs/DOKU_ASSISTENT.md).

## 21.11.2026 – Schneller manueller Freigabeablauf

- Einzelentscheidungen ohne vollständiges Neuladen, direkter Wechsel zur nächsten offenen Datei desselben Auftrags und Aktualisierung der Übersicht im Hintergrund.
- Schlanke Einzelansicht ohne projektweite Bereitschaftsprüfung; bisherige PDF-Darstellung beim Wechsel beenden. Folgefreigabe erfordert weiterhin eigene Sichtung und neue manuelle Bestätigung.
- 237 Anwendungstests, acht Sicherungstests, sieben Wartungsprüfungen und künstliche Browserprüfung bestanden. Gesichert lokal aktiviert; Daten und Freigaben unverändert, API/MCP unverändert. [Nachweis](docs/DOKU_ASSISTENT.md).

## 21.11.2026 – ESYLUX-/Gira-Prüflücken (API/MCP 3.0.1)

- Deutsche ESYLUX-Domain und belastbarer Artikel-/GTIN-Beleg bei grafischem Herstellerlogo; Gira-Tabellenköpfe, gruppierte Artikelnummern und zeilenweise PDF-Artikelprüfung korrigiert.
- Neue Richtlinie v2 verwendet ältere Cache-Befunde nicht weiter; Originale, Daten und Freigaben erhalten. Keine neuen Werkzeuge oder Rechte.
- 229 Anwendungstests, acht Sicherungstests und zwei Vertragsprüfungen bestanden; lokal gesichert aktiviert. Zwei Herstellerdatenblätter im bestehenden Auftrag als offene Vorschläge, weiterhin ausschließlich manuell freizugeben. [Nachweise](docs/PRODUKTPRUEFUNG.md).


## 21.11.2026 – Verbindliche Hersteller-PDF-Prüfung (API/MCP 3.0)

- Hersteller-Produktseite und verlinkte PDF serverseitig prüfen; gezielte Artikel-/Variantenbelege, konservative Ablehnung unklarer Treffer und begrenzte lokale Textextraktion.
- Bestehendes MCP-Werkzeug um beide Quellen und `mode=check` ergänzt; neuer HTTP-Endpunkt, kompakte Befunde und privater gebundener Cache. Technische Multipart-Dateien und spätere Kategorieänderungen ebenfalls geschützt.
- Bestehende Dateien/Freigaben erhalten, neue Dateien weiterhin ausschließlich manuell einzeln übernehmen. Neue GUI zeigt den Prüfbeleg kurz an.
- Lokal gesichert aktiviert; 226 Anwendungstests, acht Sicherungstests und zwei Vertragsprüfungen bestanden. [Details und Prüfgrenzen](docs/PRODUKTPRUEFUNG.md).


## 21.11.2026 – MCP-Dateiübergabe zwischen Browser-Container und Mac repariert

- Host-MCP 2.3.0: Hersteller-PDFs direkt über `metadata.sourceUrl` vorschlagen, lokaler `filePath` optional. Bekannte Browser-Containerpfade verwenden die Quellenadresse als Ersatz. Konkrete Quellfehler statt pauschalem Ordnerfehler; HTTPS-/DNS-/Redirect-/Größen-/Zeitgrenzen und privater Dateierhalt.
- HTTP-API/Docker unverändert 2.2.0, weiterhin 49 Werkzeuge. 216 Anwendungstests und acht Sicherungstests bestanden. Vorhandener Test-Auftrag erhalten, genau ein BRUMBERG-Datenblatt als offener Vorschlag eingereicht; keine Freigabe. Nach Neustart direkt im Codex-Chat verifiziert. [Ablauf und Nachweise](docs/API_MCP.md).

## 21.11.2026 – Einzellöschung und Wiederherstellung lokal aktiviert

- API/MCP 2.2.0: Gerätepositionen, Projekt-Dokumente und Assistentenaufträge gezielt entfernen, privaten Papierkorb und unveränderliches Lösch-/Wiederherstellungsprotokoll führen, gespeicherten Zustand ohne Überschreiben wiederherstellen. Vorschau, Benutzerbeleg, Version und Wiederholungsschlüssel verpflichtend.
- Dokumentbezüge werden gezielt entfernt; offene Anforderungen/Exporte und veränderte Wiederherstellungsziele werden geschützt. Übernommene Dokumente behalten nach Auftragslöschung ihre Freigabeherkunft. Keine neue Dateifreigabe über API/MCP.
- 209 Anwendungstests, acht Sicherungstests und sieben Wartungsprüfungen bestanden. Nach geprüfter Sicherung lokal aktiviert; 1.143 Dateien/16 Tabellen unverändert, keine realen Einträge gelöscht. [Ablauf und Nachweise](docs/TECHNIK.md).

## 21.11.2026 – gesicherter Projektreset über API/MCP lokal aktiviert

- API/MCP 2.1.0: Resetvorschau und ausdrücklich bestätigter Reset mit Versionsschutz, geprüfter Projektsicherung, atomarem Datenbankabschluss und sicher wiederholbarer Dateibereinigung. Alte Wiederholungsschlüssel können gelöschte Inhalte nicht wieder einspielen; gemeinsame Alt-Ausgaben bleiben geschützt.
- Leere Gerätelisten bleiben leer. Arbeitsplan verlangt nach Reset ausschließlich neu bereitgestelltes Material; manuelle Dateifreigabe unverändert.
- Nach geprüfter Vollsicherung ausschließlich Test · 0815-3 über MCP zurückgesetzt: 88 Gerätezeilen, 58 Dokumenteinträge und alter Auftrag samt Vorschlägen entfernt. Andere Projekte/Konten unverändert nachgewiesen. 203 Anwendungstests, acht Sicherungstests und sieben Wartungsprüfungen bestanden. [Umfang und Nachweise](docs/TECHNIK.md).

## 21.11.2026 – API-/MCP-Agentenvertrag 2.0 lokal aktiviert

- Kompakte Defaults, gezielte Detailansichten und kleine Seiten; API-Leseantworten begrenzt, MCP-Standardantworten höchstens 8 KiB und ausdrücklich angeforderte Vollansichten höchstens 32 KiB. Auch Werkzeugkataloge werden paginiert. Serveranweisung verkürzt, keine vollständige JSON-Doppelausgabe mehr.
- Chatantworten und Arbeitsentscheidungen gemeinsam mit Beleg, Versionen und Idempotenz speichern; automatische Zurückstellung/Wiederaufnahme und aktueller Folgeplan. Dauerhafte Historie gezielt lesbar.
- 208 Anwendungs-/Sicherungsprüfungen plus sieben Wartungsprüfungen bestanden; Sicherung getrennt wiederhergestellt/gestartet, Bestandsvergleich unverändert. [Vertrag und Umstellung](docs/API_MCP.md).

## 21.11.2026 – Assistent an geöffnetes Projekt gebunden

- Projektwahl entfernt; Übersicht, Zähler, Auftragsanlage und Status nur für das geöffnete Projekt. Direkte Links, Exporte und alte Formulare anderer Projekte gesperrt. Wechsel in anderem Fenster wird beim Statusabruf erkannt.
- API/MCP und Dateifreigaben unverändert. 205 Anwendungs-/Sicherungsprüfungen bestanden, gesicherte lokale Aktivierung und Bestandsvergleich unverändert. [Details](docs/DOKU_ASSISTENT.md).

## 21.11.2026 – Doku-Arbeitsplatz lokal aktiviert

- Genehmigte gemeinsame Arbeitsliste mit Projektwahl, Filtern, Statuszählern und Detailbereich auf bestehende Daten übertragen. Material-/Benutzeraufträge versioniert ergänzen, Rückfragen direkt beantworten, Punkte begründet zurückstellen/wieder aufnehmen.
- Echte geschützte PDF-Einzelprüfung erhalten; Ablehnungsgrund dauerhaft und für den Agenten lesbar. Keine Dateifreigabe über API/MCP.
- Vorherige veraltete MCP-Zählerprüfungen korrigiert. API 1.6.0/MCP 1.7.0 einschließlich allgemeiner Bearbeitungszustände gesichert aktiviert. 204 Anwendungs-/Sicherungsprüfungen und sieben Wartungsprüfungen bestanden; Bestandsvergleich unverändert. [Nachweise](docs/DOKU_ASSISTENT.md).

## 20.11.2026 – Unterlagenarbeit im Quellstand ergänzt, noch nicht aktiviert

- API 1.6.0 / MCP 1.7.0: Recherche-/Wartezustände für Anforderungen aller Kategorien und Rückfragen mit Quellen, Benutzerbelegen und unveränderter Historie. Zwei neue Werkzeuge; 47 HTTP-Operationen / 39 MCP-Werkzeuge.
- Arbeitsplan berücksichtigt Nichtfunde, Zurückstellungen und unpassenden abgelehnten Inhalt; neue Antworten/Zieländerungen entwerten alte Zurückstellungen. Kundenpflichten bleiben unerfüllt und manuelle Dateiprüfungen erreichbar.
- Keine Produktionstabellen, Quellen, Freigaben oder Dateientscheidungen geändert. [Vertrag und Aktivierungsgrenzen](docs/DOKU_ASSISTENT.md).

## 20.11.2026 – Datenblattablauf geprüft und lokal verbessert

- API 1.5.0 / MCP 1.6.0: optionaler kompakter Folgeplan mit unverändertem Standard und erhaltenen Rechten/Versionen; 94,3 % weniger gemessene serialisierte Ergebniszeichen, keine behauptete Tokenabrechnung.
- Abgelehnte interne Entwürfe werden nicht erneut automatisch vorbereitet; Wartegründe bleiben sichtbar und Kundenpflichtquellen offen. Artikelliste zeigt Suchdatum und Quellen.
- Vier Datenblätter und eine Montageanleitung für Test 0815-3 nur vorgeschlagen. Drei unbekannte R&M-Varianten ausdrücklich offen; bestehende Entscheidungen erhalten.
- 202 Anwendungs-/Sicherungsprüfungen, sieben Wartungsprüfungen, künstliche Browserprüfung, Vollsicherung/getrennter Wiederherstellungsstart und unveränderter Bestand nach lokaler Aktivierung. [Nachweise und Grenzen](docs/TESTS.md).

## 19.11.2026 – API-/MCP-Dokumentation und verlustfreie Speicherpflege

- Zentrale Übersicht, Architektur-/Refactoring-Karte und automatisch erzeugte Referenz für 45 HTTP-Operationen / 37 MCP-Werkzeuge. Neue Befehle `docs:api`, `docs:check` und passende CI-Prüfung verhindern unbemerkte Dokumentationsabweichungen. Rechte, Versionsschutz, manuelle Dateifreigabe und bekannte Ausbaupunkte klar getrennt.
- `storage:compact` plant und prüft unabhängige APFS-Klone identischer Sicherungs-/Nachweiskopien auf dem Mac. Keine Hardlinks, entfernten Dateipfade, geänderten Inhalte oder pauschale Docker-Bereinigung. Rund 10 GB mehr freier Mac-Speicher gemessen; 30 Sicherungen erneut validiert und aktiver Bestand unverändert.
- Sieben Wartungstests bestanden. Laufender API-Vertrag stimmt mit der erzeugten Referenz überein. Keine neue App-Aktivierung oder Online-Veröffentlichung; vorheriger 201-Test-Appnachweis bleibt getrennt.

## 19.11.2026 – BALS-Anforderung auf die beiden realen UV korrigiert

- Expliziter, versionierter API-/MCP-Korrekturweg für bestehende Geräteanforderungen mit vollständiger Vorher-/Nachher-Historie und Benutzerbeleg. Einzelbezüge bleiben kompatibel; eine Anforderung kann mehrere reale Geräte gemeinsam erfassen.
- Auf Benutzerauftrag genau die bestehende BALS-Datenblattanforderung von der historischen Typreferenz auf UV 01/UV 02 umgestellt und korrekt als Datenblatt eingeordnet. Dasselbe freigegebene Original erfüllt beide Geräte; keine neue Verteilung, Datei oder Freigabe.
- Typreferenzen, fremde Artikel, doppelte Ziele, veraltete Versionen und unerlaubte Änderungen werden abgewiesen. GUI zeigt mehrere Gerätebezüge. 201 Prüfungen bestanden; Sicherung und getrennte Wiederherstellung geprüft. Nach Korrektur alle 65 Vorschläge, 61 Sichtungen, Geräte-/Anhangsdaten und 740 vorhandene PDF-Dateien unverändert; 30/33 Kundenanforderungen erfüllt.

## 19.11.2026 – automatische Datenblattprüfung lokal aktiviert

- Gemeinsame Artikelabdeckung aus allen aktiven Gerätepositionen für API, MCP und minimalistische GUI; unabhängig von Einzelanforderungen. Instanzen gebündelt, Verbrauchsteile/Altmuster begründet ausgenommen.
- Neue lesende Abdeckungsroute und versionierte Recherchebelege für Nichtfunde/unklare Varianten; MCP 1.4.0 mit 36 Werkzeugen, OpenAPI 1.3.0. Datenblätter bleiben bis zur GUI-Einzelprüfung Vorschläge.
- Vorhandene Originale wiederverwendet, Typ-/Variantenwechsel und manipulierte Dateien erkannt. Historisch falsch kategorisierte Datenblattpflichten behalten eng begrenzt ihre explizite Bindung an dasselbe freigegebene Original; Anforderungen und Entscheidungen unverändert.
- Test 0815-3: 60 Artikel geprüft, 23 neue Original-PDFs vorgeschlagen und anschließend vom Benutzer über die GUI freigegeben. Aktuell 46 Artikel abgedeckt, elf belegte Nichtfunde, drei R&M-Varianten offen. Alte BALS-Typreferenz bleibt getrennt von den beiden realen UV.
- 197 Prüfungen erfolgreich, Desktop-/Mobilprüfung, Sicherung, getrennte Wiederherstellung und unveränderte Bestandsdaten beim lokalen Containerwechsel nachgewiesen. Keine automatisch erteilte Freigabe und keine Online-Veröffentlichung.

## 19.11.2026 – Bearbeitungsrichtlinie und Effizienzauswertung

- Verbindliche Regeln für reale Dokumentationsarbeit, Recherche, Rückfragen, Zurückstellungen, Ablehnungen, Bestandsschutz und manuelle Dateientscheidungen festgelegt; über `AGENTS.md` im Projekt verankert.
- Richtlinie 1.1 priorisiert Datenblätter für alle bestätigten dokumentationsrelevanten Artikel. Bestandsweite Abdeckung, gebündelte Recherche pro Artikel/Variante und gemeinsame Statusanzeige in edokus Struktur als höchste fachliche Ausbaustufe festgelegt; automatische Ermittlung noch nicht implementiert.
- Große Planantwort und doppelte MCP-Ergebnisdarstellung vermessen. Priorisierter Ausbauplan mit kompakten Antworten, Änderungsabruf, sicheren Sammeloperationen und messbaren Abnahmekriterien dokumentiert.
- Reine Richtlinien-/Planungsänderung; neue API-Parameter und MCP-Funktionen noch nicht implementiert oder aktiviert. Keine behauptete gemessene Tokenersparnis.

## 19.11.2026 – lokaler Tagesabschluss, Assistenteneinstieg und Gerätelisten

- Menüpunkt **Doku-Assistent** zeigt direkt offene Punkte eigener aktiver Aufträge. Antworten in der Liste, Dateisuche/-filter und direkter Zugang zu Angaben, Ausgabe, Verlauf, neuen Aufträgen und MCP-Einstellungen.
- edoku-Aktionsplan mit Herstellerrecherche und belegten Chatantworten; native Codex-Verbindung mit 34 Werkzeugen und Host-Adapter über Containerupdates hinweg geprüft.
- Projekttexte und zugehörige Anforderungen intern von Kundenunterlagen getrennt. Bemerkungen/Quellenhinweise aus Geräte-PDFs ausgeschlossen.
- Spannung und Leistung aus sichtbaren Gerätespalten und neuen Geräte-PDFs entfernt. Gespeicherte Werte auch beim GUI-Speichern erhalten; PDF-Ausgabeversion 3 schützt vor erneutem Export alter Layouts.
- 191 automatisierte Prüfungen, Browserprüfungen und sechs Geräte-PDFs mit sieben Seiten einer separaten Projektkopie. Sicherungen mit Abbild, getrennte Wiederherstellung und unveränderter Bestand nach lokaler Aktivierung geprüft.
- Reale Herstellerunterlagen für Test 0815-3 weiter recherchiert. Projekt bleibt wegen fehlender Pflichtquellen/Ausgaben fachlich offen. Keine automatische Dateiübernahme und keine Online-Veröffentlichung im Abschluss.
- [Tagesabschluss mit verbindlichen Entscheidungen und nächstem Einstieg](docs/TESTS.md).

## 19.11.2026 – kompakte Doku-Assistenten-Übersicht

- Übersicht mit nächster Aktion, offenen Dateien und getrennten Rückfragen; Auftragstext, Quellenbelege und Historie in eigenen Ansichten.
- Kurze Dateizeilen mit Statusfiltern und Suche statt langer Textkarten; übernommene und ersetzte Fassungen stehen nicht in der offenen Prüfliste.
- Eigene Dateiprüfung mit PDF-Vorschau, optionaler Ganzseitenansicht und eingeklappter Zuordnung. Nach manueller Einzelbestätigung direkt zur nächsten offenen Datei.
- Unverändert: Sichtung, Checkbox, Prüfsumme, Projektversion und GUI-Einzelfreigabe sind Voraussetzung jeder Übernahme.

## 19.11.2026 – MCP-Materialablauf

- Chatantworten mit Quellenbeleg und Versionsprüfung in den Dokumentationsauftrag übernehmen; überholte Fragen mit Historie kennzeichnen.
- Projektbezogene Hersteller-/Systemtypen ergänzen, ohne globale Kataloge oder vorhandene Geräte zu ersetzen.
- Projekttexte als edoku-Kapitelentwürfe vorbereiten; Text und PDF erst nach manueller GUI-Einzelprüfung übernehmen.
- Alte offene Dateifassungen ohne Löschung ablösen; freigegebene Originale bleiben erhalten.
- Nachweise und weitere PDF-Projektunterlagen in Exportplanung, Inhaltsverzeichnis und Gesamt-PDF berücksichtigen.
- Ablauf, Rechte und Prüfungen: [MCP-Materialablauf](docs/API_MCP.md).

## 18.11.2026 – Einstellungsleiste und Projektmanager

- Lokal aktiviert und auf der Online-Testinstanz geprüft: gerundete Einstellungsleiste und Farbwechsel nach Auswahl einer Theme-Vorlage.
- Auf GitHub veröffentlicht: überarbeitetes README mit siebenseitigem Beispiel-Export und technischer Online-Prüfstand.
- Mit künstlichen Daten in der Docker-Vorschau geprüft: zentriertes Plus für neue Projekte, originales nickgm-Globus-Logo und Direktnavigation zu Projektordnern, Benutzerverwaltung und Sicherheitsprotokoll.
- [Tagesabschluss mit Prüfungen und Bereitstellungsständen](docs/TESTS.md)

## 17.11.2026 – Sicherheitskorrekturen für die lokale Anwendung

- Eingeschleustes JavaScript in eingebetteten Projektdaten verhindert; CSP und weitere Antwortheader ergänzt.
- Routenprüfung vereinheitlicht; frühe Anfrage-, Schreib-, Export- und Speichergrenzen eingeführt.
- Auditprotokoll inkrementell und mit durchgehender, überprüfter Rotation; keine historischen Einträge gelöscht.
- Eigener Erstzugang bei Produktions-Neuinstallation erforderlich; Docker ohne Root-Rechte, Wiederherstellung mit passender Benutzerkennung.
- 118 automatisierte Prüfungen und acht Projektkopien (80 Vergleiche, 249 PDF-Seiten, acht Rückimporte) bestanden. Lokale Aktivierung getrennt vom unveränderten Online-Stand.
- Details: [Sicherheitsupdate](docs/SICHERHEIT.md).

## Tagesabschluss dokumentiert – 17.11.2026

- [Tagesabschluss](docs/TESTS.md) mit getrenntem Quell-, Online- und lokalem Installationsstand ergänzt.
- Erfolgreiche GitHub-Prüfungen des Pull Requests und tatsächlichen main-Merge-Commits mit 109 bestandenen Tests verlinkt.
- Handbuchprüfung mit 16 vollständig geladenen Bildern und gültigen Kapitelzielen sowie Bestandsschutz und offene Exportlücken festgehalten.
- Reine Dokumentationspflege; Anwendungscode, Konten und Projektdaten bleiben unverändert.

## Geprüften Stand in main übernommen – 17.11.2026

- Geprüften Programmstand aus `gm/coolify-test-20261117` einschließlich Tests, Grafiken und Anwenderdokumentation zusammengeführt.
- README, Installationshinweise und Projektstatus auf `main` aktualisiert; historische Prüfstände erhalten.
- Keine privaten Laufzeitdateien oder lokalen Konfigurationsänderungen veröffentlicht. Bestehende Installationen, Konten, Projekte und historischer Altbestand bleiben erhalten.
- Die Repository-Übernahme ist keine Datenmigration und keine fachliche Freigabe unvollständiger Dokumentationen.

## Dokumentation und Online-Nachweis – 17.11.2026

- README auf einen schnellen Produktüberblick mit klar getrennten Anwender- und Betreiber-Einstiegen umgestellt.
- Bebilderte [Bedienungsanleitung](docs/BEDIENUNGSANLEITUNG.md) für den vollständigen Nutzerablauf ergänzt; keine Servereinrichtung in der Anwenderanleitung.
- Neue Aufnahmen ausschließlich mit künstlichen Testdaten; frühere Screenshots erhalten und datiert abgegrenzt.
- [Tatsächlichen Online-Prüfstand](docs/TECHNIK.md) dokumentiert: HTTPS, SQLite, Anmeldung, Speichern/Wiederladen und PDF-/ZIP-Erzeugung; 15 fehlende PDF-Quellen im Testbestand ausdrücklich als unvollständigen Export abgegrenzt.
- Aktuelle Gesamttestzahlen und Bereitstellungsangaben in den technischen Anleitungen abgeglichen; historische Prüfstände erhalten.
- Reine Dokumentationspflege: keine Änderung von Anwendungscode, Konten, Projekten oder historischem Altbestand, keine neue Bereitstellung.

## Coolify-Testbetrieb – 17.11.2026

- Mehrstufiges Node-22-Abbild ohne Compiler in der Laufzeit; Python für Sicherungswerkzeuge erhalten. Direkter Node-Start und echter Healthcheck.
- Öffentliche Bereitschaftsprüfung `/ready` liest tatsächliche Datenbanktabellen und prüft Laufzeitordner und SQLite-Stufen.
- Optionaler eigener Erstzugang statt bekannter Demo-Konten bei Neuinstallation; bestehende Konten/Passwörter bleiben bei Neustart führend.
- Separate Coolify-Compose-Datei mit fünf Volumes, ohne feste Containernamen und öffentliche Host-Ports.
- Kompatible Sicherheitsaktualisierungen der gesperrten Abhängigkeiten; nach Korrektur 0 bekannte Paketlücken und erneut alle 109 Prüfungen erfolgreich.
- Sechs neue Deploymentfälle; 109 Prüfungen erfolgreich. Isolierte Container-Neuerstellung mit gleichen Datenbankzeilen und allen fünf Datenordnern geprüft.
- Einrichtung und Grenzen: [Coolify-Testbetrieb](docs/COOLIFY.md). Online-Abnahme ist vom lokalen Nachweis zu unterscheiden.

Dokumentierter Arbeitsstand: 06.11.2026, Paketversion `0.1.0-beta.1`. Datierte Einträge bewahren den jeweiligen damaligen Prüfstand; die aktuelle Gesamtsuite umfasst 109 Prüfungen. Lokale Aktivierung ist kein neuer Release-Tag.

## SQLite-Gerätetabellen – 06.11.2026

Nach Kopientests und ausdrücklicher Freigabe in der normalen lokalen Anwendung aktiviert; vollständige Sicherungen vor und nach Übernahme geprüft. Bestehende Konten, Passwortdaten, Projektinhalte und historische Dateien erhalten. 103 automatische Prüfungen, acht technische Projektkopienvergleiche mit 249 PDF-Seiten sowie lesende Prüfungen nach Aktivierung erfolgreich.

Gerätelisten und Positionen als projektgebundene Tabellen ergänzt. SQLite-Trigger halten die relationale Projektion und den vollständigen Datensatz atomar synchron; individuelle Felder und Reihenfolgen bleiben erhalten. Bestehende Installationen aktivieren die Stufe ausdrücklich nach Kopientests. Neue Installationen nutzen beide Stufen. Details: [SQLite-Projektdaten](docs/TECHNIK.md#lokale-projektspeicherung).

## SQLite-Projektdaten – 06.11.2026

Projektbezogene strukturierte Daten schrittweise auf eine versionierte SQLite-Ablage umgestellt; vollständiger Erhalt der bisherigen Strukturen und JSON-Ausgangskopien. Transaktionales Speichern, Konflikterkennung, aktuelle Projektpakete und geprüfter Rückweg ergänzt. Details: [SQLite-Projektdaten](docs/TECHNIK.md#lokale-projektspeicherung).

## Benutzerverwaltung – 06.11.2026

- Einheitliche Prüfung neuer Passwörter; bestehende Konten und Passwörter bleiben erhalten.
- Selbstregistrierung standardmäßig geschlossen und für Systemadmins steuerbar.
- Fehlende Konten und ungültige Rollen/Statuswerte melden Fehler; letzter aktiver Systemadmin geschützt.
- Verständliche Rollen ohne Berechtigungsänderung bestehender Konten; klare Dialogfelder, Escape und Tastaturfokus.
- 13 neue Prüfungen, insgesamt 75 erfolgreich. Details: [Benutzerverwaltung](docs/BEDIENUNGSANLEITUNG.md#konten-und-berechtigungen).

## Einheitliche Gestaltung – 03.11.2026

- Ruhige Standardfarben in Hell und Dunkel, einheitliche Navigation, Flächen, Formulare und Tabellen.
- Mobile Auswahlkarten und Archivformulare umbrechend; breite Tabellen scrollen im eigenen Bereich.
- Bestehende Standardthemes ohne Dateimigration lesend verfeinert; individuelle Werte bleiben erhalten. Dynamisch lesbare Schaltflächenbeschriftung auch bei eigenen Farben.
- Vier Theme-Prüfungen ergänzt. Beschreibung: [Gestaltung](docs/BEDIENUNGSANLEITUNG.md#oberflaeche-und-darstellung).

## Fehlende Brandschutzfotos – 03.11.2026

- Sichtbare Warnung mit Schottung und Fotofeld in Brandschutz, Dashboard und Export.
- Fehlende Dateiverweise stehen im PDF und im ZIP-Protokoll; sie verhindern einen vollständigen Exportstatus, ohne PDF-Datei-/Seitenzähler zu verändern.
- Optionale leere Felder und inaktive Schottungen erzeugen keine Fehlwarnung; vorhandene Daten werden nicht migriert.
- Sechs Regressionstests ergänzt, insgesamt 58 Prüfungen. Anleitung: [Brandschutzfotos](docs/BEDIENUNGSANLEITUNG.md#fotos-und-brandschottungsfotos).

## Lokaler Beta-Betrieb – 30.10.2026

- Sicherheitsprotokoll für kritische Verwaltungsaktionen mit Versuchs-/Ergebnisdatensätzen, Hash-Verkettung und Systemadmin-Ansicht; keine Formularinhalte oder Zugangsdaten.
- Vollsicherung aller fünf Laufzeitordner einschließlich SQLite, Einstellungen, Medien, Ausgaben und historischem Bestand; Docker-Abbild inklusive. Wiederherstellung ausschließlich in einen neuen Ordner und mit Prüfsummenprüfung.
- Formular-Sicherheitstoken werden nach der Prüfung entfernt, bevor allgemeine Projektformulare gespeichert werden. Bestehende Dateien werden nicht migriert.
- Reproduzierbares Node-22-Abbild mit `npm ci`; GitHub-Prüfung und 52 automatische Tests einschließlich vollständigem PDF-/ZIP-/Archiv-Ablauf.
- Betriebsanleitung: [BETA_BETRIEB.md](docs/UPDATE.md).

Alle relevanten Änderungen an `edoku` werden hier dokumentiert.

Das Format orientiert sich an Keep a Changelog. Die Versionierung folgt semantischen Versionen mit Beta-Suffix, solange die Anwendung noch nicht produktionsreif freigegeben ist.

## Unreleased

### Sicherheit und Projektarchive

- Archivdownloads auf eigene Manifest-/ZIP-Dateien begrenzt; Datei- und Symlinkgrenzen für Vorschauen, Anhänge und Pakete ergänzt.
- Ausgabeablage von sichtbaren Namen auf stabile Benutzer-/Projektkennungen umgestellt; Altbestände bleiben unverändert und eindeutig zuordenbare Dateien lesbar. Gemeinsame Alt-Ausgaben bleiben auf Benutzerwunsch separat historisch erhalten.
- Signierte CSRF-Tokens für Formulare, Auto-Save und Uploads; Login-/Registrierungsbegrenzung und Systemadmin-Grenzen für globale Änderungen.
- Atomare JSON-Speicherung und Fehlerweitergabe; vorherige PDFs/fertige Exporte sowie entfernte Anhänge bleiben in privaten Rückfallebenen erhalten.
- Echte Streaming-ZIPs und Paketformat 2.0 mit Prüfsummen, tatsächlichen Anhängen und sicheren Rückimporten ohne Überschreiben vorhandener Projekte.
- Alte Exportindizes bleiben als passive Begleitmetadaten erhalten; fehlende ursprüngliche Quellen werden ausdrücklich dokumentiert.
- 17 zusätzliche Sicherheits-/Archivprüfungen; insgesamt 38 erfolgreich. Alle acht nicht gelöschten Projekte in einer echten Datenkopie erfolgreich exportiert und rückimportiert, ursprüngliche Dateien und bestehende Datenbankzeilen unverändert.
- Anleitungen zu Zugriffsschutz, Archivformat und Wiederherstellung ergänzt.

### Geändert

- README mit fünf Screenshots aus einer getrennten Demo-Installation ergänzt; Release Notes, Installation, Arbeitsstand und offene Punkte aktualisiert.
- Reproduzierbare Test-/Abnahmeanleitung und Vorgehen für lokale Updates, Sicherung und Wiederherstellung dokumentiert.

- Bestehende Konten werden beim Start nicht mehr durch Startkonten überschrieben; eine vorhandene Datenbank wird nicht erneut aus dem alten Projektregister migriert.
- Projektaufrufe aktualisieren keine vorhandenen Projektzeitstempel; GET-Systemauswahl speichert keine automatisch abgeglichene Auswahl.
- Lokale Sicherungen von Git und Docker-Build-Kontext ausgeschlossen.

- Kapitelnummern, Gerätelisten und importierte PDFs nutzen eine gemeinsame Exportstruktur; Nummernkollisionen und falsche Dateistatus-Zuordnungen behoben.
- PDF-Dateien, Strukturüberschriften und tatsächliche Seiten werden getrennt gezählt; Dashboard und Export verwenden denselben aktuellen Stand.
- Gesamt-PDF mit tatsächlichen Startseiten und gemessenen Inhaltsverzeichnis-Sprungflächen; mehrseitige Anhänge und lange Titel berücksichtigt.
- Eindeutige Dokumentkennungen für generierte PDFs, lückenlose finale Dateinummern und passende ZIP-Kapiteltitel ergänzt.
- Ordneranzahl folgt PDF-Seiten und einstellbarer Kapazität; fehlende, veraltete und unlesbare Dateien werden ausdrücklich ausgewiesen.

- App-Icon auf Dokument mit Prüfhaken reduziert; Favicon, Safari-Maske und PNG-Startbildschirmvarianten vereinheitlicht.

- Ruhige technische Oberfläche mit klarer Navigation, flacheren Bedienelementen und vereinheitlichten Abständen.
- Projektübersicht mit Erfassungsstand, hervorgehobenem nächsten Schritt und einheitlichen Kennzahlenkarten überarbeitet.
- Anmeldung und Registrierung mit gemeinsamer technischer Dokumentengrafik gestaltet.
- Seitenkopf und Navigationsdefinition zentralisiert; CSS bei unveränderter Reihenfolge in Fachbereiche aufgeteilt.
- Tastaturfokus, Sprunglink zum Inhalt und reduzierte Bewegung berücksichtigt.

- Browser-Tab-Icons und kompaktes App-Icon fuer Header, Login und Register ergaenzt.
- Kapitelnummerierung im Export korrigiert.
- Doppelte Original-Kapitelnummern in der Dokumentenmatrix erzeugen jetzt keine doppelten Anzeige-Kapitel mehr.
- Importierte PDF-Anhänge erzwingen ihre Elternkapitel im Inhaltsverzeichnis, damit Unterkapitel wie `12.1.1` nicht ohne `12.1` erscheinen.
- Aktueller Projektstand in `docs/AKTUELLER_STAND.md` ergänzt.

### Geprüft

- Übernahme in die lokale Hauptanwendung auf Port 3000 mit vollständiger Sicherung und unverändertem Datenbankinhalt sowie unveränderten Projekt-, Anhangs-, Einstellungs- und Exportdateien.
- Drei zusätzliche Datenerhalt-Prüfungen: bestehende Konten und Projekte über Seitenaufrufe/Neustarts, vorhandene leere Datenbank und echte Erstinstallation. Zusammen mit den Exportprüfungen: 21 erfolgreich.

- 18 automatisierte Kapitel-/Exportprüfungen sowie HTTP-Abgleich von Dashboard, Export und Gesamt-PDF in einer getrennten Testkopie.

- Docker-Container neu gebaut und gestartet.
- API-Smoke-Test im Container erfolgreich ausgeführt.
- Inhaltsverzeichnisbaum im Container geprüft: keine doppelten Kapitelnummern.

## 0.1.0-beta.1 - 2026-06-07

### Hinzugefügt

- Login und lokale Benutzerverwaltung mit SQLite.
- Rollenmodell mit `viewer`, `user`, `admin` und `systemadmin`.
- Benutzerbezogene Projektverwaltung mit aktuellem Projektkontext.
- Dashboard mit Fortschritts- und Statusdaten.
- Projektstammdaten inklusive Objektstruktur und Stockwerken.
- Leistungsbereiche mit Formularvorgaben.
- Dokumentenmatrix mit logischer Kapitelnummerierung.
- Gerätelisten je Leistungsbereich.
- Systemweite Gerätelisten-Vorlagen.
- Brandschutzabschottungen mit Foto-Zuordnung.
- Kategoriebezogene Anhangsverwaltung mit Kachelansicht.
- Bedienungsanleitungen als vorbereitete Anhangskategorie mit Gerätebezug.
- PDF-Erzeugung für Inhaltsverzeichnis, Anlagenbeschreibung, Formulare, Gerätelisten und Brandschutzseiten.
- Separate PDF-Trennstreifen.
- Separate Ordnerrücken für Avery-Zweckform `61x192-R` und `38x192-R`.
- Finaler Exportordner und ZIP-Ausgabe als Beta-Funktion.
- Theme-Editor mit GitHub-/VS-Code-orientierten Presets.
- Versionsanzeige und GitHub-Update-Prüfung im Systembereich.
- API-Grundgerüst unter `/api/*` mit Demo-Daten.
- Docker-Setup.

### Geändert

- Branding und UI-Texte auf `edoku` bereinigt.
- Hauptnavigation verdichtet.
- Dokumentationsbereich in `Anhänge` umbenannt.
- Dokumentenmatrix in den Exportbereich verschoben.
- Matrix-Tabellen horizontal scrollbar und mit anpassbaren Spaltenbreiten vorbereitet.
- Anhangsbearbeitung in Popup-Fenster verlagert.
- Brandschutz-Fotozuordnung auf eindeutige Foto-1-/Foto-2-Slots begrenzt.
- Systemzugang nach rechts in die Header-Leiste verschoben.
- Session-Cookie-Erkennung für lokalen HTTP-Betrieb und HTTPS hinter Reverse Proxy verbessert.

### Bekannte Grenzen

- Noch keine produktive Server-Härtung.
- Rollen- und Rechteverwaltung ist Beta und muss weiter systematisch getestet werden.
- Noch keine vollständige automatisierte Test-Suite.
- Gesamt-PDF, ZIP-Export, Trennstreifen und Ordnerrücken müssen weiter im Praxiseinsatz geprüft werden.
- Klickbare Inhaltsverzeichnis-Einträge im finalen Gesamt-PDF sind noch offen.
- Normtexte und erzeugte Formulartexte müssen fachlich weiter geprüft werden.


## 21.11.2026 – Produktprüfung / API-MCP 3.0.2

Hersteller-Linkauflösung, gebundene Produktfragmente, ausgewählte Varianten und PDF-Artikel-/Spaltenlayouts korrigiert. Technische Rechercheblocker gesondert speicherbar, Fortschrittsantwort im MCP kompakt. Vorhandene Dateien und Freigaben erhalten; neue Dateien nur nach GUI-Einzelsichtung. Einzelheiten und Grenzen: `docs/PRODUKTPRUEFUNG_PRUEFLUECKEN.md`.
