const test=require('node:test'),assert=require('node:assert/strict');
const {inspect}=require('../services/manufacturerCopyVerificationService'),{findArticleEvidence}=require('../services/genericProductEvidenceService'),{pageEvidence}=require('../services/manufacturerPageService');
const row=(...values)=>({cells:values.map((text,i)=>({text,x:i*100}))});
const t={manufacturer:'Maker',model:'R123456',variant:''};
const extract=(rows,text='Product information\nTechnical Data\nCopyright Maker GmbH')=>({pages:[{page:1,text,tableLines:rows}],totalPages:1,truncated:false});
const ownRows=[row('Product information'),row('R123456'),row('Connection module, gray','1 Pcs.'),row('Technical Data'),row('Width','88 mm'),row('Height','88 mm')];
test('Eigener Erstseitenkopf trägt Artikel und technische Eigenschaften; Zubehör und längere Kennungen nicht',()=>{
 const d=extract(ownRows);assert.equal(inspect(d,[t],{}).match.state,'matched');
 for(const model of ['R12345','R1234560','R123456-FM'])assert.equal(inspect(d,[{...t,model}],{}).match.state,'unclear');
 const accessory=structuredClone(d);accessory.pages[0].tableLines=ownRows.map(r=>row(...r.cells.map(c=>c.text==='R123456'?'OTHER-100':c.text)));accessory.pages.push({page:2,text:d.pages[0].text,tableLines:ownRows});accessory.totalPages=2;assert.equal(inspect(accessory,[t],{}).match.state,'unclear');
 const truncated=structuredClone(d);truncated.pages[0].tableLayoutTruncated=true;assert.equal(inspect(truncated,[t],{}).match.state,'unclear');
 const ambiguous=extract([row('Product information'),row('OTHER-100'),...ownRows.slice(1)]);assert.equal(inspect(ambiguous,[t],{}).match.state,'unclear');
 assert.equal(inspect(d,[{...t,variant:'blau'}],{}).match.state,'unclear');
 assert.equal(inspect(d,[{...t,storedArticleNumber:'OTHER-100'}],{}).match.targets[0].reason,'document_order_number_unconfirmed');
});
test('Mitgelieferte Anleitung ist kein Dokumenttitel; echte Anleitungen und Kataloge bleiben abgewiesen',()=>{
 const supply=[...ownRows.slice(0,3),row('Included module'),row('Installation instructions'),...ownRows.slice(3)];
 assert.equal(inspect(extract(supply,'Product information\nR123456\nContents\nInstallation instructions\nTechnical Data\nCopyright Maker GmbH'),[t],{}).match.state,'matched');
 assert.ok(inspect(extract(ownRows,'Maker\nR123456\nRevision 1\nInstallation instructions\nTechnical Data\nCopyright Maker GmbH'),[t],{}).reason);
 for(const heading of ['Installation instructions','Product catalogue','Selection guide'])assert.ok(inspect(extract(ownRows,heading+'\nTechnical Data\nCopyright Maker GmbH'),[t],{}).reason,heading);
});
test('Getrennte Artikelbeschriftung bindet nur die eigene geometrisch benachbarte Nummer',()=>{
 const rows=[row('Data sheet'),{cells:[{text:'Artikel',x:200}]},row('DATA – SHEET'),{cells:[{text:'333.404',x:185}]},row('Sockets:','Steckdosen:'),row('Connection:','Anschluss:')];
 let r=inspect(extract(rows,'Data sheet\nCopyright Maker GmbH'),[{...t,model:'333.404',storedArticleNumber:'333.404'}],{});assert.equal(r.match.state,'matched');
 const shifted=structuredClone(rows);shifted[3].cells[0].x=0;r=inspect(extract(shifted,'Data sheet\nCopyright Maker GmbH'),[{...t,model:'333.404'}],{});assert.equal(r.match.state,'unclear');
});
test('Bestelltabelle überspringt genau eine ausgerichtete Einheitenzeile, keine Werte oder Fremdnummern',()=>{
 const rows=[row('Beschreibung','MB','Typ','Bestell-Nr.','Verp.-einh.','Gew. (inkl. Verp.)'),{cells:[{text:'[St.]',x:400},{text:'[kg]',x:500}]},row('Koppler','2','LK/S 4.3','SKU-17','1','0,10')];
 assert.equal(findArticleEvidence([{page:15,text:'',tableLines:rows}],'LK/S 4.3').evidence.identity.sku,'SKU-17');
 for(const unit of ['SKU-17','[unknown]']){const changed=structuredClone(rows);changed[1].cells[0].text=unit;assert.equal(findArticleEvidence([{page:15,text:'',tableLines:changed}],'LK/S 4.3').state,'not_found');}
 assert.equal(findArticleEvidence([{page:15,text:'',tableLines:rows}],'LK/S 4.2').state,'not_found');
});
test('DEHN Einzelkopf bindet exakten Typ und veröffentlichten Originalpfad ohne FM-Ergänzung',()=>{
 const sourceUrl='https://dxeifbnwdc27t.cloudfront.net/asset/doc/952315_DE-de.pdf',pageUrl='https://www.dehn.de/de-DE/store/f/295255/dehnguard';
 const html='<div>Art.-Nr. 952315</div><div>DG M TT 275 FM</div><a href="'+sourceUrl+'">Datenblatt</a>';
 const input={html,pageUrl,sourceUrl,model:'DG M TT 275 FM',manufacturer:'Dehn'};assert.equal(pageEvidence(input).matched,true);
 for(const patch of [{model:'DG M TT 275'},{storedArticleNumber:'952310'},{sourceUrl:sourceUrl.replace('952315','952310')}])assert.equal(pageEvidence({...input,...patch}).matched,false);
});
test('Grafischer Herausgeber bleibt eigener Beleg, keine Händlerzeile oder Client-Herkunftsbestätigung',()=>{
 const d=extract(ownRows,'Data sheet');assert.equal(inspect(d,[t],{}).reason,'COPY_PUBLISHER_UNCONFIRMED');
 d.pages[0].publisherOcrText='Maker';let r=inspect(d,[t],{});assert.equal(r.match.state,'matched');assert.equal(r.match.targets[0].manufacturerEvidence,'pdf_visual_publisher');
 d.pages[0].publisherOcrText='Manufacturer: Maker';assert.equal(inspect(d,[t],{}).reason,'COPY_PUBLISHER_UNCONFIRMED');
 d.pages[0].publisherOcrText='Maker';assert.equal(inspect(d,[{...t,model:'R999999'}],{}).match.state,'unclear');
});
test('Nur belegte betroffene V30-PDF-Sperren werden neu prüfbar, keine Konflikte oder Transportfehler',()=>{
 const {retryAfterPolicyChange,POLICY}=require('../services/productDocumentVerificationService'),r={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v30',reason:'COPY_PUBLISHER_UNCONFIRMED',sources:['https://new.abb.com/products/a','https://merchant.example/file.pdf']},target={manufacturer:'ABB',model:'A-100'};
 assert.equal(retryAfterPolicyChange(r,target),true);
 for(const patch of [{verificationPolicy:POLICY},{reason:'variant_not_confirmed'},{reason:'SOURCE_HTTP_ERROR 403'},{reason:'document_product_gtin_conflict'},{sources:[r.sources[0]]},{outcome:'not_found'}])assert.equal(retryAfterPolicyChange({...r,...patch},target),false);
 const owned={...r,verificationPolicy:'manufacturer_pdf_article_variant_v31',sources:['https://www.obo.de/product','https://files.obo.de/original.pdf']};
 assert.equal(retryAfterPolicyChange(owned,{manufacturer:'OBO',model:'A-100'}),true);
 // V34 can recheck externally hosted originals with the corrected graphical issuer reader.
 assert.equal(retryAfterPolicyChange({...owned,sources:[owned.sources[0],'https://merchant.example/file.pdf']},{manufacturer:'OBO',model:'A-100'}),true);
});
test('Tatsächliche Hersteller-Downloadwurzel belegt nur den Herausgeber, keine Artikel oder fremden Redirects',()=>{
 const d=extract(ownRows,'Data sheet'),profiles={maker:{domains:['maker.example']}},origin={sourceUrl:'https://maker.example/a.pdf',finalUrl:'https://files.maker.example/a.pdf'};
 const r=inspect(d,[t],profiles,origin);assert.equal(r.match.state,'matched');assert.equal(r.match.targets[0].manufacturerEvidence,'registered_pdf_origin');
 for(const patch of [{sourceUrl:'https://merchant.example/a.pdf'},{finalUrl:'https://merchant.example/a.pdf'}])assert.equal(inspect(d,[t],profiles,{...origin,...patch}).reason,'COPY_PUBLISHER_UNCONFIRMED');
 assert.equal(inspect(d,[t],{maker:{domains:[]}},origin).reason,'COPY_PUBLISHER_UNCONFIRMED');
 assert.equal(inspect(d,[{...t,model:'R999999'}],profiles,origin).match.state,'unclear');
 assert.equal(inspect(extract(ownRows,'Data sheet\nManufacturer: Other'),[t],profiles,origin).reason,'manufacturer_conflict');
});
test('Eigener Article-name/number-Kopf behält vollständige Modellnotation und bindet gespeicherte Kennungen',()=>{
 const d=extract([row('Product description'),row('Article name','X5 6-50'),row('Article number','357683')],'Technical Data Sheet\nCopyright Maker GmbH');
 assert.equal(inspect(d,[{...t,model:'X5 6-50',storedArticleNumber:'357683'}],{}).match.state,'matched');
 assert.equal(inspect(d,[{...t,model:'X5/6-50'}],{}).reason,'document_article_conflict');
 assert.equal(inspect(d,[{...t,model:'X5 6-50',storedArticleNumber:'357684'}],{}).match.state,'unclear');
 d.pages.push({page:2,text:'Technical Data Sheet\nArticle name: Other-100\nColour: gray'});d.totalPages=2;
 assert.equal(inspect(d,[{...t,model:'Other-100'}],{}).reason,'document_article_conflict');
});
test('Begrenzte echte Bilderkennung liefert den Herausgeber ohne Artikelentscheidung',{skip:require('node:child_process').spawnSync('tesseract',['--version']).status!==0},async()=>{
 const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{PDFDocument}=require('pdf-lib');const folder=await fs.mkdtemp(path.join(os.tmpdir(),'issuer-test-'));
 try{const pdf=await PDFDocument.create();const p=pdf.addPage();p.drawText('Maker',{x:40,y:760,size:32});p.drawText('WrongPublisher',{x:40,y:400,size:32});const file=path.join(folder,'issuer.pdf');await fs.writeFile(file,await pdf.save());const text=await require('../services/pdfPublisherOcrService').extract(file);assert.match(text,/Maker/);assert.doesNotMatch(text,/WrongPublisher/);assert.equal(await require('../services/pdfPublisherOcrService').extract(path.join(folder,'missing.pdf')),null);}finally{await fs.rm(folder,{recursive:true,force:true});}
});
