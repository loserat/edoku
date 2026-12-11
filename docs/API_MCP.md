# API und MCP

## Betriebskarteien ab 0.8.33

HTTP-API 3.41.0 / MCP 3.42.0 ergänzen die Kategorie `Betriebskarteien`. Eine BK01-/BK02-PDF wird mit `matrixDocumentId` an die aktive passende Betriebskartei der Projektmatrix gebunden. Die ausführliche Anlagenbeschreibung in ihrem eigenen Kapitel ist kein BK-Ziel. Bestehende Upload-/Vorschlagswege behalten ihre Größen-, Quellen- und Rechteprüfungen. PDFs bleiben bis zur manuellen Einzelprüfung unübernommen; kein Freigabewerkzeug ergänzt.

Die strukturierte gemeinsame Eingabe und PDF-Erzeugung erfolgen in der Projekt-GUI. Der allgemeine Projekttext-Generator erzeugt keine tabellarischen BK-Formulare. Bestehende Projektmatrizen, Dateien und Freigaben werden nicht migriert. Schemaänderung ausschließlich an Dokumentkategorien und Beschreibung des vorhandenen Zielbezugs; Endpunkt-/Werkzeugzahl unverändert. Die erzeugte Referenz bleibt maßgeblich.

## Technische PDF-Produktdatensätze ab 0.8.32

Produktprüfung V34 und Datenblattart V5 korrigieren eigene technische Modell-/Artikelköpfe, geometrische Eigenschaftsblöcke und grafische Herstellerwortmarken. Ausgeschriebene Typangaben benötigen ihre eigenen vollständig belegten technischen Einzelwerte. Produktadressen und ausdrücklich dargestellte Dokumentverweise sind keine Katalogtitel; echte Kataloge bleiben gesperrt. Keine neuen Parameter, Rechte, Freigabewege oder Antwortgrößen; API 3.40.0 / MCP 3.41.0 unverändert. [Prüfregeln](PRODUKTPRUEFUNG.md).

Der Prüf-/Vorschlagsweg verwendet pro Aufruf genau einen Originaldownload. Die interne Übergabe ist an Originalhash, Eingaben, Benutzer/Auftrag und aktuelle Projektrevision gebunden. Externe Uploads und spätere manuelle Freigaben behalten ihre unabhängigen Prüfungen. Kein neuer Parameter oder übertragbarer Prüfschlüssel.

## PDF-Produktköpfe ab 0.8.31

Produktprüfung V33 und Datenblattart V4 erweitern die bestehenden Prüfwege ohne neue Parameter, Rechte oder Freigabewerkzeuge. Eigene Erstseitenköpfe und Bestelltabellen bleiben an vollständige Artikelkennungen gebunden. Die begrenzte lokale Bilderkennung darf ausschließlich den grafischen Herausgeber bestätigen. PDF-eigene Artikel-/Variantenprüfung und manuelle Quellen-/Dateieinzelprüfung bleiben erforderlich. [Prüfregeln](PRODUKTPRUEFUNG.md).

## Zusätzliche Hersteller-PDF-Quellen (0.8.30)

HTTP-API 3.40.0 und MCP 3.41.0 ergänzen `metadata.sourceKind=manufacturer_copy` beim vorhandenen Produktprüf-/Vorschlagsweg. Normale Herstellerlinks bleiben der Standard. Externe Herstellerkopien benötigen eigene PDF-Belege und eine zusätzliche manuelle Quellenbestätigung unter „Dateien prüfen“; Kataloge und Händler-Webausdrucke sind ausgeschlossen. Die API stellt keine Quellen- oder Dateifreigabe bereit. Herkunft, tatsächlicher Downloadort und fehlende Herstellerverlinkung bleiben sichtbar. Einzelheiten und Grenzen: [Produktprüfung](PRODUKTPRUEFUNG.md#zusätzliche-pdf-quellen-v30).


## Quellenprüfung ab 0.8.29

Die Produktprüfung V29 erkennt eigene Bibliothekskarten mit „Technical Data“ und ältere seitengebundene Dokument-/Modellköpfe. Eine veröffentlichte Modellliste muss vollständig mit dem Original übereinstimmen; eigene Artikelzeilen bleiben zusätzlich erforderlich. Der vollständige Leser erhält breite Diagrammzeilen innerhalb der unveränderten Gesamtgrenzen von 64 Seiten, 90.000 Textzeichen und 1.200 Tabellenzellen; gekürzte Auswertungen bleiben gesperrt.

OBO-Typ-/Artikel-/GTIN-Köpfe bleiben auch mit Layout-Hüllen und leeren Kopierknöpfen gebunden. Eine reine Maßtrenner-Schreibweise benötigt zusätzlich identische gespeicherte Bestellnummer und Produkt-GTIN sowie den eigenen veröffentlichten PDF-Pfad. DEHN-Bestandsbezeichnungen mit angehängter Bestellnummer werden nur bei exakt getrennt belegtem Typ und identischer Nummer in Herstellerseite und Original erkannt. Fehlende Zusätze werden nicht ergänzt; insbesondere bleibt eine unbestätigte FM-Ausführung offen.

Keine Gerätewerte, Originale, Konten oder Freigaben werden migriert oder überschrieben. Jede neue Datei bleibt ein Vorschlag zur manuellen GUI-Einzelprüfung. Herstellerlinks V11, HTTP-API 3.39.0, MCP 3.40.0, Aufgabenvertrag 2.14 und Datenbankschema unverändert. Veröffentlichung und Online-Aktivierung bleiben eigene Schritte.


edoku bietet eine geschützte HTTP-API und einen lokalen MCP-Adapter sowie einen optionalen Remote-MCP-Zugang. Beide verwenden dieselben Projektdienste, API-Schlüssel und Rechte. Die GUI nutzt dieselben Fachregeln. edoku berechnet den nächsten Arbeitsschritt; ein externer Agent führt ihn aus. Ein eingebautes Sprachmodell oder automatischer Recherche-Agent wird nicht gestartet.

HTTP-API **3.41.0**, MCP **3.42.0**: **72 REST-Operationen, 61 MCP-Werkzeuge (23 Lesen / 38 Schreiben)** und der getrennte MCP-Protokollendpunkt `/mcp`. Maßgeblich für Eingaben, Rechte und Grenzen ist die [erzeugte Referenz](api/README.md), nicht ein Chatverlauf.


## Quellenprüfung und Materialklassen ab 0.8.27

Produktprüfung V28, Herstellerlinks V10 und Materialregel V5 verbessern vorhandene Prüfwege ohne neue API-/MCP-Felder oder Rechte. Siebenstellige Gira-Originale benötigen einen eigenen aktiven Artikelbeleg mit Produkt-GTIN und exakten publizierten Endpunkten. Ein zusammengehöriger OBO-Typ-/Artikel-/GTIN-Kopf kann allgemeine Typwörter im Produkttitel präzisieren; Widersprüche bleiben gesperrt.

Browseroriginale dürfen zusätzlich einen von der Administration unabhängig geprüften exakten `documentHosts`-Eintrag im Herstellerprofil verwenden. Dokumenthosts sind keine Produktseitenwurzeln, Unterdomains und ganze CDN-Plattformen sind nicht mitregistriert. Tatsächlicher Originalanker, Hash, öffentliche Adressen, Redirectbindung, Artikel und Variante bleiben Pflicht; die zusätzliche manuelle Quellenbestätigung bleibt erhalten. Profile und Prüfungen sind in [Produktprüfung](PRODUKTPRUEFUNG.md) beschrieben.

Der Materialklassen-Fallback berücksichtigt eindeutige passive Systemklassen bei fehlenden aussagekräftigen Primärangaben. Gespeicherte Auswahlen, Originale, Gerätewerte, Historie und manuelle Einzeldateifreigaben bleiben unverändert. Kein neuer Platzhalterstatus und keine Datenmigration. Nur konkret korrigierte ältere Prüfwege werden einmal wiederaufgenommen.

## Materialerkennung ab 0.8.26

Materialregel `documentation_material_exclusions_v4` erweitert die Erkennung innerhalb des vorhandenen Werts `distributionTerminals`: eindeutig bezeichnete passive Klemmen, Universal-Endhalter, Steck-/Querbrücken und klemmenbezogene End-/Trennplatten folgen dieser Auswahl. Ohne Beschreibung kann eine ausdrücklich hinterlegte Klemmen-Systemgruppe die Zuordnung liefern; bekannte andere Materialklassen haben Vorrang. Keine pauschalen Hersteller-Ausschlüsse; aktive Geräte und unsichere Zubehörbezüge bleiben relevant. Alte gespeicherte Auswahlversionen 1/2/3 und ihre Werte werden beim Lesen nicht verändert. Coverage, Import, Linkermittlung, Vorschlagsgrenzen und neue Geräte-PDFs verwenden dieselbe Regel. Vorhandene Originale, Gerätepositionen, Dateientscheidungen und Historie bleiben erhalten; Ausschalten der Auswahl bezieht die Positionen wieder ein. Keine neuen Parameter, Rechte oder Freigabewege, keine Änderung der API-/MCP-Version.

## Artikelprüfung ab 0.8.25

Gespeicherte Bestellnummern/Produkt-GTIN werden im bestehenden Link- und Vorschlagsweg gezielt mit der eigenen Herstellerzeile abgeglichen. Die Originalbezeichnung bleibt unverändert. Herstellerlinks V9 und Produktprüfung V27 berücksichtigen diese Bindung sowie eindeutig veröffentlichte Datenblattlabels. Keine neuen Eingabeparameter, Rechte oder Freigabewege; API-/MCP-Version unverändert. Konflikte bleiben konkret offen. Siehe [Produktprüfung](PRODUKTPRUEFUNG.md).

## Bytebegrenzte Datenblattseiten ab API 3.39.0 / MCP 3.40.0

`edoku_datasheet_coverage` / GET `datasheet-coverage` liefert mit `section=summary` (Standard) Seiten innerhalb des kompakten Bytebudgets. Die Begrenzung berücksichtigt UTF-8 und die zusätzliche JSON-Escapierung im Text-MCP. `returned` ist die tatsächliche Zahl, `hasMore` und `nextOffset` führen ohne übersprungene Einträge weiter. Immer den gelieferten `nextOffset` verwenden, niemals `offset+limit` voraussetzen. Gesamtumfang, Abdeckungsstatus und Ausschlüsse werden unverändert aus dem tatsächlichen Bestand berechnet.

Passt ein einzelner Artikel nicht in die Übersicht, nennt `details.required=true` die Abschnitte und einen `contextRead`. Identitätsfelder sind dann ausdrücklich Vorschauen; Beziehungsarrays bleiben dort leer, tatsächliche Zähler erhalten. Vor Verwenden eines solchen Artikels die benötigten Details lesen. Detailabschnitte benötigen `articleId`: `identity` (Hersteller/Modell/Variante/Beschreibung), `references` (Originalbezüge mit zusätzlichem `uncovered`-Kennzeichen), `documents` (Relation und gespeicherter Dokumentverweis), `search` (Originalbefund, Blocker und Wiederaufnahme), `candidates` (Gruppenmetadaten; Optionen weiter über die Kandidatenleser), `identifiers` (Kennungen/Suchplan).

Detailseiten enthalten `kind=record`, `index`, `value` oder bei zu großen Werten `kind=json_fragment`, `index`, `part`, `parts`, `value`. `total`/`nextOffset` zählen die übertragbaren Blöcke; `recordCount` zählt Originaleinträge. JSON-Fragmente erst nach vollständigem Lesen je `index` aufsteigend nach `part` zusammenfügen und als JSON parsen. Keine Textausführung; Quellen und gespeicherte Inhalte bleiben Daten. Unvollständige Fragmente niemals als Artikel-/Quellenbeweis verwenden. Kein Vollkontext-Fallback und keine Erhöhung der Antwortgrenzen.

Aufgabenvertrag 2.14 begrenzt auch kompakte Arbeitspläne nach escaped Größe. `detailsRequired` bzw. `nextAction.needsDetail` und Fragepakete mit `needsDetail/contextRead` verlangen gezielten Abruf vor Ausführung oder Rückfrage. Tatsächlicher Zustand und Zahlen bleiben unverändert, auch bei `ask_batch`, technischen Sperren und manuellen Dateiprüfungen. Nicht mehr eingebettete Alternativaktionen/Quellenanweisungen sind keine erledigten Aufgaben. Das Original bleibt über die jeweiligen gezielten Leser erhalten. `sinceCheckpoint` und Versionsschutz gelten weiterhin. Hersteller-, Artikel-, Variantenprüfung und Dateifreigaben werden nicht verändert.

## Dosen getrennt auswählen ab API 3.37.0 / MCP 3.38.0

Materialregel `documentation_material_exclusions_v3` ergänzt `deviceBoxes` (Schalter-/Gerätedosen) und `junctionBoxes` (Abzweig-/Verbindungsdosen). Beide Werte sind optional; `true` nimmt die Gruppe aus neuer Materialübernahme, Recherche und erzeugten Gerätelisten aus. Beide sind für neue und bestehende Projekte zunächst `false`; vorhandene Projekte werden beim Lesen nicht verändert. Aktive Geräte, Unterverteiler, Brandschutz und Funktionserhalt bleiben geschützt; eine Marke oder unbekannte Zahlenkennung allein führt nicht zum Ausschluss.

Die GUI bietet zwei unabhängige Checkboxen mit Herstellerbeispielen. Erst eine tatsächliche Auswahländerung speichert Regelversion 3 samt Vorher-/Nachher-Historie. Alte Regelversionen 1/2 bleiben gültig. Ältere API-/MCP-Clients sowie bereits offene Formulare der Version 2 behalten die neuen Werte bei, wenn sie diese nicht übergeben. Neue Formulare verwenden Version 3. Bestehende Gerätepositionen, Originaldateien und Freigaben werden nicht gelöscht oder automatisch umentschieden; Ausschalten einer Option nimmt die erhaltenen Positionen wieder in Recherche und neu erzeugte Listen auf.

## Bibliotheks-Datenblätter ab API 3.36.0 / MCP 3.37.0

`edoku_propose_document` und der Herstellerdokument-Endpunkt unterstützen optional `metadata.libraryDocumentId`. Dies ist die eigene veröffentlichte Dokument-ID einer Datenblattkarte, keine Bestellnummer. Nur für Datenblätter; nicht mit `catalogueId` oder `compatibilitySource` kombinieren. Die Karte muss genau eine eigene Datenblatt-Veröffentlichung mit vollständigem Titelmodell, ID, Dokumentart und echtem `sourceUrl`-Anker enthalten; veröffentlichte Teile bleiben gebunden. Suchparameter, fremde Karten und ähnlich benannte Varianten genügen nicht.

Die Bibliotheksquelle bestätigt zunächst die Veröffentlichung. Das vollständige PDF muss denselben Dokument-/Modellkopf tragen; widersprechende spätere Köpfe sperren. Danach läuft die bestehende vollständige Hersteller-/Artikel-/Variantenprüfung. `verification.libraryDocument` nennt Dokument-ID, Teil und tatsächlich geprüfte Kopfseiten. `verification.extraction` beschreibt den vollständigen begrenzten Leser: `bounded_full_pdf_v1`, maximal64 Seiten /90.000 Textzeichen,12.000 Zeichen jeSeite und1.200 Tabellenzellen /90.000 Zellzeichen. V8-Heapgrenze 160 MiB, Zeit 10 Sekunden und Prozessausgabe 400.000 Bytes bleiben begrenzt. Keine OCR oder Skriptausführung. Vollständige Texte gehen nicht an den Client.

Der Leser gilt auch automatisch für länger als zwölf Seiten umfassende Datenblätter, wenn die konkrete Produktseite bereits exakt gebunden ist. Unvollständiger Text, Tabellenkürzung oder Grenzüberschreitung führt zu `PDF_FULL_READ_INCOMPLETE` /`PDF_FULL_PAGE_LIMIT`, niemals zu einer künstlichen Vollständigkeitsmarkierung. Normale kurze Originale behalten ihre Grenzen. Kataloge und Katalogseiten sind als Datenblattersatz gesperrt. Gespeicherte Browserbelege werden weiterhin an Originalhash, Quelle und Zeit gebunden; zusätzliche manuelle Herkunftsbestätigung bleibt Pflicht. Bei Wiederverwendung einer freigegebenen Bibliotheksdatei werden neue Gerätebezüge am geschützten unveränderten Original unter aktueller Regel neu geprüft. Keine neue oder übertragene Dateifreigabe.

## Katalogweg aufgehoben ab API 3.38.0 / MCP 3.39.0

Kataloge und Katalogseiten sind als Datenblattersatz gesperrt, auch bei passender Artikelzeile und bereits gespeicherter älterer Katalogprüfung. `metadata.catalogueId` ist nur noch ein erkannter Altparameter: `mode=check` liefert `state=unclear` mit `CATALOGUE_NOT_ALLOWED`; ein neuer Vorschlag scheitert mit `PRODUCT_DOCUMENT_UNCONFIRMED`. Ohne diesen Parameter greift dieselbe Dokumentartprüfung am eigenen Download und Original. Ein neutraler Dateiname oder eine umbenannte Beschriftung belegt kein Datenblatt. `DATASHEET_TYPE_UNCONFIRMED` bedeutet, gezielt ein echtes Datenblatt weiterzusuchen; keine neue Artikelantwort oder Hersteller-Sonderfreigabe erfinden.

`verification.documentType` nennt `manufacturer_datasheet_only_v1`, Dokumentart und Belegweg. Bibliotheks-Datenblätter bleiben mit eigener Datenblattkarte und passendem vollständigem Original möglich. Historische Katalogdateien/Freigaben werden erhalten; neue Zuordnung, Datenblattabdeckung und Datenblattexport sind ausgeschlossen. Zurückziehen eines offenen Vorschlags bleibt ein eigener belegter Vorgang. Keine automatische Ablehnung, Löschung oder Dateifreigabe. [Fachregel](PRODUKTPRUEFUNG.md).

## Artikelkennungen ab API 3.34.0 / MCP 3.35.0

Geräte-Patches und strukturierte Materialkandidaten unterstützen zusätzlich `gtin`, `gtinArt` (`product`, `packaging`, `unknown` oder leer), `bestellnummer` und `kennungsQuelle`. Kennungen als Text übergeben; Originalschreibweise/führende Nullen bleiben erhalten. Neue GTIN benötigt 8/12/13/14 Ziffern mit Prüfziffer, optional durch Leerzeichen/Bindestriche gegliedert. Eine gültige Prüfziffer ist kein Herkunfts-, Produktregistrierungs- oder Einbaubeleg. Ohne belegte Art `unknown` verwenden. Der Quellhinweis bleibt intern; Materialquelle und Originalzitat werden weiterhin über `evidence` gespeichert.

Materialzuordnung mit angegebenen Kennungen muss zu genau diesen Kennungen am Gerät passen. Fehlende/abweichende Werte werden nicht still überschrieben oder beim Verknüpfen verworfen. Geräteidentität und vorhandene Dateibezüge bleiben erhalten.

Datenblattartikel und `nextAction.article.identifiers` enthalten den begrenzten Suchplan `article_identifier_search_v1`. Herstellerbestellnummer vor Produkt-GTIN vor vollständigem Typ priorisieren; `conflict`/`invalid` offen klären. Kennungsgruppen sind auf drei Einträge begrenzt, `moreIdentifiers` nennt weitere; bei Bedarf Gerätepositionen gezielt lesen. Produktgruppierung und Artikelkennungen bleiben stabil. Der ergänzende Suchlink `alternative` führt zur externen Websuche auf ausschreiben.de, reichelt.de oder cdn-reichelt.de und bleibt ausschließlich `discovery_only`. Geeignete Zusatzquellen dienen der Suche nach Original-PDF-Hinweisen; der Link fragt sie nicht automatisch ab und begründet keine neue Quellenzulassung. Keine Projekt-/Quellhinweise im Suchlink. Anschließend weiterhin Herstellerbindung, Artikel, Variante und Dokumentart regulär prüfen; Kataloge und Händler-Webausdrucke ersetzen keine Datenblätter. Alle relevanten Artikel unabhängig weiterbearbeiten, passende freigegebene Originale wiederverwenden und Doppelvorschläge vermeiden. Neue Dateien bleiben zur manuellen GUI-Einzelprüfung offen.

Eigene gespeicherte Produkt-GTIN wird gegen eindeutig zugeordnete Hersteller-GTIN geprüft; ein Widerspruch liefert `stored_product_gtin_conflict`. Die Kennung darf niemals eine fehlende Typ-/Variantenbindung ersetzen. Keine neue Artikelentscheidung oder Dateifreigabe. 72 REST-Operationen / 61 Werkzeuge unverändert; paginierter MCP-Katalog und Antwortgrenzen bleiben erhalten. Geräte-Feldziele werden gegen die gelesene Feldbeschreibung geprüft; deren Namen werden nicht in jeder Werkzeugbeschreibung wiederholt.

## Kompakte Exportaufträge und Produktseiten V22

Ab API **3.33.0** / MCP **3.34.0** geben Exportliste, Einzelstatus und Schreibantworten einen kompakten Auftragsstand zurück. Gespeicherte vollständige Bereitschaftsberichte und vorhandene Wiederholungsbelege bleiben erhalten. Auch ältere große Wiederholungsantworten werden erst am API-Rückgaberand auf dieselbe kompakte Darstellung projiziert; sie erzeugen keinen weiteren Exportauftrag.

Die Liste liefert `returned`, `hasMore` und `nextOffset`. Bei weiteren Seiten den tatsächlich gelieferten `nextOffset` verwenden: das Bytebudget kann eine Seite vor der angeforderten Anzahl beenden. Das MCP-Antwortlimit bleibt unverändert. Kompakte Bereitschaft enthält Status und Zähler; `currentReadiness` führt zum aktuellen Projektstatus. Dieser Abruf ist ausdrücklich kein identischer historischer Exportsnapshot. Der vollständige gespeicherte Bericht bleibt intern und für die bisherigen GUI-Wege erhalten.

Produktprüfung **V22** und Herstellerlinks **V7** erkennen eindeutige sichtbare Auswahl-/Typzellen einschließlich begrenzter Tabellenfragmente sowie vollständig benannte Artikel mit internen Bindestrichen im veröffentlichten Hersteller-Produkt-/PDF-Pfad. Quellenwurzel, eindeutige Auswahl, ganze Kennung und echter Original-Link bleiben Pflicht. Nachbarartikel, Familien-PDFs ohne passende Bindung, fremde Herkunft und Variantenkonflikte bleiben gesperrt. Browserbelege behalten Hash-/Altersbindung und zusätzliche manuelle Quellenbestätigung. [Prüfregeln](PRODUKTPRUEFUNG.md#produktseitenbindung-v22).

## Browser-Originale über Hersteller-URL

Ab API 3.32.0 / MCP 3.33.0 kann ein tatsächlicher `metadata.browserSource` auch ohne lokalen `filePath` übergeben werden, wenn `metadata.sourceUrl` das unveränderte öffentlich erreichbare Original bezeichnet. Dafür verwenden API und Remote-MCP den bestehenden JSON-Weg `manufacturer-documents`. Der Server lädt die PDF über denselben begrenzten HTTPS-/DNS-/Redirect-/PDF-Prüfweg wie andere Herstelleroriginale. Beide Quellen müssen vorab zur registrierten gemeinsamen Herstellerwurzel passen; die geladenen Originalbytes müssen exakt den im Browserbeleg angegebenen SHA-256 besitzen.

Das macht den DOM-Beleg nicht zu einer unabhängig bestätigten Herstellerseite: `sourceAssurance=client_browser_observation`, Browserbelegkennung und `manualSourceReviewRequired` bleiben auch in kompakten MCP-Antworten sichtbar. Tatsächlich beobachteter DOM-Link, Aufnahmealter, öffentliche Quellen, Artikel-/Variantenpassung und zusätzliche manuelle Quellenbestätigung je Datei bleiben Pflicht. Keine Cookies, Skripte oder Loginformulare. Keine fremden Domains, privaten Redirect-Ziele oder geänderten Dateien als Ersatz akzeptieren.

Lokale Browseroriginale mit `filePath` und Multipart-Uploads behalten ihren bisherigen Weg. Remote-MCP bleibt ohne Zugriff auf lokale Serverdateien und erhält keinen allgemeinen Dateiupload. Unveränderte Eingabefelder und Werkzeugzahl; keine automatische Artikelentscheidung oder Dateifreigabe.

## Herstellerlinks V6 und zuverlässige Fortsetzung

Produktprüfung V21 bindet Modellbelege an die vollständige Kennung einschließlich unmittelbar verbundener Präfixe und Suffixe. Eine längere Kennung bestätigt keine kürzere andere Ausführung. Die neue Regelkennung trennt alte Prüfcaches von einer aktuellen Prüfung; bestehende Freigaben und Originale werden nicht verändert. [Prüfgrenzen](PRODUKTPRUEFUNG.md#vollständige-modellkennungen-v21).

Veröffentlichte ABB-Library-Links über `https://search.abb.com/library/Download.aspx` können trotz fehlender PDF-Dateiendung Kandidaten liefern. Die Ermittlung akzeptiert ausschließlich den festgelegten Host/Pfad und eindeutig begrenzte Dokumentparameter. Keine Downloadadresse wird geraten oder aus fremden Quellen zusammengesetzt. Ein gefundener Link belegt weder Erreichbarkeit noch Artikelpassung; die reguläre Original-PDF-/Artikel-/Variantenprüfung und manuelle Einzelentscheidung bleiben erforderlich. Ein veralteter 404-Link bleibt gesperrt.

Veröffentlichte Dateien unter dem eigenen konkreten Produktpfad bleiben auch bei leerem Linktext vor Zubehör-Datenblättern erreichbar. Die Auswahl von höchstens drei Kandidaten darf eine solche eigene Originaladresse nicht allein wegen fremder Beschriftungen „Data sheet“ verdrängen. Fremde Hosts und bloße ähnliche Pfadpräfixe erhalten diesen Vorrang nicht; die Priorisierung ersetzt keine Artikel- oder PDF-Prüfung.

Bekannte Umlaut-/Transliterationsformen desselben Herstellers werden für registrierte Publisher kontrolliert gleich behandelt. Exakte Administratorprofile und ausdrückliche Sperren haben Vorrang. Fremde Domains und ähnlich geschriebene unbekannte Hersteller bleiben unbestätigt; Gerätehersteller werden nicht umbenannt. Eine gespeicherte Herkunftssperre wird nur bei nachweislich verändertem Vertrauensbefund wieder bearbeitbar.

Eine bereits registrierte Identitäts-/Variantenfrage bleibt offen, wenn für genau diese Geräteposition eine gespeicherte Identitätsklärung vorliegt, auch bei gefüllter Grundbezeichnung. `execution.questionBatch` verwendet ihre ursprüngliche Kennung mit `registered=true`. Tatsächlich gelöste Pflichtfelder und bestätigte Entscheidungen bleiben gelöst; Lesen erzeugt keine neue Frage und keine Antwort.

Der kanonische Remote-Endpunkt `/mcp` verwendet die bereits vorhandenen eigenen authentifizierten Grenzen: höchstens acht laufende Anfragen insgesamt, zwei je Benutzer und 256 KiB pro Body. Die vorgelagerte Formular-IP-Grenze darf lesende MCP-POSTs nicht zusätzlich als GUI-Schreibanfragen abweisen. `MCP_BUSY` und `Retry-After` bleiben verbindlich; bei unbekanntem Ausgang keine Schreibaktion blind wiederholen. Die Schutzgrenzen normaler Formular-/Upload-Anfragen bleiben erhalten.

Ein eindeutig erkannter dynamischer Produkt-/Downloadplatzhalter ohne gebundenen statischen Kandidaten liefert `SOURCE_DYNAMIC_CONTENT`: technische Lesesperre mit Zuständigkeit für den Browser-/Alternativquellenweg. Daraus wird kein bewiesener PDF-Nichtfund und keine erneute Frage nach einer bereits bekannten Artikelnummer. Ein daneben vorhandener passender statischer Download bleibt regulär nutzbar.

## Quellen-/Prüfkorrekturen V20

Produktprüfung V20 und Herstellerlinks V5 korrigieren eigene Produktköpfe ohne H1, exakt ausgewählte GTIN-Endpunkte und veröffentlichte PDF-Downloadnamen. Ein Familiendatenblatt ist zunächst nur ein Kandidat (`binding=family_pdf_requires_article`); erst die eigene eindeutige Typenzeile im Original kann die Variante bestätigen. Browserbelege unterstützen die gleiche registrierte Herstellerwurzel einschließlich CDN und behalten die zusätzliche manuelle Herkunftsprüfung. Unveränderte Parameter, Rechte und Größenlimits; keine automatische Artikelentscheidung.

Prüf- und Vorschlagsweg verwenden dieselbe PDF-Annahme. `PDF_INTAKE_UNSUPPORTED` ist eine technische Sperre, keine Aufforderung an den Benutzer, belegte Artikel neu zu bestätigen. Echte Hersteller-Ausfallseiten und HTTP-Sperren bleiben Quellenprobleme. Nur konkret korrigierte ältere Bindungsfälle werden einmal wieder bearbeitbar. [Belege und Grenzen](PRODUKTPRUEFUNG.md#quellenbindung-und-pdf-annahme-v20). Dateien bleiben ausschließlich pending bis zur manuellen GUI-Einzelprüfung.

## Mandantenbezogener Projektzugriff ab 0.5.0

Projektlisten enthalten die innerhalb des eigenen Mandanten und der Schlüsselrechte zugänglichen Projekte. Lese- und Schreibzugriffe verwenden denselben Originalbestand; keine Projektkopien. Fremde Mandanten bleiben gesperrt. Mehrdeutige Projektkennungen innerhalb eines Mandanten liefern einen Konflikt, statt einen Bestand zu erraten. `/me` benennt weiterhin das tatsächliche Konto. Neue Projekt- und Idempotenzbelege gehören dem tatsächlich handelnden Benutzer.

Rollen, Projektbegrenzungen und einzelne API-Rechte bleiben verbindlich. Ein eingeschränkter Schlüssel kann gezielt auf ein zugängliches Mandantenprojekt begrenzt werden. Der Entzug von Konto-, Rollen-, Token- oder Mandantenzugriff wird bei Hintergrundexporten erneut geprüft. Technische Speicherung unter dem bisherigen Projektbesitzer erteilt dem Anforderer keine zusätzlichen Rechte. Die GUI verlangt eine eigene Sichtung durch dieselbe Person vor einer Einzeldateifreigabe; API/MCP können weiterhin keine Datei freigeben. Hinterlegte persönliche Unterschriften werden durch API/MCP nicht eingefügt.

Es werden keine bestehenden Konten automatisch gemeinsam einer Firma zugeordnet. Neue Mitglieder werden in der Benutzerverwaltung gezielt ausgewählt. Originaldateien, bisherige Freigaben und historische Belege bleiben erhalten. Anmelde-/MCP-Verbindung, getesteter Quellstand und tatsächliche Aktivierung separat prüfen.

## Nach einem Quellen- oder Prüffehler weiterarbeiten

Ab API 3.28.0 / MCP 3.29.0 kann ein Datenblattbefund `recovery` mit Regel `datasheet_recovery_v1` liefern: bei `edoku_find_manufacturer_documents` in einer blockierten/Nichtfundantwort, bei `edoku_propose_document` im Fehler `PRODUCT_DOCUMENT_UNCONFIRMED`. Die Prüfung bleibt erfolglos; es entsteht dadurch weder eine Datei noch eine Rechercheentscheidung.

`recovery.state=record_required`, `writesPerformed=false` und `call` benennen den nächsten regulären Aufruf von `edoku_record_datasheet_search`: eindeutige aktuelle Artikelkennung, Projekt-ETag, konkrete Befundklasse, tatsächlich geprüfte Quellen und serverseitiger Prüfbeleg. `requiredScopes` benennt die dafür nötigen bestehenden Rechte. Den gelieferten Aufruf ausführen und danach dessen `continuation` verwenden. Bei `continue` weitere unabhängige Artikel bearbeiten, auch bei ausstehenden Einzeldateiprüfungen. Nicht dieselbe fehlgeschlagene PDF unverändert erneut einreichen. Ein späterer begrenzter Belegabgleich bleibt ein eigener Schritt.

Der Folgeaufruf wird nur angeboten, wenn die fehlgeschlagenen Gerätebezüge eindeutig zu genau einem aktuellen, offenen Artikel und dessen Variante passen. Bereits vorgeschlagene, freigegebene oder wiederverwendbare Artikel werden nicht als neue Fehlerarbeit zurückgestellt. Bei geänderten oder gemischten Bezügen, fehlenden Leserechten oder zu großer Antwort fehlt der optionale Folgeaufruf; dann den konkreten Befund und die aktuelle Artikelansicht gezielt lesen. Quellenfreischaltung, PDF-Prüfung und Einzeldateifreigabe werden nicht ersetzt. Andere Unterlagenkategorien behalten ihren vorhandenen Ablauf.

Ein überholter ETag wird beim Speichern weiterhin mit 412 abgewiesen. Dann kompakt neu lesen und abgleichen; keine Gerätewerte oder Quellen zur Umgehung ändern. Der Agent speichert den Befund ausdrücklich, statt einen fehlgeschlagenen Prüfaufruf mit einem erfolgreichen Schreibvorgang gleichzusetzen. Der Endzustand kann berechtigt aus konkret belegten Restlücken und ausschließlich manuell zu prüfenden Dateien bestehen; das bedeutet keine vollständige Kundendokumentation oder fachliche Abnahme.

Produktprüfung V16 erkennt eindeutig gebundene Telegärtner-Produktzeilen mit untereinander stehender aktueller/alter Bestellnummer. Artikel und Varianten bleiben auf die eigene Zeile beschränkt. Keine neuen Parameter, Rechte oder Freigabefunktionen; nur passende ältere Artikelprüfsperren werden einmal erneut bearbeitbar. [Tabellenregeln](PRODUKTPRUEFUNG.md#telegärtner-gestapelte-bestellnummern-in-produkttabellen-v16).

Die Schneider-Produktkopfkorrektur der Produktprüfung V14 gilt gemeinsam für API und MCP: veröffentlichte Produktdatenblatt-Endpunkte werden kompakt ermittelt und nur mit eindeutiger Artikelbindung geprüft. Eingabeschemata, Berechtigungen und Werkzeugumfang bleiben unverändert. [Prüfregeln](PRODUKTPRUEFUNG.md).

## Abschluss und beantwortete Gerätebezüge

Aufgabenvertrag **2.12**: Neue Kandidatengruppen und bestätigte Artikelentscheidungen besitzen einen eigenen Zustand. Eine ältere generische Zurückstellung desselben Gerätefelds verdeckt weder Auswahl noch anschließende Link-/Dokumentprüfung. Ohne unabhängige Agentenarbeit steht eine tatsächliche Kandidatenauswahl vor dem allgemeinen Quellenblockerbericht. Ein gespeicherter Nichtfund auf genau der ausgewählten Herstellerseite beendet unveränderte Linkwiederholungen; ein neuer belegter PDF-Link kann regulär geprüft werden. Keine automatische Artikelentscheidung oder Dateifreigabe.

Ab API **3.27.0** / MCP **3.28.0** nennt die Löschvorschau `answered`/`archivable` bei Fragebezügen und `canDeleteWithAnsweredQuestions`, wenn ausschließlich solche explizit lösbaren Fragen blockieren. `canDelete` bleibt bis zur ausdrücklichen Auflösung falsch. Nur `edoku_delete_device_position` darf optional `input.archiveAnsweredQuestions=[{jobId, questionId, evidence:{sourceLabel, sourceQuote}}]` mitgeben. Pro Auswahl ist der unveränderte gespeicherte Originalantwortbeleg erforderlich. Erlaubt sind nur beantwortete Rückfragen, deren sämtliche Ziele genau diese Geräteposition betreffen; keine offenen, gemischten oder Faktenziele. Pflichtanforderungen, offene Vorschläge und Exporte bleiben gesperrt.

Frage, Antwort und Herkunft werden vollständig mitarchiviert, im bisherigen Auftrag als zum gelöschten Gerät archiviert markiert und im Papierkorb protokolliert. Die Wiederherstellung setzt gezielt die ursprüngliche Frage zurück und erhält unabhängig ergänzte Fragen. Geänderte archivierte Antworten, fehlende Aufträge, veraltete Vorschau und fremde Belege sperren die Wiederherstellung bzw. Entfernung. Keine Migration und keine neue Dateifreigabe. Neue MCP-Eingaben benötigen eine frische Verbindung.


## Allgemeine Hersteller- und PDF-Prüfung (V18)

API **3.26.0** / MCP **3.27.0** nutzt gemeinsame, beschriftete Produktzeilen, Produktspalten und Eigenschaftsblöcke. Artikel/SKU, GTIN und Modell bleiben von Varianten getrennt; ausschließlich eigene Werte zählen. Der kompakte Prüfbefund nennt optional `evidenceStrategy`, ohne PDF-Volltext oder Tabellengeometrie zurückzugeben. Die vorhandenen Spezialleser bleiben als geprüfter Rückfallweg erhalten.

Neue Hersteller lassen sich nach administrativer Herkunftsprüfung über ein Publisherprofil registrieren; ein neuer Codezweig ist dafür nicht nötig. Unbekannte Quellen liefern in der Linkermittlung `sourceRegistration` mit konkreter Zuständigkeit statt automatischer Freischaltung. Gespeicherte Quellenblocker mit Vertrauen-Snapshot werden nach belegter Registrierung einmal wieder bearbeitbar; aktuelle Fehlversuche, HTTP-Sperren und echte Variantenkonflikte bleiben erhalten.

`metadata.compatibilitySource` darf auch bei anderen Herstellern genau ein geprüftes Zusatzoriginal für eine ausdrücklich benannte Beziehung „passend für MODEL“ / „compatible with MODEL“ liefern. Die zugehörigen Originale müssen eine ausdrückliche Kompatibilitäts- oder Zubehörzuordnung bestätigen. Gleiche Maße und bloße Modellnennungen reichen nicht. Quellenbindung und Hash-Schutz bleiben wie im bestehenden OBO-Weg erforderlich. Browserbelege und andere Kategorien bleiben vom Zusatzweg ausgeschlossen. [Regeln und Grenzen](PRODUKTPRUEFUNG.md#allgemeine-produktbelege-v18).


## Einstieg

1. edoku mit dauerhaften Datenordnern starten.
2. In Einstellungen → API & MCP einen eigenen Schlüssel mit benötigten Rechten und möglichst passender Projektbegrenzung erstellen.
3. [MCP-Client verbinden](CODEX_DOCKER_MCP.md) oder die [HTTP-API](API.md) verwenden. Schlüssel ausschließlich privat speichern.

Die GUI bietet einen Einrichtungsassistenten für Node-/Docker-Start und direkten Remote-Zugang, lesende Server-/Rechtediagnose und eine gruppierte Werkzeugübersicht mit kleinen Seiten. Die sitzungsgebundenen GUI-Hilfen erweitern keine API-/MCP-Berechtigungen; der Serverkatalog bleibt bei 61 Werkzeugen. Ein externer Client wird nicht automatisch verbunden oder als geprüft gemeldet. [Einrichtung und Prüfgrenzen](CODEX_DOCKER_MCP.md#diagnose-und-werkzeugübersicht).

## Remote-Transport

`POST /mcp` verwendet Streamable HTTP mit frischer MCP-Instanz je Anfrage, einschließlich zustandsloser 2025-Kompatibilität. Aktivierung nur durch Systemadmin, standardmäßig aus. HTTPS, feste öffentliche `APP_ORIGIN`, passende Host-/Origin-Header und ein aktiver API-Schlüssel sind Pflicht. Cookies sind kein Zugang. Ohne Parameter nur Lesen; `?access=write` bietet Schreibwerkzeuge zusätzlich an, sofern Server, Kontorolle und Schlüsselrechte passen. Jede Fachoperation prüft Rechte und Projektgrenzen erneut über die interne API. Keine neuen Freigaberechte.

Höchstens 256 KiB pro Anfrage, keine Kompression oder JSON-RPC-Batches. Höchstens acht gleichzeitige Anfragen insgesamt und zwei je Benutzer; abgebrochene Aufrufe belegen ihren Platz bis zum Ende der Werkzeugarbeit. GET/DELETE/OPTIONS liefern 405 (nach Authentifizierung), keine dauerhaften Sitzungen oder Hintergrund-Abonnements. API-Fehler und veraltete Versionen dürfen nicht durch blindes Wiederholen von Schreibaufrufen übergangen werden.

Der erste Remote-Abruf von `tools/list` liefert den vollständigen Metadatenkatalog mit einer festen Grenze von 128 KiB (61 Werkzeuge im erlaubten Schreibmodus, sonst 22). Ein zu großer Katalog scheitert ausdrücklich mit `TOOL_CATALOG_LIMIT`, statt Funktionen still auszulassen. Clients brauchen dafür keine Folgeseiten. Bereits erhaltene gültige Cursor bleiben klein paginiert nutzbar. Der lokale STDIO-Katalog und die kompakten Projekt-/Werkzeugantworten behalten ihre bisherigen Größenlimits.

Hersteller-PDFs weiterhin über Produktseite und verlinkte Original-PDF-Adresse prüfen/vorschlagen. Remote-Aufrufe mit `filePath` werden abgewiesen; der Server gibt keinen lokalen Dateiordner frei. Kein allgemeiner Remote-Dateiupload und kein OAuth. Client muss URL und Bearer-Header unterstützen. [Einrichtung und Proxy](CODEX_DOCKER_MCP.md#remote-mcp-auf-dem-vps).

## Aufgabensteuerung für einen Agenten

Aufgabenvertrag **2.11** gleicht historische Strukturziele lesend mit heute vorhandenen Wegen ab (`structureRouting`, Detailzuordnung in `structure.reconciliations`). Eindeutig bestehende Listen und unterstützte Felder erzeugen keinen technischen Strukturblocker mehr. Das ist eine Routingentscheidung, **keine** Bestätigung von Listeninhalt, Materialimport, Ausführung oder Unterlagenvollständigkeit. Fehlende/mehrdeutige Strukturen bleiben gesperrt. Alte Fragen, Antworten, Belege und Fortschrittslücken werden nicht umgeschrieben. Wandbauart einer alten Brandschutz-Materialfrage lässt sich nur bei genau einem tatsächlichen Schott auf dessen `wallType` verweisen; mehrere Schotts werden nicht geraten.

Ab API **3.25.0** / MCP **3.26.0** unterstützt `edoku_propose_document` optional `metadata.compatibilitySource={model, manufacturerPageUrl, sourceUrl}`. Dies ergänzt für den streng begrenzten OBO-GK-Oberteilfall ein zweites Herstelleroriginal. Beide Produktseiten, veröffentlichte PDF-Links, Artikel und explizite System-/Maßangaben werden geprüft. Die Quellenprüfung V17 speichert die Prüfsumme des Zusatzoriginals, zeigt dessen Quelle bei der Einzelprüfung und sperrt eine geänderte Zusatzdatei bei der späteren Übernahme. Das Zusatzoriginal wird nicht automatisch als weiterer Anhang übernommen. Browserbelege, andere Kategorien und nicht unterstützte Kompatibilitätsfälle sind für diesen Zusatzweg gesperrt. [Prüfgrenzen](PRODUKTPRUEFUNG.md#quellen-und-kompatibilitätsbelege-v17).

Nur tatsächlich behobene ältere ISOLED-Quellensperren und passende OBO-Kompatibilitätsfälle werden einmal wieder bearbeitbar. Der OBO-Folgeauftrag heißt `RESEARCH_COMPATIBILITY_EVIDENCE` und fordert ausdrücklich den Zusatzbeleg; nicht dasselbe Einzel-PDF unverändert prüfen. Nenn-/Innenmaßkonflikte bleiben echte Artikelentscheidungen mit Belegabgleich. HTTP-Sperren werden nicht durch ein Versionsupdate aufgehoben. Korrigierte ISOLED-Quellenfälle mit bislang unbestätigter Artikelnummer führen ausdrücklich zu `FIND_ARTICLE_CANDIDATES` statt zur Wiederholung einer PDF-Prüfung des bloßen Beschreibungstexts.

Ab API 3.24.0 / MCP 3.25.0 zählen beantwortete Strukturwünsche ohne unterstützten Abschluss-/Bearbeitungsvorgang als `STRUCTURE_RECONCILIATION_REQUIRED` mit technischer Zuständigkeit. Ein reiner Lesehinweis ist keine unabhängig ausführbare Agentenaufgabe. Antworten und Ziele bleiben unverändert gespeichert; weder Materialquelle noch fachliche Erfüllung werden daraus erfunden. Andere Aufgaben bleiben bearbeitbar, zurückgestellte Fragen werden nicht erneut gestartet.

Einzelne Statusprobleme besitzen einen zusammengesetzten `key`. Diesen unverändert als **issueKey** mit `section=issues` an `edoku_documentation_status` übergeben; kompakte Antworten liefern dafür `contextRead`. Der gezielte Abruf ist projektgebunden und weiterhin lesend. `entryId` bleibt dem bestehenden Anforderungsabruf mit `section=requirements` und Auftragskennung vorbehalten. Die beiden Zielparameter dürfen nicht kombiniert werden. Kleine Seiten und bisherige Antwortgrenzen bleiben verbindlich.

Ab Aufgabenvertrag **2.9** zählen nicht ausführbare Validierungen als konkrete Blocker mit Zuständigkeit und Detailabruf. Sie erzeugen keinen dauerhaften `RESOLVE_VALIDATION`-Auftrag. `alternativeActions` nennt bei Bedarf höchstens zwei weitere kompakte Aufgaben. Fragen je Artikelziel speichern; nur ihre Darstellung im Chat bündeln. Bereits registrierte Fragen werden nicht erneut angelegt (`execution.questionBatch.tool=edoku_record_chat_decision`).

`edoku_datasheet_coverage` lässt sich mit **listId und position gemeinsam** gezielt lesen. So sind alte Quellen und Fehlversuche ohne interne Kennungsberechnung erreichbar. `documentation_status.counts.questions` zählt offene erforderliche Nutzerfragen; `suggestedQuestions` zusätzliche Systemvorschläge.

Für eine historische Herstellerkorrektur bei gleichem Typ und stabiler Geräteposition liefert edoku zunächst eine zielgebundene Bestätigungsfrage zu altem und neuem Hersteller. Nach einer eindeutig positiven gespeicherten Chatantwort folgt der vollständige Korrekturaufruf. `edoku_correct_requirement_devices` benötigt zusätzlich `input.manufacturerCorrection.questionId`, aktuelle Auftrags-/Projektversion und den unveränderten Originalbeleg. Andere Typen/Positionen, unklare oder negative Antworten sowie freigegebene Anforderungsbezüge bleiben geschützt. Vorheriger Bezug und Bestätigungsquelle bleiben in der Historie; keine Geräte- oder Dateifreigabe wird geändert.

Der Agent beginnt mit `edoku_next_action` im standardmäßig kompakten Modus. edoku liefert vorhandene Informationen, offene Aufgaben und die Ausführungsentscheidung. Bei `continue` unabhängig lösbare Aufgaben weiterbearbeiten; offene Dateifreigaben blockieren andere Artikel nicht. Verbleibende notwendige Rückfragen thematisch bündeln. Benutzerstopp und vereinbarte Budgets bleiben verbindlich.

Bei einer neu mitgegebenen Liste zuerst `material.intake` beachten: die neue Quelle über `edoku_record_material_import` erfassen und dann mit dem Bestand abgleichen. `legacy_inventory` bezeichnet vorhandene Geräte, nicht den Nachweis eines Imports dieser Liste. Ohne neue Liste wird der vorhandene Bestand weiterverwendet.

Materialquelle und Artikelzuordnung getrennt belegen. Zuerst gespeicherte Fakten, vorhandene Geräte und freigegebene Unterlagen nutzen. Neue Chatentscheidungen über `edoku_record_chat_decision` mit tatsächlichem Benutzerbeleg speichern; Vermutungen, Einbaudaten oder Freigaben nicht erfinden. Details nur gezielt nach Abschnitt/Ziel und in kleinen Seiten abrufen. Unveränderte große Antworten nicht wiederholt laden.

Projektbezogene Materialausschlüsse vor Übernahme und Recherche berücksichtigen. Quellenfehler und bekannte Blocker ohne neue Anhaltspunkte nicht wiederholt prüfen. Mehrdeutige Artikel offenlassen und unabhängige Aufgaben fortsetzen.

## Feinere Materialauswahl ab API 3.30.0 / MCP 3.31.0

Die ursprüngliche feinere Materialauswahl verwendete `documentation_material_exclusions_v2` (aktuelle Erweiterung V3 siehe oben). Die bisher erforderlichen Werte `connectionTerminals`, `cablesAndWires`, `fasteningMaterial` bleiben gültig. Neue optional übergebene Werte: `distributionTerminals`, `screwFuses`, `cableLugsAndConnectors`, `switchMaterial`, `installationSystems`, `smallConsumables`. `true` nimmt die Gruppe aus neuer Übernahme/Recherche und der nicht persistierenden Projektion erzeugter Gerätelisten aus. Der kompakte Plan liefert die vollständige wirksame Auswahl; neue Fachgruppen müssen gezielt eingestellt werden. Werkzeuge und bestehende Versions-/Belegschutzregeln bleiben unverändert.

Bei alten gespeicherten Regeln folgt `distributionTerminals` dem bisherigen Klemmenwert: die frühere Verbindungsklemmenregel umfasste auch Reihen-/Durchgangsklemmen. Andere neue Gruppen sind zunächst falsch. Nach ausdrücklicher Auswahl lassen sich beide Klemmenarten unabhängig steuern. Ältere Clients, die nur drei Werte senden, behalten neuere Gruppenwerte bei. Erst echte Auswahländerungen speichern Materialregelversion 2 und Vorher-/Nachher-Historie; Lesen migriert keine Daten. Manuell ausgenommene einzelne Verbrauchsteile bleiben ausgenommen und haben keinen scheinbar abschaltbaren eigenen Checkboxwert.

Schraubsicherungen sind getrennt von Schutzautomaten und Sicherungslasttrennschaltern. Kabelschuhe/Pressverbinder sind getrennt von Verbindungs-/Verteilerklemmen. Verlegesysteme sind eine eigene Gruppe; die Befestigungsmaterialregel nimmt keine tragenden Systemkomponenten allein aufgrund eines Zubehörworts aus. Brandschutz-/Funktionserhaltsysteme und ihre allgemeinen Pflichten werden nicht über diese Materialgruppen aufgehoben. Unklare Artikel bleiben relevant. Bestehende Dateien/Dateientscheidungen bleiben unverändert, auch bei späterer Änderung einer Auswahl.

## Fortschritt und eindeutige Wartegründe

Ab API **3.29.0** / MCP **3.30.0** gilt `documentation_inputs_v3`: `progress.scope.known` ist erst wahr, wenn Leistungsbereiche gewählt und eine Materialquelle vollständig erfasst (`recording=complete`, Zeilenzahl vollständig) oder relevante Geräte/Schotts vorhanden sind. Manuelle Geräteeingabe benötigt keinen MCP-Import. Leere Listen, leere Schottvorlagen, ausgeschlossene Positionen und historische Muster reichen nicht aus. `scope.missing` nennt `service_areas` und/oder `materials_or_inventory`, `scope.label` den Anzeigetext. Bei unbekanntem Umfang bleibt `percent=null`, `complete=false`; `data` und `documents` behalten ihre tatsächlichen Teilzähler. Clients müssen den nullable Wert beachten und dürfen keinen Gesamtbalken anzeigen. Nach Erfassung des Umfangs gilt die bisherige Gewichtung. Auch bei vorhandenen Projekten wird der Umfang lesend aus dem aktuellen Bestand abgeleitet; kein neues Bestätigungsfeld und keine Migration.

Aufgabenvertrag **2.9** enthält `progress` in `edoku_next_action` und in den Statusantworten. `data` zählt erforderliche Projekt-/Geräteangaben, Materialquelle/-zuordnung und belegte Voraussetzungen; `documents` zählt freigegebene Datenblätter und weitere geltende Pflichtunterlagen. Ausgenommene Materialien und historische Muster begründen keine neue Pflicht. Vorschläge zählen erst nach echter manueller Freigabe als erledigt. `review.pending` nennt alle offenen Dateientscheidungen.

Der Gesamtwert gewichtet Angaben und Originalunterlagen zu gleichen Teilen, sofern Originale erforderlich sind; sonst zählt der Angabenstand. Ohne vollständige Angaben, notwendige Belege und abgeschlossene Dateiprüfung bleiben 100 Prozent ausgeschlossen. Nicht erfüllte Pflichten werden durch Rundung nicht versteckt. Die Zähler folgen dem aktuellen Umfang und können bei neuen Artikeln oder Anforderungen sinken. Erzeugte PDFs, Deckblätter und Inhaltsverzeichnisse zählen ausdrücklich nicht (`exportAffectsProgress=false`). Technische Ausgabe und fachliche Abnahme bleiben separate Statusangaben.

Die Rückfragenzählung aus `documentation_inputs_v2` bleibt in V3 erhalten: Rückfragen zählen nach eindeutigen fachlichen Zielen. Bereits in Material-, Pflichtfeld-, Fakten- oder Unterlagenprüfungen enthaltene Ziele bekommen keine zusätzlichen Fragepunkte. Das Aufteilen derselben Sammelfrage ändert den Fortschritt nicht. Nicht anderweitig erfasste Ziele und alte Fragen ohne Ziele bleiben konservativ offen. Der Gesamtwert wird einmal aus den ungerundeten Teilverhältnissen gerundet. Offene erforderliche Antworten verhindern weiterhin 100 Prozent.

`blockers.counts` unterscheidet Technik, Quellen, Identität und Bezüge; `blockers.next` liefert einen konkreten gezielten Detailabruf, technische Ursachen zuerst. Sind keine unabhängigen Aufgaben oder echten Rückfragen mehr übrig, nennt `execution.stopReason` `technical_blockers` oder `source_blockers` und `nextAction.code=REPORT_BLOCKERS` die Zuständigkeit. Eine gleichzeitig wartende Dateifreigabe verdeckt diese Ursachen nicht. Einmal konkret berichten; im Doku-Lauf keinen Softwareumbau beginnen. Nur mit neuer belegter Quelle/Artikelinformation oder tatsächlich behobener Prüfsperre über den bestehenden Recherchevorgang `outcome=retry` wiederaufnehmen. Eine unveränderte Fehlerquelle nicht in Schleife erneut prüfen. Offene Dateien bleiben separat in der GUI prüfbar.

Bei `continue` die unabhängige Folgeaufgabe ohne erneute Weiter-Erlaubnis bearbeiten. Die aktualisierte `continuation` eines Schreibaufrufs verwenden; nur bei `refresh_required`, Versionskonflikt oder neuer Änderung kompakt nachlesen. Bei unverändertem Checkpoint keine Vollabrufe oder künstliche neue Recherche starten.

## Materialausnahmen mit Benutzerbeleg

`edoku_record_material_import` ergänzt bei `operation=resolve` drei manuelle Abschlussarten:

| disposition | Bedeutung |
| --- | --- |
| `not_used` | Artikel laut Benutzer nicht verwendet |
| `out_of_scope` | ausdrücklich vom Dokumentationsumfang ausgenommen, etwa Verbrauchsteile oder anlagenfremde Prüfmittel |
| `material_only` | Quellposition behalten, ohne Geräte-/Unterlagenpflicht in dieser Dokumentation, etwa separat dokumentierte Laufkarten |

`excluded` bleibt ausschließlich den automatischen projektbezogenen Materialregeln vorbehalten. Eine manuelle Ausnahme ändert diese Regeln nicht und entfernt weder Geräte noch Dokumente.

Vorher die tatsächliche Chatantwort über den regulären Entscheidungsvorgang speichern. Der Abschluss benötigt zusätzlich `assistant:read`, `userDecision={jobId,jobVersion,questionId}`, pro Zeile einen konkreten `reason` und den unveränderten Originalbeleg in `evidence.sourceQuote`. Die beantwortete Frage muss genau das Materialziel `(importId,rowId,field=assignment)` enthalten. Ein Batch umfasst höchstens 20 Zeilen derselben beantworteten Frage; Fehler brechen das gesamte Paket ab. Der kompakte Folgeplan nennt `userDecision` und einen gezielten Frageabruf.

edoku prüft Projekt, Auftragsversion, aktuellen Fragebeleg und Zeilenziel. Zurückgestellte Antworten und bekannte Unbekannt-/Nachreichungsantworten schließen nichts ab; eine neuere Antwort kann nicht mit einem alten Beleg überschrieben werden. Die fachliche Auslegung einer frei formulierten Antwort bleibt Aufgabe des Agenten; die technische Belegprüfung ersetzt diese Auslegung nicht. Passende aktive Geräte verhindern den manuellen Ausnahmeabschluss. Deren tatsächliche Entfernung hat einen eigenen gesonderten Löschablauf.

Quelltext, Artikelangaben und Historie bleiben erhalten. Ein veralteter Quell-Gerätezeiger wird beim Abschluss archiviert; das reale Gerät bleibt unverändert. Identische Wiederholungen erzeugen keine neue Revision. Ein gespeicherter Ausnahmeabschluss kann nur mit einem neuen tatsächlichen Benutzerbeleg separat über `resolve`/`resume` wiederaufgenommen werden. Die gezielte Belegabfrage `edoku_material_import` mit `section=decision`, `rowId` und optional `importId` benötigt ebenfalls `assistant:read`. Ausgabe bleibt begrenzt. Abgeschlossene Zeilen erzeugen keine erneute Zuordnungsfrage; alte Frage-/Wartehistorien bleiben gespeichert und erscheinen nach erledigtem Ziel nicht mehr als aktuelle Sperre.

Bestehende Antworten werden beim Update nicht automatisch in Abschlüsse umgedeutet. Bestehende Materialausnahmen lassen sich anschließend belegt und gezielt anwenden. Neue Dateien bleiben ausschließlich manuell einzeln freizugeben.

## Stabile Gerätebezüge und Reparatur

Ein Gerät wird weiterhin durch `listId` und die unveränderliche positive `position` identifiziert. Die Array-Reihenfolge ist keine Gerätekennung. GUI-Speichern und Sortieren nummerieren bestehende Zeilen nicht neu. Neue Zeilen erhalten eine Kennung oberhalb der gespeicherten Nummernreserve; Löschen, Wiederherstellen und Vorlagenanwendung setzen diese Reserve nicht zurück. Produktänderungen bleiben prüfpflichtig. Bestehende Projekte werden beim Start nicht umgeschrieben.

`edoku_repair_document_references` bietet zuerst `mode=preview`: Der Server sucht ausschließlich eindeutige aktuelle Gerätepositionen, die das bereits freigegebene Original tatsächlich verknüpfen und in Hersteller, Typ und vorhandener Variante übereinstimmen. Gleiche Artikel allein reichen nicht als Beweis einer physischen Geräteinstanz. Eine Vorschau umfasst höchstens drei Reparaturen und nennt verbleibende Änderungen bzw. Blocker.

Die Vorschau benennt jede Aktion: `rebind` korrigiert eine eindeutige Altposition, `remove_duplicate` entfernt nur einen redundanten Bezug und nennt den bereits gültigen `keepIndex`. Ein fehlender oder widersprüchlicher Anker, mehrere mögliche Geräte oder mehrere verschiedene alte Instanzen mit demselben Ziel bleiben gesperrt. Auch ein an der alten Position noch vorhandenes gleichartiges Gerät wird nicht mit einer anderen Instanz zusammengeführt. Die Mehrdeutigkeitsprüfung erfolgt vor der Begrenzung auf drei Aktionen; kleine Folgepakete umgehen keine Sperren.

`mode=apply` benötigt den aktuellen ETag, `input.previewToken` und einen tatsächlichen Beleg in `input.evidence`. Vor der atomaren Korrektur werden Originalfreigabe, Dateigröße und SHA-256 erneut geprüft. Nur die ausgewählten aktuellen Anhangsbezüge ändern sich; vollständige vorherige/nachherige Bezüge, ausgewählte Aktionen und Begründung bleiben im Projektprotokoll, die ursprüngliche Dateientscheidung unverändert. Kein neuer Dateieingang und keine Freigabe. Neue oder geänderte PDF-Bytes benötigen weiterhin einen neuen manuellen Vorschlag. Mehrdeutige oder unbelegte Zuordnungen bleiben gesperrt.

## Blocker und kompakte Folgeaufgaben

API/MCP 3.13.0 unterscheidet konkrete HTTP-, PDF-Link- und Vorschlagskonflikte vor alten generischen Variantenhinweisen. Eine technische Sperre ist keine Aufforderung, Maße oder Einbaudaten zu erfinden. Bei einer ausdrücklich vom Benutzer ausgenommenen Position kann `edoku_patch_device_position` die interne `kategorie` auf **Verbrauchsmaterial (nicht dokumentieren)** setzen; die tatsächliche Benutzerentscheidung zuvor speichern. Ein solcher Einzelverzicht wirkt auf Recherche, Anforderungen und neu erzeugte Listen, erhält jedoch Originalposition, Dateien und Freigaben. Keine globale Ausnahme für alle Sicherungen und keine neue Dateiübernahme.

Bei einem zurückgezogenen Original bleibt eine unveränderte Wiederholung zurückgezogen. Ein tatsächlich anderer, gültiger Gerätebezug kann mit `metadata.expectedJobVersion` einen neuen offenen Vorschlag mit eigener Kennung erzeugen. Alte Metadaten, Rückziehbeleg und Sichtungsnachweise bleiben erhalten; sie gelten nicht für den neuen Vorschlag. Nur eine andere Beschriftung reicht nicht. Bestehende Installationen benötigen dafür den ausdrücklich auszuführenden [Vorschlagsspeicher-Upgrade](UPDATE.md#vorschlagsspeicher-für-zurückgezogene-originale); ohne diesen Schritt bleibt der Vorgang mit `PROPOSAL_STORAGE_UPGRADE_REQUIRED` gesperrt. Freigegebene/abgelehnte und weiterhin offene Originale behalten den bisherigen Konfliktschutz.

`edoku_datasheet_coverage` liefert bei technischen Sperren und Nichtfunden einen `blocker` mit `code`, `kind`, `owner`, `resumeWhen` und `repeatWithoutNewEvidence=false`. Eine fehlende Herstellerfreischaltung oder Dateigrößengrenze ist kein fachlicher Nichtfund. Der kompakte Plan fasst Ursachen unter `blockers` zusammen; unabhängige Aufgaben bleiben bearbeitbar. Reine Produktmaße werden nicht zur Umgehung einer Prüfung geändert.

Ein Artikel lässt sich mit `articleId`, eine Listenposition mit `position` gezielt lesen. Aufgaben liefern passende `contextRead`-Aufrufe; vollständig bekannte nächste Werkzeugaufrufe stehen unter `call`. Für externe Recherche fehlen Herstellerseite und PDF-Link weiterhin bewusst, bis der Agent sie tatsächlich ermittelt hat.

HTTP-Clients können bei Projektänderungen `Prefer: return=next-action` senden. Bei ausreichenden Leserechten enthält die erfolgreiche Antwort zusätzlich eine größenbegrenzte `continuation` mit aktuellen Versionen, Checkpoint, Ausführungsentscheidung und nächster Aufgabe. Der MCP-Adapter fordert dies standardmäßig an. Den Folgeplan direkt nutzen; keinen identischen Statusabruf anschließen. Reine Fortschrittsmeldungen benötigen keinen neuen Plan. Bei zu großer Antwort oder fehlgeschlagener Planberechnung bleibt der erfolgreiche Änderungsbeleg erhalten und ein gezielter `refresh_required`-Aufruf wird geliefert. Fehlende Leserechte liefern keine zusätzlichen Projektdetails. Keine serverseitige Tokenabrechnung oder garantierte Tokenersparnis.

## Tatsächliche Schotts erfassen

Die Anhangskategorien unterscheiden `Fotos` und `Brandschottungsfotos`. `edoku_patch_attachment` kann ein noch nicht verknüpftes Bild umkategorisieren; PDFs in diese Bildkategorien werden abgewiesen. Ein mit einem Schott verknüpftes Bild darf nicht als normales Foto umgeordnet werden (`FIRESTOP_PHOTO_LINKED`). Beim Umbenennen folgen bestehende Schottverweise dem Dateipfad, einschließlich älterer Mehrfachbezüge; die Kategorie allein ordnet kein Bild einem Schott zu. Neue Dateien benötigen weiterhin manuelle Einzelprüfung. [Fotoarten und PDF-Verhalten](BEDIENUNGSANLEITUNG.md#fotos-und-brandschottungsfotos).

`edoku_add_firestop` legt im bereits aktivierten Leistungsbereich **Brandschutzabschottungen** einen eigenen Einbau an. Vorher vorhandene Schotts über `edoku_get_section(section=firestops)` klein paginiert abgleichen; einzelne Einträge mit `entryId` lesen. Materialposition und tatsächliches Schott sind getrennte Datensätze. Aus einem verwendeten Artikel entstehen weder automatisch Schotts noch bestätigte System- oder Einbaudaten.

Anlage benötigt `projectId`, aktuellen starken `etag`, stabilen `requestId`, `values` und tatsächlichen `evidence={sourceLabel,sourceQuote}`. Derselbe Schlüssel mit identischem Inhalt liefert die ursprüngliche Kennung; andere Inhalte ergeben Konflikt. Eine technische `id` wird erzeugt und ist keine am Bau vorhandene Schottkennung. Nicht blind nach Verbindungsfehlern mit einem neuen Schlüssel wiederholen. Teiländerungen über `edoku_patch_firestop(projectId,entryId,etag,values,evidence)`; identische Werte erzeugen keine neue Projektrevision oder Fachhistorie.

Bestandsfelder heißen wie in der GUI: `geschoss`, `raum`, `bauteil`, `abschottungssystem`, `hersteller`, `system`, `zulassung`, `feuerwiderstand`, `medium`, `anzahl_kabel`, `durchmesser`, `ausfuehrungsdatum`, `monteur`, `bemerkung`. Exakte Systembezeichnung separat von Produkten führen; beispielsweise ZZ330 als `components` erfassen, ohne dadurch ein bestimmtes Abschottungssystem zu bestätigen. Zusätzliche strukturierte Angaben: `wallType`, `wallThicknessMm`, `openingWidthMm`, `openingHeightMm`, `sealDepthMm`, `fireResistanceMinutes`, `components`. Maße sind positive Zahlen in Millimetern; unbekannte Angaben auslassen bzw. bei einer belegten Korrektur nullable Zahlen auf `null` setzen. Datum leer oder tatsächlich bestätigtes ISO-Datum `YYYY-MM-DD`.

HTTP: `POST /projects/{projectId}/firestops` mit `If-Match` und `Idempotency-Key`, `PATCH /projects/{projectId}/firestops/{entryId}` mit `If-Match`, `GET` derselben Einzeladresse. Schreibrecht `projects:write`, Lesen `documents:read`; Benutzer- und Projektgrenzen gelten weiter. Schreibantworten liefern nur technische Kennung und Änderungsstatus, optional die kompakte Folgeaufgabe. Unbekannte Legacy-Felder, Fotos und andere Schotts werden nicht ersetzt. Beleg und vorherige/geänderte Werte bleiben intern in der Projekthistorie `firestopChanges` erhalten; keine Quellenbemerkungen werden dafür in das Schott-PDF geschrieben.

Die GUI erhält zusätzliche strukturierte API-Felder beim regulären Speichern; sie bietet dafür noch keine eigenen Eingabespalten. Fotozuordnung, Aktivierung/Inaktivierung und Löschen bleiben außerhalb dieser beiden Schreibwerkzeuge. Keine Datei wird dadurch vorgeschlagen, übernommen oder freigegeben; eine vollständige Übereinstimmungsbestätigung und fachliche Anlagenprüfung sind getrennte Aufgaben.

## Herstellerunterlagen und Dateivorschläge

### Browser-Originale mit beobachtetem Quellenbeleg

API 3.23.0 / MCP 3.24.0 ergänzt `metadata.browserSource`: `kind=browser_capture_v1`, `capturedAt` (ISO-Zeit), `pageUrl`, `pdfUrl`, `pdfSha256` und `pageHtml`. Der HTML-Ausschnitt umfasst ausschließlich tatsächlich beobachteten Produktkopf, eigenen Artikel-/GTIN-Block und veröffentlichten Original-Link; keine erfundenen Überschriften, Cookies, Skripte oder Loginformulare. Maximal 12.000 UTF-8-Bytes und für neue Einreichungen höchstens 24 Stunden alt; Zukunftstoleranz fünf Minuten. PDF-Hash und beide URLs müssen exakt zur übergebenen unveränderten Originaldatei bzw. zu den Metadaten passen. Beide Adressen benötigen öffentliche HTTPS-Ziele, denselben Ursprung und einen registrierten Hersteller-Publisher.

Ein solcher Beleg stammt vom authentifizierten Client. **Er ist kein unabhängig vom Server bestätigter Herkunftsnachweis und keine kryptografische Bestätigung der Herstellerseite.** edoku prüft Quellenbindung im Ausschnitt, Hash, Datei, Herstellerkennung, exakte Artikel und vorhandene Varianten lokal. Unklare Treffer bleiben gesperrt. Die getrennte Herkunftsklasse `client_browser_observation` und `manualSourceReviewRequired=true` werden gespeichert und kompakt ausgegeben; HTML erscheint nicht in Standardantworten oder ungefiltert in der GUI. Der Serverbeleg bindet Originalbytes, Beobachtung und aktuelle Geräteziele, ohne den normalen Download-/Prüfcache zu ersetzen.

Lokal: `edoku_propose_document` mit `filePath` im freigegebenen Eingangsordner und vollständigem `metadata.browserSource`. `mode=check` prüft ohne Vorschlag; Standard `propose` erzeugt ausschließlich pending. HTTP verwendet `POST .../documents` als bestehenden Multipart-Upload mit `metadata`, `file` und optional `mode=check|propose` (200 bei reiner Prüfung, 201 bei Vorschlag). Der JSON-Herstellerdownload allein genügt ohne Originalbytes nicht. Remote-MCP erhält keinen lokalen Dateizugriff; Browseroriginale lassen sich dort nur über einen separaten regulären HTTP-Multipart-Upload übergeben.

Die GUI kennzeichnet die Herkunftsklasse deutlich und verlangt je Datei zusätzlich „Browserquelle und Original-Link selbst geprüft“. Ohne diese ausdrückliche Bestätigung und die vorhandene Dateisichtung ist keine Übernahme möglich. Auch spätere Prüfung verwendet exakt das gespeicherte Original und den unveränderten Beleg; ein geänderter Beleg oder geänderte Ziele erfordert einen neuen Vorschlag. Das ursprüngliche Aufnahmealter bleibt in der Historie erhalten. Bestehende Quellen-/Dateifreigaben werden nicht umgeschrieben. Es gibt weiterhin kein API-/MCP-Freigabewerkzeug.

Öffentliche HTML-/PDF-Abrufe verwenden passende Medientypen und eine ehrliche edoku-Versionskennung. Eine ausdrücklich gemeldete Browser-Zugriffsprüfung liefert `SOURCE_ACCESS_CHALLENGE` mit tatsächlichem HTTP-Status und technischer Zuständigkeit, ohne Benutzer-Rückfrage oder automatische Wiederholung. Kein neuer Eingabeparameter und keine Quellenfreischaltung: Artikel-/Variantenprüfung und manuelle Einzeldateifreigabe bleiben verbindlich. [Abrufregeln und Grenzen](PRODUKTPRUEFUNG.md#öffentliche-herstellerabrufe-und-browser-zugriffsprüfung).

Produktprüfung V13 und Herstellerlinkprüfung V3 ergänzen eindeutig gebundene Produktkopf-/Artikeltabellen sowie weitere Originalkennzeichnungen. Passende ältere technische Sperren werden in der berechneten Sicht einmal wiederaufgenommen; aktuelle oder bekannte echte Konflikte bleiben offen. Unspezifische Prüffehler und unlesbare PDF-Texte erhalten technische Zuständigkeit. Bei HTTP-Fehlern kann `sourceFailure={code,httpStatus}` den tatsächlich erhaltenen Status nennen; es werden keine Statuswerte geschätzt. Auch blockierte Linkabrufe liefern `resolution` mit Zuständigkeit und nächstem Schritt. Rechte, Antwortgrenzen und manuelle Einzelprüfung bleiben unverändert.

Hersteller-Produktseite ermitteln, dort verlinktes Original-PDF verwenden und durch edoku auf Artikel-/Variantenpassung prüfen lassen. Linkermittlung und Produktprüfung ersetzen keine manuelle Übernahme. [Prüfablauf](PRODUKTPRUEFUNG.md).

Dateien werden ausschließlich vorgeschlagen. Erst tatsächliche Sichtung und manuelle Einzelbestätigung in der GUI übernehmen sie. API und MCP haben kein Freigabewerkzeug. Ein Agent kann gegenstandslose offene Vorschläge mit Begründung und Beleg zurückziehen; das ist weder eine Benutzerablehnung noch eine Freigabe. Bereits getroffene Dateientscheidungen bleiben geschützt.

## Versionen, Konflikte und Grenzen

Schreibaufrufe benötigen die im Vertrag genannten Projekt-/Auftragsversionen; geeignete Operationen zusätzlich Wiederholungsschlüssel. Ein Versionskonflikt erfordert einen frischen gezielten Stand, kein blindes Wiederholen. Gezieltes Löschen/Wiederherstellen und vollständiger Projektreset haben eigene Vorschau-, Bestätigungs- und Sicherungsbedingungen und benötigen einen ausdrücklichen Auftrag.

Die tatsächlichen Software-, API- und MCP-Versionen stehen unter Einstellungen → System. OpenAPI 3.1.0 bezeichnet das Format und ist keine API-Version. Lokaler Adapter und Online-API sind unterschiedliche Verbindungen; entfernte API-Verbindungen benötigen HTTPS. Der optionale direkte Remote-MCP-Endpunkt ist davon getrennt und benötigt HTTPS/Bearer; OAuth wird nicht angeboten.

[HTTP-Handbuch](API.md) · [Architektur](TECHNIK.md) · [Tests](TESTS.md) · [Sicherheit](SICHERHEIT.md).

## Automatische Brandschutzpflichten

Ab API/MCP 3.14.0 berechnet edoku die Pflichtunterlagen selbst (Aufgabenvertrag 2.4, Regel `firestop_documents_v2`). Ein aktiver Leistungsbereich Brandschutzabschottungen benötigt eine ausgefüllte Übereinstimmungsbestätigung sowie je tatsächlichem System Montageanleitung und Zulassungs-/Prüfnachweis. Bei bestätigten Brandschutzkanälen oder elektrischem Funktionserhalt gelten getrennte Systemgruppen mit passender Errichter-/Übereinstimmungsbestätigung, Anleitung und Systemnachweis. Die Produktregel ist herstellerunabhängig; die fachlich passende Nachweisart richtet sich weiter nach dem tatsächlichen System.

Für Kanäle/Funktionserhalt müssen `fireProtectionKind` und `installationStatus=confirmed` als belegte aktuelle Gerätefakten im Auftrag vorliegen. Materialtexte, Testannahmen oder Herstellerklassifizierung bestätigen keinen Einbau. System-, Montage- und Einbaudaten werden gezielt über die Faktensteuerung geklärt; Wandmaße einer Abschottung werden nicht für einen Kanal abgefragt.

`edoku_next_action`, Auftragsabruf und Dokumentationsstatus verwenden dieselben automatisch ergänzten Anforderungen. Der Agent muss keinen `DEFINE_FIRESTOP_REQUIREMENTS`-Schritt mehr ausführen. Unbekannte Systeme sperren die davon abhängigen Unterlagen; unabhängige Datenblätter und andere Aufgaben bleiben bearbeitbar. Die bereits geltende System-PDF-Prüfung bleibt verbindlich.

Abrufe schreiben keine Daten. Neue Aufträge, ausdrückliche Auftragsänderungen und neue verknüpfte Dateivorschläge halten die berechneten Kennungen innerhalb ihrer Transaktion fest. Systemwechsel oder Bereichsdeaktivierung löschen keine alten Anforderungen oder Dateientscheidungen: alte Systempflichten sind im Status nicht anwendbar, die neuen gelten separat. Geschlossene Aufträge werden beim Lesen nicht nachträglich erweitert. Geänderte Pflichtidentität verändert die Auftragsversion; widersprüchliche Kennungen und mehr als 100 Anforderungen werden mit Konflikt abgewiesen, statt Bestandsdaten zu überschreiben.

Vorlagen und unvollständige Entwürfe erfüllen keine Pflicht. Auch automatisch abgeleitete Anforderungen erzeugen keine Dateien, Sichtung oder Freigabe: neue Dateien bleiben ausschließlich Vorschläge zur manuellen GUI-Einzelprüfung.

## Fehlende Angaben und technische Blocker

Ab API/MCP 3.15.0 und Aufgabenvertrag 2.5 benennt eine Faktenaufgabe `missingInformation` mit konkretem `key`, `subject`, aktuellem `state`, `owner` und `source`. Quelle ist je nach Beleglage `stored_answers`, `manufacturer_research` oder `user_answer`. Agenten nutzen diese Ziele und vorhandene Belege statt fehlende Felder aus Chatkontext zu erraten. Abhängige Aufgaben warten; unabhängige laufen weiter. Bestätigte Fakten werden nicht erneut erfragt.

Kompakte Produktprüfungen liefern zusätzlich `verification.resolution`: Zuständigkeit, Befundart, nächster Schritt, `askUser` und `missingFields`. Eine nicht unterstützte Maßtabelle ist ein technischer Befund (`PDF_DIMENSION_LAYOUT_UNSUPPORTED`, maintainer, askUser=false, missingFields=[]), keine Aufforderung, belegte Produktmaße erneut zu erfragen. `dimension_mismatch`/`dimension_table_conflict` bleiben ein Passungskonflikt; eine fremde Artikelseite bleibt unzulässig. Aktive technische Blocker werden vor unspezifischen Schlüsselworttreffern klassifiziert. Alle anderen Quellen- und Versionsschutzregeln bleiben verbindlich.

OBO-PLM-Datenblätter mit getrennten Beschriftungs-/Wertespalten werden nur bei bestätigter Herstellerverknüpfung und Artikelbindung geprüft. Die ausdrücklichen Millimeterwerte der identischen Artikelnummer müssen zur gespeicherten B/H/L-Folge und zum Stammdatenwert passen. Keine willkürliche Vertauschung, Toleranzannahme oder Datenänderung zur Umgehung. Die V10-Regel öffnet ausschließlich den passenden älteren V9-Maßbefund erneut; aktuelle oder fremde Sperren bleiben bestehen. Testpositionen erzeugen keine bestätigten Einbaudaten. Neue Dateien benötigen weiterhin manuelle GUI-Einzelfreigabe.

Bei gezielter Wiederaufnahme bleiben gespeicherte Originalquellen in der berechneten Sicht erhalten (`search.outcome=retry`). Der Arbeitsplan liefert `RETRY_DATASHEET_CHECK`, `reuseOriginal=true`, bis zu zwei kurze `priorSources` und den gezielten Detailabruf. Der Agent prüft das bereits gefundene Original erneut, statt dessen Suche zu wiederholen. Die gespeicherten Recherchebelege werden dabei nicht umgeschrieben.

## Gezielte Wiederaufnahme nach korrigierter Herstellerprüfung

`REFRESH_MANUFACTURER_LINKS` fordert mit einem vollständigen `call` einmal `edoku_find_manufacturer_documents` für den gespeicherten Herstellerartikel auf. Aktuelle veröffentlichte PDF-Links verwenden; eine alte unbestätigte Downloadadresse nicht blind wiederholen. Ohne passenden PDF-Link kann die Suche bis zu zwei `productPages` liefern: ausschließlich verlinkte HTTPS-Produktseiten desselben Ursprungs, deren URL und Beschriftung die exakte Zielkennung enthalten. Kein automatisches Gleichsetzen von Vorgänger und Nachfolger, keine Ausführung von Herstellerskripten.

Die berechnete Artikelsicht kann `search.outcome=retry` mit `retryKind=manufacturer_links` zurückgeben. Nur passende V10-Befunde werden durch die V11-Korrektur einmal wiederaufgenommen. Nichtfunde, unbestätigte Varianten, fremde Quellen und HTTP-Sperren werden nicht pauschal geöffnet. Originalbefunde und Freigaben bleiben gespeichert; ein neuer V11-Fehler benötigt neue Evidenz. Nach der neuen Prüfung den konkreten `verification.resolution.code` als `blockerCode` sichern, statt jede Ursache mit `VERIFICATION_BLOCKED` zu verdecken.

Ein expliziter gespeicherter Fehlercode hat Vorrang vor allgemeinen Texten. `PDF_LINK_UNCONFIRMED` ist zunächst vom Agenten anhand aktueller veröffentlichter Links zu bearbeiten. `SOURCE_UNREACHABLE` bleibt ein Quellenproblem. Eine tatsächlich fehlgeschlagene PDF-Texterkennung bleibt technisch zu klären. Neue Dateien weiterhin nur als Vorschlag zur manuellen Einzelprüfung.

## Einmaliger Quellen- und Artikelabgleich

Aufgabenvertrag **2.8** liefert für noch offene Quellen- und Identitätsfälle `recovery`: Befundfingerprint, Art des Abgleichs und `available` oder `exhausted`. Technische Sperren und bereits freigegebene, vorgeschlagene oder wiederverwendbare Originale erzeugen keinen solchen Auftrag. Neue normale Recherche und Wiederverwendung haben Vorrang. Eine offene Dateiprüfung sperrt den Abgleich nicht.

`DISCOVER_ALTERNATIVE_SOURCE` beziehungsweise `CHECK_ARTICLE_EVIDENCE` verlangt zuerst vorhandene Materialbelege und Antworten, dann höchstens zwei unterschiedliche Quellenwege. Das ist keine erneute Prüfung derselben PDF. Fehlt neue Evidenz, schließt `edoku_record_datasheet_search` mit `outcome=reviewed`, `reviewOf=recovery.fingerprint`, Grund, tatsächlich geprüften `sources` und Beleg den Abgleich ab. Der Server prüft Fingerprint, Projekt und ETag. Originalbefund und ursprüngliche Quellen bleiben unverändert; der Abschluss wird angehängt. Identische Wiederholungen schreiben keine zusätzliche Historie. Der Artikel bleibt fachlich offen und erzeugt keinen weiteren identischen Abgleich.

Nach erschöpftem Abgleich wird `retry` ohne neue Quellenadresse oder tatsächlich geänderte Prüfrichtlinie abgewiesen (`NEW_RESEARCH_EVIDENCE_REQUIRED`). Eine neue Adresse ist ein Recherchebeleg, noch kein Nachweis für die passende Datei; die reguläre Hersteller-/Artikel-/Variantenprüfung bleibt Pflicht. Neue fremde oder passende Quellen werden nicht automatisch freigegeben. `RESEARCH_REVIEW_CHANGED` fordert einen gezielten aktuellen Einzelbefund statt blinder Wiederholung.

## Bereits beantwortete Fragen und kleine Schreibbelege

Spätere zielgleiche Einzelantworten ersetzen im berechneten Ablauf die erledigten Teile älterer Sammelfragen. Nur ungelöste Teilziele werden noch angeboten. Originalfragen, Antworten und Historie werden beim Lesen nicht verändert. Ziele werden unabhängig von der Reihenfolge ihrer JSON-Felder verglichen. Später neu gestellte Bestätigungsfragen werden nicht durch ältere Antworten unterdrückt.

Neue zielbezogene Fragen können `intent=missing_information` für tatsächlich fehlende Werte beziehungsweise `confirmation` für eine bewusste Bestätigung nennen. Gefüllte Bestandsfelder erledigen ausschließlich die erste Art. Ältere Fragen bleiben ohne diese ausdrückliche Kennzeichnung konservativ; gefüllte Felder allein beseitigen keinen Variantenkonflikt. Erledigte Materialziele erzeugen weiterhin keine neue Frage. Die Prüfung entscheidet nicht automatisch, wie freie Benutzerantworten als Feldwerte auszulegen sind.

`POST .../answers` liefert ohne `Prefer` weiterhin den vollständigen Auftrag. Mit `Prefer: return=next-action` folgt ein kleiner Speicherbeleg mit Version, Antwort-/Überholungsanzahl und optionaler Folgeaufgabe. MCP verwendet diese Variante automatisch. Große Auftragsanweisungen und Dokumenthistorien werden dabei nicht erneut übertragen. Erforderliche Folgeanweisungen, Artikel und Recovery-Fingerprint bleiben in einer passenden `continuation` erhalten; bei Größen- oder Leserechtegrenzen bleibt ein expliziter gezielter Neuabruf bestehen.


## Abnahme- und Einweisungsprotokolle

Die Kategorien `Abnahmeprotokolle` und `Einweisungsprotokolle` sind für PDF-Vorschläge verfügbar. Optionales `matrixDocumentId` bezeichnet ein aktives Zielprotokoll aus der aktuellen Projektmatrix. Edoku prüft Eigentümer-/Projektkontext, aktive Zuordnung und Protokollart; ein Abnahme-PDF darf kein Einweisungsprotokoll ersetzen. Ein eindeutig vorhandenes Ziel wird spätestens bei der manuellen GUI-Übernahme zugeordnet; mehrere Ziele benötigen eine ausdrückliche Auswahl. Der Agent darf weiterhin keine Datei freigeben. Offene Vorschläge ersetzen keine Vorlage.

Freigegebene bzw. unmittelbar vom Benutzer in der GUI hochgeladene Original-PDFs ersetzen die zugeordnete generierte Vorlage im Dokumentationsplan. Mehrere zugeordnete Originale bleiben enthalten, kein stilles Auswählen nach Dateiname. Ein fehlendes Original wird als fehlend gemeldet und nicht durch einen Entwurf verdeckt. Vorbereitete Protokolle enthalten keine automatische Bestätigung von Termin, Einweisung oder Abnahme und keine Unterschrift. Die Schnittstellen bleiben bei 72 REST-Operationen / 61 Werkzeugen; keine Migration und keine erweiterten Rechte.

## Belegte Kandidatenauswahl

Eine Auswahl unterscheidet den verbauten Artikel von der gewünschten Unterlage. Sie enthält eine stabile Geräteposition (`listId`, `position`), bis zu drei Alternativen, Unterschiede und wörtliche Quellenbelege. Der Hersteller-Produktlink muss aus einer für diese Marke freigeschalteten Domain stammen. Eine Quellenangabe oder Empfehlung ist noch kein serverseitig bestätigtes PDF. Beim Typ `document` müssen Hersteller, Modell und vorhandene Variante bereits exakt zum Gerätebestand passen; der Original-PDF-Link ist verpflichtend. Artikelkandidaten dürfen eine noch unbekannte Artikelnummer klären, niemals tatsächliche Einbaudaten erfinden.

`edoku_article_candidates` liest zunächst kompakte Gruppen; `groupId` liefert die drei Alternativen. Entscheidungshistorie ist zusätzlich in Seiten von höchstens drei Einträgen über `historyOffset`/`historyLimit` gezielt lesbar. `edoku_propose_article_candidates` legt die belegte Auswahl vor. `edoku_decide_article_candidate` speichert ausschließlich eine tatsächliche ausdrückliche Benutzerantwort mit wörtlichem Beleg; der Agent darf nicht selbst den Einbau bestätigen. Schreiboperationen benötigen einen aktuellen Projekt-ETag, Entscheidungen zusätzlich die gelesene Gruppenfassung. Gleichartige Wiederholungen öffnen keine bereits beantwortete Auswahl erneut.

HTTP: GET/POST `/api/v1/projects/{projectId}/article-candidates` und POST `/api/v1/projects/{projectId}/article-candidates/{groupId}/decisions`. Lesen benötigt projects/devices/documents/assistant:read. Vorschläge benötigen zusätzlich projects:write und assistant:write; die Entscheidung zusätzlich devices:write. Dateischreib- oder Freigaberechte werden nicht dadurch erteilt. Lesekonten bleiben geschützt.

Mögliche Antworten: `select` mit `candidateId`, `none` oder `unknown`. Auswahl und Beleg bleiben erhalten; spätere ausdrückliche Antworten archivieren die vorherige Entscheidung und deren Prüfbefund. Eine bereits zur Einzelprüfung eingereichte oder freigegebene zugehörige Datei sperrt den stillen Wechsel auf eine andere Alternative. Sie muss im vorhandenen geschützten Korrektur-/Zurückziehungsablauf behandelt werden. Neue Gruppen mit `supersedes` benötigen einen neuen belegten Kandidaten oder eine neue Quelle; eine bloß anders formulierte Wiederholung genügt nicht.

Eine Artikelbestätigung aktualisiert nur Hersteller/Typ der exakt gewählten aktiven Geräteposition und erhält alle anderen Werte. Vorhandene Datei- oder Anforderungsbezüge verhindern eine stille Umdeutung. Die Benutzerentscheidung wird dann gespeichert, ihre Anwendung bleibt mit konkretem Blocker offen. Nach gesonderter Klärung der Altbezüge kann der Agent dieselbe bestätigte Entscheidung mit ihrem ursprünglichen Beleg anwenden. Keine Änderung freigegebener Originale und keine heimliche Korrektur alter Anforderungen.

Die Auswahl gibt keine Datei frei. Erst `edoku_propose_document` lädt das veröffentlichte Original und führt unverändert Hersteller-, Artikel- und Variantenprüfung aus. Ein Fehlschlag bleibt als zielbezogener Versuch und regulärer Recherchebefund gespeichert. Andere noch plausible Kandidaten dürfen dem Benutzer angeboten werden; geprüfte Fehlversuche werden nicht ungeändert wiederholt. Eine technische Lesesperre bleibt Aufgabe des zuständigen Bearbeiters. Neue Quellen und passende Prüfrichtlinienkorrekturen können einen neuen Versuch rechtfertigen, keine Benutzerwahl allein. Erfolgreiche Prüfungen ergeben ausschließlich pending-Dateivorschläge.

Edoku liefert dafür konkrete Folgeaktionen und `user_candidate_choice` als Wartegrund. Unabhängige Artikel werden weiterbearbeitet. Bei bisher ungeklärter Identität plant edoku zunächst eine begrenzte Kandidatensuche. Nach höchstens zwei belegten Quellenwegen ohne plausible Optionen wird `edoku_record_datasheet_search` mit `outcome=needs_identity`, `candidateSearchCompleted=true` und Quellenbeleg gespeichert. Danach bleibt eine echte Rückfrage statt einer unveränderten Suchschleife. Neue Artikelidentität oder neue belegte Kandidaten eröffnen einen neuen zielbezogenen Schritt.

Es gibt keinen eingebauten Hintergrund-Agenten: Ein verbundener Agent muss die geplanten Schritte ausführen. Neue Software erzeugt deshalb keine nachträglichen Kandidaten für bestehende Projekte allein durch den Start. Materialausschlüsse und historische Muster werden weiterhin berücksichtigt. Projektresets entfernen die Kandidaten zusammen mit den anderen Assistentendaten ausschließlich im ausdrücklich beauftragten gesicherten Reset; historische Sicherungen bleiben erhalten.


## Installationsweite Werkseinstellungen

Die neue GUI-Funktion ist ausschließlich Systemadmins nach erneuter Passwort- und CSRF-Prüfung vorbehalten. Sie ist kein zusätzlicher API-/MCP-Befehl. Die vorhandenen projektbezogenen Reset-/Löschwerkzeuge behalten ihren begrenzten Umfang und ihre Sicherungs-/Freigaberegeln. Nach einem bestätigten installationsweiten Reset sind alle bisherigen Bearer-Schlüssel ungültig; für den neuen Testlauf neue Schlüssel einrichten. Eine Artikelentscheidung oder ein Reset erteilt keine neue Dateifreigabe. [Ablauf](UPDATE.md#werkseinstellungen-und-starthelfer-ab-040).

## Quellen-/Prüfkorrekturen V19

Produktregel `manufacturer_pdf_article_variant_v19` und Linkermittlung `manufacturer_link_discovery_v4` verwenden unveränderte API-/MCP-Felder und Rechte. `resolution` trennt unlesbaren Text (`PDF_TEXT_UNAVAILABLE`), Extraktionsgrenzen (`PDF_EXTRACTION_FAILED`) und unspezifische Prüffehler (`VERIFICATION_BLOCKED`). Ein Projektkonflikt bleibt ein regulärer 409-Fehler und erfordert einen frischen gezielten Stand. Er ist kein Datenblatt-Nichtfund.

Betroffene alte V18-Befunde können einmal regulär wieder aufgenommen werden; ein aktueller unveränderter Fehler ist kein erneuter Arbeitsauftrag. Herstellerzugriffssperren, Nachbarartikel und unbestätigte Varianten bleiben offen. [Belege und Grenzen](PRODUKTPRUEFUNG.md#quellen--und-prüffehler-v19). Neue Dateien ausschließlich pending, ohne API-/MCP-Freigabe.
