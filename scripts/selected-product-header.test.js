const test=require('node:test'),assert=require('node:assert/strict');
const {pageEvidence,projectPageHtml}=require('../services/manufacturerPageService');
const pageUrl='https://www.obo.de/de-de/produkte/traegerplatte-2-x-typ-b-fuer-montagetraeger-7407784.html';
const sourceUrl='https://www.obo.de/datasheet/de-de/7407784/MTM_2B-7407784-de_DE.pdf';
const fields='<span>Typ MTM 2B</span><span>Art.Nr. 7407784</span><span>EAN 4012195113096</span>';
const body=`<h1>Trägerplatte 2 x Typ B für Montageträger</h1>${fields}<a href="${sourceUrl}">Datenblatt (PDF)</a>`;
const input={html:body,pageUrl,sourceUrl,manufacturer:'OBO Bettermann',model:'MTM2B'};
test('Eigener Kopf mit echten Layout-Hüllen und leeren Kopierknöpfen bleibt identisch gebunden',()=>{
 const wrapped=body.replace(fields,fields.replace(/(<span>[^<]+<\/span>)/g,'<div>$1<button><svg><path d="x"/></svg></button></div>'));
 for(const html of [wrapped,projectPageHtml(wrapped)])assert.equal(pageEvidence({...input,html}).matched,true);
 for(const html of [wrapped.replace('</h1>','</h1><h2>Zubehör</h2>'),wrapped.replace('Typ MTM 2B','Typ MTM 2K'),wrapped.replace('</span>','</span><span>Typ MTM 2K</span>')])assert.equal(pageEvidence({...input,html}).matched,false);
 const dimensions=body.replace('Trägerplatte 2 x Typ B für Montageträger','Endstück, für Geräteeinbaukanal Rapid 80 Typ GS-70130').replaceAll('MTM 2B','GS-E70130RW').replaceAll('MTM_2B','GS-E70130RW');
 const args={...input,html:dimensions,model:'GS-E70/130RW',sourceUrl:sourceUrl.replace('MTM_2B','GS-E70130RW'),storedArticleNumber:'7407784',storedProductGtin:'4012195113096'};
 const result=pageEvidence(args);assert.equal(result.matched,true);assert.equal(result.documentModel,'GS-E70130RW');
 assert.equal(pageEvidence({...args,storedArticleNumber:undefined}).matched,false);
 assert.equal(pageEvidence({...args,storedProductGtin:'4000000000006'}).matched,false);
});
test('Getrennte Typ-/Bestellnummerfelder: zusammengesetzter Bestand bleibt erhalten, kein Suffix wird ergänzt',()=>{
 const pageUrl='https://www.dehn.de/de-DE/store/f/123456/product',sourceUrl='https://dxeifbnwdc27t.cloudfront.net/asset/test/925001_DE-de.pdf';
 const html=`<h1>BUStector</h1><div><div>Art.-Nr. 925001</div><div>BT 24</div></div><div><dt>Datenblätter</dt><a href="${sourceUrl}">925001_DE-de.pdf</a></div>`;
 const args={html,pageUrl,sourceUrl,manufacturer:'Dehn',model:'BT 24 - 925 001'};
 const result=pageEvidence(args);assert.equal(result.matched,true);assert.equal(result.documentModel,'BT 24');assert.equal(result.pageArticleNumber,'925001');
 for(const change of [{html:html.replace('BT 24','BT 24 FM')},{storedArticleNumber:'925002'},{html:html.replace('</h1>','</h1><div>Art.-Nr. 925001</div><div>BT 24</div>')},{sourceUrl:sourceUrl.replace('925001','925002')},{model:'BT 24 - 925 002'}])assert.equal(pageEvidence({...args,...change}).matched,false);
 const {originalEvidence}=require('../services/compoundProductHeaderService');
 const rows=(model,sku)=>[{cells:[{text:'Typ',x:10},{text:model,x:110}]},{cells:[{text:'Art-Nr.',x:10},{text:sku,x:110}]}];
 const original=(model='BT 24',sku='925001')=>[{page:1,text:'DEHN\nProduktdatenblatt',tableLines:rows(model,sku)}];
 assert.equal(originalEvidence(original(),result).state,'matched');
 for(const pages of [original('BT 24 FM'),original('BT 24','925002'),[...original(),...original()],original().map(p=>({...p,tableLayoutTruncated:true})),original().map(p=>({...p,tableLines:[...p.tableLines,...rows('OTHER','925002')]}))])assert.notEqual(originalEvidence(pages,result).state,'matched');
});
test('API/MCP: Typ und Bestellnummer müssen auch im PDF zusammenpassen; Freigaben bleiben manuell',async()=>{
 const {PDFDocument}=require('pdf-lib'),{catalogueFixture}=require('./helpers/catalogueFixture');
 const {readJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService');
 const pageUrl='https://www.dehn.de/de-DE/store/f/123456/product',sourceUrl='https://dxeifbnwdc27t.cloudfront.net/asset/test/925001_DE-de.pdf';
 const html=`<h1>BUStector</h1><div><div>Art.-Nr. 925001</div><div>BT 24</div></div><a href="${sourceUrl}">Datenblatt</a>`;
 for(const [sku,expected]of [['925001','matched'],['925002','unclear']]){
  const pdf=await PDFDocument.create(),p=pdf.addPage();p.drawText('DEHN\nProduktdatenblatt',{x:40,y:740,size:11});
  for(const [y,label,value]of [[650,'Typ','BT 24'],[630,'Art-Nr.',sku]]){p.drawText(label,{x:40,y,size:11});p.drawText(value,{x:240,y,size:11});}
  const f=await catalogueFixture({bytes:Buffer.from(await pdf.save()),manufacturer:'Dehn',models:['BT 24 - 925 001'],pageUrl,sourceUrl,html,browser:false});
  try{
   const files=dataFilesForProject(f.root,'alice','same'),before=JSON.stringify(await readJson(files.geraetelisten));
   const {catalogueId,...metadata}=f.metadata;metadata.title='DEHN BT 24 – Datenblatt';metadata.sourceLabel='Künstliches Herstelleroriginal';
   const check=await f.requestApi({mode:'check',metadata});assert.equal(check.status,200,JSON.stringify(check.data));assert.equal(check.data.data.verification.state,expected);
   const proposal=await f.call({metadata});
   if(expected==='matched'){assert.ok(!proposal.isError,JSON.stringify(proposal));assert.equal(proposal.structuredContent.data.state,'pending');assert.equal((await f.call({metadata})).structuredContent.data.id,proposal.structuredContent.data.id);}
   else assert.equal(proposal.isError,true);
   assert.equal(JSON.stringify(await readJson(files.geraetelisten)),before);assert.deepEqual(await readJson(files.anhaenge),[]);assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
  }finally{await f.cleanup();}
 }
});
test('Eigener angrenzender Typ-/Artikel-/GTIN-Kopf hat Vorrang vor Typ in Titelprosa',()=>{
 for(const model of ['MTM2B','MTM 2B']){
  const result=pageEvidence({...input,model});assert.equal(result.matched,true);assert.equal(result.via,'selected_type_header');
  assert.equal(result.documentModel,undefined);assert.deepEqual(result.sourceGtins,['4012195113096']);
 }
 assert.equal(pageEvidence({...input,html:projectPageHtml(body)}).matched,true);
 assert.equal(pageEvidence({...input,storedArticleNumber:'7407784',storedProductGtin:'4012195113096'}).matched,true);
});
test('Nachbarfelder, andere Ausführung, ungebundene URLs und gespeicherte Konflikte bleiben gesperrt',()=>{
 for(const change of [
  {html:body.replace('Typ MTM 2B','Typ MTM 2K')},{model:'MTM-2B'},
  {html:body.replace('Trägerplatte 2 x Typ B für Montageträger','Trägerplatte Typ MTM2K')},
  {html:body.replace('Trägerplatte 2 x Typ B für Montageträger','Trägerplatte Typ MTM 2K')},
  {html:body.replace('Trägerplatte 2 x Typ B für Montageträger','Typ MTM 2B Art.Nr. 7407785')},
  {html:body.replace('Trägerplatte 2 x Typ B für Montageträger','Typ MTM 2B Art.-Nr. 7407785')},
  {html:body.replace('Trägerplatte 2 x Typ B für Montageträger','Typ MTM 2B SKU 7407785')},
  {html:body.replace('Trägerplatte 2 x Typ B für Montageträger','Art.Nr. 7407784 Typ MTM2K')},
  {html:body.replace('Trägerplatte 2 x Typ B für Montageträger','Typ MTM 2B EAN 4000000000006')},
  {storedArticleNumber:'7407785'},{storedProductGtin:'4000000000006'},
  {html:body.replace('4012195113096','4012195113097')},
  {html:body.replace('</h1>','</h1><h2>Zubehör</h2>')},
  {html:body.replace(fields,fields+'<span>Typ MTM 2K</span>')},
  {html:body.replace(fields,fields+fields)},
  {html:body.replace(fields,'<p>MTM2B</p>')},
  {html:body.replace('<a href=', '<p>nicht verlinkt</p><a data-href=')},
  {sourceUrl:sourceUrl.replace('MTM_2B','MTM_2K')},{sourceUrl:sourceUrl.replace('/7407784/','/7407785/')},
  {sourceUrl:sourceUrl.replace('-7407784-', '-7407785-')},
  {sourceUrl:sourceUrl.replace('www.obo.de','other.obo.de')},
  {pageUrl:pageUrl.replace('7407784.html','7407785.html')},
  {sourceUrl:sourceUrl+'?override=1'},{pageUrl:pageUrl+'?override=1'},
  {manufacturer:'Andere Marke'},
 ])assert.equal(pageEvidence({...input,...change}).matched,false,JSON.stringify(change));
});
test('Eigener HTML-Kopf erzeugt keinen numerischen PDF-Modellalias',()=>{
 const evidence=pageEvidence(input),{matchDocument}=require('../services/productDocumentMatchingService');
 assert.equal(evidence.matched,true);assert.equal(evidence.documentModel,undefined);
 const target={manufacturer:'OBO Bettermann',model:'MTM2B',pageModel:evidence.pageModel,sourceGtins:evidence.sourceGtins,pageProductGtin:evidence.sourceGtins[0],pageArticleConfirmed:true};
 for(const [type,matched]of [['MTM 2B',true],['MTM 2K',false]]){
  const result=matchDocument({pages:[{page:1,text:`OBO\nArtikelnummer: 7407784\nTyp: ${type}\nEAN: 4012195113096\nTechnische Daten`}],totalPages:1,truncated:false,sourceLinked:true,targets:[target]});
  assert.equal(result.state==='matched',matched,type);
 }
 const wrongGtin=matchDocument({pages:[{page:1,text:'OBO\nArtikelnummer: 7407784\nTyp: MTM 2B\nEAN: 4000000000006\nTechnische Daten'}],totalPages:1,truncated:false,sourceLinked:true,targets:[target]});
 assert.equal(wrongGtin.state,'unclear');assert.equal(wrongGtin.targets[0].reason,'document_product_gtin_conflict');
});
test('API und MCP: eigener OBO-Kopf bleibt getrennt von PDF-GTIN und manueller Freigabe',async()=>{
 const {PDFDocument}=require('pdf-lib'),{catalogueFixture}=require('./helpers/catalogueFixture');
 const {readJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService');
 for(const [gtin,expected]of [['4012195113096','matched'],['4000000000006','unclear']]){
  const pdf=await PDFDocument.create();pdf.addPage().drawText(`OBO\nTechnisches Datenblatt\nArtikelnummer: 7407784\nTyp: MTM 2B\nEAN: ${gtin}`,{x:40,y:700});
  const f=await catalogueFixture({bytes:Buffer.from(await pdf.save()),manufacturer:'OBO Bettermann',models:['MTM2B'],pageUrl,sourceUrl,html:body,browser:false});
  try{
   const files=dataFilesForProject(f.root,'alice','same'),before=JSON.stringify(await readJson(files.geraetelisten));
   const {catalogueId,...metadata}=f.metadata;metadata.title='OBO MTM2B – Herstellerdatenblatt';metadata.sourceLabel='Künstliches Herstelleroriginal';
   const checked=await f.call({mode:'check',metadata});assert.ok(!checked.isError,JSON.stringify(checked));assert.equal(checked.structuredContent.data.verification.state,expected);
   const created=await f.call({metadata});
   if(expected==='matched'){
    assert.ok(!created.isError,JSON.stringify(created));assert.equal(created.structuredContent.data.state,'pending');
   }else{
    assert.equal(created.isError,true);assert.equal(f.assistant.get('alice',f.job.id).documents.length,0);
   }
   assert.deepEqual(await readJson(files.anhaenge),[]);assert.equal(JSON.stringify(await readJson(files.geraetelisten)),before);
   assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
  }finally{await f.cleanup();}
 }
});
