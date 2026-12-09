const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {PDFDocument}=require('pdf-lib');
const type=require('../services/datasheetDocumentTypeService');
const {catalogueFixture,sha}=require('./helpers/catalogueFixture');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {readJson,writeJson}=require('../services/jsonService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const source='https://manufacturer.example/own.pdf';
const pages=text=>[{page:1,text}];

test('Dokumentart: echte Datenblätter, eigene Downloadbezeichnung und Bibliothekskarte; Artikelprüfung bleibt separat',()=>{
 for(const input of [{pages:pages('Testhersteller\nTechnisches Datenblatt\nTyp: X')},{pages:pages('Product data sheet\nCatalogue number: 123')},{pages:pages('X\nTechnische Daten\nKatalognummer 20')},{pages:pages('X'),linkLabel:'Datenblatt herunterladen'},{pages:pages('X'),libraryPublication:{id:'OWN'}}])assert.equal(type.inspect(input).state,'confirmed',JSON.stringify(input));
 assert.equal(require('../services/manufacturerPageService').linkedPdf('<a href="https://manufacturer.example/own.pdf" title="Technisches Datenblatt">PDF</a>','https://manufacturer.example/product',source).label,'Technisches Datenblatt');
 assert.equal(type.inspect({pages:pages('Testhersteller Typ: X 230 V'),linkLabel:'PDF'}).reason,'DATASHEET_TYPE_UNCONFIRMED');
 assert.equal(type.inspect({pages:pages('Broschüre'),linkLabel:'Datenblatt'}).reason,'DATASHEET_TYPE_UNCONFIRMED');
 assert.equal(type.inspect({pages:pages('Operating instructions'),linkLabel:'Datasheet'}).reason,'DATASHEET_TYPE_UNCONFIRMED');
 assert.equal(type.inspect({pages:pages('Testhersteller Typ: X'),sourceUrl:'https://manufacturer.example/my-datasheet.pdf'}).state,'unconfirmed');
});
test('Dokumentart: Katalog, Katalogauszug und umbenannte Katalogseiten schlagen positive Beschriftungen',()=>{
 for(const input of [{pages:pages('Produktkatalog2026')},{documentTitle:'Product catalogue 2026',linkLabel:'Datenblatt'},{pages:pages('ABB\nTechnischer Katalog 2026/2027'),linkLabel:'Datenblatt'},{pages:pages('Catalogue extract\nTechnische Daten'),linkLabel:'Data sheet'},{pages:pages('Technisches Datenblatt'),linkLabel:'Auszug aus dem Katalog'},{pages:pages('Product data sheet'),sourceUrl:'https://manufacturer.example/technical_catalogue.pdf'},{pages:pages('Product catalogue\nX'),libraryPublication:{id:'OWN'}}])assert.equal(type.inspect(input).reason,'CATALOGUE_NOT_ALLOWED',JSON.stringify(input));
 assert.equal(type.inspect({pages:pages('Technisches Datenblatt\nSiehe auch Katalog 2027')}).state,'confirmed');
});
test('Historische Katalogbelege zählen nicht als Datenblatt; vorhandene Originaldatensätze bleiben unverändert',()=>{
 for(const record of [{catalogueId:'OLD'},{assistantProvenance:{catalogueId:'OLD'}},{productVerification:{inspectionScope:'catalogue_article_rows'}},{assistantProvenance:{productVerification:{catalogue:{publicationId:'OLD'}}}},{title:'ABB – Katalog 2027'}]){const before=JSON.stringify(record);assert.equal(type.catalogueRecord(record),true);assert.equal(JSON.stringify(record),before);}
 assert.equal(type.catalogueRecord({title:'Datenblatt – Katalognummer 123'}),false);
});
async function original(text){const pdf=await PDFDocument.create();pdf.addPage().drawText(text,{x:40,y:730,size:12});return Buffer.from(await pdf.save());}
async function setup(text,label='Datenblatt'){
 const bytes=await original(text),html=`<h1>MODEL1</h1><a href="${source}">${label}</a>`;
 const f=await catalogueFixture({bytes,models:['MODEL1'],html,sourceUrl:source,browser:false});const {catalogueId,...metadata}=f.metadata;return {...f,metadata:{...metadata,title:'Echtes Herstellerdatenblatt',deviceReferences:[f.refs[0]]}};
}
test('API/MCP: echtes Herstellerdatenblatt bleibt offener Vorschlag, identische Wiederholung bleibt derselbe Vorschlag',async()=>{
 const f=await setup('Testhersteller\nTechnisches Datenblatt\nTyp: MODEL1\nSpannung: 230 V');
 try{
  const files=dataFilesForProject(f.root,'alice','same'),before=JSON.stringify(await readJson(files.geraetelisten));
  const api=await f.requestApi({metadata:f.metadata});assert.equal(api.status,201,JSON.stringify(api.data));assert.equal(api.data.data.state,'pending');assert.equal(api.data.data.sha256,sha(f.bytes));assert.equal(api.data.data.productVerification.documentType.kind,'datasheet');
  const repeat=await f.call({metadata:f.metadata});assert.equal(repeat.structuredContent.data.id,api.data.data.id);assert.equal(repeat.structuredContent.data.state,'pending');assert.equal(JSON.stringify(await readJson(files.geraetelisten)),before);assert.deepEqual(await readJson(files.anhaenge),[]);
 }finally{await f.cleanup();}
});
test('API/MCP: als Datenblatt beschriftete Katalogseiten und unklare Dokumentart scheitern ohne Vorschlag',async()=>{
 for(const [text,label,reason]of [['Testhersteller\nTechnischer Katalog\nTyp: MODEL1','Datenblatt','CATALOGUE_NOT_ALLOWED'],['Testhersteller\nTyp: MODEL1\nSpannung: 230 V','PDF','DATASHEET_TYPE_UNCONFIRMED']]){
  const f=await setup(text,label);
  try{const check=await f.productVerification.check('alice','same',f.job.id,f.metadata,f.bytes);assert.equal(check.report.reason,reason);const result=await f.call({metadata:f.metadata});assert.equal(result.isError,true);assert.equal(f.assistant.get('alice',f.job.id).documents.length,0);}finally{await f.cleanup();}
 }
});
test('Historische offene und freigegebene Kataloge: neue Freigabe/Zuordnung gesperrt, bestehende Daten und Historie erhalten',async()=>{
 const f=await catalogueFixture({browser:false});
 try{
  const files=dataFilesForProject(f.root,'alice','same');
  // Explicit synthetic legacy fixture: seed the former policy without any production bypass.
  const legacy=createDocumentAssistantService(f.root,{db:f.db,verificationService:{technical:()=>false}});
  const doc=await legacy.propose('alice',f.job.id,{...f.metadata,deviceReferences:[f.refs[0]]},{buffer:f.bytes,originalName:'legacy-catalogue.pdf'});
  const old=JSON.parse(f.db.prepare('SELECT metadata FROM document_proposals WHERE id=?').get(doc.id).metadata);
  old.productVerificationPolicy='manufacturer_pdf_article_variant_v23';old.productVerification={policy:old.productVerificationPolicy,state:'matched',sha256:sha(f.bytes),source:{manufacturerPageUrl:f.metadata.manufacturerPageUrl,pdfUrl:f.metadata.sourceUrl,linked:true,catalogueId:f.metadata.catalogueId},inspectionScope:'catalogue_article_rows',catalogue:{publicationId:f.metadata.catalogueId,indexComplete:true},targets:[]};
  f.db.prepare('UPDATE document_proposals SET metadata=? WHERE id=?').run(JSON.stringify(old),doc.id);
  const revision=()=>require('../services/projectDataStoreService').projectDataRevision(f.root,'alice','same');
  await f.assistant.content('alice',f.job.id,doc.id);f.assistant.viewed('alice',f.job.id,doc.id,doc.sha256);
  await assert.rejects(f.assistant.approve('alice',f.job.id,doc.id,{reviewed:'on',sha256:doc.sha256,revision:revision(),metadata:{title:doc.title,category:doc.category}}),{apiCode:'PRODUCT_DOCUMENT_UNCONFIRMED'});
  assert.equal(f.assistant.get('alice',f.job.id).documents[0].state,'pending');assert.deepEqual(await readJson(files.anhaenge),[]);
  // Only the isolated legacy test service creates this historical approved state.
  await legacy.approve('alice',f.job.id,doc.id,{reviewed:'on',sha256:doc.sha256,revision:revision(),metadata:{title:doc.title,category:doc.category}});
  const before={attachments:await readJson(files.anhaenge),devices:await readJson(files.geraetelisten),documents:f.assistant.get('alice',f.job.id).documents};
  const attachment=before.attachments[0];
  const link=await f.request('/projects/same/approved-document-links',{token:f.token,method:'POST',headers:{'If-Match':'"'+revision()+'"'},body:{attachmentId:attachment.id,devices:[f.refs[1]]}});assert.equal(link.status,422,JSON.stringify(link.data));
  const coverage=await require('../services/datasheetCoverageService').createDatasheetCoverageService(f.root).inspect('alice','same');assert.equal(coverage.summary.approved,0);assert.equal(coverage.summary.pending,0);
  const plan=require('../services/documentationPlanService').buildDocumentationPlan([],before.devices,before.attachments,{aktiv:['Elektroinstallation / DIN VDE 0100']},{});assert.ok(!plan.some(node=>node.attachmentId===attachment.id));
  assert.deepEqual(await readJson(files.anhaenge),before.attachments);assert.deepEqual(await readJson(files.geraetelisten),before.devices);assert.deepEqual(f.assistant.get('alice',f.job.id).documents,before.documents);
 }finally{await f.cleanup();}
});

test('Linksuche: Datenblatt vor Katalog und Anleitung, kein Katalog-Fallback, keine PDF-Downloads oder Freigaben',async()=>{
 const f=await setup('Testhersteller\nTechnisches Datenblatt\nTyp: MODEL1');
 try{
  const pageUrl=f.metadata.manufacturerPageUrl;
  const service=require('../services/manufacturerLinkService').createManufacturerLinkService(f.root,{sourceLoader:async url=>({finalUrl:url,bytes:await fs.readFile(path.join(f.root,'page.html'))})});
  const request=()=>service.inspect('alice','same',f.job.id,{listId:'devices',position:1,category:'Datenblätter',manufacturerPageUrl:pageUrl});
  await fs.writeFile(path.join(f.root,'page.html'),`<h1>MODEL1</h1><table><tr><th>Typ</th><th>Downloads</th></tr><tr><td>MODEL1</td><td><a href="${source}">Katalogauszug</a><a href="https://manufacturer.example/guide.pdf">Operating instructions</a><a href="https://manufacturer.example/real.pdf">Technisches Datenblatt</a></td></tr></table>`);
  let result=await request();assert.equal(result.candidates.length,1,JSON.stringify(result));assert.equal(result.candidates[0].sourceUrl,'https://manufacturer.example/real.pdf');assert.equal(result.pdfDownloaded,false);assert.equal(result.proposalCreated,false);
  await fs.writeFile(path.join(f.root,'page.html'),`<h1>MODEL1</h1><a href="${source}">Katalogauszug</a>`);
  result=await request();assert.equal(result.state,'not_found');assert.equal(result.reason,'CATALOGUE_NOT_ALLOWED');assert.deepEqual(result.candidates,[]);assert.equal(result.resolution.askUser,false);assert.equal(f.assistant.get('alice',f.job.id).documents.length,0);
 }finally{await f.cleanup();}
});
