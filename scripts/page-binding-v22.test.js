const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http');
const {PDFDocument}=require('pdf-lib');
const {pageEvidence,pdfLinks,schneiderProductUrls,projectPageHtml}=require('../services/manufacturerPageService');
const {matchDocument}=require('../services/productDocumentMatchingService');
const {resolveDeviceReferences,linkDeviceDocuments,referencesForDocument}=require('../services/deviceDocumentService');
const {fixture}=require('./helpers/integrationFixture');
const {readJson,writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {createIntegrationSettingsService}=require('../services/integrationSettingsService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {scopes}=require('../src/api/schemas');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function selectedProduct(){
 const sourceUrl='https://manufacturer.example/TD_CP_357683_EN.PDF';
 return {model:'CP5/6-50',pageUrl:'https://manufacturer.example/catalog/cp/',sourceUrl,
  html:`<h1>CP</h1><p>Selected Article: <span data-selected-product-material-code="">357683</span></p><tr><td><b>Typ description</b></td><td>CP5/6-50</td></tr><a href="${sourceUrl}">TD_CP_357683_EN.PDF</a>`};
}
function hyphenProduct(){
 const sourceUrl='https://www.se.com/de/de/product/download-pdf/SYN1000-9019?filename=synthetic.pdf';
 return {model:'SYN1000-9019',pageUrl:'https://www.se.com/de/de/product/SYN1000-9019/synthetic-product/',sourceUrl,
  html:`<h1>Synthetisches Testprodukt</h1><h2>SYN1000-9019</h2><a href="${sourceUrl}">Produktdatenblatt</a>`};
}
const inspect=data=>pageEvidence(data);
test('Ausgewählte Artikel: echte zweizellige Typbeschreibung und eigener SKU-PDF-Anker ohne künstlichen Tabellencontainer',()=>{
 const c=selectedProduct();
 assert.equal(inspect(c).matched,true);assert.equal(inspect(c).via,'selected_product_properties');
 assert.equal(inspect(c).documentModel,'357683');assert.equal(inspect(c).pageModel,c.model,'Vollständiger eigener Originaltyp bleibt als Kontrollwert erhalten');
 assert.equal(inspect({...c,html:projectPageHtml(c.html)}).matched,true,'Sichtbarer Auswahltext genügt nach Entfernen privater DOM-Attribute');
 assert.equal(inspect({...c,html:c.html.replace('<tr>','<table><tr>').replace('</tr>','</tr></table>')}).matched,true);
 assert.equal(inspect({...c,html:c.html.replace('Typ description','Type description')}).matched,true);
 assert.equal(inspect({...c,html:c.html.replace('Selected Article','Ausgewählter Artikel').replace('Typ description','Typbezeichnung')}).matched,true);
 const cases=[
  ['Nachbar-SKU',c.html.replace('>357683<','>357684<'),c.sourceUrl,c.model],
  ['Nachbartyp',c.html.replace('<td>CP5/6-50</td>','<td>CP5/6-70</td>'),c.sourceUrl,c.model],
  ['Typpräfix',c.html.replace('<td>CP5/6-50</td>','<td>X-CP5/6-50</td>'),c.sourceUrl,c.model],
  ['Typsuffix',c.html.replace('<td>CP5/6-50</td>','<td>CP5/6-50-L</td>'),c.sourceUrl,c.model],
  ['verkürzter Zieltyp',c.html,c.sourceUrl,'CP5/6'],
  ['ungebundener Familienlink',c.html.replaceAll('_357683_','_all_'),c.sourceUrl.replace('_357683_','_all_'),c.model],
  ['Datei-SKU-Präfix',c.html.replaceAll('_357683_','_X-357683_'),c.sourceUrl.replace('_357683_','_X-357683_'),c.model],
  ['Datei-SKU-Suffix',c.html.replaceAll('_357683_','_357683-L_'),c.sourceUrl.replace('_357683_','_357683-L_'),c.model],
  ['abgeschnittener Anker',c.html.replace('href=','data-other='),c.sourceUrl,c.model],
  ['fremde PDF-Herkunft',c.html.replaceAll('manufacturer.example/TD_','foreign.example/TD_'),c.sourceUrl.replace('manufacturer.example','foreign.example'),c.model],
  ['fehlende Auswahl',c.html.replace(/<p\b[\s\S]*?<\/p>/,''),c.sourceUrl,c.model],
  ['zweite Auswahl',c.html+'<p>Selected Article: 357684</p>',c.sourceUrl,c.model],
  ['zweiter Typ',c.html+'<tr><td>Typ description</td><td>CP5/6-70</td></tr>',c.sourceUrl,c.model],
  ['nur freie Erwähnung',c.html.replace('<td><b>Typ description</b></td><td>CP5/6-50</td>','<td>Beschreibung</td><td>Enthält auch CP5/6-50</td>'),c.sourceUrl,c.model]
 ];
 for(const [name,html,sourceUrl,model] of cases)assert.equal(inspect({...c,html,sourceUrl,model}).matched,false,name);
 const ambiguous='<table><tr><th>Typ</th><th>Farbe</th><th>Download</th></tr><tr><td>CP5/6-50</td><td>weiß</td><td><a href="'+c.sourceUrl+'">PDF</a></td></tr><tr><td>CP5/6-50</td><td>schwarz</td><td><a href="'+c.sourceUrl+'">PDF</a></td></tr></table>';
 assert.equal(inspect({...c,html:c.html+ambiguous}).reason,'ambiguous_article_table','Explizite widersprechende Produkttabelle bleibt führend');
});

test('Herstellerendpunkt: vollständige interne SKU-Bindestriche bleiben exakt an H2, Produktpfad und Originalanker gebunden',()=>{
 const c=hyphenProduct();
 assert.equal(schneiderProductUrls(c.pageUrl,c.sourceUrl,c.model),true);assert.equal(pdfLinks(c.html,c.pageUrl).length,1);
 assert.equal(inspect(c).matched,true);assert.equal(inspect(c).via,'product_header_article');
 for(const code of ['SYN10009019','SYN-1000-9019']){
  const d=Object.fromEntries(Object.entries(c).map(([k,v])=>[k,v.replaceAll(c.model,code)]));
  assert.equal(inspect(d).matched,true,code);
 }
 for(const [name,a,b,m] of [
  ['Nachbar-PDF',c.pageUrl,c.sourceUrl.replaceAll('9019','9025'),c.model],
  ['Nachbar-Produktseite',c.pageUrl.replace('9019','9025'),c.sourceUrl,c.model],
  ['fremde Herkunft',c.pageUrl,c.sourceUrl.replace('www.se.com','example.org'),c.model],
  ['private Herkunft',c.pageUrl,c.sourceUrl.replace('www.se.com','127.0.0.1'),c.model],
  ['Präfix',c.pageUrl,c.sourceUrl.replace('/'+c.model+'?','/X-'+c.model+'?'),c.model],
  ['Suffix',c.pageUrl,c.sourceUrl.replace('/'+c.model+'?','/'+c.model+'-L?'),c.model],
  ['verkürzter Zielartikel',c.pageUrl,c.sourceUrl,'SYN1000'],
  ['Familienpfad',c.pageUrl,c.sourceUrl.replace('/'+c.model+'?','/SYN1000?'),c.model],
  ['kodierter Trenner',c.pageUrl,c.sourceUrl.replace('-9019','%2D9019'),c.model],
  ['abweichender Länderpfad',c.pageUrl,c.sourceUrl.replace('/de/de/','/en/gb/'),c.model],
  ['Benutzerinfo',c.pageUrl,c.sourceUrl.replace('https://','https://user:pass@'),c.model],
  ['Benutzerinfo auf Produktseite',c.pageUrl.replace('https://','https://user:pass@'),c.sourceUrl,c.model]
 ])assert.equal(schneiderProductUrls(a,b,m),false,name);
 for(const code of ['-SYN1000','SYN1000-','SYN--1000','SYN_1000'])assert.equal(pdfLinks(c.html.replaceAll(c.model,code),c.pageUrl).length,0,code);
 for(const code of ['SYN1000-9025','X-SYN1000-9019','SYN1000-9019-L'])assert.equal(inspect({...c,html:c.html.replace('>'+c.model+'</h2>','>'+code+'</h2>')}).matched,false,code);
 assert.equal(inspect({...c,html:c.html.replace(/<h2>[\s\S]*?<\/h2>/,'')}).matched,false);
 assert.equal(inspect({...c,html:c.html.replace('href=','data-other=')}).matched,false);
});

test('GTIN stammt ausschließlich aus der unmittelbar eigenen beschrifteten Auswahlzeile und hat eine gültige Prüfziffer',()=>{
 const c=selectedProduct(),row='<tr><td>EAN/GTIN</td><td>4000000000006</td></tr>';
 const html=c.html.replace('</tr>','</tr>'+row);
 assert.deepEqual(inspect({...c,html}).sourceGtins,['4000000000006']);
 assert.deepEqual(inspect(c).sourceGtins,[],'Fehlender GTIN wird niemals ergänzt');
 assert.deepEqual(inspect({...c,html:html.replace('</tr><tr>','</tr><h2>Nebenprodukt</h2><tr>')}).sourceGtins,[],'Nebenprodukt ist kein eigener GTIN-Beleg');
 assert.deepEqual(inspect({...c,html:html.replace('</tr><tr>','</tr></table><table><tr>')}).sourceGtins,[],'Getrennte Tabelle wird nicht herangezogen');
 assert.equal(inspect({...c,html:html.replace('4000000000006','4000000000007')}).matched,false,'Ungültige Prüfziffer sperrt den widersprüchlichen Auswahlbeleg');
 assert.equal(inspect({...c,html:html.replace(row,row+'<tr><td>GTIN</td><td>4000000000013</td></tr>')}).reason,'ambiguous_article_table');
 assert.equal(inspect({...c,html:html.replace('>357683<','>357684<')}).matched,false);
 assert.deepEqual(inspect({...c,html:c.html+'<p>Fremdprodukt GTIN 4000000000006</p>'}).sourceGtins,[]);
});

test('Finale PDF-Prüfung wählt nur einen äquivalenten eigenen SKU-Block mit seinem belegten GTIN, keine fremde Seitenzahl',()=>{
 const target={listId:'devices',position:1,manufacturer:'Testhersteller',model:'CP5/6-50',documentModel:'357683',pageModel:'CP5/6-50',variant:'',pageArticleConfirmed:true,sourceGtins:['4000000000006']};
 const first={page:1,text:'Article number: 357683\nFarbe: schwarz'},own={page:2,text:'Article number: 357683\nEAN/GTIN: 4000000000006\nFarbe: schwarz'};
 const run=(pages=[first,own],t=target,options={})=>matchDocument({pages,totalPages:pages.length,truncated:false,sourceLinked:true,manual:false,targets:[t],...options});
 const result=run();assert.equal(result.state,'matched');assert.equal(result.targets[0].manufacturerEvidence,'manufacturer_product_gtin');assert.equal(result.targets[0].page,2);assert.equal(result.targets[0].documentModel,'357683');
 assert.equal(run([first,{...own,text:own.text+'\nPackaging type   Bag1   Pal. EU'}]).state,'matched','Verpackungsart ist kein zusätzliches Artikelmodell');
 for(const [name,text] of [
  ['Nachbar-SKU',own.text.replace('357683','357684')],['SKU-Präfix',own.text.replace('357683','X-357683')],['SKU-Suffix',own.text.replace('357683','357683-L')],
  ['GTIN ohne eigene SKU','EAN/GTIN: 4000000000006'],['falscher GTIN',own.text.replace('4000000000006','4000000000013')],
  ['mehrdeutiger GTIN',own.text+'\nGTIN: 4000000000013'],['zusätzliche fremde SKU',own.text+'\nArticle number: 357684'],
  ['widersprechendes Modell',own.text+'\nTyp: CP5/6-50-L'],['fremder genannter Hersteller',own.text+'\nManufacturer: Fremdhersteller']
 ])assert.equal(run([first,{...own,text}]).state,'unclear',name);
 assert.equal(run([{...first,text:first.text+'\nTyp: CP5/6-50-L'},own]).state,'unclear','Früherer Modellwiderspruch wird nicht durch spätere passende SKU übersprungen');
 assert.equal(run([first,own],{...target,sourceGtins:[]}).state,'unclear');
 for(const options of [{truncated:true},{sourceLinked:false},{manual:true}])assert.equal(run([first,own],target,options).state,'unclear',JSON.stringify(options));
 assert.equal(run([first,own],{...target,pageArticleConfirmed:false}).state,'unclear');
 assert.equal(run([first,own],{...target,variant:'weiß'}).state,'unclear','Ursprüngliche Variante bleibt erforderlich');
 assert.equal(run([{...first,text:first.text.replace('schwarz','weiß')},own],{...target,variant:'weiß'}).state,'unclear','Widersprechende Variante auf neuer eigener Seite bleibt gesperrt');
 assert.equal(run([first,{...own,text:own.text.replace('schwarz','weiß')}],{...target,variant:'weiß'}).state,'unclear','Spätere Variante überschreibt ursprünglichen Befund nicht');
 assert.equal(run([first,own],{...target,variant:'schwarz'}).state,'matched');
});

test('Quellenbindung verändert weder geschützte Geräteidentität noch vorhandene Dateizuordnung',()=>{
 const lists=[{id:'devices',aktiv:true,positionen:[{pos:1,hersteller:'Merten',typ:'SYN1000-9019',datenblattId:'retained-original'}]}];
 const ref={listId:'devices',position:1,manufacturer:'Merten',model:'SYN1000-9019'},before=structuredClone(lists);
 assert.equal(resolveDeviceReferences(lists,[ref],'Datenblätter','application/pdf').length,1);
 assert.throws(()=>resolveDeviceReferences(lists,[{...ref,model:'SYN1000-9025'}],'Datenblätter','application/pdf'),e=>e.apiCode==='DEVICE_REFERENCE_CHANGED');
 assert.throws(()=>linkDeviceDocuments(lists,[ref],'Datenblätter','application/pdf','new-proposal'),e=>e.apiCode==='DEVICE_DOCUMENT_CONFLICT');
 assert.throws(()=>referencesForDocument({category:'Datenblätter',deviceReferences:[ref],requirementIds:['r1']},[{id:'r1',devices:[{...ref,model:'SYN1000-9025'}]}]),e=>e.apiCode==='DEVICE_REFERENCE_CONFLICT');
 assert.deepEqual(lists,before);
});

async function remote(f,args){
 const payload={jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'edoku_propose_document',arguments:{projectId:'same',jobId:f.job.id,...args}}};
 const response=await new Promise((resolve,reject)=>{
  const req=http.request(f.base+'/mcp?access=write',{method:'POST',headers:{Host:'edoku.test','X-Forwarded-Proto':'https',Authorization:'Bearer '+f.token,Accept:'application/json, text/event-stream','Content-Type':'application/json','MCP-Protocol-Version':'2025-11-25'}},res=>{const parts=[];res.on('data',p=>parts.push(p));res.on('end',()=>resolve({status:res.statusCode,text:Buffer.concat(parts).toString()}));});req.on('error',reject);req.end(JSON.stringify(payload));
 });
 assert.equal(response.status,200,response.text);
 let rpc;try{rpc=JSON.parse(response.text);}catch{rpc=JSON.parse(response.text.split('\n').filter(l=>l.startsWith('data:')).at(-1).slice(5));}
 assert.ok(rpc.result,response.text);return rpc.result;
}
test('Reguläre API und Remote-MCP prüfen neue Seitenformen bis zum PDF und erzeugen nur manuelle Einzelvorschläge',async()=>{
 const original=selectedProduct(),c={...original,html:original.html.replace('</tr>','</tr><tr><td>EAN/GTIN</td><td>4000000000006</td></tr>')},m=hyphenProduct(),cases=[{...c,manufacturer:'Testhersteller',position:1},{...m,manufacturer:'Merten',position:2}],bytes=new Map();
 const f=await fixture({productChecks:true,env:{APP_ORIGIN:'https://edoku.test',TRUST_PROXY:'true'},setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Elektroinstallation / DIN VDE 0100';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[...cases.map(d=>({pos:d.position,hersteller:d.manufacturer,typ:d.model,custom:'erhalten'})),{pos:3,hersteller:c.manufacturer||'Testhersteller',typ:c.model,farbe:'weiß'}]}]);
  await writeJson(path.join(root,'config/manufacturerSources.json'),{testhersteller:['manufacturer.example']});
  const map={};
  for(const d of cases){
   const pdf=await PDFDocument.create();pdf.addPage().drawText((d.position===1?'Artikelnummer: 357683\nEAN: 4000000000006\n':d.manufacturer+'\n')+'Typ: '+d.model+'\nFarbe: schwarz\nTechnische Daten',{x:40,y:700});
   const b=Buffer.from(await pdf.save());bytes.set(d.model,b);await fs.writeFile(path.join(root,d.position+'.pdf'),b);map[d.sourceUrl]=d.position+'.pdf';
  }
  const wrong=await PDFDocument.create();wrong.addPage().drawText('Testhersteller\nTechnisches Datenblatt\nArtikelnummer: 357683\nTyp: CP5/6-50-L\nFarbe: schwarz',{x:40,y:700});const b=Buffer.from(await wrong.save());bytes.set('wrong',b);await fs.writeFile(path.join(root,'wrong.pdf'),b);map[c.sourceUrl.replace('_EN.','_wrong_EN.')]='wrong.pdf';
  await writeJson(path.join(root,'product-source-fixture.json'),map);
  // Only synthetic fixture DNS is replaced. Production URL/HTML/hash/time
  // validation, source binding and genuine PDF worker remain unchanged.
  await fs.appendFile(path.join(root,'services/browserSourceService.js'),`\nconst originalValidation=module.exports.validateBrowserSource;module.exports.validateBrowserSource=(c,d,b,t,e,n,o)=>originalValidation(c,d,b,t,e,n,{...o,publicUrl:url=>require('./mcpDocumentSourceService').assertPublicSource(url,{lookup:async()=>[{address:'93.184.216.34',family:4}]})});\n`);
 }});
 try{
  f.token=f.makeToken('alice',{scopes}).token;const request=(route,options={})=>f.request(route,{token:f.token,...options});
  await createIntegrationSettingsService(f.root).save({apiEnabled:true,allowWrites:true,remoteMcpEnabled:true});
  const assistant=createDocumentAssistantService(f.root,{db:f.db});f.job=assistant.create('alice','same',{instruction:'Synthetische neue Seitenformen prüfen, keine Datei freigeben.'});
  const baseline=await PDFDocument.create();baseline.addPage().drawText('Retained synthetic baseline');
  const kept=await assistant.propose('alice',f.job.id,{title:'Erhaltener synthetischer Nachweis',category:'Nachweise',sourceLabel:'Regressionstest',reason:'Bestehende Entscheidung erhalten.'},{buffer:Buffer.from(await baseline.save()),originalName:'baseline.pdf'});
  await assistant.content('alice',f.job.id,kept.id);assistant.viewed('alice',f.job.id,kept.id,kept.sha256);
  const revision=(await request('/projects/same')).etag.slice(1,-1);
  await assistant.approve('alice',f.job.id,kept.id,{reviewed:'on',sha256:kept.sha256,revision,metadata:{title:kept.title,category:kept.category}});
  const files=dataFilesForProject(f.root,'alice','same'),before={devices:await readJson(files.geraetelisten),attachments:await readJson(files.anhaenge),approved:assistant.get('alice',f.job.id).documents.filter(d=>d.state==='approved'),views:f.db.prepare('SELECT count(*) n FROM document_review_views').get().n};
  const metadata=d=>({title:'Synthetischer Quellenbindungsnachweis '+d.model,category:'Datenblätter',sourceLabel:'Synthetische Browserquelle',reason:'Volle Quellen-/PDF-Prüfung mit manueller Einzelprüfung.',manufacturerPageUrl:d.pageUrl,sourceUrl:d.sourceUrl,deviceReferences:[{listId:'devices',position:d.position,manufacturer:d.manufacturer,model:d.model}],browserSource:{kind:'browser_capture_v1',capturedAt:new Date().toISOString(),pageUrl:d.pageUrl,pdfUrl:d.sourceUrl,pdfSha256:sha(bytes.get(d.model)),pageHtml:d.html}});
  for(const d of cases){
   const data=metadata(d),api=await request('/projects/same/assistant/jobs/'+f.job.id+'/manufacturer-documents',{method:'POST',body:{mode:'check',metadata:data}});
   assert.equal(api.status,200,JSON.stringify(api.data));assert.equal(api.data.data.state,'matched',JSON.stringify(api.data));assert.equal(api.data.data.proposalCreated,false);
   const checked=await remote(f,{mode:'check',metadata:data});assert.ok(!checked.isError,JSON.stringify(checked));assert.equal(checked.structuredContent.data.state,'matched');
   const proposed=await remote(f,{metadata:data});assert.ok(!proposed.isError,JSON.stringify(proposed));assert.equal(proposed.structuredContent.data.state,'pending');
   assert.equal(proposed.structuredContent.data.productVerification.sourceAssurance,'client_browser_observation');assert.equal(proposed.structuredContent.data.productVerification.manualSourceReviewRequired,true);
   assert.equal(proposed.structuredContent.data.productVerification.targets[0].model,d.model);
   if(d.position===1)assert.equal(proposed.structuredContent.data.productVerification.targets[0].documentModel,'357683');
  }
  const base=metadata(cases[0]);
  const negative=[
   ['fehlender eigener GTIN',{browserSource:{...base.browserSource,pageHtml:base.browserSource.pageHtml.replace('<tr><td>EAN/GTIN</td><td>4000000000006</td></tr>','')}},'manufacturer_not_in_pdf'],
   ['falscher gültiger GTIN',{browserSource:{...base.browserSource,pageHtml:base.browserSource.pageHtml.replace('4000000000006','4000000000013')}},'manufacturer_not_in_pdf'],
   ['GTIN des Nebenprodukts',{browserSource:{...base.browserSource,pageHtml:base.browserSource.pageHtml.replace('</tr><tr>','</tr><h2>Nebenprodukt</h2><tr>')}},'manufacturer_not_in_pdf'],
   ['widersprüchliche eigene GTINs',{browserSource:{...base.browserSource,pageHtml:base.browserSource.pageHtml.replace('<tr><td>EAN/GTIN</td><td>4000000000006</td></tr>','<tr><td>EAN/GTIN</td><td>4000000000006</td></tr><tr><td>GTIN</td><td>4000000000013</td></tr>')}},'ambiguous_article_table'],
   ['falsche Auswahl',{browserSource:{...base.browserSource,pageHtml:base.browserSource.pageHtml.replace('>357683<','>357684<')}},'article_row_pdf_not_linked'],
   ['angehängte Typvariante',{browserSource:{...base.browserSource,pageHtml:base.browserSource.pageHtml.replace('<td>CP5/6-50</td>','<td>CP5/6-50-L</td>')}},'manufacturer_page_article_not_confirmed'],
   ['fremde Herkunft',{sourceUrl:base.sourceUrl.replace('manufacturer.example','foreign.example'),browserSource:{...base.browserSource,pdfUrl:base.sourceUrl.replace('manufacturer.example','foreign.example'),pageHtml:base.browserSource.pageHtml.replaceAll('manufacturer.example','foreign.example')}},'BROWSER_SOURCE_PUBLISHER_UNCONFIRMED'],
   ['nicht bestätigte Variante',{deviceReferences:[{...base.deviceReferences[0],position:3}]},'variant_not_confirmed'],
   ['widersprechendes Original trotz gleicher SKU',{sourceUrl:base.sourceUrl.replace('_EN.','_wrong_EN.'),browserSource:{...base.browserSource,pdfUrl:base.sourceUrl.replace('_EN.','_wrong_EN.'),pageHtml:base.browserSource.pageHtml.replaceAll('_EN.','_wrong_EN.'),pdfSha256:sha(bytes.get('wrong'))}},'document_article_conflict']
  ];
  for(const [name,patch,reason] of negative){const r=await remote(f,{metadata:{...base,...patch}});assert.equal(r.isError,true,name+JSON.stringify(r));const e=JSON.parse(r.content.find(x=>x.type==='text').text);assert.equal(e.verification.reason,reason,name+JSON.stringify(r));}
  assert.equal(assistant.get('alice',f.job.id).documents.filter(d=>d.state==='pending').length,2);
  assert.deepEqual(assistant.get('alice',f.job.id).documents.filter(d=>d.state==='approved'),before.approved);
  assert.deepEqual(await readJson(files.geraetelisten),before.devices);assert.deepEqual(await readJson(files.anhaenge),before.attachments);
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,before.views);
 }finally{await f.cleanup();}
});
