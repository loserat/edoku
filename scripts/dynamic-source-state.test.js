const test=require('node:test'),assert=require('node:assert/strict');
const {dynamicProductPage,projectPageHtml}=require('../services/manufacturerPageService');
const {classify,verificationResolution}=require('../services/workflowBlockerService');
const page='https://new.abb.com/products/de/2CSF204123R1400';
const shell='<main><h1>ABB</h1><h2>Datenblatt</h2><h2>Downloads</h2><div>Fetching Details</div></main>';

test('Dynamische Produktseite: nur beobachteter eigenständiger Ladeplatzhalter bei Downloadbereich',()=>{
 for(const html of [shell,projectPageHtml(shell),shell.replace('Fetching Details','Fetching&nbsp;Details')])assert.equal(dynamicProductPage(html),true);
 for(const html of [
  '<main><h1>Produkt</h1><p>Downloads</p><p>Fetching Details beschreibt einen technischen Vorgang.</p></main>',
  '<main><h1>Produkt</h1><p>Downloads</p><p>Loading</p></main>',
  '<main><h1>Produkt</h1><p>Fetching Details</p></main>',
  '<main><h1>Produkt</h1><p>Downloads</p></main><footer><div>Fetching Details</div></footer>',
  '<main><h1>Produkt</h1><p>Downloads</p><script>"Fetching Details"</script></main>',
  '<main><h1>Produkt</h1><p>Downloads</p><p>Vor dem Laden erscheint „Fetching Details“.</p></main>'
 ])assert.equal(dynamicProductPage(html),false,html);
});

test('Dynamischer Quellenzustand: technische Sperre, Browserweg, keine Artikelrückfrage oder falscher Nichtfund',()=>{
 const blocker=classify({outcome:'blocked',reason:'SOURCE_DYNAMIC_CONTENT'});
 assert.equal(blocker.code,'SOURCE_DYNAMIC_CONTENT');assert.equal(blocker.kind,'technical');assert.equal(blocker.owner,'maintainer');
 assert.equal(blocker.askUser,false);assert.deepEqual(blocker.missingFields,[]);
 const resolution=verificationResolution({state:'unclear',reason:'SOURCE_DYNAMIC_CONTENT'});
 assert.equal(resolution.nextAction,'inspect_browser_source');assert.equal(resolution.askUser,false);assert.equal(resolution.continueIndependent,true);
 assert.match(resolution.instructions,/keine.*umgehen/);
 assert.equal(verificationResolution({state:'matched',reason:'SOURCE_DYNAMIC_CONTENT'}).kind,'none');
});

test('Hersteller-Linkermittlung: dynamisches HTML bleibt blocked mit lesender Recovery; statische Kandidaten haben Vorrang',async()=>{
 const {fixture}=require('./helpers/integrationFixture');
 const {writeJson}=require('../services/jsonService');
 const {dataFilesForProject}=require('../services/projectArchiveService');
 const {createDocumentAssistantService}=require('../services/documentAssistantService');
 const {createManufacturerLinkService}=require('../services/manufacturerLinkService');
 const area='Elektroinstallation / DIN VDE 0100';
 const f=await fixture({setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'ABB',typ:'F204 A-40/0,03-L',custom:'erhalten'}]}]);
 }});
 try{
  const assistant=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
  const job=assistant.create('alice','same',{instruction:'Synthetischer Zustandstest für dynamische Hersteller-Downloads.'});
  const tables=['project_documents','project_data_revisions','documentation_jobs','document_proposals','document_review_views','project_device_positions'];
  const capture=()=>Object.fromEntries(tables.map(name=>[name,JSON.stringify(f.db.prepare('SELECT * FROM '+name+' ORDER BY rowid').all())]));
  const before=capture(),calls=[];
  const inspect=async html=>createManufacturerLinkService(f.root,{sourceLoader:async(url,options)=>{calls.push({url,kind:options.kind});return {finalUrl:url,bytes:Buffer.from(projectPageHtml(html))};}}).inspect('alice','same',job.id,{manufacturerPageUrl:page,listId:'devices',position:1});
  const dynamic=await inspect(shell);
  assert.equal(dynamic.state,'blocked');assert.equal(dynamic.reason,'SOURCE_DYNAMIC_CONTENT');assert.equal(dynamic.resolution.code,'SOURCE_DYNAMIC_CONTENT');
  assert.equal(dynamic.resolution.owner,'maintainer');assert.equal(dynamic.resolution.askUser,false);assert.equal(dynamic.resolution.nextAction,'inspect_browser_source');
  assert.equal(dynamic.recovery.writesPerformed,false);assert.equal(dynamic.recovery.call.arguments.input.outcome,'blocked');assert.equal(dynamic.recovery.call.arguments.input.blockerCode,'SOURCE_DYNAMIC_CONTENT');
  assert.equal(dynamic.pdfDownloaded,false);assert.equal(dynamic.proposalCreated,false);assert.equal(dynamic.fullTextReturned,false);assert.deepEqual(dynamic.candidates,[]);
  const regular=await inspect('<main><h1>F204 A-40/0,03-L</h1><p>Technische Angaben</p></main>');
  assert.equal(regular.state,'not_found');assert.equal(regular.resolution.code,'PDF_NOT_PUBLISHED');
  const pdf='https://new.abb.com/documents/F204.pdf';
  const published=await inspect(shell.replace('<h1>ABB</h1>','<h1>ABB F204 A-40/0,03-L</h1>').replace('</main>',`<a href="${pdf}">Datenblatt</a></main>`));
  assert.equal(published.state,'found');assert.equal(published.candidates[0].sourceUrl,pdf);assert.equal(published.proposalCreated,false);
  const unavailable=await inspect(shell.replace('<h1>ABB</h1>','<h1>Service unavailable</h1>'));
  assert.equal(unavailable.state,'blocked');assert.equal(unavailable.reason,'SOURCE_TEMPORARILY_UNAVAILABLE');
  let transportUsed=false;
  const foreign=await createManufacturerLinkService(f.root,{sourceLoader:async()=>{transportUsed=true;return {bytes:Buffer.from(shell),finalUrl:'https://example.org'};}}).inspect('alice','same',job.id,{manufacturerPageUrl:'https://example.org/product',listId:'devices',position:1});
  assert.equal(foreign.reason,'manufacturer_source_unconfirmed');assert.equal(transportUsed,false);
  assert.ok(calls.every(call=>call.kind==='html'));assert.deepEqual(capture(),before);
 }finally{await f.cleanup();}
});
