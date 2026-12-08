const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http');
const {PDFDocument}=require('pdf-lib');
const {fixture}=require('./helpers/integrationFixture');
const {scopes}=require('../src/api/schemas');
const {writeJson,readJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {createIntegrationSettingsService}=require('../services/integrationSettingsService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {createProductDocumentVerificationService}=require('../services/productDocumentVerificationService');
const {downloadResource}=require('../services/mcpDocumentSourceService');
const {Readable}=require('node:stream');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const pageUrl='https://catalog.manufacturer.example/product/URL-100';
const sourceUrl='https://assets.manufacturer.example/URL-100.pdf';
const reference={listId:'devices',position:1,manufacturer:'Testhersteller',model:'URL-100'};

test('Mehrfache Berichtskürzung erhält die beobachtete Herkunft und manuelle Quellenprüfung',()=>{
 const {compactVerification,POLICY}=require('../services/productDocumentVerificationService');
 const first=compactVerification({policy:POLICY,state:'matched',reason:null,source:{assurance:'client_browser_observation',manualSourceReviewRequired:true,receipt:'a'.repeat(64)},targets:[]});
 assert.deepEqual(compactVerification(first),first);
});

async function setup(){
 let bytes;
 const f=await fixture({productChecks:true,env:{APP_ORIGIN:'https://edoku.test',TRUST_PROXY:'true'},setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Elektroinstallation / DIN VDE 0100';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Testhersteller',typ:'URL-100',custom:'erhalten'},{pos:2,hersteller:'Testhersteller',typ:'URL-100',farbe:'weiss'},{pos:3,hersteller:'Testhersteller',typ:'OTHER'}]}]);
  await writeJson(path.join(root,'config/manufacturerSources.json'),{testhersteller:['manufacturer.example']});
  const pdf=await PDFDocument.create();pdf.addPage().drawText('Testhersteller\nArtikelnummer: URL-100\nFarbe: schwarz\nTechnische Daten',{x:40,y:700});bytes=Buffer.from(await pdf.save());
  await fs.writeFile(path.join(root,'original.pdf'),bytes);
  await writeJson(path.join(root,'product-source-fixture.json'),{[sourceUrl]:'original.pdf'});
  // Only this isolated fixture replaces DNS with a fixed PUBLIC address;
  // production validation and the real PDF worker remain unchanged.
  await fs.appendFile(path.join(root,'services/browserSourceService.js'),`\nconst remoteBrowserValidation=module.exports.validateBrowserSource;module.exports.validateBrowserSource=(c,d,b,t,e,n,o)=>remoteBrowserValidation(c,d,b,t,e,n,{...o,publicUrl:url=>require('./mcpDocumentSourceService').assertPublicSource(url,{lookup:async()=>[{address:'93.184.216.34',family:4}]})});\n`);
 }});
 const token=f.makeToken('alice',{scopes}).token,request=(route,options={})=>f.request(route,{token,...options});
 await createIntegrationSettingsService(f.root).save({apiEnabled:true,allowWrites:true,remoteMcpEnabled:true});
 const assistant=createDocumentAssistantService(f.root,{db:f.db});
 const job=assistant.create('alice','same',{instruction:'Synthetische Remote-Browserbelege mit Hashbindung prüfen.'});
 // A genuinely approved synthetic baseline must stay untouched throughout.
 const baseline=await PDFDocument.create();baseline.addPage().drawText('Retained synthetic baseline approval');
 const kept=await assistant.propose('alice',job.id,{title:'Erhaltener künstlicher Nachweis',category:'Nachweise',sourceLabel:'Regressionstest',reason:'Bestehende Entscheidung erhalten.'},{buffer:Buffer.from(await baseline.save()),originalName:'baseline.pdf'});
 await assistant.content('alice',job.id,kept.id);assistant.viewed('alice',job.id,kept.id,kept.sha256);
 const revision=(await request('/projects/same')).etag.slice(1,-1);
 await assistant.approve('alice',job.id,kept.id,{reviewed:'on',sha256:kept.sha256,revision,metadata:{title:kept.title,category:kept.category}});
 const browserSource={kind:'browser_capture_v1',capturedAt:new Date().toISOString(),pageUrl,pdfUrl:sourceUrl,pdfSha256:sha(bytes),pageHtml:`<h1>Testhersteller URL-100</h1><p>Artikelnummer: URL-100</p><a href="${sourceUrl}">Datenblatt</a>`};
 const metadata={title:'Browser-Original per URL',category:'Datenblätter',sourceLabel:'Künstliche Browserbeobachtung',reason:'Serverabruf an tatsächlich beobachteten Hash binden.',manufacturerPageUrl:pageUrl,sourceUrl,deviceReferences:[reference],browserSource};
 return {...f,token,request,assistant,job,bytes,metadata};
}
async function remote(f,args){
 const payload={jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'edoku_propose_document',arguments:{projectId:'same',jobId:f.job.id,...args}}};
 const response=await new Promise((resolve,reject)=>{
  const req=http.request(f.base+'/mcp?access=write',{method:'POST',headers:{Host:'edoku.test','X-Forwarded-Proto':'https',Authorization:'Bearer '+f.token,Accept:'application/json, text/event-stream','Content-Type':'application/json','MCP-Protocol-Version':'2025-11-25'}},res=>{const parts=[];res.on('data',part=>parts.push(part));res.on('end',()=>resolve({status:res.statusCode,text:Buffer.concat(parts).toString()}));});req.on('error',reject);req.end(JSON.stringify(payload));
 });
 assert.equal(response.status,200,response.text);
 let rpc;try{rpc=JSON.parse(response.text);}catch{rpc=JSON.parse(response.text.split('\n').filter(line=>line.startsWith('data:')).at(-1).slice(5));}
 assert.ok(rpc.result,response.text);return rpc.result;
}
const error=result=>JSON.parse(result.content.find(item=>item.type==='text').text);

test('JSON-API und echter Remote-MCP prüfen/vorschlagen Browseroriginale über URL; Freigaben bleiben getrennt',async()=>{
 const f=await setup();try{
  const files=dataFilesForProject(f.root,'alice','same'),before={devices:await readJson(files.geraetelisten),attachments:await readJson(files.anhaenge),approved:f.assistant.get('alice',f.job.id).documents.filter(d=>d.state==='approved'),views:f.db.prepare('SELECT count(*) n FROM document_review_views').get().n};
  const api=await f.request('/projects/same/assistant/jobs/'+f.job.id+'/manufacturer-documents',{method:'POST',body:{mode:'check',metadata:f.metadata}});
  assert.equal(api.status,200,JSON.stringify(api.data));assert.equal(api.data.data.state,'matched');assert.equal(api.data.data.proposalCreated,false);
  let r=await remote(f,{mode:'check',metadata:f.metadata});assert.ok(!r.isError,JSON.stringify(r));
  assert.equal(r.structuredContent.data.state,'matched');assert.equal(r.structuredContent.data.proposalCreated,false);
  assert.equal(r.structuredContent.data.verification.sourceAssurance,'client_browser_observation');
  assert.equal(r.structuredContent.data.verification.manualSourceReviewRequired,true);
  assert.equal(r.structuredContent.data.verification.cacheHit,false,'Frische URL-Bytes statt altem Browser-Prüfcache');
  assert.equal(f.assistant.get('alice',f.job.id).documents.filter(d=>d.state==='pending').length,0);
  for(const [patch,reason]of [
   [{browserSource:{...f.metadata.browserSource,pdfSha256:'0'.repeat(64)}},'BROWSER_SOURCE_HASH_MISMATCH'],
   [{browserSource:{...f.metadata.browserSource,capturedAt:'2020-01-01T00:00:00Z'}},'BROWSER_SOURCE_EXPIRED'],
   [{browserSource:{...f.metadata.browserSource,pdfUrl:sourceUrl+'?other=1'}},'BROWSER_SOURCE_URL_MISMATCH'],
   [{browserSource:{...f.metadata.browserSource,pageHtml:f.metadata.browserSource.pageHtml.replace('href=','data-other=')}},'pdf_not_linked_by_manufacturer'],
   [{browserSource:{...f.metadata.browserSource,pageHtml:f.metadata.browserSource.pageHtml+'<script>invalid()</script>'}},'BROWSER_SOURCE_CONTENT_INVALID'],
   [{browserSource:{...f.metadata.browserSource,pageHtml:f.metadata.browserSource.pageHtml+'ä'.repeat(6100)}},'BROWSER_SOURCE_CONTENT_INVALID'],
   [{deviceReferences:[{...reference,position:2}]},'variant_not_confirmed'],
   [{deviceReferences:[{...reference,position:3,model:'OTHER'}]},'manufacturer_page_article_not_confirmed'],
   [{sourceUrl:'https://evil.example/file.pdf',browserSource:{...f.metadata.browserSource,pdfUrl:'https://evil.example/file.pdf'}},'BROWSER_SOURCE_PUBLISHER_UNCONFIRMED'],
   [{sourceUrl:'https://127.0.0.1/file.pdf',browserSource:{...f.metadata.browserSource,pdfUrl:'https://127.0.0.1/file.pdf'}},'BROWSER_SOURCE_PUBLISHER_UNCONFIRMED']
  ]){
   r=await remote(f,{metadata:{...f.metadata,...patch}});assert.equal(r.isError,true,JSON.stringify(r));assert.equal(error(r).verification.reason,reason,JSON.stringify(r));
  }
  r=await remote(f,{filePath:'/app/config/systemEinstellungen.json',metadata:f.metadata});assert.equal(error(r).code,'REMOTE_FILE_PATH_UNSUPPORTED');
  r=await remote(f,{metadata:{...f.metadata,category:'Nachweise'}});assert.equal(error(r).code,'BROWSER_ORIGINAL_REQUIRED','Keine allgemeinen Datei-Uploads ohne lokale Originaldatei');
  r=await remote(f,{metadata:f.metadata});assert.ok(!r.isError,JSON.stringify(r));
  const doc=r.structuredContent.data;assert.equal(doc.state,'pending');assert.equal(doc.sha256,sha(f.bytes));
  assert.equal(doc.productVerification.manualSourceReviewRequired,true);assert.equal(doc.productVerification.sourceAssurance,'client_browser_observation');
  assert.equal(f.assistant.get('alice',f.job.id).documents.find(d=>d.id===doc.id).browserSource.pageHtml,undefined);
  assert.equal(f.assistant.get('alice',f.job.id).documents.filter(d=>d.state==='pending').length,1);
  assert.deepEqual(f.assistant.get('alice',f.job.id).documents.filter(d=>d.state==='approved'),before.approved);
  assert.deepEqual(await readJson(files.anhaenge),before.attachments);assert.deepEqual(await readJson(files.geraetelisten),before.devices);
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,before.views);
 }finally{await f.cleanup();}
});

test('URL-Browseroriginale sperren fremde Redirect-Publisher und private DNS-Ziele des sicheren Downloaders',async()=>{
 const f=await setup();try{
  let calls=0;
  let verifier=createProductDocumentVerificationService(f.root,{sourceLoader:async()=>{calls++;return {bytes:f.bytes,finalUrl:'https://foreign.example/original.pdf'};}});
  let r=await verifier.check('alice','same',f.job.id,f.metadata);
  assert.equal(r.report.state,'unclear');assert.equal(r.report.reason,'BROWSER_SOURCE_PUBLISHER_UNCONFIRMED');assert.equal(calls,1);
  let requests=0;
  verifier=createProductDocumentVerificationService(f.root,{sourceLoader:url=>downloadResource(url,{lookup:async()=>[{address:'127.0.0.1',family:4}],request:async()=>{requests++;throw Error('Private Adresse darf nicht angefragt werden');}})});
  r=await verifier.check('alice','same',f.job.id,f.metadata);
  assert.equal(r.report.reason,'SOURCE_ADDRESS_BLOCKED');assert.equal(requests,0);
  const targets=[],lookups=[];
  verifier=createProductDocumentVerificationService(f.root,{sourceLoader:(url,options)=>downloadResource(url,{...options,lookup:async hostname=>{lookups.push(hostname);return [{address:'93.184.216.34',family:4}];},request:async target=>{
   targets.push(target.url.href);const response=Readable.from([]);response.statusCode=302;response.headers={location:'https://foreign.example/original.pdf'};return response;
  }})});
  r=await verifier.check('alice','same',f.job.id,f.metadata);
  assert.equal(r.report.reason,'SOURCE_PUBLISHER_UNCONFIRMED');
  assert.deepEqual(targets,[sourceUrl],'Öffentliches fremdes Redirectziel wird nicht angefragt');
  assert.deepEqual(lookups,['assets.manufacturer.example'],'Fremdes Redirectziel wird bereits vor DNS abgewiesen');
  assert.equal(f.assistant.get('alice',f.job.id).documents.filter(d=>d.state==='pending').length,0);
 }finally{await f.cleanup();}
});
