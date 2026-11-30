const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {Readable}=require('node:stream'),{PDFDocument}=require('pdf-lib');
const {pageEvidence,pdfLinks}=require('../services/manufacturerPageService');
const {trustedPage}=require('../services/manufacturerSourcePolicy');
const {matchDocument}=require('../services/productDocumentMatchingService');
const {retryAfterPolicyChange,compactVerification,POLICY}=require('../services/productDocumentVerificationService');
const {classify}=require('../services/workflowBlockerService');
const {downloadResource}=require('../services/mcpDocumentSourceService');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {writeJson,readJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const page='https://www.obo.de/de-de/produkte/unit-6119427.html',pdf='https://www.obo.de/datasheet/de-de/6119427/unit-6119427.pdf';
const header='<h1>Steckdoseneinheit</h1><div>Typ SDE-RW D0RW2B</div><div>|</div><div>Art.Nr. 6119427</div><a href="'+pdf+'">Datenblatt (PDF)</a>';
const table='<table><tr><th>Bezeichnung</th><th>Beschreibung</th><th>Art.-Nr.</th></tr><tr><td>Kontakt braun</td><td><a href="/data/33098_datenblatt.pdf">Datenblatt</a></td><td>33098</td></tr></table>';
test('OBO: eigener Produktkopf bindet getrennte Bestellnummer; fremde URL, PDF und Kopf bleiben gesperrt',()=>{
 const check=(html=header,pageUrl=page,sourceUrl=pdf)=>pageEvidence({html,pageUrl,sourceUrl,model:'6119427'});
 assert.equal(check().via,'product_header_article');assert.equal(check().matched,true);
 for(const [html,url,file]of [[header.replace('Art.Nr. 6119427','Art.Nr. 6119429'),page,pdf],[header,page.replace('6119427','6119429'),pdf],[header,page,pdf.replaceAll('6119427','6119429')],[header.replace('href=','data-href='),page,pdf],['<h1>Nachbarartikel</h1><p>Beschreibung</p>'+header,page,pdf]])assert.equal(check(html,url,file).matched,false);
});
test('Artikeltabelle: Nummer und tatsächlicher PDF-Link müssen in genau einer Zeile derselben Tabelle stehen',()=>{
 const check=html=>pageEvidence({html,pageUrl:'https://www.indexa.de/catalog',sourceUrl:'https://www.indexa.de/data/33098_datenblatt.pdf',model:'33098'});
 assert.equal(check(table).via,'manufacturer_article_table');assert.equal(check(table).matched,true);
 for(const html of [table.replace('<td>33098</td>','<td>33097</td>'),table.replace('Art.-Nr.','Preis'),table.replace('33098_datenblatt','33097_datenblatt'),table.replace('</table>',table.match(/<tr><td>[\s\S]*?<\/tr>/)[0]+'</table>'),'<script>'+table+'</script>',table.replace('<td><a','<td></td><td><a'),'<table><tr><td>Art.-Nr.</td></tr><tr><td>33097</td></tr>'+table.replace('Art.-Nr.','Preis')+'</table>'])assert.equal(check(html).matched,false);
});
test('Zusätzliche Herstellerquellen sind markengebunden und erlauben keine ähnlich benannten Hosts',()=>{
 for(const [manufacturer,url]of [['SRB','https://www.srb-gmbh.de/lps'],['Notifier','https://www.notifier.de/product'],['Esser','https://buildings.honeywell.com/product'],['Xtralis','https://www.xtralis.com/product/263/test']]){
  assert.equal(trustedPage(manufacturer,url),true);assert.equal(trustedPage(manufacturer,url.replace('.com/','.com.attacker.invalid/').replace('.de/','.de.attacker.invalid/')),false);
 }
 assert.equal(trustedPage('OBO Bettermann','https://buildings.honeywell.com/product'),false);
 assert.equal(pdfLinks('<a href="/file/495">Brochure</a><a href="https://evil.invalid/file/495">Fake</a>','https://www.xtralis.com/product').length,1);
});
test('Modellcode und Best.-Nr. belegen das exakte Modell; Suffixvarianten dürfen nicht als Grundmodell gelten',()=>{
 const check=(text,manufacturer,model)=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,pageText:'',sourceLinked:true,targets:[{manufacturer,model,pageArticleConfirmed:true}]});
 for(const label of ['MODELLCODE','MODEL CODE'])assert.equal(check('EATON\n'+label+'  M22-K10','Eaton','M22-K10').state,'matched');
 assert.equal(check('WEIDMÜLLER\nBest.-Nr. 1138430000','Weidmüller','1138430000').state,'matched');
 assert.equal(check('EATON\nMODELLCODE  M22-PV/K01','Eaton','M22-PV').state,'unclear');
 assert.equal(check('EATON\nMODELLCODE  M22-PV/K01\nTyp M22-PV','Eaton','M22-PV').state,'unclear');
 const wrongManual=matchDocument({pages:[{page:1,text:'EATON\nMODELLCODE  M22-PV/K01\nMontageanleitung'}],totalPages:1,truncated:false,pageText:'M22-PV',sourceLinked:true,manual:true,targets:[{manufacturer:'Eaton',model:'M22-PV',pageArticleConfirmed:true}]});
 assert.equal(wrongManual.state,'unclear');assert.equal(wrongManual.targets[0].reason,'document_article_conflict');
 assert.equal(check('EATON\nMODELLCODE  M22-K10A','Eaton','M22-K10').state,'unclear');
 assert.equal(check('ANDERER HERSTELLER\nMODELLCODE  M22-K10','Eaton','M22-K10').state,'unclear');
});
test('Gira-Splitnummer und Eltropa-Herstellerüberschrift belegen nur den eigenen exakten Artikel',()=>{
 const check=(text,manufacturer,model)=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,pageText:'',sourceLinked:true,targets:[{manufacturer,model,pageArticleConfirmed:true}]});
 const gira='GIRA\nSpezifikation  Bestell-Nr.  VE  EUR/Stück  EAN\n0252 27  1/5  4,93  01  4010337252276';
 assert.equal(check(gira,'GIRA','025227').state,'matched');assert.equal(check(gira,'GIRA','025226').state,'unclear');
 assert.equal(check('Rohrkabelschuh - Eltropa ERK 1016\nArtikelnummer: 2810626','ELTROPA','ERK1016').state,'matched');
 assert.equal(check('Rohrkabelschuh - Eltropa ERK 1016A\nArtikelnummer: 2810626','ELTROPA','ERK1016').state,'unclear');
});
test('Alte unklare Prüfungen werden einmal wiederaufgenommen, echte Konflikte und aktuelle Fehlschläge nicht',()=>{
 const target={manufacturer:'OBO Bettermann',model:'6119427'},old={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v12',blockerCode:'ARTICLE_SOURCE_UNCONFIRMED',sources:[page,pdf]};
 assert.equal(retryAfterPolicyChange(old,target),true);
 for(const patch of [{verificationPolicy:POLICY},{verificationPolicy:undefined},{outcome:'not_found'},{reason:'SOURCE_HTTP_ERROR'},{reason:'variant_not_confirmed'},{reason:'PROPOSAL_CONFLICT'},{sources:['https://fake.invalid/product']}])assert.equal(retryAfterPolicyChange({...old,...patch},target),false);
 assert.equal(classify({outcome:'blocked',blockerCode:'VERIFICATION_BLOCKED',reason:'Die PDF-/Artikelprüfung meldet VERIFICATION_BLOCKED.'}).kind,'technical');
 assert.equal(classify({outcome:'blocked',reason:'pdf_text_unreadable'}).code,'PDF_TEXT_UNAVAILABLE');
});
test('HTTP-Status bleibt als kleine echte Fehlerdiagnose erhalten; private Ziele bleiben gesperrt',async()=>{
 await assert.rejects(downloadResource('https://www.obo.de/page',{lookup:async()=>[{address:'93.184.216.34',family:4}],request:async()=>Object.assign(Readable.from([]),{statusCode:403,headers:{}})}),e=>e.code==='SOURCE_HTTP_ERROR'&&e.httpStatus===403);
 const compact=compactVerification({policy:POLICY,state:'unclear',reason:'SOURCE_HTTP_ERROR',sourceFailure:{code:'SOURCE_HTTP_ERROR',httpStatus:404}});assert.equal(compact.sourceFailure.httpStatus,404);
 await assert.rejects(downloadResource('https://127.0.0.1/private'),{code:'SOURCE_ADDRESS_BLOCKED'});
});
test('API/MCP-Wiederaufnahme und echte PDF-Extraktion erzeugen ausschließlich einen offenen Vorschlag; Bestand bleibt erhalten',async()=>{
 const area='Elektroinstallation / DIN VDE 0100';
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'OBO Bettermann',typ:'6119427',custom:'erhalten'}]}]);
  await fs.writeFile(path.join(root,'source.html'),header);const doc=await PDFDocument.create(),sheet=doc.addPage();sheet.drawText('OBO BETTERMANN\nArtikelnummer: 6119427\nTechnisches Datenblatt',{x:40,y:750});await fs.writeFile(path.join(root,'source.pdf'),await doc.save());
  await writeJson(path.join(root,'product-source-fixture.json'),{[page]:'source.html',[pdf]:'source.pdf'});
 }});
 try{
  const key=f.makeToken('alice',{scopes:require('../src/api/schemas').scopes});
  const files=dataFilesForProject(f.root,'alice','same'),assistant=createDocumentAssistantService(f.root,{db:f.db}),job=assistant.create('alice','same',{instruction:'Synthetischer Schutztest'});
  const before=await readJson(files.geraetelisten),originalAttachments=await readJson(files.anhaenge);
  const article=(await f.request('/projects/same/datasheet-coverage?listId=devices&position=1',{token:key.token})).data.data.items[0];
  const old={articleId:article.id,outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v12',blockerCode:'VERIFICATION_BLOCKED',reason:'Die PDF-/Artikelprüfung meldet VERIFICATION_BLOCKED.',sources:[page,pdf],recordedAt:'2026-01-01T00:00:00Z',evidence:{sourceLabel:'Künstliche Altprüfung',sourceQuote:'Technische Ursache noch nicht bestimmt.'}};
  await writeJson(files.projekt,{...await readJson(files.projekt),datenblattRecherche:[old]});
  const next=(await f.request('/projects/same/next-action?view=compact',{token:key.token})).data.data;
  assert.equal(next.nextAction.code,'REFRESH_MANUFACTURER_LINKS');assert.equal(next.execution.action,'continue');
  assert.deepEqual((await readJson(files.projekt)).datenblattRecherche,[old]);
  const res=await f.request('/projects/same/assistant/jobs/'+job.id+'/manufacturer-documents',{method:'POST',token:key.token,body:{metadata:{category:'Datenblätter',title:'Künstliches Datenblatt',reason:'Prüfung der eindeutigen Quellenbindung.',sourceLabel:'Synthetische Herstellerquelle',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[{listId:'devices',position:1,manufacturer:'OBO Bettermann',model:'6119427'}]}}});
  assert.equal(res.status,201,JSON.stringify(res.data));assert.equal(assistant.get('alice',job.id).documents[0].state,'pending');assert.deepEqual(await readJson(files.anhaenge),originalAttachments);assert.deepEqual(await readJson(files.geraetelisten),before);
  const client=mcpClient(f.base,key.token);try{await client.initialize();const r=await client.rpc('tools/call',{name:'edoku_datasheet_coverage',arguments:{projectId:'same',listId:'devices',position:1,limit:1}});assert.ok(!r.error&&!r.result.isError);}finally{await client.close();}
 }finally{await f.cleanup();}
});
