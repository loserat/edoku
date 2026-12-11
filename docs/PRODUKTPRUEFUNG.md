# Herstellerunterlagen prüfen

## 0.8.32 – Technische Produktdatensätze und grafische Herstellerzeichen

Produktprüfung V34 und Datenblattart V5 lesen eigene Modellköpfe mit anschließender technischer Produkttabelle sowie geometrisch beschriftete Artikel-/Typzeilen unabhängig von der PDF-Textreihenfolge. Ausgeschriebene Typzusätze bleiben nur bei einzeln belegter Polzahl, Nennstrom und Baugröße gebunden. Bei vollständig beschrifteten Typ-/Bestellnummer-/GTIN-Blöcken wird die eng begrenzte Strom-/Fehlerstromnotation mit Dezimalkomma oder -punkt und abschließendem Suffixtrenner berücksichtigt. Alle Typbuchstaben und Ziffern bleiben erforderlich. Gerätewerte werden dabei nicht verändert; fremde Zeilen, fehlende Zusätze und widersprüchliche Kennungen bleiben gesperrt.

Eine Produktadresse mit Seitenzähler und ausdrücklich dargestellte Dokumentverweise gelten bei einem unabhängig belegten eigenen technischen Produktdatensatz nicht als Katalogüberschrift. Echte Katalogtitel und Händlerausdrucke bleiben ausgeschlossen. Die begrenzte lokale Bilderkennung isoliert bei Bedarf eine farbige Wortmarke im Kopfbereich; Erkennungssicherheit, genaue Herstellernamen, Prozess-/Bildgrenzen und reine Herausgeberfunktion bleiben erhalten. Sie liefert keine Artikel- oder Variantenbelege.

Herstelleroriginale werden je Vorschlagsvorgang nur einmal heruntergeladen. Ein ausschließlich serverinterner, an Originalhash, Eingabe, Benutzer, Auftrag und Projektrevision gebundener Nachweis übergibt genau diese geprüften Bytes an den Vorschlag. Er ist weder ein Eingabefeld noch ein Freigabeweg; normale Uploads werden weiter unabhängig geprüft. Dynamisch erzeugte Originale scheitern dadurch nicht an einem unbeabsichtigten zweiten Download.

Bestehende Konten, Originaldateien, Projekte und Freigaben bleiben unverändert. Nur betroffene ältere Quellenbefunde werden einmal wieder prüfbar; Transportfehler, echte Größenüberschreitungen und Variantenkonflikte bleiben offen. Neue PDFs sind weiterhin einzeln manuell zu prüfen; zusätzliche Herkunftsprüfung bei externen Kopien bleibt erforderlich. App 0.8.32; HTTP-API 3.40.0 / MCP 3.41.0, Parameter, Rechte und Antwortgrenzen unverändert. Lokale Aktivierung und Online-Veröffentlichung bleiben getrennte Schritte.


## 0.8.31 – Eigene PDF-Produktköpfe und grafische Herausgeber

Produktprüfung V33 erkennt begrenzte eigene Erstseitenköpfe, getrennt beschriftete Artikelnummern und Bestelltabellen mit ausgerichteten Einheitenzeilen. Produktinformationen mit einer mitgelieferten Anleitung werden von echten Anleitungsdokumenten unterschieden. Eigene Typ-/Bestellnummer-/GTIN-Blöcke und technische Eigenschaften belegen einzelne Produktdatensätze; Katalogkennzeichnungen haben weiterhin Vorrang.

Bei fehlendem lesbaren Herausgeber kann eine begrenzte lokale Bilderkennung den Kopf- und Fußbereich der ersten PDF-Seite prüfen. Sie liefert ausschließlich einen Herausgeberbeleg, niemals Artikelnummern, Varianten oder eine Herstellerverlinkung. Zwei parallele Prozesse, feste Bild-/Zeit-/Speichergrenzen und temporäre Dateien begrenzen diesen Zusatzweg. Ohne eindeutiges Ergebnis bleibt die Quelle offen. Docker enthält dafür Poppler, Standardschriften und Tesseract mit einem Sprachmodell. Tatsächlich angefragte und finale HTTPS-Downloadadressen innerhalb derselben registrierten Herstellerwurzeln können alternativ den Herausgeber belegen; Händlerhosts und fremde Weiterleitungsziele nicht. Eine Verlinkung auf der Produktseite wird dadurch nicht behauptet.

Dynamische DEHN-Einzelköpfe binden den vollständig veröffentlichten Typ an dieselbe Artikelnummer und den tatsächlichen Originalpfad. Fehlende FM-Zusätze, fremde Nummern und widersprüchliche Varianten werden nicht ergänzt. Bestehende Geräte, Originale, Konten und Freigaben unverändert, keine Datenmigration. Neue PDFs bleiben einzeln manuell freizugeben; externe Herstellerkopien benötigen weiterhin die zusätzliche Herkunftsprüfung. App0.8.31, DatenblattartV4; API3.40.0/MCP3.41.0 und Werkzeugumfang unverändert. Veröffentlichung und Online-Aktivierung bleiben eigene Schritte.


## Zusätzliche PDF-Quellen V30

Größere Aufträge unterstützen bis zu 1.000 Dateivorschläge statt bisher 100 über sämtliche Entscheidungsstände. Speicher-, Antwortgrößen- und Einzelprüfungsgrenzen bleiben erhalten; Wiederholungen erzeugen weiterhin keine Dubletten.

Standard bleibt `sourceKind=manufacturer` (auch ohne Angabe): Hersteller-Produktseite und deren Original-Link. Wenn eine echte Herstellerfassung nur über einen Händler oder anderen öffentlichen Dokumentserver erreichbar ist, ausdrücklich `sourceKind=manufacturer_copy` verwenden. `manufacturerPageUrl` bleibt eine registrierte Herstellerreferenz; `sourceUrl` ist der tatsächliche externe PDF-Download. Dieser Weg behauptet **keine Herstellerverlinkung** und registriert keinen fremden Host als Hersteller.

Edoku lädt die tatsächlichen Bytes über denselben begrenzten HTTPS-Downloader mit Prüfung öffentlicher Adressen und aller Weiterleitungen. Es verlangt einen lesbaren Herausgeberbeleg im PDF und eigene Artikel-/Variantenbelege. Typ, Bestellnummer und Produkt-GTIN eines eigenen Einzelproduktkopfes dürfen keine Nachbarwerte ersetzen. Gespeicherte Kennungen müssen zusätzlich passen. Eine bloße Produktnennung oder ein Händlerfeld „Hersteller: …“ ist kein Herausgeberbeleg. „Catalog Description“ bezeichnet ein Produktfeld, keine Katalogseite; echte Katalogkennzeichnungen bleiben gesperrt.

Unterstützt werden ausschließlich Datenblätter, ohne Kombination mit `browserSource`, `libraryDocumentId` oder `compatibilitySource`. Der Client kann keine erfolgreiche Prüfung, PDF-Textbelege oder einen Quellenstatus vorgeben. Die Prüfung gibt `sourceAssurance=external_manufacturer_copy`, `sourceLinkConfirmed=false`, die tatsächliche `sourceOrigin` und `manualSourceReviewRequired=true` zurück. Die Herkunft ist technisch nicht unabhängig als Herstellerveröffentlichung bestätigt.

Die fertige PDF bleibt unter „Dateien prüfen“ offen. Zusätzlich zur Dateisichtung muss der Benutzer die externe Quelle und Herstellerfassung je Datei bestätigen. API/MCP können das nicht übernehmen. Bei Freigabe werden die gespeicherten Originalbytes erneut geprüft; geänderte URLs, Zielbezüge oder Prüfsummen erfordern eine neue reguläre Prüfung. Revisionen älterer Kopien sind fachlich zu vergleichen. Fehlende Logos im PDF-Text, unveröffentlichte Unterlagen, dynamische Blob-Downloads und tatsächliche Variantenkonflikte können weiterhin eine andere Quelle oder Benutzerhilfe erfordern.


## Artikelköpfe und Bibliotheksdatenblätter V29

Die Produktprüfung V29 erkennt eigene Bibliothekskarten mit „Technical Data“ und ältere seitengebundene Dokument-/Modellköpfe. Eine veröffentlichte Modellliste muss vollständig mit dem Original übereinstimmen; eigene Artikelzeilen bleiben zusätzlich erforderlich. Der vollständige Leser erhält breite Diagrammzeilen innerhalb der unveränderten Gesamtgrenzen von 64 Seiten, 90.000 Textzeichen und 1.200 Tabellenzellen; gekürzte Auswertungen bleiben gesperrt.

OBO-Typ-/Artikel-/GTIN-Köpfe bleiben auch mit Layout-Hüllen und leeren Kopierknöpfen gebunden. Eine reine Maßtrenner-Schreibweise benötigt zusätzlich identische gespeicherte Bestellnummer und Produkt-GTIN sowie den eigenen veröffentlichten PDF-Pfad. DEHN-Bestandsbezeichnungen mit angehängter Bestellnummer werden nur bei exakt getrennt belegtem Typ und identischer Nummer in Herstellerseite und Original erkannt. Fehlende Zusätze werden nicht ergänzt; insbesondere bleibt eine unbestätigte FM-Ausführung offen.

Keine Gerätewerte, Originale, Konten oder Freigaben werden migriert oder überschrieben. Jede neue Datei bleibt ein Vorschlag zur manuellen GUI-Einzelprüfung. Herstellerlinks V11, HTTP-API 3.39.0, MCP 3.40.0, Aufgabenvertrag 2.14 und Datenbankschema unverändert. Veröffentlichung und Online-Aktivierung bleiben eigene Schritte.



## Eigene Produktköpfe und externe Originalhosts (V28)

Ein eindeutig begrenzter eigener Typ-/Bestellnummer-/Produkt-GTIN-Block kann die Artikelidentität genauer belegen als ein allgemeines Typwort im Produkttitel. Der veröffentlichte Produktpfad, der exakte Originalanker und der eigene PDF-Pfad müssen zu diesem Block gehören. Mehrdeutige oder widersprüchliche Felder, fremde Originale und benachbarte Artikel bleiben gesperrt. Siebenstellige Gira-Originalkennungen benötigen dieselbe aktive Zeile, Produkt-GTIN und exakten publizierten Endpunkte wie bisherige sechsstellige Kennungen; eine allgemeine Zahlengleichsetzung findet nicht statt.

`config/manufacturerSources.json` unterstützt neben `domains` und `names` optional `documentHosts`: eine Liste zuvor unabhängig geprüfter **exakter Hostnamen** für Originaldateien auf externen Diensten. Die Administration muss deren veröffentlichte Verbindung zur offiziellen Herstellerseite vorab belegen. Ein vom Client behaupteter Link allein registriert keinen Host. Wildcards, URLs und gemeinsame Plattformwurzeln sind unzulässig; Unterdomains werden nicht mitfreigegeben. Dokumenthosts sind keine zulässigen Hersteller-Produktseiten. Ein eigenes Administratorprofil ersetzt die eingebauten Bindungen vollständig, auch wenn es keine Dokumenthosts nennt.

Der Browserweg verlangt weiterhin den tatsächlichen DOM-Link, Originalhash, Aufnahmealter, öffentliche HTTPS-Ziele, geprüfte Weiterleitungen und unabhängige PDF-Artikel-/Variantenpassung. Die Herkunft bleibt eine Clientbeobachtung mit zusätzlicher manueller Quellenbestätigung je Datei. Keine Dateifreigabe und kein Katalogersatz durch die Hostregistrierung. Der Prüfcache umfasst die Dokumenthostbindung, damit ein Widerruf nicht durch einen alten Treffer umgangen wird.

## Artikelzeilen und Datenblattlabels ab 0.8.25

Gespeicherte Bestellnummern und ausdrücklich bekannte Produkt-GTINs werden an die eigene sichtbare Herstellerzeile gebunden. Originaltyp und Varianten bleiben erhalten; Farbe/UV-Merkmale, SKU-Trenner, Nachbarzeilen, widersprüchliche Kennungen und unvollständige Tabellen bleiben geschützt. Giras sechsstellige Artikelnotation wird nur mit eigener aktiver Zeile, gültiger GTIN und exakt gleichem veröffentlichten Produkt-/PDF-Endpunkt erkannt. Phoenix/Phoenix Contact verwenden dieselbe bekannte Publisherwurzel; explizite Administratorprofile und Sperren bleiben führend.

Eigene Datenblattlabels gehen bei mehrfachen Downloadankern nicht mehr durch allgemeine PDF-Schaltflächen verloren. Reine Webadressen im PDF-Kopf werden nicht als Katalogtitel ausgelegt. Echte Katalogkennzeichnungen schlagen weiterhin jede Datenblattbeschriftung. Originale, Gerätewerte, Freigaben und manuelle Einzelprüfung bleiben erhalten. Produktregel V27, Datenblattart V2, Herstellerlinks V9; API 3.39.0, MCP 3.40.0 und Aufgabenvertrag 2.14 unverändert.


## 0.8.22 – Ausschließlich echte Herstellerdatenblätter

Kataloge und Katalogseiten sind als Datenblattersatz nicht zulässig. Eine passende Artikel-/Bestellnummerzeile reicht nicht aus. Produktregel V26 prüft zusätzlich die Dokumentart anhand des eigenen veröffentlichten Downloadlabels, einer ausdrücklich belegten Bibliotheks-Datenblattkarte und der Original-PDF-Köpfe/-Metadaten. Erkannte Kataloge werden auch bei umbenannter Beschriftung abgewiesen; unklare Dokumentart bleibt offen. Ein Hinweis „Catalog No.“/„Katalognummer“ ist weiterhin eine Artikelkennung und macht ein echtes Datenblatt nicht zum Katalog.

Die Linksuche nimmt Kataloge und Anleitungen aus Datenblattkandidaten heraus; neutrale Original-Links benötigen anschließend die Dokumentartprüfung. Der alte optionale Eingabeparameter `catalogueId` bleibt für verständliche Ablehnung älterer Clients lesbar, aktiviert aber keinen Katalogprüfweg mehr. `mode=check` meldet einen unbestätigten Befund; Vorschlag, neue Freigabe und neue Zuordnung werden gesperrt. Echte längere Bibliotheks-Datenblätter bleiben innerhalb der bisherigen Quellen-, Artikel-, Varianten- und Größenregeln möglich. Kataloge werden nicht in Datenblätter umetikettiert.

Bestehende Dateien, Gerätewerte, Originale, Freigabeentscheidungen und Historie bleiben gespeichert. Erkannte historische Kataloge zählen nicht als Datenblattabdeckung/Wiederverwendung und werden nicht als Datenblatt in den Exportplan aufgenommen. Die Prüfansicht kennzeichnet sie und sperrt die Sichtungscheckbox; Zurückziehen bleibt möglich. Keine automatische Löschung oder Freigabe. App 0.8.22, API 3.38.0, MCP 3.39.0, Herstellerlinks V8; Materialregel V3, Geräte-PDF-Profil 6 und Aufgabenvertrag 2.13 unverändert.


## Herstellerübergreifende Quellenbindung 0.8.19

Produktregel V25 ergänzt sichtbare Artikelnummern unmittelbar vor dem eigenen Produktkopf. Nummer, Produktadresse und tatsächlich veröffentlichter PDF-Pfad müssen exakt zusammenpassen. Versteckte Felder, Metadaten und Zubehörköpfe zählen nicht. Eigene unmittelbar beschriftete Modell-/SKU-/GTIN-Köpfe können einen grafischen Herstellerbeleg weiterhin nur zusammen mit derselben Artikel-/GTIN-Angabe im Original bestätigen. Andere Varianten und Nachbarwerte bleiben gesperrt.

Die belegte Rittal-Punktformatierung gilt für DK-, SK- und VX-Kennungen mit unverändertem Familienpräfix und allen sieben Ziffern. Große Tabellen mit ausschließlich anderen vollständigen Kennungen blockieren eine anderweitig exakt gebundene Produktseite nicht. Enthält eine große Tabelle eine eigene vollständige Kennungszelle, bleibt die bestehende Auswertungsgrenze wirksam.

Bestehende Daten, Quellen und Freigaben bleiben erhalten. Nur passend betroffene ältere Befunde werden einmal wieder prüfbar; Netz-, Varianten- und Identitätskonflikte werden nicht geöffnet. Jede neue Datei bleibt bis zur manuellen Einzelprüfung offen. API 3.36.0 / MCP 3.37.0 unverändert gegenüber 0.8.18.


## Bibliotheks-Datenblätter und vollständige längere PDFs V24

`manufacturer_pdf_article_variant_v24` ergänzt einen eigenen Datenblatt-Bibliotheksweg. `libraryDocumentId` bezieht sich auf die veröffentlichte Dokumentkarte. Eigener Datenblatttitel mit vollständigem Modell, explizite Dokumentart, ID, Teil und echter Original-Link müssen dieselbe einzelne Veröffentlichung bezeichnen. Die Suche selbst und benachbarte Karten sind keine Artikelbelege. Datenblätter werden nicht zu Katalogen umetikettiert.

Das vollständige PDF muss den gleichen Dokument-/Modellkopf tragen; spätere widersprechende Köpfe werden nicht übergangen. Anschließend gelten die bisherigen Hersteller-/Artikel-/Variantenregeln ohne Ausnahme. Bekannte eigene Bestellnummern oder Produkt-GTIN dürfen nicht durch Dokumentnummern oder Nachbarwerte ersetzt werden. Die Bibliotheksquelle allein ist keine PDF-Freigabe.

Für diesen Weg und längere Datenblätter bereits exakt gebundener Produktseiten gilt ein vollständiger Leser bis64 Seiten. Rohtext bleibt auf90.000 Zeichen insgesamt /12000jeSeite begrenzt. Geometrie:1.200 Zellen /90.000 Zellzeichen. Zeit-/Speicher-/Ausgabegrenzen bleiben erhalten; jede Text-/Tabellenkürzung sperrt. Nur eine tatsächlich vollständige Auswertung erhält `extraction.complete=true` und `truncated=false`. Die bestehenden Kataloggrenzen werden nicht erhöht. Beobachtete Browserquellen und jede neue Datei erfordern weiterhin die manuelle Quellen-/Dateieinzelprüfung. Alte Originale und Freigaben bleiben erhalten.

## Historischer Katalogweg V23 – seit V26 nicht mehr zulässig

`manufacturer_pdf_article_variant_v23` ergänzt einen ausdrücklich begrenzten Katalogweg mit `catalogueId`. Die veröffentlichte eigene Dokumentkarte muss genau diese Dokument-ID, gegebenenfalls den Dokumentteil und den tatsächlichen Original-PDF-Anker enthalten. Eine Suchadresse, Familienüberschrift oder bloße Verlinkung bestätigt noch keinen Artikel.

Ein vollständiger begrenzter Textindex sucht Fundseiten. Nur dort werden die vorhandenen beschrifteten Typ-/Bestellnummer-Spalten geometrisch gelesen. Ganze eigene Typkennung und eigene Bestellnummer müssen in derselben Zeile stehen. Wiederholte linke Zellen dürfen leer bleiben; Werte werden niemals von benachbarten Zeilen ergänzt. Angehängte Spannungs-, Verpackungs- oder Typzusätze bleiben eigenständige Varianten. Vorhandene Bestellnummern und Produkt-GTIN sind zusätzliche Konfliktprüfungen. Unbelegte Varianten bleiben offen.

Maximal 128 Seiten / zwei Millionen Indexzeichen; höchstens zwölf Fundseiten / 90.000 Zeichen bei 12.000 Zeichen je Seite. Tabellenbudget bleibt 1.200 Zellen / 12.000 Zellzeichen. Unvollständige Indexierung, Tabellenkürzung, Mehrdeutigkeit oder Zeit-/Größenlimit sperren. Der Bericht weist `inspectionScope=catalogue_article_rows` und die tatsächlichen Fundseiten aus; die unveränderte vollständige Originaldatei bleibt erhalten. Das ist keine fachliche Sichtung aller Katalogseiten. Keine willkürliche Seitenauswahl durch den Client und keine Umdeutung von `truncated`.

Ein Originalvorschlag darf mehrere belegte Geräte enthalten. Neue Bezüge einer bereits manuell freigegebenen Katalogdatei benötigen eine erneute aktuelle Original-/Zeilenprüfung. Bestehende Freigaben werden nicht verändert. Browserbeobachtungen behalten ihre schwächere Herkunftsklasse und zusätzliche manuelle Quellenbestätigung je Datei.

## Gespeicherte Artikelkennungen

Optionale EAN/GTIN und Hersteller-Bestellnummer unterstützen die Suche; sie ersetzen keine eigene Herstellerproduktseite, Original-PDF-Verknüpfung oder Typ-/Variantenprüfung. Prüfziffer und führende Nullen werden bei neuen Eingaben kontrolliert, ohne daraus eine Produktregistrierung abzuleiten. Produkt, Verpackung und ungeklärten Bezug unterscheiden. Eine gespeicherte Produkt-GTIN darf eindeutig eigenen GTIN-Angaben im Herstellerbeleg nicht widersprechen (`stored_product_gtin_conflict`); Browserbelege behalten dieselbe Grenze. Kennungen gehen in die Bindung des Prüfcaches ein, sofern eine Produkt-GTIN ausdrücklich erfasst ist. Bestehende Freigaben werden nicht umgeschrieben.

Ausschreiben.de ist nur ergänzende Fundstelle. Ein Ausschreibungstext oder Plattform-PDF ist kein automatisch bestätigtes Herstellerdatenblatt. Den offiziellen Herstellerbeleg anschließend regulär prüfen. Keine pauschale Aufnahme der Plattform als vertrauenswürdiger Herstellerursprung.

## Produktseitenbindung V22

Produktregel `manufacturer_pdf_article_variant_v22` erkennt eindeutig beschriftete eigene Produktwerte auch in beobachteten Tabellenfragmenten. Eine zweisprachige Feldbeschriftung wie „Typ description“ ist ein Label; die tatsächliche Kennung muss in der zugehörigen eigenen Wertzelle stehen. Sichtbare Artikelauswahl, ganzer Typwert und tatsächlich veröffentlichter eigener PDF-Link müssen zusammenpassen. Eine Strukturergänzung beim Lesen darf keine neuen Belege, Artikelwerte oder Links erfinden. Eine eindeutig ausgewählte eigene Artikelnummer darf als belegte Dokumentkennung geführt werden; der ursprüngliche Gerätetyp wird dadurch nicht umgeschrieben. Ein zusätzliches EAN-/GTIN-Feld zählt nur, wenn es sichtbar und eindeutig derselben Artikelauswahl zugeordnet ist. Der bestehende abschließende Hersteller-/GTIN-Abgleich bleibt maßgeblich. Steht der GTIN erst auf einer späteren PDF-Seite, darf ausschließlich ein eindeutig eigener, gleichlautend beschrifteter SKU-Block mit passendem GTIN ergänzen. Fremde Identitäten, Hersteller, widersprüchliche GTINs und unbestätigte Varianten bleiben gesperrt; ursprüngliche Variantenbelege bleiben zusätzlich verbindlich. Mehrdeutige Tabellen und Nachbarzellen bleiben unbestätigt.

Der begrenzte Hersteller-Produkt-/PDF-Weg unterstützt interne alphanumerische Bindestrichsegmente einer vollständigen Kennung. Veröffentlichter Originalanker, exakte Modellgleichheit, HTTPS, Host, Ursprung und Landes-/Sprachpfad bleiben bindend. Kodierte Trenner, Teilkennungen, andere Artikel, fremde Herkunft und bloße Familienpfade bestätigen keinen Treffer. Keine Downloadadresse wird zusammengesetzt oder geraten.

Die neue Richtlinienkennung trennt alte Prüfcaches von einer aktuellen Prüfung. Originalbytes und bestehende Freigaben bleiben erhalten; die endgültige PDF-, Hersteller-, Artikel- und Variantenprüfung ist weiterhin erforderlich. Beobachtete Browserquellen bleiben ausdrücklich als solche gekennzeichnet und benötigen zusätzliche manuelle Quellenbestätigung je Datei.

## Vollständige Modellkennungen V21

Produktregel `manufacturer_pdf_article_variant_v21` unterscheidet eine vollständige Kennung von einer längeren Kennung mit unmittelbar verbundenen Modell-/Variantenbestandteilen. Beispielsweise bestätigen weder `MOD-100-L` noch `X-MOD-100` das Ziel `MOD-100`; dasselbe gilt für verbundene Bestandteile mit Schrägstrich, Unterstrich, Punkt oder typografischem Strich. Zulässige Trennzeichen und Zwischenräume innerhalb derselben Kennung bleiben unterstützt. Der allgemeine Hersteller-/Textabgleich wird dadurch nicht pauschal eingeschränkt.

Ein ausdrücklich beschrifteter PDF-Seitenkopf wie `Produktdatenblatt | MOD-100` kann die eigene vollständige Kennung belegen. Er muss in den ersten drei Textzeilen stehen und auf allen erkannten Artikelköpfen dieselbe exakte Kennung nennen. Herstellerbeleg, konkrete Produktseite, Original-Link und vollständige PDF-Extraktion bleiben erforderlich. Zusätzliche Varianten werden aus diesem Kopf nicht abgeleitet.

Die Prüfung verwendet eine neue Richtlinienkennung, damit frühere positive Prüfberichte nicht als aktueller Cachetreffer weiterlaufen. Bestehende Originale, bereits erteilte Freigaben, Gerätewerte und Quellenhistorie bleiben erhalten. Neue Vorschläge und spätere reguläre Einzelprüfungen müssen die vollständige aktuelle Artikel-/Variantenprüfung bestehen.

Ein tatsächlicher Browserbeleg kann mit der öffentlich erreichbaren Hersteller-Originaladresse übergeben werden. Fehlen Uploadbytes, lädt der Server die PDF erst nach Prüfung der gemeinsamen registrierten Herstellerwurzel sicher nach. SHA-256, unveränderte Originalbytes, tatsächlicher DOM-Link, Aufnahmealter und Artikel-/Variantenprüfung bleiben verbindlich. Ein solcher Beleg bleibt eine Clientbeobachtung und benötigt weiterhin eine zusätzliche ausdrückliche manuelle Quellenbestätigung je Datei. Kompakte Prüfergebnisse müssen diese schwächere Herkunft einschließlich Browserbelegkennung anzeigen. Der Remote-MCP bekommt dadurch keinen Zugriff auf lokale Serverdateien und keinen allgemeinen Dateiupload.

## Herstellerlinks V6 und Schreibweisen

Bekannte Herstellerschreibweisen mit Umlaut oder dessen Transliteration werden kontrolliert demselben registrierten Publisher zugeordnet. Administratorprofile und explizite Sperren bleiben führend; die Artikelbezeichnung und Gerätehersteller werden nicht verändert. Fremde Domains, abweichende Artikel und unbestätigte Varianten bleiben gesperrt.

Ein tatsächlich auf einer offiziellen Seite veröffentlichter ABB-Library-Link über `search.abb.com/library/Download.aspx` darf auch ohne `.pdf`-Dateiendung als Kandidat ermittelt werden. Host, Pfad, Dokumentkennung und Parameter müssen eindeutig zum unterstützten Downloadweg passen. Unbekannte oder doppelte Parameter sowie Weiterleitungs-/Dateipfadparameter werden nicht geraten oder übernommen. Erst die gewöhnliche Quellen-, PDF-, Artikel- und Variantenprüfung entscheidet über einen Dateivorschlag; anschließend bleibt die manuelle Einzelprüfung erforderlich. Ein veralteter oder nicht erreichbarer Download zählt nicht als gefundene passende Unterlage.

Eine eindeutig erkannte dynamische Ladeansicht ohne statisch gebundene Unterlage ist eine technische Leselücke (`SOURCE_DYNAMIC_CONTENT`). Sie beweist nicht das Fehlen einer Hersteller-PDF. Tatsächliche Browserbeobachtung oder eine andere offizielle Quelle dürfen gezielt weiterhelfen; keine Skripte serverseitig ausführen und keine Zugriffsprüfung umgehen.

## Quellenbindung und PDF-Annahme V20

Produktregel `manufacturer_pdf_article_variant_v20` und Herstellerlinks `manufacturer_link_discovery_v5` verwenden unveränderte API-/MCP-Felder und Rechte. Der eigene erste Produktkopf kann ohne H1 als H2/H3 vorliegen; spätere Nachbartitel ersetzen keinen Produktkopf. Ein bestätigter GTIN-Alias in ausgewählten Katalogseiten benötigt denselben Produkt-/Familienbezug im veröffentlichten PDF-Endpunkt und genau einen eigenen GTIN-Kopf. Downloadadressen stammen weiterhin ausschließlich aus veröffentlichten Links; ein tatsächliches `download="…pdf"` darf einen Originalendpunkt ohne PDF-Dateiendung kennzeichnen.

Eine Familienseite bestätigt keine Gerätevariante. Sie darf nur zu ihrem eigenen veröffentlichten Familiendatenblatt führen: eindeutiger Familienkopf, passende Originaladresse, anschließend vollständige PDF-Auswertung mit genau einer eigenen beschrifteten Typenzeile und passender Variante. Fehlende, benachbarte, doppelte oder abgeschnittene Zeilen bleiben offen. Zubehör, dessen vollständige Identität nicht belegt ist, wird nicht allein durch den Familiennamen bestätigt.

Beobachtete Browserquellen dürfen Herstellerseite und CDN unter derselben ausdrücklich registrierten Herstellerwurzel verbinden. Beide HTTPS-Ziele bleiben auf öffentliche Adressen beschränkt. Originalhash, Aufnahmealter, tatsächlicher DOM-Link und Artikel-/Variantenprüfung bleiben Pflicht. Die Herkunft bleibt eine Clientbeobachtung und muss zusätzlich pro Datei manuell bestätigt werden; keine unabhängige Herstellerbestätigung behaupten.

Produktprüfung und Vorschlagsweg verwenden denselben PDF-Annahmeleser wie der Export. Ein Original kann damit nicht mehr als vorschlagsfähig erscheinen, wenn es beim anschließenden Einlesen scheitert. `PDF_INTAKE_UNSUPPORTED` bezeichnet die technische Grenze bei Verschlüsselung, ungültigen Bytes oder Seitenlimit. Keine Entschlüsselung, kein Ignorieren der Verschlüsselung und kein Umschreiben des Originals. Eine veröffentlichte regulär lesbare alternative Herstellerunterlage darf normal geprüft werden. Eine HTTP-200-Ausfallseite bleibt ein Quellenfehler, kein fachlicher Datenblatt-Nichtfund.

Nur ältere konkret betroffene Bindungsbefunde werden nach dieser Korrektur einmal wieder bearbeitbar. Aktuelle unveränderte Fehlversuche, HTTP-Sperren, fremde Hersteller, Artikelkonflikte und Variantenlücken bleiben gesperrt. Neue Dateien ausschließlich zur manuellen Einzelprüfung vorschlagen.

## Quellen- und Prüffehler (V19)

Große HTML-Tabellen ohne die gesuchte Kennung dürfen eine anderweitig eindeutig gebundene Produktseite nicht sperren. Sobald die Kennung in einer überlangen Tabelle vorkommt, bleibt die Größen-/Eindeutigkeitsgrenze verbindlich. Beschriftete Katalogtabellen mit Bezeichnung, Beschreibung und Bestellnummer können genau eine eigene Modellzeile an deren veröffentlichtes PDF binden; Umbrüche innerhalb einer Zelle sind erlaubt. Eine Nachbarzeile oder ein anders gebundenes Original wird nicht durch einen allgemeinen Seitenhinweis akzeptiert.

Aufgeteilte achtstellige Artikelnummern in expliziten Artikel-/Typ-/Inhalt-/Verpackungstabellen bestätigen ausschließlich die eigene Zeile. Verpackungszahl und Gewicht sind keine Produktmaße. Die englische Gira-Tabelle wird mit eigener vollständiger Bestellnummer, Farbe und EAN ausgewertet; dreistellige Suffixe gelten nicht als zweistellige Variante.

Eine veröffentlichte Beschriftung „Instrucțiuni de instalare“ kann eine Anleitung bezeichnen. Die Artikelbindung und der tatsächliche PDF-Inhalt bleiben separat erforderlich. Beim bestehenden Zubehör-Herkunftsbeleg darf eine Herstellerdomain den vollständigen Herstellernamen mit Bindestrich trennen. Dazu müssen weiterhin Herstellerquelle, eigener Zubehörabschnitt, Original-Link und exakte Produktüberschrift im PDF passen. Dies ist ein Herkunftsbeleg, kein erfundener Hersteller-Texttreffer; widersprüchliche Hersteller sperren die Datei.

Projektkonflikte bleiben HTTP 409, statt als PDF-Fehler gespeichert zu werden. Zeit-, Ausgabe- und Prozessgrenzen der begrenzten Extraktion werden getrennt von unlesbarem Text gemeldet. Ein alter unspezifischer `source_or_text_check_failed`-Befund belegt keinen PDF-Lesefehler; unerwartete neue Prüffehler heißen `product_verification_failed`, ohne interne Details auszugeben.

Nur passende durch V19 betroffene V18-Fälle werden einmal wieder angeboten. Aktuelle Sperren, HTTP-/Adressprobleme und echte Artikel-/Variantenkonflikte bleiben erhalten. Keine Zugriffsprüfung wird umgangen; jede neue Datei braucht manuelle Einzelprüfung.


## Allgemeine Produktbelege (V18)

Der gemeinsame Prüfer arbeitet vor den bestehenden Speziallesern mit beschrifteten Produktzeilen, senkrechten Produktspalten und Schlüssel/Wert-Blöcken. Deutsche und englische Feldnamen binden SKU/Bestellnummer, Modell, GTIN und Varianten an den eigenen Artikel. Kleine Positionshinweise aus dem PDF helfen bei nebeneinanderliegenden Zellen; sie bleiben intern und sind begrenzt. Nachbarzeilen, Kennungsziffern und Verpackungswerte bestätigen keine Variante. Millimeter/Zentimeter/Meter werden nur bei ausdrücklich beschrifteten passenden Größen umgerechnet. Widersprüchliche eigene Werte, mehrere passende Zeilen und unvollständig erfasste Produkttabellen bleiben offen.

Für einen neuen Hersteller kann die Administration nach Herkunftsprüfung `config/manufacturerSources.json` ergänzen. Alte Domainlisten bleiben gültig; alternativ enthält ein Profil `domains` und optional `names` für belegte juristische Herstellernamen:

```json
{
  "Beispielhersteller": {
    "domains": ["manufacturer.example"],
    "names": ["Beispielhersteller Werk GmbH"]
  }
}
```

Diese fiktive Domain ist kein vertrauenswürdiger echter Hersteller. Profile erlauben nur konkrete öffentliche HTTPS-Hosts und deren Subdomains; keine URLs, Wildcards oder Zugangsdaten. Die bestehenden Download-, Weiterleitungs-, Adress-, Größen- und Zeitprüfungen bleiben wirksam. Die Registrierung ersetzt weder Artikel-/Variantenbeleg noch Dateifreigabe. Geänderte Profile trennen den Prüfcache, damit ein widerrufener Herstellername nicht weiter aus einem alten Treffer bestätigt wird.

Eine ausdrücklich beschriftete eigene Kompatibilitätsangabe oder eine Zubehörzuordnung im separat vollständig geprüften Original des genannten Gegenartikels kann „passend für MODEL“ belegen. Bloße Erwähnung, ähnliche Bezeichnung oder gleiche Maße genügen nicht. Ausdrücklicher Widerspruch bleibt gesperrt. Der vorhandene enge OBO-Systemöffnungsabgleich bleibt als separater getesteter Weg erhalten.

Grenzen: keine OCR, keine automatische Vertrauensentscheidung über neue Websites, keine Ausführung von Herstellerskripten. Nicht erkannte Layouts, fehlende Angaben und unsichere Varianten bleiben konkrete Restlücken. Eine neue Regel öffnet nicht pauschal alle früheren Fehler. Neue Dateien bleiben pending bis zur manuellen GUI-Einzelprüfung.

## Quellen und Kompatibilitätsbelege (V17)

ISOLEDs aktueller Shop `isoled.shop` ist als Herstellerquelle registriert: [Herstellerkontakt](https://www.isoled.shop/de/contact/) und [amtlicher EPREL-Herstellernachweis](https://eprel.ec.europa.eu/fiches/lightsources/Fiche_2582042_EN.pdf). Das bestätigt weder eine Bestellnummer noch den Einbau. Korrigierte ISOLED-Quellenfälle mit bislang unbestätigter Artikelnummer führen ausdrücklich zu `FIND_ARTICLE_CANDIDATES` statt zur Wiederholung einer PDF-Prüfung des bloßen Beschreibungstexts. Fremde Hosts und nicht passende Artikel bleiben gesperrt.

Für OBO GK-OTGRW mit dem vorhandenen Variantenbezug „passend für GK-…“ kann genau ein zusätzliches Originaldatenblatt des konkret genannten Kanals geprüft werden. Der Zusatzweg benötigt dessen eigene Herstellerseite und den dort veröffentlichten PDF-Link. Quellenherkunft und Artikelbindung werden vollständig separat geprüft. Der begrenzte Rapid-80-Abgleich verlangt die ausdrückliche Verschlussfunktion des Oberteils sowie übereinstimmende beschriftete 76,5-mm-Breite/Systemöffnung in den eigenen Herstellerartikeln. „80er-System“ ist eine Serienbezeichnung, keine Gleichsetzung von 80 mm mit 76,5 mm. Andere Systeme, Fremdartikel, widersprüchliche Maße, bloße Nennungen und abgeschnittene Dokumente bleiben gesperrt.

Der Zusatzbeleg wird mit Quelle und SHA-256 im Prüfbefund erhalten. Bei manueller Übernahme muss derselbe Zusatzoriginalstand noch vorliegen; geänderte Bytes sperren die Übernahme statt still ein neues Original zu benutzen. Das eigentliche Datenblatt bleibt ein einzeln manuell freizugebender Vorschlag; der Zusatzbeleg ist kein automatisch übernommener Anhang. Bei späterer Nichterreichbarkeit bleibt die Übernahme offen. Keine Freigabe über API/MCP.

NIEDAX RES 60.300: 300 mm im vorhandenen freien Breitenfeld und 302 mm beschriftete Innenbreite sind unterschiedliche Angaben. Die technische Strukturbezeichnung ersetzt keinen Maßbeleg. Der Konflikt wird als `DOCUMENT_DIMENSION_CONFLICT` statt als unklarer Technikfehler geführt und kann gezielt abgeglichen werden. Gespeicherte Maße werden nicht automatisch verändert, Nenn- und Innenmaße nicht gleichgesetzt. Herstellerdatenblatt und tatsächliche Einbaumaße bleiben unterschiedliche Angaben.


## Telegärtner: gestapelte Bestellnummern in Produkttabellen (V16)

Eine eindeutig gebundene Telegärtner-Produktseite darf auf ein Originaldatenblatt mit mehreren Artikelzeilen verweisen. Die Produktprüfung erkennt dessen zweisprachige Bestellnummern-/Beschreibungs-/Barcode-/Farb-/Verpackungseinheit-Tabelle auch dann, wenn aktuelle und alte Bestellnummer innerhalb einer Zelle untereinander stehen.

Nur eine eindeutige eigene Produktzeile zählt. Beschreibung, Barcode und Varianten stammen ausschließlich aus dieser Zeile; Zeichnungen, Nachbarfarben, Verpackungstabellen, bloße Erwähnungen, Teilnummern und widersprüchliche Nummernpaarungen bestätigen den Artikel nicht. Hersteller-, Quellen- und Variantenprüfung bleiben erforderlich. Mehrdeutige oder abweichende Tabellenformen bleiben offen.

Passende V15-Artikelprüfsperren mit exaktem Telegärtner-Produktweg und veröffentlichtem Original können einmal erneut geprüft werden. Aktuelle Fehlversuche, Quellenfehler und echte Variantenkonflikte werden nicht pauschal wieder geöffnet. API-/MCP-Felder und Berechtigungen bleiben unverändert. Browserbelege behalten die zusätzliche Quellenbestätigung; jede neue Datei bleibt bis zur manuellen Einzelprüfung ein Vorschlag.

## Beobachtete Browserquelle und manuelle Herkunftsprüfung (V15)

R&M-Originale dürfen den vollständigen juristischen Herstellernamen „Reichle & De-Massari“ statt des grafischen Markenlogos als Hersteller-Textbeleg enthalten. Fremde Hersteller und Artikel bleiben gesperrt; diese gezielte Aliasregel verändert keine Variante.

Ein im Browser heruntergeladenes Herstelleroriginal kann ab API 3.23.0 / MCP 3.24.0 zusammen mit einem begrenzten tatsächlichen Produktseiten-Ausschnitt übergeben werden. Hash, beide Quellenadressen, Aufnahmezeit, öffentlicher registrierter Publisher, veröffentlichter PDF-Link und vorhandene Artikel-/Variantenwerte werden geprüft. Die PDF wird weiterhin lokal ausgewertet; fremde Artikel und echte Variantenkonflikte bleiben gesperrt. Eine vollständige Seite, Benutzer-Cookies oder ausführbarer Inhalt gehören nicht in den Beleg.

Die Herkunft gilt dabei ausdrücklich als **Clientbeobachtung**, nicht als unabhängige Serverbestätigung. Passende Dateien bleiben pending und benötigen in der GUI zusätzlich die tatsächliche Einzelbestätigung der Browserquelle und des Original-Links. Gespeicherte Browserbelege werden an die Originalbytes und Geräteziele gebunden. Bei späterer Sichtung bleibt der ursprüngliche Beobachtungszeitpunkt erhalten; geänderte Belege werden nicht still neu akzeptiert. Der normale Herstellerdownload und bisherige Freigaben bleiben unverändert. [Felder und Grenzen](API_MCP.md#browser-originale-mit-beobachtetem-quellenbeleg).

## Öffentliche Herstellerabrufe und Browser-Zugriffsprüfung

HTML-Seiten und PDF-Dateien werden mit passendem Medientyp und einer wahrheitsgemäßen Kennung der installierten edoku-Version abgerufen. Der Download sendet keine Benutzer-Cookies oder API-Zugangsdaten; DNS-/Adressprüfung, TLS, Größen- und Zeitgrenzen gelten auch bei Weiterleitungen unverändert. Der veraltete MCP-Anfragekopf wird ersetzt; dies garantiert keine Erreichbarkeit einzelner Herstellerseiten. R&M kann auch reguläre automatisierte Abrufe weiterhin mit HTTP 403 oder einer Browser-Zugriffsprüfung sperren.

Ein ausdrücklich vom Hersteller gemeldeter Browser-Prüfzwang (`HTTP 403` und `cf-mitigated: challenge`) liefert `SOURCE_ACCESS_CHALLENGE`. Dies ist ein technischer Quellenblocker, keine fehlende Artikelangabe und kein Datenblatt-Nichtfund. API/MCP nennen die technische Zuständigkeit; unabhängige Aufgaben bleiben möglich. Ohne diesen ausdrücklichen Beleg bleibt ein HTTP-Fehler als solcher erhalten. Es gibt keine automatische Challenge-Lösung, Browser-Imitation, Cookieübernahme oder pauschale Wiederholung. Eine erreichbare alternative Originalquelle muss weiter Artikel und Variante eindeutig belegen; Familienblätter und Händlerkopien ersetzen diese Prüfung nicht.

## Schneider-Produktkopf und Datenblatt-Endpunkt (V14)

Schneider Electric veröffentlicht die ausgewählte Artikelnummer als erste H2 unmittelbar unter dem Produkttitel. Diese Angabe zählt nur bei exakt gleicher Artikelnummer in der HTTPS-Produktadresse und dem tatsächlich verlinkten, gleichursprünglichen `/<Sprache>/<Land>/product/download-pdf/<Artikel>`-Endpunkt. Fremde Hosts, andere Länderpfade, Nachbarartikel, abweichende Suffixe und bloße Empfehlungen genügen nicht. Skripte werden nicht ausgeführt oder als Beleg ausgewertet.

Die kompakte Linkermittlung erkennt diesen veröffentlichten Endpunkt ohne erfundene Downloadadresse. Anschließend prüft der reguläre Vorschlagsweg das Original-PDF weiterhin auf Hersteller, Artikel und Variante. Passende ältere Schneider-Artikelbindungsfehler werden gezielt wieder bearbeitbar; aktuelle V14-Fehler und andere Konflikte bleiben geschlossen, bis neue Belege vorliegen. Neue Dateien bleiben ausschließlich manuell einzeln freizugebende Vorschläge.

## Produktkopf, Artikeltabelle und Originalkennzeichnung (V13)

OBO-Produktseiten dürfen eine getrennt nach dem Typ genannte Artikelnummer im eigenen Produktkopf belegen, wenn Produktadresse und tatsächlich verlinkter PDF-Pfad exakt dieselbe Nummer tragen. Eine Erwähnung im Variantenbereich genügt nicht. Hersteller-Artikeltabellen werden nur mit eigener Artikelnummernspalte, genau einer passenden Zeile und dem dort tatsächlich veröffentlichten, nummerngebundenen PDF-Link ausgewertet. Benachbarte Zeilen und übergeordnete Layouttabellen dürfen nicht zusammengeführt werden.

Im PDF werden zusätzliche explizite Angaben `Modellcode`, `Model Code`, `Katalognummer` und `Best.-Nr.` erkannt. Diese Felder müssen den vollständigen Zielwert belegen; `M22-PV/K01` bestätigt nicht `M22-PV`. Gira-Bestellzeilen mit getrennter vier- und zweistelliger Nummer und eigener EAN sowie eindeutige Eltropa-Produktüberschriften werden gezielt ausgewertet. Hersteller- und Variantenprüfung bleiben erforderlich.

SRB, Notifier, Xtralis und Esser auf der geprüften Honeywell-Buildings-Domain haben markengebundene Quellenregeln. Veröffentlichte Xtralis-Links `/file/<Nummer>` können PDF-Kandidaten sein; es werden keine Adressen konstruiert. Ein Domain-Eintrag, Familienname oder gefundener Link ersetzt keinen eigenen Artikelbeleg im Original.

Die V13-Korrektur bietet passende gespeicherte ältere Quellen-/Erkennungsfehler sowie unspezifische technische Altprüfungen einmal erneut an. Gespeicherte Quellen, Belege und Freigaben werden dabei nicht verändert. Aktuelle V13-Fehler, bekannte Varianten-/Maßkonflikte und HTTP-/Adresssperren werden nicht pauschal geöffnet. `PDF_TEXT_UNAVAILABLE` und `VERIFICATION_BLOCKED` sind technische Aufgaben; daraus keine fehlende Benutzerangabe ableiten. Vorhandene HTTP-Statusangaben werden als kleine `sourceFailure`-Diagnose weitergegeben, ohne Sperren zu umgehen.

Neue Dateien bleiben ausschließlich Vorschläge zur tatsächlichen manuellen Einzelprüfung. Eine technische Wiederholungsprüfung erfüllt keine Kundenpflicht und ist keine Anlagenabnahme.

## Gespeichertes Original bei manueller Freigabe

Die manuelle Einzelprüfung gilt immer für die angezeigte gespeicherte Datei, nicht für einen späteren Download unter derselben Adresse. Manche Hersteller erzeugen ihre PDFs erneut und liefern dabei andere Bytes. Bei der Freigabe darf edoku das gesichtete Original deshalb unter der aktuellen Prüfrichtlinie erneut auswerten, wenn sein ursprünglicher serverseitiger Prüfnachweis exakt dieselbe Datei, Quellenadressen und unveränderte Geräte-/Variantenziele bestätigt. Die aktuelle vertrauenswürdige Produktseite muss das Original weiterhin veröffentlichen und den Artikel belegen.

Sichtung, Prüfsumme, aktuelle Projektversion und manuelle Einzelbestätigung bleiben Pflicht. Ohne passenden gespeicherten Prüfnachweis gilt der unveränderte strenge Vergleich mit dem Herstellerdownload. Fremde Dateien, geänderte Ziele oder unpassende Varianten werden nicht dadurch akzeptiert. Die sichtbare Datei wird nicht ausgetauscht; die erneute Produktprüfung wird zusätzlich in ihrer internen Übernahmeherkunft dokumentiert. Die ursprüngliche Prüfquelle bleibt erhalten. Der GUI-Hinweis bezeichnet ausdrücklich die Prüfung bei Einreichung und behauptet keinen dauerhaft unveränderten Webstand.

## Zubehör auf Hersteller-Systemseiten (V12)

Ein eigener Zubehörabschnitt darf die Artikelbindung herstellen, wenn genau eine Unterüberschrift die exakte Modellbezeichnung enthält und sowohl die Beschriftung des tatsächlich verlinkten PDFs als auch dessen Dateiname dieses Modell bestätigen. Eine bloße Erwähnung irgendwo auf der Seite reicht nicht; Nachbarvarianten und mehrdeutige Abschnitte bleiben gesperrt.

Danach gelten weiterhin Hersteller-, Artikel- und Variantenprüfung im Original-PDF. Auch Zubehör-Montageanleitungen müssen ihren Artikel im PDF belegen; eine fremde Variante wird nicht allein durch den Linktext akzeptiert. Vertrauenswürdige Herkunft und manuelle Einzelprüfung bleiben unverändert.

Bei rein grafischem Herstellerlogo kann ausschließlich für diese Zubehörbindung die Herkunft als `manufacturer_accessory_origin` ausgewiesen werden: verifizierte Herstellerseite, gleichursprüngliches PDF auf einer Domain mit eindeutigem Herstellernamen und exakte eigenständige Artikelüberschrift im PDF. Abweichende Herstellerangaben im PDF sperren auch diesen Weg. Dies ist ausdrücklich kein behaupteter Hersteller-Texttreffer; andere Domains, bloße Erwähnungen oder fremde Varianten reichen nicht.

Gespeicherte V11-Artikelbindungsfehler mit passendem modellbenanntem Hersteller-PDF können nach V12 einmal regulär erneut geprüft werden. Neue V12-Fehler werden nicht bei jedem Abruf wieder geöffnet. Eine leere Linkermittlung liefert eine passende Folgeaktion und unterscheidet fehlende veröffentlichte PDF-Links von einer unbestätigten Artikelbindung.

## ZZ330-Handelsname in Prüfrichtlinie V9

Das technische Originaldatenblatt für ZAPP-ZIMMERMANN ZZ330 verwendet `Handelsname: ZZ® 330 Brandschutzschaum`. V9 akzeptiert dies bei fehlender bisheriger Identitätserkennung nur gemeinsam mit derselben Produktüberschrift und der Überschrift „Technisches Datenblatt“. Alle gefundenen Handelsnamen müssen übereinstimmen. Bestätigte Hersteller-Produktseite, veröffentlichte PDF-Verknüpfung und Herstellerbeleg im PDF bleiben erforderlich.

Die neue Regel gilt ausschließlich für ZZ330 ohne zusätzliche Variante. Zusätzliche Maße/Farben, andere Nummern, verschiedene Handelsnamen, Aliase oder ein Sicherheitsdatenblatt werden dadurch nicht bestätigt. Auch ein bestimmtes Schottsystem wird nicht daraus abgeleitet: Produktdatenblatt, Montageanleitung und Systemnachweis bleiben getrennte Unterlagen. Neue Dateien entstehen weiterhin nur als offene Vorschläge zur manuellen GUI-Einzelprüfung.

Der konkrete ZZ330-V8-Befund zur fehlgeschlagenen Produkterkennung wird nach dieser Korrektur gezielt wieder bearbeitbar. Andere gespeicherte Sperren werden nicht pauschal zurückgesetzt; ein neuer V9-Fehler benötigt neue Erkenntnisse oder eine weitere ausdrücklich beauftragte Korrektur.

Neue Datenblätter und Anleitungen werden ausschließlich als Vorschläge eingereicht. Ein technisch passendes PDF ist noch keine freigegebene Projektunterlage. Jede Datei benötigt die tatsächliche manuelle GUI-Einzelprüfung.

## Ablauf

1. Tatsächlich eingebauten Artikel anhand vorhandener Hersteller-, Typ-, Artikelnummern- und Variantenangaben zuordnen. Mehrdeutiges gezielt klären; Einbauangaben nicht erfinden.
2. Konkrete Hersteller-Produktseite einmal ermitteln. Mit `edoku_find_manufacturer_documents` gezielt höchstens drei dort veröffentlichte Original-PDF-Links abrufen.
3. `manufacturerPageUrl` und das dort verlinkte Original als `sourceUrl` übergeben. Standardmäßig in einem Aufruf prüfen und vorschlagen; `mode=check` nur bei konkretem Prüfbedarf.
4. edoku lädt und prüft Artikel-/Variantenpassung lokal. Nur ein eindeutiger Treffer wird zum offenen Vorschlag. Quellenfehler oder Konflikte offen dokumentieren und unabhängige Artikel weiterbearbeiten.

Keine routinemäßigen PDF-Volltexte oder Seitenbilder im Agentenchat. Bereits vorhandene passende freigegebene Projektdateien zuerst wiederverwenden. Ausgeschlossene Verbrauchsmaterialien nicht erneut recherchieren. Ein Nichtfund wird ohne neue Anhaltspunkte nicht wiederholt.

## Quellen und Varianten

Prüfrichtlinie V8 erkennt auch gültige HTML-Links ohne Anführungszeichen und den veröffentlichten, gleichursprünglichen Striebel-&-John-PDF.js-Viewer. Der Leser führt kein JavaScript aus und erfindet keine Downloadadresse. Darstellungscode und Navigation werden vor der bestehenden HTML-Nutzlastgrenze entfernt; Text, Produkt-/Variantentabellen und relevante Linkattribute bleiben erhalten. 4 MiB Transfer, 768 KiB HTML-Nutzlast und die bisherigen PDF-/Adressgrenzen bleiben bestehen. Rittals Schreibweisen `DK 7072.100` und `DK 7072100` werden nur bei bestätigtem Hersteller und eigener Artikelbindung zusammengeführt; die PDF muss weiterhin die Artikelnummer belegen.

BEGA, Sikora Notlicht und die deutsche Siteco-Domain sind als Herstellerquellen registriert. Das bestätigt weder eine Produktvariante noch ein PDF. Eine Weiterleitung auf die Startseite, fehlender Artikelnachweis oder HTTP-Sperren bleiben offen. Nur konkret durch V8 behobene V7-Prüfsperren werden einmal wieder zur Bearbeitung angeboten; ein erneuter V8-Fehler erzeugt keine Schleife.

Nur zulässige Herstellerquellen und tatsächliche Veröffentlichungen verwenden. Eine freigeschaltete Domain ersetzt keine Artikelbindung. Weiterleitungen, Adressen, Größen und Dateiformate werden zusätzlich geprüft. Keine fremden Quellen durch geänderte Gerätewerte oder erfundene URLs passend machen.

Familientabellen müssen zum eigenen Artikel gehören. Benachbarte Artikel, Verpackungsmaße und nicht belegte Achsen ersetzen keinen Nachweis. Reine Katalogmaße müssen nicht zusätzlich gepflegt werden, wenn sie aus dem eindeutig passenden Datenblatt hervorgehen. Bereits gespeicherte widersprechende Varianten bleiben Konflikte. Tatsächliche Einbaumaße und Brandschutzangaben bleiben unabhängig davon erforderlich.

## Pflichten und Freigabe

Artikel, Anleitung und erforderlicher Systemnachweis sind unterschiedliche Zuordnungen. Bei Brandschutz Systemart und Ausführung klären, Herstellerformular vor Eigenformular nutzen und keine unvollständige Vorlage als erfüllte Pflicht behandeln. Dokumente nur auf die tatsächlich bestätigten Geräte/Systeme beziehen.

Nach technischer Prüfung Quelle, Inhalt und Zuordnung im tatsächlichen Dokument manuell prüfen. Keine API-/MCP-Freigabe und keine vom Agenten bestätigte Benutzersichtung. [Dateiprüfung](DOKU_ASSISTENT.md), [Vertrag und Parameter](api/README.md).

## OBO-PLM-Maßtabelle (V10)

Bei OBO PLM D … FS kann der Stammdatenblock die Maßfolge B × H × L ohne unmittelbar folgende Einheit nennen. V10 ergänzt diesen Wert ausschließlich aus einer expliziten Millimetertabelle des gleichen Artikels. Herstellerseite/PDF-Verknüpfung, exaktes Modell, eindeutige Artikelnummer über die beteiligten Seiten, vollständige Texterfassung und widerspruchsfreie Maße bleiben erforderlich. Eine separate Maß-B-/Maß-H-Wiederholung muss ebenfalls passen. Fehlende Einheiten, zusätzliche unbekannte Spalten, fremde Nummern und abweichende Werte bleiben gesperrt.

Ein unlesbares Tabellenlayout wird als technische Lesesperre ausgegeben, ein abweichender Zahlenwert als Passungskonflikt. Die kompakte `resolution` nennt den zuständigen Bearbeiter und den nächsten Schritt. Die Prüfung darf nicht durch gelöschte Maße, fingierte Feldwerte oder eine Dateifreigabe umgangen werden. Nur ältere passende V9-Sperren werden gezielt wieder bearbeitbar. Produktprüfung ist keine Einbaubestätigung.

Bei gezielter Wiederaufnahme bleiben gespeicherte Originalquellen in der berechneten Sicht erhalten (`search.outcome=retry`). Der Arbeitsplan liefert `RETRY_DATASHEET_CHECK`, `reuseOriginal=true`, bis zu zwei kurze `priorSources` und den gezielten Detailabruf. Der Agent prüft das bereits gefundene Original erneut, statt dessen Suche zu wiederholen. Die gespeicherten Recherchebelege werden dabei nicht umgeschrieben.

## V11: Katalognummern und aktuelle Original-Links

Explizite PDF-Angaben „CATALOG NUMBER“, „CATALOGUE NUMBER“ und „Catalog No.“ zählen als Artikelkennzeichnung. Eine freie Erwähnung in einer Zubehörliste, ein anderer Artikel, ein anderer Hersteller oder eine nicht bestätigte Variante reichen weiterhin nicht.

Fränkische-Downloads mit veröffentlichtem `/index.php/`-Pfad und `mode=file` werden erkannt; es werden keine Downloadadressen konstruiert. Hager-Downloadkategorien und Produktinfoblätter unterstützen die Vorauswahl, ersetzen aber keine PDF-Prüfung. Genau bezeichnete verlinkte Produktseiten können eine veraltete Herstellerseite ersetzen; bloße Kompatibilität bestätigt keinen identischen Artikel.

Alte passende V10-Link-/Lesesperren werden einmal zum aktuellen Linkabruf angeboten. Nach erneuter Sperre nicht unverändert wiederholen. Die behobene Katalognummernerkennung öffnet nur entsprechende alte Eaton-/Mersen-Identitätsbefunde. Die berechnete Wiederaufnahme verändert keine gespeicherten Recherchebelege, Geräte oder Dateientscheidungen. [MCP-Folgeplan](API_MCP.md#gezielte-wiederaufnahme-nach-korrigierter-herstellerprüfung).

## Kandidatenauswahl vor der Produktprüfung

Artikelentscheidung und Dokumentauswahl (`article_candidate_decisions_v1`) sind ausschließlich vorgeschaltete, belegte Benutzerentscheidungen. Die Produktprüfung bleibt V14. Quellenangaben in Kandidatenkarten gelten nicht als technische PDF-Bestätigung. Ein gewähltes Original durchläuft den unveränderten regulären Vorschlagsweg; offene Entscheidungen verhindern eine vorzeitige Übernahme durch den Agenten. Technische Fehler, fremde Artikel und Variantenkonflikte werden durch einen Klick nicht akzeptiert. Auch ein technisch passender ausgewählter Kandidat wird ausschließlich als pending-Datei zur manuellen Einzelprüfung angelegt. [Ablauf und Rechte](API_MCP.md#belegte-kandidatenauswahl).
