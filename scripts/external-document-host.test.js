const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {profile,trustedPage,samePublisher,trustedDocument,documentHostsFor}=require('../services/manufacturerSourcePolicy');
const {validateBrowserSource}=require('../services/browserSourceService');
const {retryAfterPolicyChange,POLICY}=require('../services/productDocumentVerificationService');
const page='https://www.dehn.de/de-DE/store/f/295362/bustector-7f1144a2';
const pdf='https://dxeifbnwdc27t.cloudfront.net/asset/own/925001_DE-de.pdf';
test('Geprüfte BR-Network-Herstellerwurzeln gelten ohne lokales Sonderprofil, fremde Shops bleiben unbestätigt',()=>{
 const {publisherNames}=require('../services/manufacturerSourcePolicy');
 for(const name of ['BR Network','BR Network Solutions GmbH']){
  assert.equal(trustedPage(name,'https://www.br-network.de/'),true);
  assert.equal(trustedPage(name,'https://www.br-network-shop.de/own-product'),true);
  assert.equal(trustedPage(name,'https://www.br-network-shop.de.evil.example/own-product'),false);
 }
 assert.ok(publisherNames('BR Network').includes('BR Network Solutions GmbH'));
 assert.equal(trustedPage('BR Network','https://www.br-network-shop.de/own-product',{'BR Network':{domains:['other.example']}}),false);
});
test('Exakter externer Dokumenthost ist weder Seitenwurzel noch Plattformfreigabe',()=>{
 assert.deepEqual(documentHostsFor('DEHN'),['dxeifbnwdc27t.cloudfront.net']);
 assert.equal(trustedDocument('DEHN',page,pdf),true);
 assert.equal(trustedPage('DEHN',pdf),false);assert.equal(samePublisher('DEHN',page,pdf),false);
 for(const other of [pdf.replace('dxeifbnwdc27t','other'),pdf.replace('dxeifbnwdc27t.cloudfront.net','x.dxeifbnwdc27t.cloudfront.net'),pdf.replace('cloudfront.net','cloudfront.net.evil.example'),pdf.replace('https:','http:'),pdf.replace('https://','https://user:pass@'),pdf.replace('.net/','.net:8443/')])assert.equal(trustedDocument('DEHN',page,other),false,other);
 assert.equal(trustedDocument('Andere Marke',page,pdf),false);
 assert.equal(trustedDocument('DEHN',pdf,pdf),false,'Dokumenthost ist keine Produktseite');
 assert.equal(trustedDocument('DEHN',page,pdf,{DEHN:{domains:['dehn.de']}}),false,'Administratorprofil ersetzt auch Dokumenthosts');
 assert.equal(trustedDocument('DEHN',page,pdf,{DEHN:{domains:['other.example'],documentHosts:['dxeifbnwdc27t.cloudfront.net']}}),false,'Seitenquelle bleibt Pflicht');
 for(const host of ['*.cloudfront.net','cloudfront.net','https://exact.example','exact.example/path','exact.example:443','127.0.0.1'])assert.throws(()=>profile({domains:['publisher.example'],documentHosts:[host]}),{code:'PUBLISHER_CONFIGURATION_INVALID'});
 assert.throws(()=>profile({domains:['publisher.example'],documentHosts:'exact.example'}),{code:'PUBLISHER_CONFIGURATION_INVALID'});
 assert.equal(trustedDocument('Künstlich','https://publisher.example/own','https://exact.example/file.pdf',{Künstlich:{domains:['publisher.example'],documentHosts:['exact.example']}}),true);
});
test('Externer Browserbeleg behält Hash, Alter, öffentliche Adressen und getrennte manuelle Quellenprüfung',async()=>{
 const bytes=Buffer.from('%PDF-synthetic-only'),hash=crypto.createHash('sha256').update(bytes).digest('hex'),now=Date.now();
 const capture={kind:'browser_capture_v1',capturedAt:new Date(now).toISOString(),pageUrl:page,pdfUrl:pdf,pdfSha256:hash,pageHtml:`<h1>DEHN BT 24</h1><p>Art.Nr. 925001</p><a href="${pdf}">Datenblatt</a>`};
 const data={manufacturerPageUrl:page,sourceUrl:pdf},targets=[{manufacturer:'DEHN'}],seen=[],options={publicUrl:async url=>seen.push(url)};
 const result=await validateBrowserSource(capture,data,bytes,targets,{},now,options);
 assert.equal(result.manualSourceReviewRequired,true);assert.equal(result.independentlyFetched,false);assert.deepEqual(seen,[page,pdf]);
 for(const [patch,code]of [[{pdfSha256:'0'.repeat(64)},'BROWSER_SOURCE_HASH_MISMATCH'],[{capturedAt:'2020-01-01'},'BROWSER_SOURCE_EXPIRED'],[{pdfUrl:pdf+'?other=1'},'BROWSER_SOURCE_URL_MISMATCH'],[{pageHtml:'<script>unsafe</script>'},'BROWSER_SOURCE_CONTENT_INVALID']])await assert.rejects(validateBrowserSource({...capture,...patch},data,bytes,targets,{},now,options),{code});
 await assert.rejects(validateBrowserSource(capture,data,bytes,targets,{},now,{publicUrl:async()=>{throw Object.assign(Error(),{code:'SOURCE_ADDRESS_BLOCKED'});}}),{code:'SOURCE_ADDRESS_BLOCKED'});
});
test('V28 öffnet nur korrigierte alte Quellenpfade einmal, keine Varianten oder Netzwerkfehler',()=>{
 const target={manufacturer:'OBO Bettermann',model:'MTM2B'},old={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v27',reason:'manufacturer_page_article_not_confirmed',sources:['https://www.obo.de/de-de/produkte/own-7407784.html','https://www.obo.de/datasheet/de-de/7407784/MTM_2B-7407784-de_DE.pdf']};
 assert.equal(retryAfterPolicyChange(old,target),true);
 assert.equal(retryAfterPolicyChange({...old,verificationPolicy:POLICY},target),false);
 for(const reason of ['variant_not_confirmed','SOURCE_HTTP','stored_article_model_conflict'])assert.equal(retryAfterPolicyChange({...old,reason},target),false);
 const dehn={...old,reason:'BROWSER_SOURCE_PUBLISHER_UNCONFIRMED',sources:[page,pdf]};
 assert.equal(retryAfterPolicyChange(dehn,{manufacturer:'DEHN',model:'925001'}),true);
 assert.equal(retryAfterPolicyChange({...dehn,sources:[page,pdf.replace('dxeifbnwdc27t','other')]},{manufacturer:'DEHN',model:'925001'}),false);
 assert.equal(retryAfterPolicyChange({...dehn,reason:'BROWSER_SOURCE_HASH_MISMATCH',blockerCode:'BROWSER_SOURCE_INVALID'},{manufacturer:'DEHN',model:'925001'}),false);
});
test('Externer Originaldownload durchläuft echte API/PDF-Prüfung und erzeugt ausschließlich pending',async()=>{
 const fs=require('node:fs/promises'),path=require('node:path'),{PDFDocument}=require('pdf-lib');
 const {fixture}=require('./helpers/integrationFixture'),{writeJson,readJson}=require('../services/jsonService');
 const {dataFilesForProject}=require('../services/projectArchiveService'),{scopes}=require('../src/api/schemas');
 const {createDocumentAssistantService}=require('../services/documentAssistantService');
 let bytes;const ownPage='https://publisher.example/product/SYN-28',ownPdf='https://exact.documents.example/SYN-28.pdf';
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Elektroinstallation / DIN VDE 0100';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Testhersteller',typ:'SYN-28',internal:'erhalten'}]}]);
  await writeJson(path.join(root,'config/manufacturerSources.json'),{Testhersteller:{domains:['publisher.example'],documentHosts:['exact.documents.example']}});
  const doc=await PDFDocument.create();doc.addPage().drawText('Testhersteller\nArtikelnummer: SYN-28\nTechnische Daten',{x:40,y:700});bytes=Buffer.from(await doc.save());
  await fs.writeFile(path.join(root,'original.pdf'),bytes);await writeJson(path.join(root,'product-source-fixture.json'),{[ownPdf]:'original.pdf'});
  // Isolated fixture uses a fixed public DNS answer; all real byte/article and
  // source checks stay active. No actual project, DNS or manufacturer traffic.
  await fs.appendFile(path.join(root,'services/browserSourceService.js'),`\nconst validateExternal=module.exports.validateBrowserSource;module.exports.validateBrowserSource=(c,d,b,t,e,n,o)=>validateExternal(c,d,b,t,e,n,{...o,publicUrl:async()=>{}});\n`);
 }});
 try{
  const assistant=createDocumentAssistantService(f.root,{db:f.db}),job=assistant.create('alice','same',{instruction:'Synthetische externe Dokumentbindung prüfen'});
  const token=f.makeToken('alice',{scopes}).token,files=dataFilesForProject(f.root,'alice','same');
  const before={devices:await readJson(files.geraetelisten),attachments:await readJson(files.anhaenge),views:f.db.prepare('SELECT count(*) n FROM document_review_views').get().n};
  const metadata={title:'Synthetisches Herstellerdatenblatt',category:'Datenblätter',sourceLabel:'Künstliche Browserquelle',reason:'Exakte registrierte Dokumentquelle testen',manufacturerPageUrl:ownPage,sourceUrl:ownPdf,deviceReferences:[{listId:'devices',position:1,manufacturer:'Testhersteller',model:'SYN-28'}],browserSource:{kind:'browser_capture_v1',capturedAt:new Date().toISOString(),pageUrl:ownPage,pdfUrl:ownPdf,pdfSha256:crypto.createHash('sha256').update(bytes).digest('hex'),pageHtml:`<h1>Testhersteller SYN-28</h1><p>Artikelnummer: SYN-28</p><a href="${ownPdf}">Datenblatt</a>`}};
  const {createProductDocumentVerificationService}=require('../services/productDocumentVerificationService');
  const {downloadResource}=require('../services/mcpDocumentSourceService'),{Readable}=require('node:stream'),requests=[],lookups=[];
  const verifier=createProductDocumentVerificationService(f.root,{sourceLoader:(url,options)=>downloadResource(url,{...options,lookup:async host=>{lookups.push(host);return [{address:'93.184.216.34',family:4}];},request:async target=>{
   requests.push(target.url.href);const response=Readable.from([]);response.statusCode=302;response.headers={location:'https://foreign.documents.example/SYN-28.pdf'};return response;
  }})});
  const redirect=await verifier.check('alice','same',job.id,metadata);
  assert.equal(redirect.report.reason,'SOURCE_PUBLISHER_UNCONFIRMED');
  assert.deepEqual(requests,[ownPdf]);assert.deepEqual(lookups,['exact.documents.example'],'Fremdes Redirectziel bereits vor DNS gesperrt');
  const response=await f.request('/projects/same/assistant/jobs/'+job.id+'/manufacturer-documents',{token,method:'POST',body:{metadata}});
  assert.equal(response.status,201,JSON.stringify(response.data));
  const documents=assistant.get('alice',job.id).documents;assert.equal(documents.length,1);assert.equal(documents[0].state,'pending');
  assert.equal(documents[0].productVerification.manualSourceReviewRequired,true);
  assert.deepEqual(await readJson(files.geraetelisten),before.devices);assert.deepEqual(await readJson(files.anhaenge),before.attachments);
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,before.views);
 }finally{await f.cleanup();}
});
