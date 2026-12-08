const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./helpers/integrationFixture');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {writeJson}=require('../services/jsonService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {createManufacturerLinkService}=require('../services/manufacturerLinkService');

test('Eigener unbeschrifteter Produktdownload bleibt vor Zubehör-Datenblättern erreichbar',async()=>{
 const area='Elektroinstallation / DIN VDE 0100';
 const f=await fixture({setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Esylux',typ:'CASE-1'}]}]);
 }});
 try{
  const assistant=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
  const job=assistant.create('alice','same',{instruction:'Synthetische Auswahl aus veröffentlichten Produkt-/Zubehörlinks.'});
  const page='https://www.esylux.com/products/detectors/ep10000001';
  const own=page+'/download/overview.pdf',sibling=page+'0/download/other.pdf',foreign='https://other.example/products/detectors/ep10000001/download/foreign.pdf';
  const accessories=Array.from({length:6},(_,i)=>`<a href="https://www.esylux.com/products/accessories/a${i}/sheet.pdf">Data sheet</a>`).join('');
  const inspect=async(ownLink,label='')=>createManufacturerLinkService(f.root,{sourceLoader:async url=>({finalUrl:url,bytes:Buffer.from(`<h1>CASE-1</h1>${accessories}<a href="${ownLink}">${label}</a>`)})}).inspect('alice','same',job.id,{manufacturerPageUrl:page,listId:'devices',position:1});
  const result=await inspect(own);
  assert.equal(result.state,'found');assert.equal(result.candidates[0].sourceUrl,own);assert.equal(result.candidates[0].kind,'unclassified');
  assert.equal(result.candidates.length,3);assert.equal(result.candidateCount,7);assert.equal(result.moreCandidates,true);
  assert.equal(result.pdfDownloaded,false);assert.equal(result.proposalCreated,false);
  for(const candidate of [sibling,foreign]){
   const other=await inspect(candidate);
   assert.ok(!other.candidates.some(item=>item.sourceUrl===candidate),'Kein Vorrang durch bloßen Pfadpräfix oder fremde Domain');
   assert.equal(other.candidateCount,6);
  }
  const certificate=await inspect(own,'Certificate');
  assert.ok(!certificate.candidates.some(item=>item.sourceUrl===own),'Benannte andere Unterlagen werden nicht als leere Datenblatt-Anker behandelt');
  const outside=await createManufacturerLinkService(f.root,{sourceLoader:async url=>({finalUrl:url,bytes:Buffer.from(`<h1>CASE-OTHER</h1><a href="${own}"></a>`)})}).inspect('alice','same',job.id,{manufacturerPageUrl:page,listId:'devices',position:1});
  assert.notEqual(outside.state,'found','Eigener Pfad ersetzt keine Artikelbindung');
  assert.equal(assistant.get('alice',job.id).documents.length,0);assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
 }finally{await f.cleanup();}
});
