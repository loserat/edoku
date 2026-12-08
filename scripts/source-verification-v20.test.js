const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {pageEvidence,pdfLinks,projectPageHtml,familyDocumentEvidence,unavailablePage}=require('../services/manufacturerPageService');
const {matchDocument}=require('../services/productDocumentMatchingService');
const {validateBrowserSource}=require('../services/browserSourceService');
const {inspectPdf}=require('../services/pdfAcceptanceService');
const {retryAfterPolicyChange,POLICY}=require('../services/productDocumentVerificationService');
const {classify}=require('../services/workflowBlockerService');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
test('Eigener Fragmentkopf mit EAN bleibt an Modell, Produktadresse und Original gebunden',()=>{
 const pageUrl='https://products.niedax.de/niedax_de/2970-300-2-sl.html',sourceUrl='https://products.niedax.de/media/NIEDAX-2970-300-2-SL-de.pdf';
 const fragment='<div id="leafletProductContainer" data-mage-init=\'{"leafletProduct":{"ajaxUrl":"/niedax_de/leafletproduct/catalog/leafletproduct/product_id/91276/"}}\'></div>';
 const html=fragment+'<p>Ankerschiene Modell 2970</p><p>2970/300-2 SL</p><p>EAN: 4013339037605</p><a href="'+sourceUrl+'">Datenblatt</a>';
 const check=(body=html,p=pageUrl,s=sourceUrl)=>pageEvidence({html:body,pageUrl:p,sourceUrl:s,model:'2970/300-2 SL'});
 assert.equal(check().matched,true);assert.deepEqual(check().sourceGtins,['4013339037605']);
 assert.equal(check(html.replace('EAN: 4013339037605','Other: 4013339037605')).matched,false);
 assert.equal(check(html,pageUrl.replace('300','400')).matched,false);
 assert.equal(check(html,pageUrl,sourceUrl.replace('300','400')).matched,false);
 assert.equal(check(html+'\n<p>2970/300-2 SL</p><p>EAN: 4013339037606</p>').matched,false);
 const links=require('../services/manufacturerPageService').productPageLinks('<a href="'+pageUrl+'">2970/300-2 SL</a>','https://products.niedax.de/niedax_de/category','2970/300-2 SL');assert.equal(links.length,1);
});
test('Explizite rumänische Modell- und Katalognummern sind eigene Kennungen, fremde Modellcodes bleiben Konflikte',()=>{
 const target={manufacturer:'Eaton',model:'M22-K01',pageArticleConfirmed:true};
 const check=text=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,sourceLinked:true,targets:[target]});
 assert.equal(check('Eaton\nCOD DE CATALOG 216378\nCODUL MODELULUI M22-K01\nDate tehnice').state,'matched');
 assert.equal(check('Eaton\nCODUL MODELULUI M22-K10\nAccesorii M22-K01').state,'unclear');
 assert.equal(check('Other manufacturer\nCODUL MODELULUI M22-K01').state,'unclear');
});
test('Eigener erster Produkttitel ohne H1 wird erkannt, Nachbartitel nicht',()=>{
 const pageUrl='https://www.ledvance.com/en/gtin/4058075844285',sourceUrl='https://www.ledvance.com/en/product-datasheet/323854/307824?source=web';
 const html='<h3>HB P 75W 840 70DEG IP66 PS</h3><a href="'+sourceUrl+'">Download data sheet</a>';
 const check=body=>pageEvidence({html:body,pageUrl,sourceUrl,model:'HBP75W84070DEGIP66PS'});
 assert.equal(check(html).matched,true);
 assert.equal(check('<h1>Unrelated product</h1>'+html).matched,false);
 assert.equal(check(html.replace('<h3>','<h3>OTHER</h3><h3>')).matched,false);
});
test('Ausgewählte GTIN bleibt an Katalogfamilie, Produkt-ID, eigenen Kopf und veröffentlichten PDF-Link gebunden',()=>{
 const pageUrl='https://www.ledvance.com/en-int/products/panel-c8625?productId=136749',sourceUrl='https://www.ledvance.com/en/product-datasheet/8625/136749?source=web';
 const html='<h3>PANEL 625 SURFACE MOUNT KIT H75</h3><b>GTIN: 4058075472938</b><a href="'+sourceUrl+'">Download data sheet</a>';
 const check=(body,p=pageUrl,s=sourceUrl)=>pageEvidence({html:body,pageUrl:p,sourceUrl:s,model:'PL625SUR.MOUNTKITH75',documentModel:'4058075472938'});
 assert.equal(check(html).matched,true);
 for(const [body,p,s]of [[html,pageUrl.replace('136749','136750'),sourceUrl],[html,pageUrl,sourceUrl.replace('8625','8626')],[html.replace('<b>','<td>').replace('</b>','</td>'),pageUrl,sourceUrl],[html+'<b>GTIN: 4058075472939</b>',pageUrl,sourceUrl],[html.replace('href=','data-other='),pageUrl,sourceUrl]])assert.equal(check(body,p,s).matched,false);
});
test('Veröffentlichter Download-Dateiname ohne PDF-Endung bindet nur das ausgewählte Produkt',()=>{
 const pageUrl='https://www.bega.com/en/products/ceiling/?product=25040A',sourceUrl='https://cdn.bega.com/bega/products/25040A/current/documents/data-sheets/en';
 const html='<a href="'+sourceUrl+'" download="Product data sheet 25\u202f040\u202fA.pdf">Product data sheet</a>';
 const projected=projectPageHtml(html);assert.equal(pdfLinks(projected,pageUrl)[0].sourceUrl,sourceUrl);
 const check=(p=pageUrl,s=sourceUrl,body=projected)=>pageEvidence({html:body,pageUrl:p,sourceUrl:s,model:'25 040 A'});
 assert.equal(check().matched,true);
 assert.equal(check(pageUrl.replace('25040A','25041A')).matched,false);
 assert.equal(check(pageUrl,sourceUrl.replace('25040A','25041A')).matched,false);
 assert.equal(check(pageUrl,sourceUrl,html.replace('25\u202f040','25\u202f041')).matched,false);
 assert.equal(pdfLinks(html.replace('.pdf','.txt'),pageUrl).length,0);
});
test('Familienoriginal erfordert zusätzlich exakte eigene beschriftete PDF-Zeile; Zubehör und Nachbarn bleiben unbestätigt',()=>{
 const pageUrl='https://www.srb-gmbh.de/lps-system-srb-elit-24-230',sourceUrl='https://www.srb-gmbh.de/media/Datenblatt_SRB_LPS_System_ELiT_24-230_de.pdf';
 const html='<h1>LPS System SRB ELiT 24-230</h1><a href="'+sourceUrl+'">Produktdatenblatt</a>';
 const target={manufacturer:'SRB',model:'LPS ELiT 24-230-4-26Ah',variant:'',pageArticleConfirmed:false};
 const family=familyDocumentEvidence({html,pageUrl,sourceUrl,...target});assert.ok(family);
 const check=(text,extra={})=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,sourceLinked:true,targets:[{...target,familyDocument:family,...extra}]});
 const text='SRB\nLPS System SRB ELiT 24-230\nTyp  Batterie\nLPS ELiT 24-230-4-13Ah  13 Ah\nLPS ELiT 24-230-4-26Ah  26 Ah';
 assert.equal(check(text).state,'matched');
 assert.equal(check(text.replace('4-26Ah','8-26Ah')).state,'unclear');
 assert.equal(check(text.replace('Typ  Batterie','Zubehörliste')).state,'unclear');
 assert.equal(check(text,{variant:'52 Ah'}).state,'unclear');
 assert.equal(check(text.replace('LPS System SRB ELiT 24-230','OTHER SYSTEM')).state,'unclear');
 assert.equal(familyDocumentEvidence({html,pageUrl,sourceUrl,...target,model:'E30 ELiT 24-230'}),null);
});
test('Browserquelle erlaubt nur dieselbe freigeschaltete Publisher-Wurzel; Ursprung, Hash und öffentliche Ziele bleiben geprüft',async()=>{
 const bytes=Buffer.from('%PDF-1.4 artificial'),pageUrl='https://www.bega.com/product',pdfUrl='https://cdn.bega.com/file.pdf';
 const c={kind:'browser_capture_v1',capturedAt:new Date().toISOString(),pageUrl,pdfUrl,pdfSha256:sha(bytes),pageHtml:'<h1>TEST</h1><a href="'+pdfUrl+'">Datenblatt</a>'};
 const data={manufacturerPageUrl:pageUrl,sourceUrl:pdfUrl},targets=[{manufacturer:'BEGA'}],seen=[];
 const options={publicUrl:async url=>seen.push(url)};
 const result=await validateBrowserSource(c,data,bytes,targets,{},Date.now(),options);assert.equal(result.manualSourceReviewRequired,true);assert.equal(result.independentlyFetched,false);assert.deepEqual(seen,[pageUrl,pdfUrl]);
 for(const host of ['bega.com.evil.example','fake-bega.com','cdn.other.example']){
  const url='https://'+host+'/file.pdf';await assert.rejects(validateBrowserSource({...c,pdfUrl:url},{...data,sourceUrl:url},bytes,targets,{},Date.now(),options),{code:'BROWSER_SOURCE_PUBLISHER_UNCONFIRMED'});
 }
 await assert.rejects(validateBrowserSource(c,data,bytes,targets,{},Date.now(),{publicUrl:async()=>{throw Object.assign(Error(),{code:'SOURCE_ADDRESS_BLOCKED'});}}),{code:'SOURCE_ADDRESS_BLOCKED'});
 await assert.rejects(validateBrowserSource({...c,pdfSha256:'0'.repeat(64)},data,bytes,targets,{},Date.now(),options),{code:'BROWSER_SOURCE_HASH_MISMATCH'});
});
test('Gemeinsame PDF-Annahme unterscheidet verschlüsselte Originale, ungültige Bytes und regulär lesbare PDFs',async()=>{
 const {PDFDocument}=require('pdf-lib'),d=await PDFDocument.create();d.addPage();assert.deepEqual(await inspectPdf(await d.save()),{ok:true,pages:1});
 assert.equal((await inspectPdf(Buffer.from('not pdf'))).reason,'PDF_INVALID');
 const Kit=require('pdfkit'),chunks=[];const encrypted=new Kit({userPassword:'artificial-reader-password',ownerPassword:'artificial-owner-password'});encrypted.on('data',c=>chunks.push(c));const done=new Promise(resolve=>encrypted.on('end',resolve));encrypted.text('Synthetic private PDF');encrypted.end();await done;
 assert.equal((await inspectPdf(Buffer.concat(chunks))).reason,'PDF_ENCRYPTED');
 const cause=classify({outcome:'blocked',reason:'PDF_ENCRYPTED'});assert.equal(cause.code,'PDF_INTAKE_UNSUPPORTED');assert.equal(cause.askUser,false);
});
test('Hersteller-Ausfallseite mit HTTP200 ist kein Datenblatt-Nichtfund',()=>{
 assert.equal(unavailablePage('<h1>Temporarily unavailable</h1><a href="who-is-who.pdf">Kontakt</a>'),true);
 assert.equal(unavailablePage('<h1>ART-100</h1><p>Temporarily unavailable</p>'),false);
 assert.equal(classify({outcome:'blocked',reason:'SOURCE_TEMPORARILY_UNAVAILABLE'}).code,'SOURCE_UNREACHABLE');
});
test('V20 öffnet nur korrigierte ältere Bindungsfälle einmal, keine HTTP-/Varianten-/aktuellen Sperren',()=>{
 const record={outcome:'not_found',verificationPolicy:'manufacturer_pdf_article_variant_v19',reason:'no_bound_pdf_link',sources:['https://www.ledvance.com/en/gtin/4058075844285']},target={manufacturer:'LEDVANCE',model:'HBP75W84070DEGIP66PS'};
 assert.equal(retryAfterPolicyChange(record,target),true);
 for(const patch of [{verificationPolicy:POLICY},{reason:'SOURCE_HTTP_ERROR'},{reason:'variant_not_confirmed'},{reason:'dimension_mismatch'},{sources:['https://evil.invalid/product']}])assert.equal(retryAfterPolicyChange({...record,...patch},target),false);
});
