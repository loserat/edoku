const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {PDFDocument}=require('pdf-lib');
const {pageEvidence,pdfLinks,projectPageHtml}=require('../services/manufacturerPageService');
const {retryAfterPolicyChange,POLICY}=require('../services/productDocumentVerificationService');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {writeJson,readJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const page='https://www.se.com/de/de/product/R9XFH312/resi9-phasenschiene/';
const pdf='https://www.se.com/de/de/product/download-pdf/R9XFH312?filename=Schneider+Electric_Resi9_R9XFH312.pdf';
const html='<main><header><h1>Resi9 Phasenschiene Gabel, 3P, 12 TE, 63A</h1></header><div><h2>R9XFH312</h2></div><p>EAN Code: 3606480515910</p><a href="'+pdf.replaceAll('&','&amp;')+'">Produktdatenblatt</a><h2>Kompatible Artikel</h2><p>R9XFH112</p></main>';
test('Schneider: eigene Unterüberschrift und identische Produkt-/PDF-Artikelbindung überstehen die HTML-Projektion',()=>{
 const check=(body=html,pageUrl=page,sourceUrl=pdf,model='R9XFH312')=>pageEvidence({html:projectPageHtml(body),pageUrl,sourceUrl,model});
 assert.equal(check().matched,true);assert.equal(check().via,'product_header_article');
 for(const [body,url,file,model] of [
  [html,page,pdf,'R9XFH112'],[html.replace('<h2>R9XFH312','<h2>R9XFH312A'),page,pdf,'R9XFH312'],
  [html.replace('<h2>R9XFH312','<h2>R9XFH112'),page,pdf,'R9XFH312'],
  [html,page.replace('R9XFH312','R9XFH112'),pdf,'R9XFH312'],
  [html,page,pdf.replaceAll('R9XFH312','R9XFH112'),'R9XFH312'],
  [html.replace('<a href=','<a data-href='),page,pdf,'R9XFH312'],
  [html.replace('<div><h2>','<div>Empfohlener Artikel<h2>'),page,pdf,'R9XFH312'],
  [html.replace('<h2>R9XFH312</h2>','<script><h2>R9XFH312</h2></script>'),page,pdf,'R9XFH312'],
  [html.replaceAll('www.se.com','www.se.com.attacker.invalid'),page.replace('www.se.com','www.se.com.attacker.invalid'),pdf.replace('www.se.com','www.se.com.attacker.invalid'),'R9XFH312'],
  [html.replaceAll('/de/de/product/download-pdf/','/fr/fr/product/download-pdf/'),page,pdf.replace('/de/de/','/fr/fr/'),'R9XFH312']
 ])assert.equal(check(body,url,file,model).matched,false,JSON.stringify({url,file,model,body}));
 assert.equal(pdfLinks(html,page).length,1);assert.equal(pdfLinks(html,page)[0].sourceUrl,pdf);
 assert.equal(pdfLinks(html.replaceAll('www.se.com','www.se.com.attacker.invalid'),page).length,0);
});
test('Schneider: nur behobene alte Artikelbindungsfehler werden gezielt wieder geöffnet',()=>{
 const old={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v13',reason:'manufacturer_page_article_not_confirmed',sources:[page,pdf]},target={manufacturer:'Schneider Electric',model:'R9XFH312'};
 assert.equal(retryAfterPolicyChange(old,target),true);
 assert.equal(retryAfterPolicyChange({...old,verificationPolicy:undefined},target),true);
 for(const patch of [{verificationPolicy:POLICY},{outcome:'not_found'},{reason:'variant_not_confirmed'},{reason:'SOURCE_HTTP_ERROR'},{reason:'PROPOSAL_CONFLICT'},{sources:[page,pdf.replaceAll('R9XFH312','R9XFH112')]},{sources:[page.replace('www.se.com','fake.invalid'),pdf]}])assert.equal(retryAfterPolicyChange({...old,...patch},target),false);
 assert.equal(retryAfterPolicyChange(old,{...target,manufacturer:'Eaton'}),false);
 assert.equal(retryAfterPolicyChange(old,{...target,model:'R9XFH112'}),false);
});
test('Schneider API/MCP: kompakte Linkermittlung, echte PDF-Prüfung, falsches Original sperren, nur manueller Vorschlag',async()=>{
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Niederspannungsschaltanlagen / Verteilungen';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Schneider Electric',typ:'R9XFH312',custom:'erhalten'}]}]);
  await fs.writeFile(path.join(root,'source.html'),html);
  // Inject the published-page double only into the isolated fixture checkout.
  await fs.appendFile(path.join(root,'services/manufacturerLinkService.js'),`\nconst originalFactory=module.exports.createManufacturerLinkService;module.exports.createManufacturerLinkService=root=>originalFactory(root,{sourceLoader:async url=>({finalUrl:url,bytes:Buffer.from(${JSON.stringify(html)})})});\n`);
  const doc=await PDFDocument.create();doc.addPage().drawText('Schneider Electric\nProduktdatenblatt\nArtikelnummer: R9XFH112',{x:40,y:750});await fs.writeFile(path.join(root,'source.pdf'),await doc.save());
  await writeJson(path.join(root,'product-source-fixture.json'),{[page]:'source.html',[pdf]:'source.pdf'});
 }});
 const client=mcpClient(f.base,f.makeToken('alice',{scopes:require('../src/api/schemas').scopes}).token,true);
 try{
  const files=dataFilesForProject(f.root,'alice','same'),assistant=createDocumentAssistantService(f.root,{db:f.db});
  const job=assistant.create('alice','same',{instruction:'Synthetische Schneider-Prüfung ohne automatische Freigabe.'});
  const before=await readJson(files.geraetelisten),attachments=await readJson(files.anhaenge);
  await client.initialize();
  const call=async(name,args)=>{const r=await client.rpc('tools/call',{name,arguments:args});assert.ok(!r.error,JSON.stringify(r));return r.result;};
  const links=await call('edoku_find_manufacturer_documents',{projectId:'same',jobId:job.id,listId:'devices',position:1,manufacturerPageUrl:page,category:'Datenblätter'});
  assert.ok(!links.isError,JSON.stringify(links));assert.match(JSON.stringify(links),/download-pdf\/R9XFH312/);
  const metadata={title:'Schneider R9XFH312 – Datenblatt',category:'Datenblätter',sourceLabel:'Synthetische Herstellerquelle',reason:'Exakter Artikel und manueller Vorschlag werden geprüft.',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[{listId:'devices',position:1,manufacturer:'Schneider Electric',model:'R9XFH312'}]};
  const bad=await call('edoku_propose_document',{projectId:'same',jobId:job.id,metadata});
  assert.equal(bad.isError,true,JSON.stringify(bad));assert.equal(assistant.get('alice',job.id).documents.length,0);
  const doc=await PDFDocument.create();doc.addPage().drawText('Schneider Electric\nProduktdatenblatt\nArtikelnummer: R9XFH312',{x:40,y:750});await fs.writeFile(path.join(f.root,'source.pdf'),await doc.save());
  // A new synthetic publisher original is new evidence; expire only this
  // isolated fixture's cached failure before testing the corrected original.
  await fs.rm(path.join(f.root,'storage/users/alice/assistant',job.id,'product-checks'),{recursive:true,force:true});
  const good=await call('edoku_propose_document',{projectId:'same',jobId:job.id,metadata});
  assert.ok(!good.isError,JSON.stringify(good));const proposed=assistant.get('alice',job.id).documents;
  assert.equal(proposed.length,1);assert.equal(proposed[0].state,'pending');
  assert.deepEqual(await readJson(files.geraetelisten),before);assert.deepEqual(await readJson(files.anhaenge),attachments);
 }finally{await client.close();await f.cleanup();}
});
