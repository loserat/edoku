const test=require('node:test'),assert=require('node:assert/strict');
const copy=require('../services/manufacturerCopyVerificationService'),type=require('../services/datasheetDocumentTypeService'),generic=require('../services/genericProductEvidenceService');
const row=(...values)=>({cells:values.map((text,i)=>({text,x:i*150}))});
const target={manufacturer:'Maker',model:'SOCKET-2',variant:''};
const extract=pages=>({pages,totalPages:pages.length,truncated:false});
test('Vertikale PDF-Textreihenfolge verwendet nur erhaltene geometrische Eigenschaften und vollständige Kennungen',()=>{
 const p={page:1,text:'Data sheet\nMaker GmbH\n7654321\nSOCKET-2\nTyp\nArt.-Nr.',tableLines:[row('Art.-Nr.','7654321'),row('Typ','SOCKET-2'),row('Bezeichnung 1','Socket outlet')]};
 assert.equal(copy.inspect(extract([p]),[target],{}).match.state,'matched');
 for(const model of ['SOCKET','SOCKET-20','XSOCKET-2'])assert.equal(generic.findArticleEvidence([p],model).state,'not_found');
 const bad=structuredClone(p);bad.tableLayoutTruncated=true;assert.notEqual(copy.inspect(extract([bad]),[target],{}).match?.state,'matched');
 const neighbor={page:2,text:'Data sheet\nMaker GmbH',tableLines:[row('Art.-Nr.','7654322'),row('Typ','SOCKET-2'),row('Bezeichnung 1','Different socket')]};
 assert.equal(generic.findArticleEvidence([p,neighbor],target.model).state,'ambiguous');
 const shift=structuredClone(p);shift.tableLines[1].cells[1].x+=20;assert.equal(generic.findArticleEvidence([shift],target.model).state,'not_found');
});
const technical=()=>extract([{page:1,text:'MODEL-7\nTechnical Information\nMaker GmbH',tableLines:[row('MODEL-7'),row('3 pole connector'),row('Technical Information')]},{page:2,text:'Product\nTitle MODEL-7\nConnection Type XLR\nGender female\nRated Current 10 A',tableLines:[row('Product'),row('Title','MODEL-7'),row('Connection Type','XLR'),row('Gender','female'),row('Rated Current','10 A')]}]);
test('Eigener Modellkopf und nachfolgender technischer Titel bestätigen nur dieselbe vollständige Ausführung',()=>{
 const d=technical(),t={...target,model:'MODEL-7'};assert.equal(copy.inspect(d,[t],{}).match.state,'matched');
 for(const model of ['MODEL-7-B','MODEL-70'])assert.notEqual(copy.inspect(d,[{...t,model}],{}).match?.state,'matched');
 const wrong=technical();wrong.pages[1].tableLines[1]=row('Title','MODEL-8');assert.notEqual(copy.inspect(wrong,[t],{}).match?.state,'matched');
 const cropped=technical();cropped.pages[1].tableLayoutTruncated=true;assert.notEqual(copy.inspect(cropped,[t],{}).match?.state,'matched');
 const catalog=technical();catalog.pages[0].text='Product catalogue\n'+catalog.pages[0].text;assert.equal(copy.inspect(catalog,[t],{}).reason,'CATALOGUE_NOT_ALLOWED');
 assert.equal(copy.inspect(d,[{...t,storedArticleNumber:'OTHER-88'}],{}).match.targets[0].reason,'document_order_number_unconfirmed');
});
const designated=()=>extract([{page:1,text:'Maker GmbH\nType designation: SWITCH-00-3/F\nArticle number: SKU12345\nhttps://maker.example/$catalogue/datasheet.xhtml 1/2',tableLines:[row('Maker - SWITCH-00-3/F'),row('Type designation: SWITCH-00-3/F'),row('Article number: SKU12345'),row('Type','SWITCH-00-3/F'),row('Rated operating current I :','160 A'),row('Size','NH00'),row('Product standard','IEC 60947-3'),row('Rated frequency','50 Hz')]},{page:2,text:'Maker - SWITCH-00-3/F\nDocuments\n\uf15b Catalogue Appendix \uf08e\nhttps://maker.example/$catalogue/datasheet.xhtml 2/2',tableLines:[row('Maker - SWITCH-00-3/F'),row('Poles','3'),row('Documents'),row('Catalogue Appendix','\uf08e')]}]);
test('Produktadresse und ausdrücklich dargestellte Dokumentverweise sind keine Katalogüberschrift',()=>{
 const d=designated(),t={...target,model:'SWITCH-00-3/F'};assert.equal(copy.inspect(d,[t],{}).match.state,'matched');
 for(const patch of [{pages:[{page:1,text:'Product catalogue\nMaker\nType: SWITCH-00-3/F'}]},{pages:d.pages,documentTitle:'Main catalogue'},{pages:d.pages,linkLabel:'Catalogue'}])assert.equal(type.inspect({...patch,ownProductRecord:true}).reason,'CATALOGUE_NOT_ALLOWED');
 const named=structuredClone(d);named.pages[0].text='Catalogue\n'+named.pages[0].text;assert.equal(copy.inspect(named,[t],{}).reason,'CATALOGUE_NOT_ALLOWED');
 const unknown=structuredClone(d);unknown.pages[0].tableLines=[];assert.equal(copy.inspect(unknown,[t],{}).reason,'CATALOGUE_NOT_ALLOWED');
 for(const url of ['https://maker.example/datasheet.xhtml 1/1','https://maker.example/$catalogue/product.pdf 1/1'])assert.equal(type.inspect({pages:[{page:1,text:url}]}).state,'unconfirmed');
});
test('Beschreibende Typzusätze bleiben exakt durch Polzahl, Nennstrom und Baugröße belegt',()=>{
 const d=designated(),model='SWITCH-00-3/F, 3x160A, Gr.:00',t={...target,model};assert.equal(copy.inspect(d,[t],{}).match.state,'matched');
 for(const other of ['SWITCH-00-3/F, 4x160A, Gr.:00','SWITCH-00-3/F, 3x250A, Gr.:00','SWITCH-00-3/F, 3x160A, Gr.:01','SWITCH-00-3/F-FM, 3x160A, Gr.:00'])assert.notEqual(copy.inspect(d,[{...t,model:other}],{}).match?.state,'matched');
 const foreign=designated();foreign.pages[1].tableLines[0]=row('Maker - OTHER-00-3/F');assert.notEqual(copy.inspect(foreign,[t],{}).match?.state,'matched');
 const duplicate=designated();duplicate.pages[1].tableLines.splice(2,0,row('Poles','4'));assert.notEqual(copy.inspect(duplicate,[t],{}).match?.state,'matched');
 assert.equal(copy.inspect(d,[{...t,storedArticleNumber:'SKU12346'}],{}).match.targets[0].reason,'document_order_number_unconfirmed');
});
test('Nur betroffene ältere Quellenprüfungen werden einmal wieder aufgenommen, Konflikte und Transportfehler bleiben geschützt',()=>{
 const {retryAfterPolicyChange,POLICY}=require('../services/productDocumentVerificationService'),record={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v33',reason:'COPY_PUBLISHER_UNCONFIRMED',sources:['https://new.abb.com/products/a','https://merchant.example/file.pdf']};
 assert.equal(retryAfterPolicyChange(record,{manufacturer:'ABB',model:'MODEL-7'}),true);
 for(const patch of [{verificationPolicy:POLICY},{reason:'variant_not_confirmed'},{reason:'document_order_number_conflict'},{reason:'SOURCE_HTTP_ERROR'},{reason:'PDF_FULL_READ_INCOMPLETE'},{outcome:'not_found'},{sources:[record.sources[0]]}])assert.equal(retryAfterPolicyChange({...record,...patch},{manufacturer:'ABB',model:'MODEL-7'}),false);
});
test('Strom-/Fehlerstrom-Typnotation behält alle Kennungszeichen und benötigt eigenen Typ/SKU/GTIN-Block',()=>{
 const d=extract([{page:1,text:'Technical Data\nMaker GmbH',tableLines:[row('Extended Product Type','F204 A-63/0.03-L'),row('Product ID','SKU123456'),row('EAN','4006381333931'),row('Width','70 mm'),row('Height','85 mm')]}]);
 for(const model of ['F204A-63/0,03L','F204 A-63/0.03-L'])assert.equal(copy.inspect(d,[{...target,model}],{}).match.state,'matched');
 for(const model of ['F204A-40/0,03L','F204A-63/0,03','F204A-63/0,03R','F204A-63/0,3L','F204A-63/0,03L-FM','F204A63/0,03L'])assert.notEqual(copy.inspect(d,[{...target,model}],{}).match?.state,'matched');
 const bad=structuredClone(d);bad.pages[0].tableLines[2]=row('EAN','4006381333932');assert.notEqual(copy.inspect(bad,[{...target,model:'F204A-63/0,03L'}],{}).match?.state,'matched');
 assert.equal(copy.inspect(d,[{...target,model:'F204A-63/0,03L',storedArticleNumber:'OTHER-99'}],{}).match.targets[0].reason,'document_order_number_unconfirmed');
});
test('Technische Modellköpfe dürfen weder Nachbarfarben noch spätere fremde Titelfelder übernehmen',()=>{
 const t={...target,model:'MODEL-7'},d=technical();
 d.pages[0].text+='\nMODEL-7 gray\nMODEL-7-B black';d.pages[0].tableLines[2]=row('Article Variations');d.pages[0].tableLines.push(row('Article Name','Details','Packaging'),row('MODEL-7','gray'),row('MODEL-7-B','black'),row('Technical Information'),row('MODEL-7','All rights reserved','1 / 2'));
 assert.equal(copy.inspect(d,[{...t,variant:'grau'}],{}).match.state,'matched');
 assert.equal(copy.inspect(d,[{...t,variant:'schwarz'}],{}).match.state,'unclear');
 const ambiguous=technical();ambiguous.pages[0].tableLines.unshift(row('OTHER-88'));assert.notEqual(copy.inspect(ambiguous,[t],{}).match?.state,'matched');
 const later=technical();later.pages[1].tableLines.unshift(row('Other product'),row('Title','OTHER-88'));assert.notEqual(copy.inspect(later,[t],{}).match?.state,'matched');
});
test('Dynamische Hersteller-PDF wird pro Vorschlag einmal geladen; fremde Uploads erhalten keinen internen Prüfnachweis',async()=>{
 const fs=require('node:fs/promises'),crypto=require('node:crypto'),{PDFDocument}=require('pdf-lib');
 const {fixture}=require('./helpers/integrationFixture'),{writeJson,readJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService');
 const {createProductDocumentVerificationService}=require('../services/productDocumentVerificationService'),{createDocumentAssistantService}=require('../services/documentAssistantService');
 const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),pdf=async n=>{const d=await PDFDocument.create();d.addPage().drawText('Product data sheet\nCopyright Maker GmbH\nType: A-100\nVoltage: 24 V\nColour: red\nSnapshot: '+n,{x:40,y:740,size:12});return Buffer.from(await d.save());};
 const originals=[await pdf(1),await pdf(2)],f=await fixture({productChecks:true,setup:async({root})=>{await writeJson(require('node:path').join(root,'config/manufacturerSources.json'),{maker:{domains:['maker.example']}});await writeJson(dataFilesForProject(root,'alice','same').leistungsbereiche,{aktiv:['Elektroinstallation / DIN VDE 0100'],optionen:['Elektroinstallation / DIN VDE 0100']});await writeJson(dataFilesForProject(root,'alice','same').geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:'Elektroinstallation / DIN VDE 0100',positionen:[{pos:1,hersteller:'Maker',typ:'A-100'}]}]);}});
 try{
  let downloads=0;const verifier=createProductDocumentVerificationService(f.root,{sourceLoader:async url=>({bytes:originals[Math.min(downloads++,1)],finalUrl:url})});
  const service=createDocumentAssistantService(f.root,{db:f.db,verificationService:verifier}),job=service.create('alice','same',{instruction:'Synthetic dynamic original test'}),metadata={sourceLabel:'Maker via merchant',reason:'Synthetic original source review.',title:'Maker A-100',category:'Datenblätter',sourceKind:'manufacturer_copy',manufacturerPageUrl:'https://maker.example/product/A-100',sourceUrl:'https://merchant.example/dynamic.pdf',deviceReferences:[{listId:'devices',position:1,manufacturer:'Maker',model:'A-100'}]};
  const before=await readJson(dataFilesForProject(f.root,'alice','same').geraetelisten);
  const proposed=await service.manufacturerDocument('alice',job.id,{metadata});assert.equal(downloads,1);assert.equal(proposed.state,'pending');assert.equal(proposed.sha256,sha(originals[0]));assert.equal(proposed.productVerification.manualSourceReviewRequired,true);
  const stored=await service.content('alice',job.id,proposed.id);assert.equal(sha(stored.bytes),sha(originals[0]));
  const next=await service.manufacturerDocument('alice',job.id,{mode:'check',metadata});assert.equal(downloads,2);assert.equal(next.verification.sha256,sha(originals[1]));
  await assert.rejects(service.propose('alice',job.id,metadata,{buffer:await pdf(3),originalName:'upload.pdf'}),e=>e.apiCode==='PRODUCT_DOCUMENT_UNCONFIRMED'&&e.verification.reason==='uploaded_file_differs_from_manufacturer');
  assert.equal(downloads,3);
  const concurrent=createDocumentAssistantService(f.root,{db:f.db,verificationService:verifier,checkStorage:async()=>{const files=dataFilesForProject(f.root,'alice','same'),value=await readJson(files.projekt);value.concurrentNote='keep user edit';await writeJson(files.projekt,value);}});
  await assert.rejects(concurrent.manufacturerDocument('alice',job.id,{metadata}),e=>e.status===409);assert.equal(downloads,4);assert.equal((await readJson(dataFilesForProject(f.root,'alice','same').projekt)).concurrentNote,'keep user edit');
  assert.equal(service.get('alice',job.id).documents.length,1);assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);assert.deepEqual(await readJson(dataFilesForProject(f.root,'alice','same').geraetelisten),before);
 }finally{await f.cleanup();}
});
