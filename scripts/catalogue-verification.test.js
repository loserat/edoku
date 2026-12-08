const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {publicationEvidence,sparseRows,matchCatalogue,CATALOGUE_POLICY}=require('../services/catalogueVerificationService');
const {extractCataloguePdf}=require('../services/productDocumentVerificationService');
const {catalogueFixture,syntheticCatalogue,sha}=require('./helpers/catalogueFixture');
const {readJson,writeJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService');
const id='SYN-CAT2026',pageUrl='https://manufacturer.example/library',sourceUrl='https://manufacturer.example/'+id+'.pdf';
const card=(extra='')=>`<div><h2>Katalog</h2><p>ID: ${id}</p><a href="${sourceUrl}">Original PDF</a>${extra}</div>`;
const target={listId:'devices',position:1,model:'MODEL1-A/0,03',manufacturer:'Testhersteller',publisherNames:['Testhersteller'],variant:''};
const row=(model='MODEL1 A/0,03',sku='SYN1000')=>({cells:[{text:'16',x:30},{text:model,x:180},{text:sku,x:350}]});
const header={cells:[{text:'Typ',x:180},{text:'Bestellnummer',x:350}]};
const page=(rows=[row()])=>({page:14,text:'Testhersteller',tableLines:[header,...rows],tableLayoutTruncated:false,textTruncated:false});
const extracted=pages=>({pages,totalPages:16,truncated:true,catalogue:{policy:CATALOGUE_POLICY,indexComplete:true,pagesIndexed:16,charsIndexed:200,selectedTextComplete:true,selectedPages:pages.map(p=>p.page),manufacturerMatched:[true]}});
const match=(pages=[page()],t=target,patch={})=>matchCatalogue({...extracted(pages),...patch},[t],{id,part:null});
test('Katalog: veröffentlichte eigene Dokumentkarte, beschriftete ID und exakter Anker sind gemeinsam erforderlich',()=>{
 assert.equal(publicationEvidence(card(),pageUrl,sourceUrl,id).id,id);
 assert.equal(publicationEvidence('<div>'+card()+'</div>',pageUrl,sourceUrl,id).id,id);
 for(const body of [card().replace('ID: '+id,'ID: OTHER2026'),card().replace('Katalog','Produkt'),card().replace('href=','data-href='),card().replace('</div>',''),'<div><p>ID: '+id+'</p><p>Katalog</p></div><div><a href="'+sourceUrl+'">PDF</a></div>',card('<p>ID: OTHER2026</p>'),'<div>'+card()+card()+'</div>'])assert.equal(publicationEvidence(body,pageUrl,sourceUrl,id),null,body);
 assert.equal(publicationEvidence(card(),pageUrl,sourceUrl,'SYN-CAT'),null);
 const wrapper='https://search.abb.com/library/Download.aspx?DocumentID=SYN2026&DocumentPartId=K2&Action=Launch';
 const html=`<div><p>Catalogue ID: SYN2026 PART: K2</p><a href="${wrapper}">PDF</a></div>`;
 assert.equal(publicationEvidence(html,'https://library.abb.com',wrapper,'SYN2026').part,'K2');
 for(const value of ['K3','K20',''])assert.equal(publicationEvidence(html.replace('PART: K2','PART: '+value),'https://library.abb.com',wrapper,'SYN2026'),null);
});
test('Katalogzeilen: lückenhafte linke Spalten erlaubt, aber eigener vollständiger Typ und eigene Bestellnummer müssen positionsgenau sein',()=>{
 const result=match();assert.equal(result.state,'matched');assert.equal(result.targets[0].page,14);assert.equal(result.targets[0].documentModel,'SYN1000');assert.equal(result.truncated,true);assert.equal(result.inspectionScope,'catalogue_article_rows');
 for(const [name,rows,t]of [['110V',[row('MODEL1-A/0,03 110V')],target],['UNV',[row('MODEL1-A/0,03 UNV')],target],['Nachbar',[row('MODEL2-A/0,03')],target],['Doppelt',[row(),row()],target],['Bestellnummer-Konflikt',[row()],{...target,storedArticleNumber:'SYN1001'}],['SKU-Ziffern sind keine Spannung',[row()],{...target,variant:'1000 V'}],['andere Farbe',[row()],{...target,variant:'weiss'}],['falsche X-Position',[{cells:[{text:target.model,x:200},{text:'SYN1000',x:350}]}],target]])assert.equal(match([page(rows)],t).state,'unclear',name);
 assert.equal(sparseRows([page([row()])],{...target,storedArticleNumber:'SYN1000'}).state,'matched');
 assert.equal(match([{...page(),tableLayoutTruncated:true}]).state,'unclear');
 assert.equal(match([page()],target,{catalogue:{...extracted([page()]).catalogue,indexComplete:false}}).state,'unclear');
 assert.equal(match([page()],target,{catalogue:{...extracted([page()]).catalogue,selectedPages:[14,14]}}).state,'unclear');
 assert.equal(match([page()],target,{catalogue:{...extracted([page()]).catalogue,manufacturerMatched:[false]}}).state,'unclear');
});
test('Katalogindex: echtes PDF jenseits der ersten zwölf Seiten, begrenzte Fundseiten und harte Seitengrenze',async()=>{
 const os=require('node:os'),root=await fs.mkdtemp(path.join(os.tmpdir(),'catalogue-index-'));
 try{
  const file=path.join(root,'catalogue.pdf');await fs.writeFile(file,await syntheticCatalogue());
  const result=await extractCataloguePdf(file,[target]);assert.equal(result.catalogue.indexComplete,true,JSON.stringify(result));assert.deepEqual(result.catalogue.selectedPages,[14]);assert.equal(result.pages.length,1);assert.equal(result.truncated,true);assert.equal(matchCatalogue(result,[target],{id}).state,'matched');
  await fs.writeFile(file,await syntheticCatalogue(129));const blocked=await extractCataloguePdf(file,[target]);assert.equal(blocked.error,'CATALOGUE_PAGE_LIMIT');assert.equal(matchCatalogue(blocked,[target],{id}).state,'unclear');
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('API und MCP: drei Zielartikel im einzigen Originalvorschlag, unveränderte Geräte/Bestandsfreigaben und manuelle Quellenprüfung',async()=>{
 const f=await catalogueFixture();
 try{
  const files=dataFilesForProject(f.root,'alice','same'),before={devices:await readJson(files.geraetelisten),attachments:await readJson(files.anhaenge),views:f.db.prepare('SELECT count(*) n FROM document_review_views').get().n};
  for(const ref of f.refs){
   const metadata={...f.metadata,deviceReferences:[ref]},api=await f.requestApi({mode:'check',metadata});assert.equal(api.status,200,JSON.stringify(api.data));assert.equal(api.data.data.state,'matched');assert.equal(api.data.data.proposalCreated,false);
   const mcp=await f.call({mode:'check',metadata});assert.ok(!mcp.isError,JSON.stringify(mcp));assert.equal(mcp.structuredContent.data.state,'matched');assert.equal(mcp.structuredContent.data.verification.targets[0].page,14);
  }
  const proposed=await f.call({metadata:f.metadata});assert.ok(!proposed.isError,JSON.stringify(proposed));const doc=proposed.structuredContent.data;assert.equal(doc.state,'pending');assert.equal(doc.sha256,sha(f.bytes));assert.equal(doc.productVerification.targetCount,3);assert.equal(doc.productVerification.manualSourceReviewRequired,true);assert.equal(doc.productVerification.catalogue.pagesIndexed,16);assert.equal(doc.productVerification.truncated,true);
  const again=await f.call({metadata:f.metadata});assert.equal(again.structuredContent.data.id,doc.id);
  assert.equal(f.assistant.get('alice',f.job.id).documents.length,1);
  assert.deepEqual(await readJson(files.geraetelisten),before.devices);assert.deepEqual(await readJson(files.anhaenge),before.attachments);assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,before.views);
  for(const [name,metadata]of [['falsche ID',{...f.metadata,catalogueId:'OTHER2026'}],['ohne Katalogweg',{...f.metadata,catalogueId:undefined}],['andere Variante',{...f.metadata,deviceReferences:[{...f.refs[0],position:4}]}],['falscher PDF-Hash',{...f.metadata,browserSource:{...f.metadata.browserSource,pdfSha256:'0'.repeat(64)}}],['Anleitung',{...f.metadata,category:'Bedienungsanleitungen'}]]){
   const result=await f.call({metadata});assert.equal(result.isError,true,name+JSON.stringify(result));
  }
  assert.equal(f.assistant.get('alice',f.job.id).documents.length,1);
  const saved=JSON.parse(f.db.prepare('SELECT metadata FROM document_proposals WHERE id=?').get(doc.id).metadata);
  const browser=require('../services/browserSourceService'),validate=browser.validateBrowserSource;
  browser.validateBrowserSource=(c,d,b,t,e,n,o)=>validate(c,d,b,t,e,n,{...o,publicUrl:url=>require('../services/mcpDocumentSourceService').assertPublicSource(url,{lookup:async()=>[{address:'93.184.216.34',family:4}]})});
  try{
  const verifier=f.productVerification,old={...f.metadata,browserSource:{...f.metadata.browserSource,capturedAt:'2020-01-01T00:00:00.000Z'}};
  assert.equal((await verifier.checkStoredOriginal('alice','same',f.job.id,old,f.bytes,saved.productVerification)).report.state,'unclear');
  assert.equal((await verifier.checkStoredOriginal('alice','same',f.job.id,f.metadata,f.bytes,saved.productVerification)).report.state,'matched');
  assert.equal((await verifier.checkStoredOriginal('alice','same',f.job.id,f.metadata,Buffer.from('changed'),saved.productVerification)).report.state,'unclear');
  }finally{browser.validateBrowserSource=validate;}
 }finally{await f.cleanup();}
});
test('Freigegebener Katalog: neue Gerätebezüge benötigen aktuelle eigene Originalzeile; keine zusätzliche Datei oder Freigabe',async()=>{
 const f=await catalogueFixture({browser:false});
 try{
  const files=dataFilesForProject(f.root,'alice','same'),metadata={...f.metadata,deviceReferences:[f.refs[0]]};
  const response=await f.requestApi({metadata});assert.equal(response.status,201,JSON.stringify(response.data));const doc=response.data.data;
  await f.assistant.content('alice',f.job.id,doc.id);f.assistant.viewed('alice',f.job.id,doc.id,doc.sha256);
  const revision=()=>require('../services/projectDataStoreService').projectDataRevision(f.root,'alice','same');
  await f.assistant.approve('alice',f.job.id,doc.id,{reviewed:'on',sha256:doc.sha256,revision:revision(),metadata:{title:doc.title,category:doc.category}});
  const approved=f.assistant.get('alice',f.job.id).documents,attachment=(await readJson(files.anhaenge))[0],oldProof=structuredClone(attachment.assistantProvenance);
  const link=async ref=>f.request('/projects/same/approved-document-links',{token:f.token,method:'POST',headers:{'If-Match':'"'+revision()+'"'},body:{attachmentId:attachment.id,devices:[ref]}});
  const result=await link(f.refs[1]);assert.equal(result.status,200,JSON.stringify(result.data));assert.equal(result.data.data.revalidated,true);
  const after=(await readJson(files.anhaenge))[0];assert.equal(after.deviceReferences.length,2);assert.deepEqual(after.assistantProvenance,oldProof);
  const beforeWrong={attachments:await readJson(files.anhaenge),devices:await readJson(files.geraetelisten)};
  const wrong=await link({...f.refs[0],position:4});assert.equal(wrong.status,422,JSON.stringify(wrong.data));
  assert.deepEqual(await readJson(files.anhaenge),beforeWrong.attachments);assert.deepEqual(await readJson(files.geraetelisten),beforeWrong.devices);assert.deepEqual(f.assistant.get('alice',f.job.id).documents,approved);
 }finally{await f.cleanup();}
});
test('Katalogvorschau startet auf Fundseite und springt nur innerhalb des vollständigen PDFs',async()=>{
 const vm=require('node:vm'),source=(await fs.readFile(path.join(__dirname,'../public/js/assistant-pdf.mjs'),'utf8')).replace(/^import[^\n]*\n/,'');
 const handlers=()=>({listeners:{},addEventListener(k,v){this.listeners[k]=v;},setAttribute(){},dataset:{}});
 const previous=handlers(),next=handlers(),fit=handlers(),width=handlers(),jump=handlers(),invalid=handlers(),label={},status={},canvas={style:{},getContext:()=>({})},sheet={clientWidth:800,clientHeight:1000,scrollTop:0};jump.dataset.pdfJump='6';invalid.dataset.pdfJump='90';
 const roots={'canvas':canvas,'[data-pdf-previous]':previous,'[data-pdf-next]':next,'[data-pdf-page]':label,'[data-pdf-status]':status,'[data-pdf-fit]':fit,'[data-pdf-width]':width,'.assistant-pdf-canvas':sheet},root={dataset:{pdfInitialPage:'25',pdfDefaultFit:'page',pdfUrl:'/synthetic.pdf'},querySelector:k=>roots[k],querySelectorAll:()=>[jump,invalid]};
 const visited=[],pdf={numPages:54,getPage:async n=>{visited.push(n);return{getViewport:({scale})=>({width:600*scale,height:800*scale}),render:()=>({promise:Promise.resolve()})};}};
 const context={GlobalWorkerOptions:{},getDocument:()=>({promise:Promise.resolve(pdf),destroy:async()=>{}}),document:{querySelectorAll:()=>[root],addEventListener(){}},window:{devicePixelRatio:1,addEventListener(){},removeEventListener(){}},setTimeout,clearTimeout};
 vm.runInNewContext(source,context);await new Promise(r=>setImmediate(r));assert.equal(visited.at(-1),25);assert.equal(label.textContent,'Seite 25 von 54');
 jump.listeners.click();await new Promise(r=>setImmediate(r));assert.equal(visited.at(-1),6);invalid.listeners.click();await new Promise(r=>setImmediate(r));assert.equal(visited.at(-1),6);next.listeners.click();await new Promise(r=>setImmediate(r));assert.equal(visited.at(-1),7);
});
test('Katalog ohne Treffer: vollständiger lesbarer Index ist kein PDF-Lesefehler',async()=>{
 const f=await catalogueFixture({browser:false,models:['ABSENT100']});
 try{
  const r=await f.requestApi({mode:'check',metadata:f.metadata});assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.data.state,'unclear');assert.equal(r.data.data.verification.reason,'article_not_confirmed');assert.equal(r.data.data.verification.catalogue.indexComplete,true);assert.deepEqual(r.data.data.verification.catalogue.selectedPages,[]);assert.equal(r.data.data.verification.resolution.kind,'identity');assert.equal(f.assistant.get('alice',f.job.id).documents.length,0);
 }finally{await f.cleanup();}
});
