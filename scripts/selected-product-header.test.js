const test=require('node:test'),assert=require('node:assert/strict');
const {pageEvidence,projectPageHtml}=require('../services/manufacturerPageService');
const pageUrl='https://www.obo.de/de-de/produkte/traegerplatte-2-x-typ-b-fuer-montagetraeger-7407784.html';
const sourceUrl='https://www.obo.de/datasheet/de-de/7407784/MTM_2B-7407784-de_DE.pdf';
const fields='<span>Typ MTM 2B</span><span>Art.Nr. 7407784</span><span>EAN 4012195113096</span>';
const body=`<h1>Trägerplatte 2 x Typ B für Montageträger</h1>${fields}<a href="${sourceUrl}">Datenblatt (PDF)</a>`;
const input={html:body,pageUrl,sourceUrl,manufacturer:'OBO Bettermann',model:'MTM2B'};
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
