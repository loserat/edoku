const rules = [
  [/CATALOGUE_NOT_ALLOWED|DATASHEET_TYPE_UNCONFIRMED/i,'DATASHEET_REQUIRED','source','agent','Echtes Herstellerdatenblatt suchen. Kataloge und Katalogseiten sind kein zulässiger Ersatz; bei Nichtfund offenlassen, keine Artikelwerte ändern.'],
  [/PDF_FULL_|LIBRARY_PDF_INCOMPLETE/i,'PDF_FULL_READ_LIMIT','technical','maintainer','Vollständige begrenzte PDF-Auswertung prüfen; Text- oder Tabellenkürzung nicht als vollständige Prüfung behandeln.'],
  [/LIBRARY_(?:PDF_)?PUBLICATION_/i,'LIBRARY_PUBLICATION_UNCONFIRMED','source','agent','Eigene veröffentlichte Datenblattkarte, Dokument-ID, Titelmodell, Originalanker und identische PDF-Dokumentköpfe prüfen; keine Nachbarkarte oder Katalogumdeutung.'],
  [/CATALOGUE_(?:INDEX|OUTPUT|PAGE|EVIDENCE|LAYOUT|FILE|TARGET)/i,'CATALOGUE_LIMIT','technical','maintainer','Begrenzte Katalogindexierung oder eigene Originalunterlage gezielt prüfen; Fundseiten nicht als vollständige Dokumentprüfung darstellen.'],
  [/CATALOGUE_PUBLICATION_UNCONFIRMED/i,'CATALOGUE_PUBLICATION_UNCONFIRMED','source','agent','Veröffentlichte Katalog-ID, eigene Dokumentkarte und tatsächlich verlinktes Original-PDF belegen; Suchparameter allein genügt nicht.'],
  [/PDF_ENCRYPTED|PDF_INVALID|PDF_PAGE_LIMIT/i,'PDF_INTAKE_UNSUPPORTED','technical','maintainer','Unverändertes Original im Vorschlags-/Exportleser nicht unterstützt. Regulär lesbare Herstellerunterlage verwenden; keine Verschlüsselung ignorieren oder Originale umschreiben.'],
  [/ambiguous_article_table/i,'ARTICLE_TABLE_AMBIGUOUS','identity','user_or_source','Mehrere eigene Artikelzeilen oder widersprüchliche Varianten gezielt anhand des Originals klären; keine Nachbarzeile auswählen.'],
  [/product_table_layout_limit/i,'PDF_TABLE_LAYOUT_LIMIT','technical','maintainer','Gezielte kleinere Originalunterlage verwenden oder begrenzten Tabellenleser erweitern; keine ausgelassenen Nachbarzeilen als geprüft behandeln.'],
  [/compatibility_(?:original_changed|target_unsupported)/i,'COMPATIBILITY_PROOF_CHANGED','technical','maintainer','Zusatzbeleg und gespeicherte Originalprüfsumme prüfen. Geänderte Zusatzoriginale benötigen einen neuen Vorschlag; keine Freigabe umgehen.'],
  [/BROWSER_(?:SOURCE|ORIGINAL)_/i,'BROWSER_SOURCE_INVALID','technical','maintainer','Browserbeleg, Originalbytes, Quellenbindung und Aufnahmezeit gezielt prüfen; keine Artikelangabe erfinden und keine Einzelprüfung umgehen.'],
  [/SOURCE_ACCESS_CHALLENGE/i,'SOURCE_ACCESS_CHALLENGE','technical','maintainer','Hersteller verlangt eine Browser-Zugriffsprüfung. Erreichbare offizielle Alternativquelle oder unterstützten Herstellerzugang prüfen; keine Challenge umgehen und keine Artikelangabe erneut erfragen.'],
  [/SOURCE_DYNAMIC_CONTENT/i,'SOURCE_DYNAMIC_CONTENT','technical','maintainer','Hersteller lädt Produkt- und Downloadbelege dynamisch nach. Offizielle Alternativquelle oder nachvollziehbaren Browser-Quellenweg mit Original-PDF prüfen; keine Skripte serverseitig ausführen, keine Zugriffsprüfung umgehen und keine fehlenden Artikelangaben erfinden.'],
  [/manufacturer_(?:not_in_pdf|conflict)/i,'MANUFACTURER_UNCONFIRMED','identity','agent','Hersteller im Original oder durch eine streng artikelgebundene Originalherkunft belegen; fremde Unterlagen nicht übernehmen.'],
  [/PDF_DIMENSION_LAYOUT_UNSUPPORTED|dimension_layout_unconfirmed/i,'PDF_DIMENSION_LAYOUT_UNSUPPORTED','technical','maintainer','Maßtabelle des artikelgebundenen Original-PDFs technisch prüfen; belegte Produktmaße nicht erneut erfragen.'],
  [/dimension_table_conflict|dimension_mismatch/i,'DOCUMENT_DIMENSION_CONFLICT','identity','user_or_source','Belegte Maße und widersprüchliche Originalangaben gezielt abgleichen; Gerätewerte nicht zur Umgehung ändern.'],
  [/Nennmaß.*(?:tatsächliche|Maß)|Gespeichert ist (?:Breite|Höhe).*Original nennt/i,'DOCUMENT_DIMENSION_CONFLICT','identity','user_or_source','Nennmaß und beschriftetes Innen-/Außenmaß aus dem eigenen Herstellerartikel abgleichen. Unterschiedliche Größen nicht gleichsetzen; eine tatsächliche Korrektur gezielt bestätigen lassen.'],
  [/document_article_conflict|stored_article_(?:model|number)_conflict/i,'DOCUMENT_ARTICLE_CONFLICT','identity','agent','Original mit widerspruchsfreier Artikelzuordnung suchen; keine Maße fremder Produkte verwenden.'],
  [/manufacturer_(?:source|redirect|fragment_redirect)_unconfirmed/i,'MANUFACTURER_SOURCE_UNCONFIRMED','configuration','maintainer','Verifizierte Herstellerquelle registrieren oder eine neu belegte zulässige Quelle verwenden.'],
  [/SOURCE_(?:FILE|RESPONSE|SIZE)_LIMIT/i,'SOURCE_FILE_LIMIT','technical','maintainer','Kleinere passende Herstellerunterlage oder geprüft angepasste technische Grenze.'],
  [/SOURCE_HTTP_ERROR/i,'SOURCE_HTTP_ERROR','source','agent','Erreichbaren offiziellen Download belegen; HTTP-Sperren nicht umgehen.'],
  [/SOURCE_TEMPORARILY_UNAVAILABLE/i,'SOURCE_UNREACHABLE','source','agent','Hersteller liefert eine Ausfallseite statt des Produktes. Auf neue Erreichbarkeit oder eine belegte offizielle Alternative warten; kein fachlicher Nichtfund.'],
  [/COPY_PUBLISHER_UNCONFIRMED|COPY_SOURCE_PROOF_CHANGED/i,'COPY_SOURCE_UNCONFIRMED','source','agent','Lesbare Herstellerfassung oder unabhängig belegtes Original suchen; Herausgeber und technische Artikelprüfung nicht durch eine Benutzerbestätigung ersetzen.'],
  [/COPY_INPUT_UNSUPPORTED|COPY_CATEGORY_REQUIRED/i,'COPY_INPUT_UNSUPPORTED','technical','agent','Zusatzquellen nur für Datenblätter und ohne Browser-, Bibliotheks- oder Kompatibilitätsbeleg übergeben.'],
  [/MERCHANT_PRINT_NOT_ALLOWED/i,'DATASHEET_TYPE_UNCONFIRMED','source','agent','Echtes Herstellerdatenblatt statt Händler-Webausdruck suchen.'],
  [/pdf_not_linked_by_manufacturer|article_row_pdf_not_linked/i,'PDF_LINK_UNCONFIRMED','source','agent','Aktuelle veröffentlichte Original-PDF über edoku_find_manufacturer_documents ermitteln; keine alte Downloadadresse wiederholen.'],
  [/manufacturer_page_article_not_confirmed|no_bound_pdf_link/i,'ARTICLE_SOURCE_UNCONFIRMED','source','agent','Passende Herstellerseite mit Artikelbeleg und verlinktem Original suchen.'],
  [/PROPOSAL_(?:CONFLICT|STORAGE_UPGRADE_REQUIRED)/i,'PROPOSAL_CONFLICT','technical','maintainer','Vorhandenen Vorschlag und Zurückziehung prüfen; Bestandszuordnung nicht still überschreiben.'],
  [/SOURCE_(?:TIMEOUT|FETCH|NETWORK|DOWNLOAD_FAILED|NOT_PDF)|fetch_failed/i,'SOURCE_UNREACHABLE','source','agent','Neue Erreichbarkeit oder alternative offizielle Quelle nachweisen.'],
  [/PDF_TEXT_(?:TIMEOUT|OUTPUT_LIMIT|PROCESS_FAILED)/i,'PDF_EXTRACTION_FAILED','technical','maintainer','Zeit-, Ausgabe- oder Prozessgrenze der begrenzten PDF-Auswertung gezielt prüfen; kein fachlicher Nichtfund und keine Benutzerangabe.'],
  [/source_or_text_check_failed|product_verification_failed/i,'VERIFICATION_BLOCKED','technical','maintainer','Unspezifischen internen Prüffehler gezielt reproduzieren; weder einen unlesbaren PDF-Text noch einen fachlichen Nichtfund daraus ableiten.'],
  [/pdf_text_unreadable|PDF_TEXT_UNAVAILABLE/i,'PDF_TEXT_UNAVAILABLE','technical','maintainer','Original-PDF und begrenzte Textextraktion technisch prüfen; keine Artikelantwort oder Freigabe daraus ableiten.'],
  [/VERIFICATION_BLOCKED/,'VERIFICATION_BLOCKED','technical','maintainer','Konkreten Prüfbefund technisch erneut bestimmen; fehlende Detailursache nicht als Benutzerfrage behandeln.'],
  [/variant|variante/i,'VARIANT_UNCONFIRMED','identity','user_or_source','Exakte Variante durch vorhandenen Beleg oder gezielte Antwort klären.'],
  [/article|artikel/i,'ARTICLE_UNCONFIRMED','identity','user_or_source','Exakte Artikelnummer in der Herstellerunterlage belegen.']
];
function classify(search) {
  if (!search || !['blocked','not_found'].includes(search.outcome)) return null;
  if (search.outcome === 'not_found' && !/CATALOGUE_NOT_ALLOWED|DATASHEET_TYPE_UNCONFIRMED|SOURCE_[A-Z_]+|manufacturer_(?:source|page_article)_unconfirmed|no_bound_pdf_link|pdf_not_linked_by_manufacturer/.test([search.blockerCode,search.reason].join(' '))) return {code:'DOCUMENT_NOT_FOUND',kind:'source',owner:'agent',resumeWhen:'Neue Quelle oder neue Artikelinformation liegt vor.',repeatWithoutNewEvidence:false};
  const text = [search.reason,search.evidence?.sourceQuote,search.blockerCode].filter(Boolean).join(' ').replace(/manufacturer_pdf_article_variant_v\d+/g,'');
  const legacyMisclassification=search.blockerCode==='PDF_TEXT_UNAVAILABLE'&&/source_or_text_check_failed|product_verification_failed/i.test(search.reason||'');
  const specific = search.blockerCode && !legacyMisclassification&&!['VERIFICATION_BLOCKED','VARIANT_UNCONFIRMED','ARTICLE_UNCONFIRMED'].includes(search.blockerCode) ? rules.find(([,code])=>code===search.blockerCode) : null;
  const rule = specific || rules.find(([pattern])=>pattern.test(text));
  const [,code,kind,owner,resumeWhen] = rule || [null,'VERIFICATION_BLOCKED','technical','maintainer','Konkreten Prüfbefund beheben oder neue belegte Quelle liefern.'];
  return {code,kind,owner,resumeWhen,repeatWithoutNewEvidence:false,...(kind==='technical'?{askUser:false,missingFields:[]}: {})};
}
function summarize(items, projectId) {
  const groups = new Map();
  for (const item of items) {
    const key = item.code;
    if (!groups.has(key)) groups.set(key,{code:key,kind:item.kind,owner:item.owner,resumeWhen:item.resumeWhen,count:0});
    groups.get(key).count++;
  }
  const counts = { technical: 0, sources: 0, identity: 0, references: 0 };
  const groupKey = item => ['technical','configuration'].includes(item.kind) ? 'technical' : item.kind === 'identity' ? 'identity' : item.kind === 'reference' ? 'references' : 'sources';
  for (const item of items) counts[groupKey(item)]++;
  const first = items.find(item => groupKey(item) === 'technical') || items[0];
  const read = first?.contextRead || (first?.articleId ? {tool:'edoku_datasheet_coverage',arguments:{projectId,articleId:first.articleId,limit:1}}
    : first?.attachmentId ? {tool:'edoku_documentation_status',arguments:{projectId,section:'issues',limit:1}} : null);
  return {total:items.length,counts,groups:[...groups.values()].sort((a,b) => Number(['technical','configuration'].includes(b.kind)) - Number(['technical','configuration'].includes(a.kind))).slice(0,3),groupCount:groups.size,
    ...(first ? { next: {code:first.code,owner:first.owner,...(read ? {contextRead:read} : {})} } : {}),
    details:{tool:'edoku_datasheet_coverage',status:'open',limit:3},repeatWithoutNewEvidence:false};
}
function verificationResolution(report) {
  if(report.state==='matched')return {kind:'none',owner:'none',missingFields:[],askUser:false};
  const reasons=[report.reason,...(report.targets||[]).filter(row=>row.state!=='matched').map(row=>row.reason)].filter(Boolean);
  const blockers=reasons.map(reason=>classify({outcome:'blocked',reason}));
  const blocker=blockers.find(row=>row.kind==='technical')||blockers[0]||classify({outcome:'blocked',reason:''});
  return {kind:blocker.kind,code:blocker.code,owner:blocker.owner,missingFields:[],askUser:false,
    nextAction:blocker.code==='SOURCE_DYNAMIC_CONTENT'?'inspect_browser_source':blocker.kind==='technical'?'fix_verification':'verify_source_or_identity',instructions:blocker.resumeWhen,continueIndependent:true};
}
module.exports = {classify,summarize,verificationResolution};
