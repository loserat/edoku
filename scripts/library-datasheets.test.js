const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {PDFDocument}=require('pdf-lib'),{catalogueFixture}=require('./helpers/catalogueFixture');
const library=require('../services/libraryDocumentVerificationService'),{extractPdf,extractExtendedPdf,createProductDocumentVerificationService}=require('../services/productDocumentVerificationService');
const {readJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService');
const id='SYN-DOC2026',model='SYN-100',pageUrl='https://manufacturer.example/library',sourceUrl='https://manufacturer.example/'+id+'.pdf';
const card=()=>`<div><div>PUBLIC</div><div>Technical data sheet (.PDF) [EN] ${model}</div><div>ID: ${id}</div><div>Data sheet</div><a href="${sourceUrl}">PDF</a></div>`;
const target={manufacturer:'Testhersteller',model,variant:'',publisherNames:['Testhersteller']};
async function original({pages=16,wrongPage,wrongModel,wrongId,body='',dense=false}={}){
 const pdf=await PDFDocument.create();for(let n=1;n<=pages;n++){
  const p=pdf.addPage();p.drawText('Testhersteller\nTECHNICAL DATA\n'+model+'\n'+body,{x:40,y:740,size:11});
  p.drawText('Technical data | EN | '+(n===wrongPage?wrongModel||model:model)+' | '+(n===wrongPage?wrongId||id:id)+' Rev. A',{x:40,y:30,size:8});
  if(dense)for(let y=680;y>40;y-=10)p.drawText('Bounded original text '.repeat(5),{x:40,y,size:6});
 }return Buffer.from(await pdf.save());
}
async function setup(options={}){
 const f=await catalogueFixture({bytes:options.bytes||await original(),models:options.models||[model],html:options.html||card(),sourceUrl,pageUrl,catalogueId:id,browser:options.browser});const {catalogueId,...metadata}=f.metadata;return {...f,metadata:{...metadata,title:model+' – Technisches Datenblatt',libraryDocumentId:id}};
}
test('Bibliothekskarte: eigener Datenblatttitel, ganzes Modell, eindeutige ID, Dokumentart und echter Originalanker',()=>{
 const run=html=>library.publication(html,pageUrl,sourceUrl,id,[target]);assert.equal(run(card()).id,id);
 for(const body of [card().replace(model,model+'-L'),card().replace(model,'SYN-10'),card().replace('Data sheet</div>','Catalogue</div>'),card().replace('ID: '+id,'ID: OTHER2026'),card().replace('href=','data-other='),'<div>'+card()+card()+'</div>',card().replace('</div><div>ID:', '</div><div>Other product</div><div>ID:')])assert.equal(run(body),null,body);
 assert.equal(library.publication(card(),pageUrl,sourceUrl,id,[target,{...target,model:'SYN-200'}]),null);
 const wrapper='https://search.abb.com/library/Download.aspx?DocumentID=SYN2026&DocumentPartId=DE&Action=Launch';
 const h=card().replaceAll(sourceUrl,wrapper).replace('ID: '+id,'ID: SYN2026 PART: DE');assert.equal(library.publication(h,pageUrl,wrapper,'SYN2026',[target]).part,'DE');assert.equal(library.publication(h.replace('PART: DE','PART: FR'),pageUrl,wrapper,'SYN2026',[target]),null);
});
test('Vollständiger PDF-Leser: 16 echte Seiten, später Modell-/Dokumentkonflikt bleibt sichtbar und Seiten-/Textgrenzen bleiben hart',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'library-reader-'));try{
  const file=path.join(root,'original.pdf');await fs.writeFile(file,await original());const normal=await extractPdf(file),full=await extractExtendedPdf(file);assert.equal(normal.truncated,true);assert.equal(full.pages.length,16);assert.equal(full.truncated,false);assert.equal(full.extraction.complete,true);assert.equal(library.originalEvidence(full,[target],{id}).matched,true);
  for(const options of [{wrongPage:16,wrongModel:model+'-L'},{wrongPage:16,wrongId:'SYN-DOCOTHER'}]){await fs.writeFile(file,await original(options));const r=await extractExtendedPdf(file);assert.equal(library.originalEvidence(r,[target],{id}).reason,'LIBRARY_PDF_PUBLICATION_CONFLICT');}
  await fs.writeFile(file,await original({pages:65}));assert.equal((await extractExtendedPdf(file)).error,'PDF_FULL_PAGE_LIMIT');
  await fs.writeFile(file,await original({pages:32,dense:true}));const r=await extractExtendedPdf(file);assert.equal(r.truncated,true);assert.equal(r.extraction.complete,false);assert.equal(library.originalEvidence(r,[target],{id}).matched,false);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('Bibliotheks-PDF: Dokumentkennung stammt aus eigenen Köpfen, nicht aus Erwähnung oder Nachbarprodukt',()=>{
 const p=text=>({pages:[{page:1,text}],totalPages:1,truncated:false});
 assert.equal(library.originalEvidence(p('Testhersteller\nSYN-100\nVerweis auf SYN-DOC2026'),[target],{id}).matched,false);
 assert.equal(library.originalEvidence(p('Technical data | EN | SYN-100-L | '+id),[target],{id}).matched,false);
 assert.equal(library.originalEvidence(p('Document ID: '+id+'\nModel: '+model),[target],{id}).matched,true);
 assert.equal(library.originalEvidence({...p('Technical data | EN | '+model+' | '+id),truncated:true},[target],{id}).matched,false);
});
test('API/MCP: eigenes Bibliotheksblatt über 16 Seiten nur als offener unveränderter Vorschlag, Originalbezüge und Freigaben erhalten',async()=>{
 const f=await setup();try{
  const files=dataFilesForProject(f.root,'alice','same'),before={devices:await readJson(files.geraetelisten),attachments:await readJson(files.anhaenge),views:f.db.prepare('SELECT count(*) n FROM document_review_views').get().n};
  const a=await f.requestApi({mode:'check',metadata:f.metadata});assert.equal(a.status,200,JSON.stringify(a.data));assert.equal(a.data.data.state,'matched',JSON.stringify(a.data));assert.equal(a.data.data.verification.pagesChecked,16);assert.equal(a.data.data.verification.truncated,false);assert.equal(a.data.data.verification.libraryDocument.publicationId,id);
  const result=await f.call({metadata:f.metadata});assert.ok(!result.isError,JSON.stringify(result));const doc=result.structuredContent.data;assert.equal(doc.state,'pending');assert.equal(doc.productVerification.manualSourceReviewRequired,true);assert.equal(doc.productVerification.extraction.complete,true);assert.equal((await f.call({metadata:f.metadata})).structuredContent.data.id,doc.id);
  const listed=await f.client.rpc('tools/list',{});assert.ok(listed.result.tools.find(t=>t.name==='edoku_propose_document').inputSchema.properties.metadata.properties.libraryDocumentId);
  for(const metadata of [{...f.metadata,libraryDocumentId:'OTHER2026'},{...f.metadata,catalogueId:id},{...f.metadata,deviceReferences:[{...f.refs[0],position:4}]},{...f.metadata,browserSource:{...f.metadata.browserSource,pdfSha256:'0'.repeat(64)}}])assert.equal((await f.call({metadata})).isError,true,JSON.stringify(metadata));
  assert.deepEqual(await readJson(files.geraetelisten),before.devices);assert.deepEqual(await readJson(files.anhaenge),before.attachments);assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,before.views);assert.equal(f.assistant.get('alice',f.job.id).documents.length,1);
 }finally{await f.cleanup();}
});
test('Normale exakt gebundene Produktseite: längeres Original vollständig lesen, keine künstliche Bibliothekskarte nötig',async()=>{
 const f=await setup({browser:false,html:`<h1>${model}</h1><a href="${sourceUrl}">Produktdatenblatt</a>`});try{
  const {libraryDocumentId,...metadata}=f.metadata;const r=await f.requestApi({mode:'check',metadata});assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.data.state,'matched',JSON.stringify(r.data));assert.equal(r.data.data.verification.pagesChecked,16);assert.equal(r.data.data.verification.extraction.complete,true);
 }finally{await f.cleanup();}
});
test('Geschütztes Bibliotheks-Original erneut prüfen und wiederverwenden: Freigabe/Bytes erhalten, andere Variante gesperrt',async()=>{
 const f=await setup({browser:false,models:[model,model]});try{
  const files=dataFilesForProject(f.root,'alice','same'),metadata={...f.metadata,deviceReferences:[f.refs[0]]};const p=await f.requestApi({metadata});assert.equal(p.status,201,JSON.stringify(p.data));const doc=p.data.data;
  await f.assistant.content('alice',f.job.id,doc.id);f.assistant.viewed('alice',f.job.id,doc.id,doc.sha256);
  const rev=()=>require('../services/projectDataStoreService').projectDataRevision(f.root,'alice','same');await f.assistant.approve('alice',f.job.id,doc.id,{reviewed:'on',sha256:doc.sha256,revision:rev(),metadata:{title:doc.title,category:doc.category}});
  const approved=f.assistant.get('alice',f.job.id).documents,attachment=(await readJson(files.anhaenge))[0],oldProof=structuredClone(attachment.assistantProvenance);
  const link=ref=>f.request('/projects/same/approved-document-links',{token:f.token,method:'POST',headers:{'If-Match':'"'+rev()+'"'},body:{attachmentId:attachment.id,devices:[ref]}});
  const r=await link(f.refs[1]);assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.data.revalidated,true);assert.deepEqual((await readJson(files.anhaenge))[0].assistantProvenance,oldProof);
  const before=await readJson(files.geraetelisten);assert.equal((await link({...f.refs[0],position:4})).status,422);assert.deepEqual(await readJson(files.geraetelisten),before);assert.deepEqual(f.assistant.get('alice',f.job.id).documents,approved);
 }finally{await f.cleanup();}
});
