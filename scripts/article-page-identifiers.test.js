const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {pageEvidence,pdfLinks,linkedPdf}=require('../services/manufacturerPageService');
const {trustedPage,publisherNames,domainsFor}=require('../services/manufacturerSourcePolicy');
const type=require('../services/datasheetDocumentTypeService');
const {PDFDocument}=require('pdf-lib');
const {catalogueFixture}=require('./helpers/catalogueFixture');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {readJson,writeJson}=require('../services/jsonService');
const sourceUrl='https://manufacturer.example/own.pdf',pageUrl='https://manufacturer.example/product';
const row=(sku='12345678',model='SYN-16 UV schwarz',gtin='4000000000006')=>`<tr><td>${sku}<div>${gtin}</div></td><td>${model}<a href="#details">Details</a></td><td>16 mm</td></tr>`;
const html=rows=>`<h1>SYN UV</h1><table><tr><th>Art.-Nr. / EAN</th><th>Beschreibung</th><th>Außendurchmesser</th></tr>${rows}</table><a href="${sourceUrl}" data-download-type="datasheet" title="PDF herunterladen">PDF</a>`;
const input={pageUrl,sourceUrl,manufacturer:'Testhersteller',model:'SYN-16 sw UV',storedArticleNumber:'12345678'};
test('Gespeicherte Bestellnummer bindet nur die eigene vollständige Modell-/Variantenzeile',()=>{
 const own=row();const inspect=changes=>pageEvidence({...input,html:html(own),...changes});
 assert.equal(inspect({}).matched,true);assert.equal(inspect({}).documentModel,'12345678');assert.deepEqual(inspect({}).sourceGtins,['4000000000006']);
 for(const [name,changes]of [
  ['Nachbartyp',{html:html(row('12345678','SYN-20 UV schwarz'))}],['Farbe',{html:html(row('12345678','SYN-16 UV weiss'))}],
  ['UV fehlt',{html:html(row('12345678','SYN-16 schwarz'))}],['Präfix',{html:html(row('12345678','X-SYN-16 UV schwarz'))}],
  ['doppelte eigene Zeile',{html:html(own+own)}],['GTIN-Widerspruch',{storedProductGtin:'4000000000013'}],
  ['ungültiger eigener GTIN',{html:html(row('12345678','SYN-16 UV schwarz','4000000000007'))}],
  ['anderes Original',{sourceUrl:sourceUrl.replace('own','other')}],['nur freie Erwähnung',{html:`<h1>Andere Familie</h1><p>${input.model} ${input.storedArticleNumber}</p><a href="${sourceUrl}">PDF</a>`}]
 ])assert.equal(inspect(changes).matched,false,name);
 assert.equal(inspect({storedArticleNumber:'12345679'}).matched,false);
 assert.equal(inspect({storedArticleNumber:'',storedProductGtin:'4000000000006'}).matched,true,'Nur ausdrücklich bekannte Produkt-GTIN');
 assert.equal(inspect({html:html(own+row('22345678','SYN-20 UV schwarz','4000000000013'))}).matched,true,'Nachbarzeile liefert keine Werte');
 assert.equal(inspect({storedArticleNumber:'1234-5678'}).matched,false,'SKU-Trenner bleiben erhalten');
 assert.equal(inspect({html:html(Array.from({length:62},()=>own).join(''))}).reason,'product_table_layout_limit');
});
test('Gira: führende Null ausschließlich mit eigener aktiver Zeile, GTIN und exakt gleichem veröffentlichten Endpunkt',()=>{
 const page='https://katalog.gira.de/de-DE/datenblatt/021103',pdf='https://api.katalog.gira.de/api/datasheet/getPDF/de_DE/021103';
 const selected=(code='0211 03',gtin='4010337211037')=>`<div class="active table-product-item"><div class="cms-col-ds-orderno">${code}</div><div>${gtin}</div></div>`;
 const body=`<h1>Synthetisches Produkt</h1><p>Art.-Nr. EAN</p>${selected()}<a href="${pdf}">Datenblatt</a>`;
 const own={html:body,pageUrl:page,sourceUrl:pdf,manufacturer:'Gira',model:'21103',storedArticleNumber:'21103'};
 const found=pageEvidence(own);assert.equal(found.matched,true);assert.equal(found.documentModel,'021103');
 for(const changes of [{manufacturer:'Andere Marke'},{storedArticleNumber:''},{storedArticleNumber:'21104'},{sourceUrl:pdf+'0'},
  {pageUrl:page.replace('021103','021203')},{html:body.replace('>0211 03<','>0212 03<')},
  {html:body.replace('active table-product-item','table-product-item')},{html:body+selected()},
  {html:body.replace('4010337211037','4010337211038')},{storedProductGtin:'4000000000006'}])assert.equal(pageEvidence({...own,...changes}).matched,false,JSON.stringify(changes));
});
test('Phoenix-Kurzname: bekannte Publisherwurzel, exakte Administratorsperren und fremde Marken bleiben geschützt',()=>{
 assert.equal(trustedPage('Phoenix','https://www.phoenixcontact.com/de-de/product'),true);
 assert.ok(publisherNames('Phoenix').includes('Phoenix Contact'));
 assert.deepEqual(domainsFor('Phoenix Contact',{'Phoenix':[]}),[]);
 assert.deepEqual(domainsFor('Phoenix',{'Phoenix Contact':[]}),[]);
 assert.equal(trustedPage('Phoenix','https://phoenixcontact.com.evil.example/a'),false);
 assert.equal(trustedPage('Phoenix Lighting','https://phoenixcontact.com/a'),false);
});
test('Eigene Downloadlabels bleiben bei doppelten Links erhalten; Kataloge schlagen jede Datenblattbeschriftung',()=>{
 const body=`<a href="${sourceUrl}" data-download-type="datasheet">Produktdatenblatt</a><a href="${sourceUrl}" title="PDF herunterladen">PDF</a>`;
 assert.equal(pdfLinks(body,pageUrl)[0].label,'datasheet');assert.equal(linkedPdf(body,pageUrl,sourceUrl).label,'datasheet');
 assert.equal(type.inspect({pages:[{text:'SYN - Produktbeschreibung'}],linkLabel:linkedPdf(body,pageUrl,sourceUrl).label}).state,'confirmed');
 const catalogue=body+`<a href="${sourceUrl}">Katalogauszug</a>`;
 assert.equal(type.linkType(pdfLinks(catalogue,pageUrl)[0].label,sourceUrl),'catalogue');assert.equal(type.inspect({linkLabel:linkedPdf(catalogue,pageUrl,sourceUrl).label}).reason,'CATALOGUE_NOT_ALLOWED');
 assert.equal(type.inspect({pages:[{text:'katalog.manufacturer.example\nDatenblatt\nSYN'}]}).state,'confirmed');
 for(const text of ['Produktkatalog 2026','Catalogue extract','catalogue.pdf','Katalogseiten'])assert.equal(type.inspect({pages:[{text:text+'\nDatenblatt'}]}).reason,'CATALOGUE_NOT_ALLOWED',text);
});
test('Nur konkret betroffene ältere Zuordnungsbefunde werden einmal wieder prüfbar',()=>{
 const {retryAfterPolicyChange,POLICY}=require('../services/productDocumentVerificationService');
 const record={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v26',reason:'manufacturer_page_article_not_confirmed',sources:['https://www.fraenkische.com/product']};
 const target={manufacturer:'Fränkische',model:'SYN-16',rows:[{bestellnummer:'12345678'}]};
 assert.equal(retryAfterPolicyChange(record,target),true);
 assert.equal(retryAfterPolicyChange({...record,verificationPolicy:POLICY},target),false);
 for(const reason of ['variant_not_confirmed','dimension_mismatch','SOURCE_HTTP_ERROR 403','stored_article_model_conflict'])assert.equal(retryAfterPolicyChange({...record,reason},target),false);
 assert.equal(retryAfterPolicyChange(record,{...target,rows:[{bestellnummer:'12345678'},{bestellnummer:'12345679'}]}),false);
 assert.equal(retryAfterPolicyChange(record,{...target,rows:[]}),false);
});
test('API und MCP: gespeicherte Kennung erzeugt genau einen offenen Vorschlag; Geräte, Originale und Freigaben erhalten',async()=>{
 const pdf=await PDFDocument.create();const p=pdf.addPage();['Testhersteller','Technisches Datenblatt','Artikelnummer: 12345678','Typ: SYN-16 UV schwarz','EAN: 4000000000006','Spannung: 24 V'].forEach((line,i)=>p.drawText(line,{x:40,y:740-i*25,size:12}));
 const f=await catalogueFixture({bytes:Buffer.from(await pdf.save()),models:[input.model],html:html(row()),pageUrl,sourceUrl,browser:false});
 try{
  const files=dataFilesForProject(f.root,'alice','same'),lists=await readJson(files.geraetelisten);lists[0].positionen[0].bestellnummer=input.storedArticleNumber;await writeJson(files.geraetelisten,lists);const before=JSON.stringify(await readJson(files.geraetelisten));
  const {catalogueId,...metadata}=f.metadata;metadata.title='Synthetisches Herstellerdatenblatt';metadata.deviceReferences=[f.refs[0]];
  const check=await f.call({mode:'check',metadata});assert.ok(!check.isError,JSON.stringify(check));assert.equal(check.structuredContent.data.verification.state,'matched');
  const created=await f.call({metadata});assert.ok(!created.isError,JSON.stringify(created));assert.equal(created.structuredContent.data.state,'pending');
  const duplicate=await f.requestApi({metadata});assert.equal(duplicate.data.data.id,created.structuredContent.data.id);assert.equal(duplicate.data.data.state,'pending');
  assert.equal(JSON.stringify(await readJson(files.geraetelisten)),before);assert.deepEqual(await readJson(files.anhaenge),[]);assert.equal(f.assistant.get('alice',f.job.id).documents.length,1);
 }finally{await f.cleanup();}
});
