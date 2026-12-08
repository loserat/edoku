const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {PDFDocument}=require('pdf-lib'),{fixture,mcpClient}=require('./integrationFixture');
const {writeJson}=require('../../services/jsonService'),{dataFilesForProject}=require('../../services/projectArchiveService');
const {createDocumentAssistantService}=require('../../services/documentAssistantService'),{scopes}=require('../../src/api/schemas');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
async function syntheticCatalogue(count=16){
 const pdf=await PDFDocument.create();
 for(let n=1;n<=count;n++){
  const page=pdf.addPage();page.drawText('Testhersteller - Katalog '+n,{x:40,y:760});
  if(n===14){
   for(const [text,x]of [['Typ',180],['Bestellnummer',350]])page.drawText(text,{x,y:700,size:10});
   for(const [i,model]of ['MODEL1-A/0,03','MODEL2-A/0,03-L','MODEL3-A/0,03L','MODEL1-A/0,03 110V','MODEL1-A/0,03 UNV'].entries()){
    const y=680-i*20;page.drawText(model,{x:180,y,size:10});page.drawText('SYN'+(1000+i),{x:350,y,size:10});
   }
  }
 }
 return Buffer.from(await pdf.save());
}
async function catalogueFixture(options={}){
 const bytes=options.bytes||await syntheticCatalogue(),models=options.models||['MODEL1-A/0,03','MODEL2-A/0,03-L','MODEL3-A/0,03L'];
 const manufacturer=options.manufacturer||'Testhersteller',catalogueId=options.catalogueId||'SYN-CAT2026';
 const pageUrl=options.pageUrl||'https://manufacturer.example/library',sourceUrl=options.sourceUrl||'https://manufacturer.example/'+catalogueId+'.pdf';
 const html=options.html||`<div><h2>Katalog 2026</h2><p>ID: ${catalogueId}</p><a href="${sourceUrl}">Catalogue PDF</a></div>`;
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Elektroinstallation / DIN VDE 0100';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[...models.map((typ,i)=>({pos:i+1,hersteller:manufacturer,typ,custom:'erhalten'})),{pos:4,hersteller:manufacturer,typ:models[0],farbe:'weiss'}]}]);
  if(!options.manufacturer)await writeJson(path.join(root,'config/manufacturerSources.json'),{testhersteller:['manufacturer.example']});
  await fs.writeFile(path.join(root,'catalogue.pdf'),bytes);await fs.writeFile(path.join(root,'page.html'),html);
  await writeJson(path.join(root,'product-source-fixture.json'),{[sourceUrl]:'catalogue.pdf',[pageUrl]:'page.html'});
  // Synthetic DNS only. Real-origin private replay keeps real public DNS checks.
  if(!options.manufacturer)await fs.appendFile(path.join(root,'services/browserSourceService.js'),`\nconst validation=module.exports.validateBrowserSource;module.exports.validateBrowserSource=(c,d,b,t,e,n,o)=>validation(c,d,b,t,e,n,{...o,publicUrl:url=>require('./mcpDocumentSourceService').assertPublicSource(url,{lookup:async()=>[{address:'93.184.216.34',family:4}]})});\n`);
 }});
 const token=f.makeToken('alice',{scopes}).token,assistant=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
 const job=assistant.create('alice','same',{instruction:'Katalog-Prüfweg auf getrennten Testdaten prüfen.'});
 const client=mcpClient(f.base,token,true);await client.initialize();
 const refs=models.map((model,i)=>({listId:'devices',position:i+1,manufacturer,model}));
 const metadata={title:manufacturer+' – Katalog-Original',category:'Datenblätter',sourceLabel:'Veröffentlichter Herstellerkatalog',reason:'Eigene beschriftete Artikelzeilen im unveränderten Original prüfen.',manufacturerPageUrl:pageUrl,sourceUrl,catalogueId,deviceReferences:refs,...(options.browser===false?{}:{browserSource:{kind:'browser_capture_v1',capturedAt:options.capturedAt||new Date().toISOString(),pageUrl,pdfUrl:sourceUrl,pdfSha256:sha(bytes),pageHtml:html}})};
 return {...f,token,assistant,job,client,metadata,refs,bytes,requestApi:(body)=>f.request('/projects/same/assistant/jobs/'+job.id+'/manufacturer-documents',{token,method:'POST',body}),call:async args=>{const r=await client.rpc('tools/call',{name:'edoku_propose_document',arguments:{projectId:'same',jobId:job.id,...args}});return r.result;},cleanup:async()=>{await client.close();await f.cleanup();}};
}
module.exports={catalogueFixture,syntheticCatalogue,sha};
