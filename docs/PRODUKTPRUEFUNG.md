# Herstellerunterlagen prüfen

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
