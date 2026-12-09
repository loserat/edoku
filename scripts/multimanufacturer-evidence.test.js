const test=require('node:test'),assert=require('node:assert/strict');
const {pageEvidence}=require('../services/manufacturerPageService'),{aliasFor,publisherNames}=require('../services/manufacturerSourcePolicy');
const pageUrl='https://manufacturer.example/product/47110001/',sourceUrl='https://manufacturer.example/p/47110001.pdf';
const card=(sku='47110001',model='SYN-100')=>`<p>#${sku} | Maße: 10 x 20 mm</p><p>Produkt</p><h1>${model}</h1><a href="${sourceUrl}">Datenblatt</a>`;
test('Eigene sichtbare Nummer vor Produktkopf: URL und Original bleiben exakt gebunden, Nachbar/Metadaten genügen nicht',()=>{
 const run=(html,model='47110001',extra={})=>pageEvidence({html,pageUrl,sourceUrl,model,...extra});assert.equal(run(card()).matched,true);assert.equal(run(card(),'SYN-100').documentModel,'47110001');
 for(const html of [card('47110002'),card().replace('<p>#','<input value="#'),card().replace('<h1>','<h2>').replace('</h1>','</h2>'),card()+card(),card().replace('href=','data-other=')])assert.equal(run(html).matched,false,html);
 for(const extra of [{pageUrl:'https://manufacturer.example/product/471100010/'},{sourceUrl:'https://manufacturer.example/p/47110002.pdf'},{pageUrl:'https://manufacturer.example/product/other/?id=47110001'},{pageUrl:'https://other.example/product/47110001/'}])assert.equal(run(card(),'47110001',extra).matched,false,JSON.stringify(extra));
 assert.equal(run(card('47110001','SYN-100-L'),'SYN-100').matched,false);
});
const selected=()=>'<h1>SYN-100</h1></div><div><span><span>Item number</span> EP12345678</span><span><span>GTIN</span> 4015120055379</span></div><a href="https://manufacturer.example/product/ep12345678/download/ep12345678_ds.pdf">PDF</a>';
test('Eigener Produktkopf mit eigener SKU und GTIN: beschriftete unmittelbare Werte statt fremder EAN',()=>{
 const run=(html,extra={})=>pageEvidence({html,pageUrl:'https://manufacturer.example/product/ep12345678',sourceUrl:'https://manufacturer.example/product/ep12345678/download/ep12345678_ds.pdf',model:'SYN-100',...extra});
 const r=run(selected());assert.equal(r.via,'selected_labeled_header');assert.equal(r.documentModel,'EP12345678');assert.deepEqual(r.sourceGtins,['4015120055379']);
 for(const html of [selected().replace('4015120055379','4015120055370'),selected().replace('Item number','Other number'),selected().replace('<h1>','<h2>').replace('</h1>','</h2>'),selected().replace('EP12345678','EP99999999'),selected().replace('<div><span>','<div>Accessory</div><div><span>')])assert.notEqual(run(html).via,'selected_labeled_header');
 assert.notEqual(run(selected(),{sourceUrl:'https://manufacturer.example/product/ep12345679/download/ep12345679_ds.pdf'}).via,'selected_labeled_header');
});
test('Rittal: bekannte Familien behalten alle Buchstaben und Ziffern, explizite Admin-Aliase gehen vor',()=>{
 for(const model of ['DK 7072.100','SK 3110.000','VX 5301.326'])assert.equal(aliasFor('Rittal',model),model.replace('.',''));
 for(const model of ['XX 3110.000','SK 3110.000-L','SK 311.000','SK3110.000'])assert.equal(aliasFor('Rittal',model),null);
 assert.equal(aliasFor('Other','SK 3110.000'),null);assert.equal(aliasFor('Rittal','SK 3110.000',{Rittal:{'SK 3110.000':'EXPLICIT'}}),'EXPLICIT');
 assert.deepEqual(publisherNames('REAN',{REAN:{domains:['manufacturer.example'],names:['Override']}}),['REAN','Override']);
});
test('Überlange Nachbartabellen: fremde ganze Kennungen sperren eigenes Produkt nicht, ganze eigene Zelle bleibt begrenzt',()=>{
 const {htmlArticleEvidence}=require('../services/genericProductEvidenceService'),{pageContent}=require('../services/manufacturerPageService');
 const table=target=>'<table><tr><th>Typ</th><th>Beschreibung</th></tr>'+Array.from({length:61},(_,i)=>'<tr><td>'+(i===60?target:'OTHER-'+i)+'</td><td>Produkt</td></tr>').join('')+'</table>';
 assert.equal(htmlArticleEvidence(table('SYN-100-L'),'SYN-100',pageContent,()=>true).state,'not_found');
 assert.equal(htmlArticleEvidence(table('SYN-100'),'SYN-100',pageContent,()=>true).state,'limited');
 assert.equal(htmlArticleEvidence(table('X-SYN-100'),'SYN-100',pageContent,()=>true).state,'not_found');
});
test('API/MCP: neue Kopfbelege liefern ausschließlich pending, fremde Variante und vorhandene Daten bleiben geschützt',async()=>{
 const {PDFDocument}=require('pdf-lib'),{catalogueFixture}=require('./helpers/catalogueFixture'),{readJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService');
 const cases=[{model:'47110001',pageUrl,sourceUrl,html:card(),text:'Testhersteller\nArtikelnummer: 47110001\nProduktbeschreibung: Testprodukt'},
 {model:'SYN-100',pageUrl:'https://manufacturer.example/product/ep12345678',sourceUrl:'https://manufacturer.example/product/ep12345678/download/ep12345678_ds.pdf',html:selected(),text:'DATA SHEET\nSYN-100\nItem number   GTIN\nEP12345678   4015120055379\nProduct description\nTechnical product'},
 {manufacturer:'Rittal',model:'SK 1234.567',pageUrl:'https://www.rittal.com/de-de/product?variantId=1234567',sourceUrl:'https://www.rittal.com/pdf-creator/variant/de-de/1234567',html:'<h1>Synthetic</h1><h2>Artikel-Nr.: SK 1234567</h2><a href="https://www.rittal.com/pdf-creator/variant/de-de/1234567">PDF</a>',text:'Rittal\nTechnisches Datenblatt\nSK 1234.567\nArtikel-Nr.: SK 1234.567'}];
 for(const c of cases){const pdf=await PDFDocument.create();pdf.addPage().drawText(c.text,{x:40,y:740,size:11});const f=await catalogueFixture({...c,models:[c.model],bytes:Buffer.from(await pdf.save()),browser:false});try{
  const files=dataFilesForProject(f.root,'alice','same'),before={devices:await readJson(files.geraetelisten),attachments:await readJson(files.anhaenge),views:f.db.prepare('SELECT count(*) n FROM document_review_views').get().n};const {catalogueId,...metadata}=f.metadata;metadata.title=c.model+' – Datenblatt';
  const p=await f.call({metadata});assert.ok(!p.isError,JSON.stringify(p));const doc=p.structuredContent.data;assert.equal(doc.state,'pending');assert.equal(doc.productVerification.state,'matched');assert.equal((await f.call({metadata})).structuredContent.data.id,doc.id);
  assert.equal((await f.call({metadata:{...metadata,deviceReferences:[{...f.refs[0],position:4}]}})).isError,true);
  assert.deepEqual(await readJson(files.geraetelisten),before.devices);assert.deepEqual(await readJson(files.anhaenge),before.attachments);assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,before.views);
 }finally{await f.cleanup();}}
});
test('V25 eröffnet nur passende alte Quellen-/Kopfbefunde; aktuelle und echte Varianten-/Netzsperren bleiben erhalten',()=>{
 const {retryAfterPolicyChange}=require('../services/productDocumentVerificationService');
 const examples=[['Rittal','SK 3110.000','manufacturer_page_article_not_confirmed','https://www.rittal.com/de-de/p'],['Spelsberg','31060801','manufacturer_page_article_not_confirmed','https://www.spelsberg.de/p/31060801/'],['Esylux','SYN-100','manufacturer_not_in_pdf','https://www.esylux.de/p'],['Niedax','SYN-100','product_table_layout_limit','https://products.niedax.de/p']];
 for(const [manufacturer,model,reason,url]of examples){const record={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v24',reason,sources:[url]},target={manufacturer,model};assert.equal(retryAfterPolicyChange(record,target),true);assert.equal(retryAfterPolicyChange({...record,verificationPolicy:'manufacturer_pdf_article_variant_v25'},target),false);assert.equal(retryAfterPolicyChange({...record,reason:reason+' variant_not_confirmed'},target),false);assert.equal(retryAfterPolicyChange({...record,reason:'SOURCE_HTTP_ERROR'},target),false);}
});
