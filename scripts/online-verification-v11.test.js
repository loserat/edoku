const test=require('node:test'),assert=require('node:assert/strict');
const {pdfLinks,projectPageHtml,productPageLinks,pageEvidence}=require('../services/manufacturerPageService');
const {matchDocument}=require('../services/productDocumentMatchingService');
const {retryAfterPolicyChange,retrySourceAfterPolicyChange}=require('../services/productDocumentVerificationService');
const {classify}=require('../services/workflowBlockerService');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {readJson,writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {scopes}=require('../src/api/schemas');

test('Veröffentlichte Fränkische-index.php-Downloads bleiben statisch und exakt gebunden',()=>{
 const page='https://www.fraenkische.com/index.php/de-DE/product/aes-e',pdf='https://www.fraenkische.com/index.php/de-DE/download/pro-doc-dat-aes-e?mode=file';
 const html='<main><h1>AES-E</h1><a href="'+pdf+'" data-download-type="datasheet">PDF herunterladen</a></main>';
 const projected=projectPageHtml(html),links=pdfLinks(projected,page);
 assert.equal(links.length,1);assert.equal(links[0].sourceUrl,pdf);
 assert.ok(pageEvidence({html:projected,pageUrl:page,sourceUrl:pdf,model:'AES-E 25'}).familyTarget);
 for(const bad of [pdf.replace('index.php','index.phps'),pdf.replace('mode=file','mode=book'),pdf.replace('pro-doc-dat','arbitrary'),pdf.replace('www.fraenkische.com','example.invalid')]){
  const candidates=pdfLinks(html.replace(pdf,bad),page);
  assert.equal(candidates.length,0,bad);
 }
});
test('Hager-Linkkennzeichnung bleibt erhalten; Vorgänger wird nicht zum gleichen Artikel',()=>{
 const page='https://hager.com/de/katalog/produkt/5031-taster';
 const html='<main><h1>5031</h1><a data-dlcat-name="Produktdatenblatt" href="https://assets.hager.com/pds.pdf"><span></span></a><a href="/de/katalog/produkt/wde5031-taster">WDE5031</a><a href="/de/katalog/produkt/wde5032">WDE5032</a><a href="https://evil.invalid/wde5031">WDE5031</a></main>';
 const projected=projectPageHtml(html);
 assert.equal(pdfLinks(projected,page)[0].label,'Produktdatenblatt');
 assert.deepEqual(productPageLinks(projected,page,'WDE5031'),[{manufacturerPageUrl:'https://hager.com/de/katalog/produkt/wde5031-taster',label:'WDE5031'}]);
 assert.equal(pageEvidence({html:projected,pageUrl:page,sourceUrl:'https://assets.hager.com/pds.pdf',model:'WDE5031'}).matched,false);
 assert.deepEqual(productPageLinks(projected,page,'WDE50310'),[]);
});
test('CATALOG NUMBER bestätigt den exakten PDF-Artikel, keine freie Erwähnung, fremden Hersteller oder Variante',()=>{
 const target={manufacturer:'Eaton',model:'M22-K10',variant:''};
 const check=(text,t={})=>matchDocument({pages:[{page:1,text}],targets:[{...target,...t}],sourceLinked:true});
 for(const label of ['CATALOG NUMBER','Catalogue number','Catalog No.'])assert.equal(check('Eaton\n'+label+'  M22-K10\nSpecifications').state,'matched');
 assert.equal(check('Eaton\nCATALOG NUMBER  M22-K01\nResources M22-K10').state,'unclear');
 assert.equal(check('Other publisher\nCATALOG NUMBER M22-K10').state,'unclear');
 assert.equal(check('Eaton\nCATALOG NUMBER M22-K10',{variant:'500 mm'}).state,'unclear');
 assert.equal(check('Eaton\nM22-K10 mentioned in accessories').state,'unclear');
});
test('Gezielte einmalige Wiederaufnahme erhält Originalbefunde und lässt unbekannte Artikel/Varianten gesperrt',()=>{
 const record={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v10',blockerCode:'PDF_LINK_UNCONFIRMED',reason:'Der gefundene PDF-Link ließ sich in der Herstellerseite nicht bestätigen.',sources:['https://www.fraenkische.com/de-DE/product/aes-e']};
 const before=JSON.stringify(record),target={manufacturer:'Fränkische',model:'AES-E 25'};
 assert.equal(retrySourceAfterPolicyChange(record,target),true);assert.equal(retryAfterPolicyChange(record,target),true);
 for(const patch of [{verificationPolicy:'manufacturer_pdf_article_variant_v11'},{outcome:'not_found'},{reason:'Zusätzlicher Variantenbezug offen.'},{sources:['https://evil.invalid/product']}])assert.equal(retryAfterPolicyChange({...record,...patch},target),false);
 assert.equal(JSON.stringify(record),before);
 assert.equal(retryAfterPolicyChange({...record,blockerCode:'ARTICLE_UNCONFIRMED',reason:'Die PDF-Prüfung bestätigt die Artikelidentität nicht.'},{manufacturer:'Eaton',model:'M22-K01'}),true);
 assert.equal(retryAfterPolicyChange({...record,blockerCode:'SOURCE_HTTP_ERROR',reason:'SOURCE_HTTP_ERROR'},{manufacturer:'Eaton',model:'M22-K10'}),false);
 const source=classify({outcome:'blocked',blockerCode:'PDF_LINK_UNCONFIRMED',reason:'Artikel konnte nicht gelesen werden.'});assert.equal(source.kind,'source');assert.equal(source.owner,'agent');
 assert.equal(classify({outcome:'blocked',reason:'SOURCE_DOWNLOAD_FAILED'}).kind,'source');
 assert.equal(classify({outcome:'blocked',reason:'PDF_TEXT_UNAVAILABLE'}).kind,'technical');
 assert.equal(classify({outcome:'blocked',blockerCode:'VARIANT_UNCONFIRMED',reason:'pdf_not_linked_by_manufacturer'}).code,'PDF_LINK_UNCONFIRMED');
});
test('Echter API/MCP-Folgeplan gibt einmaligen Linkabruf vor, erhält Daten/Freigaben und erzeugt keine Wiederholungsschleife',async()=>{
 const area='Elektroinstallation / DIN VDE 0100';
 const f=await fixture({setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');
  await writeJson(files.projekt,{...await readJson(files.projekt),projektname:'DUMMY',projektnummer:'X',auftraggeber:'DUMMY',liegenschaft:'Halle',baumassnahme:'Prüfung'});
  await writeJson(files.leistungsbereiche,{optionen:[area],aktiv:[area]});await writeJson(files.dokumentenmatrix,[]);
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,export:true,titel:'Geräte',leistungsbereich:area,positionen:[{pos:1,hersteller:'Fränkische',typ:'AES-E 25',beschreibung:'Technisches Systemteil',system:'Installation'}]}]);
 }});
 const token=f.makeToken('alice',{scopes}).token,request=(url,o={})=>f.request(url,{token,...o}),client=mcpClient(f.base,token,true);
 try{
  const job=(await request('/projects/same/assistant/jobs',{method:'POST',body:{instruction:'DUMMY Fehlerprüfung ohne Dateifreigabe.'}})).data.data;
  const article=(await request('/projects/same/datasheet-coverage')).data.data.items[0],files=dataFilesForProject(f.root,'alice','same');
  const original={articleId:article.id,outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v10',blockerCode:'PDF_LINK_UNCONFIRMED',reason:'Der gefundene PDF-Link ließ sich in der Herstellerseite nicht bestätigen.',sources:['https://www.fraenkische.com/de-DE/product/aes-e'],recordedAt:'2026-01-01T00:00:00Z'};
  await writeJson(files.projekt,{...await readJson(files.projekt),datenblattRecherche:[original]});
  const devices=await readJson(files.geraetelisten),before=f.db.prepare('SELECT count(*) n FROM document_proposals').get().n;
  await client.initialize();const response=(await client.rpc('tools/call',{name:'edoku_next_action',arguments:{projectId:'same',limit:1}})).result;
  assert.ok(!response.isError,JSON.stringify(response));const plan=response.structuredContent.data;
  assert.equal(plan.contractVersion,'2.14');assert.equal(plan.execution.action,'continue');assert.equal(plan.nextAction.code,'REFRESH_MANUFACTURER_LINKS');
  assert.deepEqual(plan.nextAction.call.arguments,{projectId:'same',jobId:job.id,manufacturerPageUrl:original.sources[0],listId:'devices',position:1,category:'Datenblätter'});
  assert.ok(Buffer.byteLength(JSON.stringify(plan))<7168);
  assert.equal((await request('/projects/second/datasheet-coverage?articleId='+article.id)).data.data.total,0);
  const written=await request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':plan.projectETag},body:{articleId:article.id,outcome:'blocked',blockerCode:'PDF_LINK_UNCONFIRMED',reason:'Aktuelle Seite enthält weiterhin kein exakt zugeordnetes PDF.',sources:original.sources,evidence:{sourceLabel:'Synthetischer Nachtest',sourceQuote:'Kein aktuelles Original verlinkt.'}}});assert.equal(written.status,200);
  let after=(await request('/projects/same/next-action?view=compact')).data.data;assert.equal(after.execution.action,'continue');assert.equal(after.nextAction.code,'DISCOVER_ALTERNATIVE_SOURCE');
  const exhausted=await request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':after.projectETag},body:{articleId:article.id,outcome:'reviewed',reviewOf:after.nextAction.recovery.fingerprint,reason:'Bekannte Produktseite und alternative Originalquellen ohne neues PDF abgeglichen.',sources:original.sources,evidence:{sourceLabel:'Synthetischer Quellenabgleich',sourceQuote:'Keine neue passende Quelle nach begrenztem Abgleich.'}}});assert.equal(exhausted.status,200);
  after=(await request('/projects/same/next-action?view=compact')).data.data;assert.equal(after.execution.action,'wait');assert.equal(after.execution.stopReason,'source_blockers');
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,before);assert.deepEqual(await readJson(files.geraetelisten),devices);
  const history=(await readJson(files.projekt)).datenblattRecherche;assert.deepEqual(history[0],original);assert.equal(history.length,3);assert.ok(history[2].review);
 }finally{await client.close();await f.cleanup();}
});
