const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const fs=require('node:fs/promises'),path=require('node:path');
const {PDFDocument}=require('pdf-lib');
const {findArticleEvidence,variantProperties,htmlArticleEvidence}=require('../services/genericProductEvidenceService');
const {matchDocument}=require('../services/productDocumentMatchingService');
const {pageEvidence,pageContent,linkedPdf}=require('../services/manufacturerPageService');
const source=require('../services/manufacturerSourcePolicy');
const {tableLines}=require('../services/pdfTableLayoutService');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {readJson,writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {scopes}=require('../src/api/schemas');
const area='Elektroinstallation / DIN VDE 0100';
const seed=crypto.randomBytes(5).toString('hex'),brand='Unseen'+seed,legal='Factory'+seed+' GmbH',sku='SKU-'+seed,model='TYPE-'+seed;
const target={listId:'devices',position:1,manufacturer:brand,model:sku,variant:'24 V · rot',pageArticleConfirmed:true};
const rowText=()=>`${legal}\nSKU  Colour  Voltage\n${sku}  red  24 V\nOTHER-7  blue  12 V`;
const check=(text,t=target,extra={})=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,sourceLinked:true,manual:false,targets:[{...t,publisherNames:[brand,legal]}],...extra});

test('Unbekannte Hersteller: explizite Profile statt Codeeintrag; alte Listen bleiben gültig und fremde Hosts unzulässig',()=>{
 const registry={[brand]:{domains:['unknown.example'],names:[legal]}};
 assert.equal(source.trustedPage(brand,'https://unknown.example/product'),false);assert.equal(source.trustedPage(brand,'https://unknown.example/product',registry),true);
 assert.deepEqual(source.publisherNames(brand,registry),[brand,legal]);
 assert.ok(source.trustedPage(brand,'https://cdn.unknown.example/file',registry));
 for(const url of ['https://unknown.example.evil.test','http://unknown.example','https://user@unknown.example','https://unknown.example:123'])assert.equal(source.trustedPage(brand,url,registry),false);
 assert.deepEqual(source.domainsFor(brand,{[brand]:['unknown.example']}),['unknown.example']);
 for(const invalid of [{domains:['https://unknown.example']},{domains:['*.unknown.example']},{domains:['unknown.example'],allowAll:true},{domains:['unknown.example'],names:[42]}])assert.equal(source.trustedPage(brand,'https://unknown.example',{[brand]:invalid}),false);
});
test('Neue Artikeltabellen: eigenes Feld/Zeile, keinerlei Nachbarvarianten oder Kennungen als Produktwerte',()=>{
 const r=check(rowText());assert.equal(r.state,'matched');assert.equal(r.targets[0].evidenceStrategy,'labeled_row_table');
 for(const variant of ['12 V','blau','OTHER-7',sku])assert.equal(check(rowText(),{...target,variant}).state,'unclear',variant);
 for(const wrong of [sku+'0','0'+sku,sku.replace('SKU-','SKU')])assert.equal(check(rowText(),{...target,model:wrong}).state,'unclear');
 assert.equal(check(rowText()+`\n${sku}  blue  12 V`).targets[0].reason,'ambiguous_article_table');
 const columns=`${brand}\nSKU  Manufacturer  Colour  Voltage\n${sku}  SomebodyElse  red  24 V`;
 assert.equal(check(columns).targets[0].reason,'manufacturer_conflict');
 const misleading=`${legal}\nSKU  Description  Voltage\n${sku}  suitable for 24 V systems  12 V`;
 assert.equal(check(misleading,{...target,variant:'24 V'}).state,'unclear');
});
test('Spalten, Schlüssel/Wert und Einheiten funktionieren unabhängig von Hersteller oder Artikelnummer',()=>{
 const vertical=`${legal}\nOrder no.\nColour\nVoltage\n${sku}\nred\n24 V\n\nTechnical data`;
 assert.equal(check(vertical).state,'matched');assert.equal(check(vertical).targets[0].evidenceStrategy,'labeled_product_column');
 const props=`${legal}\nSKU: ${sku}\nColour: red\nVoltage: 24 V\n\nAccessories\nSKU: OTHER-7\nColour: blue\nVoltage: 12 V`;
 assert.equal(check(props).state,'matched');assert.equal(check(props,{...target,variant:'blau'}).state,'unclear');
 assert.equal(check(`${legal}\nSKU: ${sku}\nColour: red\nVoltage: 24 V\nColour: blue`).targets[0].reason,'ambiguous_article_table');
 assert.equal(variantProperties('Breite 10 mm; Höhe 2 cm',{width:'1 cm',height:'20 mm'}),true);
 assert.equal(variantProperties('Width 1 m',{width:'1000 mm'}),true);
 assert.equal(variantProperties('Width 80 mm',{width:'76.5 mm'}),false);
 assert.equal(variantProperties('24 V',{voltage:'24 W'}),false);
 assert.equal(variantProperties('24 V',{voltage:'12 V',description:'24 V'}),false);
 assert.equal(variantProperties('24 V; IP67; 3000 K',{voltage:'24 V',ip:'IP67',temperature:'3000 K'}),true);
 assert.equal(variantProperties('Spezialausführung',{description:'Spezialausführung'}),null);
});
test('Unbekannte HTML-Produktfamilie: eigene beschriftete Zeile mit veröffentlichtem PDF und stabilen Modell-/SKU-Zielen',()=>{
 const page='https://unknown.example/family',pdf='https://unknown.example/original.pdf';
 const html=`<h1>Family</h1><table><tr><th>SKU</th><th>Model</th><th>Download</th></tr><tr><td>${sku}</td><td>${model}</td><td><a href="${pdf}">Datasheet</a></td></tr></table>`;
 const r=pageEvidence({html,pageUrl:page,sourceUrl:pdf,model});assert.equal(r.matched,true);assert.equal(r.documentModel,sku);assert.equal(r.pageModel,model);
 assert.equal(pageEvidence({html:html.replace(pdf,'https://unknown.example/other.pdf'),pageUrl:page,sourceUrl:pdf,model}).matched,false);
 const duplicate=html.replace('</table>',`<tr><td>OTHER-7</td><td>${model}</td><td><a href="${pdf}">Datasheet</a></td></tr></table>`);
 assert.equal(pageEvidence({html:duplicate,pageUrl:page,sourceUrl:pdf,model}).matched,false);
 const matching=`${legal}\nSKU  Model  Colour  Voltage\n${sku}  ${model}  red  24 V`;
 assert.equal(check(matching,{...target,model,documentModel:sku,pageModel:model}).state,'matched');
 assert.equal(check(matching.replace(model,'WRONG-TYPE'),{...target,model,documentModel:sku,pageModel:model}).targets[0].reason,'document_article_conflict');
});
test('Geometrie bleibt begrenzt; ausgelassene Tabellen werden nicht als eindeutig bestätigt',()=>{
 const items=[];for(let i=0;i<2000;i++)items.push({str:'Value-'+i,transform:[1,0,0,1,30+(i%3)*150,700-Math.floor(i/3)*12],width:40});
 const b={cells:100,chars:2000},result=tableLines(items,b);assert.equal(result.truncated,true);assert.ok(result.lines.length<=100);assert.ok(result.lines.reduce((n,r)=>n+r.cells.length,0)<=100);
 const sample=[{str:'Article',transform:[1,0,0,1,30,700],width:30},{str:'No.',transform:[1,0,0,1,64,700],width:15},{str:'Colour',transform:[1,0,0,1,200,700],width:40}];
 assert.deepEqual(tableLines(sample).lines[0].cells.map(c=>c.text),['Article No.','Colour']);
 assert.equal(findArticleEvidence([{page:1,text:'',tableLines:[{cells:[{text:'SKU',x:0},{text:'Colour',x:100}]},{cells:[{text:sku,x:0},{text:'red',x:100}]}],tableLayoutTruncated:true}],sku).state,'not_found');
});
test('Neue Quellenregistrierung öffnet nur belegte alte Quellensperre einmal; HTTP-/Variantenfehler bleiben erhalten',()=>{
 const url='https://unknown.example/product',registry={[brand]:{domains:['unknown.example'],names:[legal]}};
 const record={outcome:'blocked',blockerCode:'MANUFACTURER_SOURCE_UNCONFIRMED',reason:'Herstellerquelle nicht registriert',sources:[url],publisherTrust:[{url,trusted:false}]};
 assert.equal(source.registryRetry(record,target,registry),true);
 assert.equal(source.registryRetry({...record,publisherTrust:[{url,trusted:true}]},target,registry),false);
 assert.equal(source.registryRetry({...record,blockerCode:'SOURCE_HTTP_ERROR',reason:'HTTP 403'},target,registry),false);
 assert.equal(source.registryRetry({...record,reason:'variant_not_confirmed'},target,registry),false);
 assert.equal(source.registryRetry({...record,publisherTrust:undefined},target,registry),false);
});
async function pdfFile(root,name,layout='rows',wrong=false){const doc=await PDFDocument.create(),p=doc.addPage([612,792]);p.drawText(legal,{x:30,y:750,size:10});
 if(layout==='rows'){
  const rows=[['SKU','Model','Colour','Voltage'],[sku,wrong?'WRONG-TYPE':model,'red','24 V'],['OTHER-7','TYPE-OTHER','blue','12 V']];
  rows.forEach((row,i)=>row.forEach((text,j)=>p.drawText(text,{x:30+j*140,y:710-i*20,size:9})));
 }else{const lines=['SKU','Model','Colour','Voltage',sku,model,'red','24 V','','Technical data'];lines.forEach((text,i)=>p.drawText(text,{x:30,y:710-i*16,size:9}));}
 await fs.writeFile(path.join(root,name),await doc.save());}
test('HTTP/MCP: zur Laufzeit unbekannter Hersteller und HTML-/PDF-Tabellen ohne Sondercode, nur pending und bestehende manuelle Sichtung',async()=>{
 const page='https://unknown.example/family',pdf='https://unknown.example/original.pdf';let client;
 const f=await fixture({productChecks:true,setup:async({root})=>{const files=dataFilesForProject(root,'alice','same');await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:brand,typ:model,abmessung:'24 V',farbe:'rot',custom:'erhalten'}]}]);await writeJson(path.join(root,'config/manufacturerSources.json'),{[brand]:{domains:['unknown.example'],names:[legal]}});}});
 try{
  await pdfFile(f.root,'original.pdf');
  await fs.writeFile(path.join(f.root,'page.html'),`<h1>Family</h1><table><tr><th>SKU</th><th>Model</th><th>Download</th></tr><tr><td>${sku}</td><td>${model}</td><td><a href="${pdf}">Datasheet</a></td></tr></table>`);
  await writeJson(path.join(f.root,'product-source-fixture.json'),{[page]:'page.html',[pdf]:'original.pdf'});
  const token=f.makeToken('alice',{scopes}).token;client=mcpClient(f.base,token,true);await client.initialize();
  const before=f.db.prepare('select * from project_device_positions').all();
  const call={name:'edoku_propose_document',arguments:{projectId:'same',jobId:(()=>{const j=require('../services/documentAssistantService').createDocumentAssistantService(f.root,{db:f.db});return j.create('alice','same',{instruction:'Künstlichen unbekannten Hersteller prüfen',requirements:[]}).id;})(),metadata:{title:'Synthetisches Herstelleroriginal',category:'Datenblätter',sourceLabel:'Künstliche Quelle',reason:'Generische Tabellen prüfen',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[{listId:'devices',position:1,manufacturer:brand,model}]}}};const r=await client.rpc('tools/call',call);
  assert.ok(!r.error&&!r.result.isError,JSON.stringify(r));const doc=r.result.structuredContent.data;
  assert.equal(doc.state,'pending');assert.equal(doc.attachmentId,null);assert.equal(doc.productVerification.state,'matched');assert.equal(doc.productVerification.targets[0].evidenceStrategy,'labeled_row_table');assert.equal(doc.productVerification.fullTextReturned,false);
  await writeJson(path.join(f.root,'config/manufacturerSources.json'),{[brand]:{domains:['unknown.example'],names:[]}});
  const revoked=await client.rpc('tools/call',{...call,arguments:{...call.arguments,mode:'check'}});
  assert.equal(revoked.result.structuredContent.data.state,'unclear');assert.equal(revoked.result.structuredContent.data.verification.cacheHit,false);assert.equal(revoked.result.structuredContent.data.verification.reason,'manufacturer_not_in_pdf');
  assert.deepEqual(f.db.prepare('select * from project_device_positions').all(),before);
  assert.equal(f.db.prepare("select count(*) n from document_proposals where state='approved'").get().n,0);
 }finally{if(client)await client.close();await f.cleanup();}
});
test('Kompatibilität: explizite Beziehung gilt auch für neue Hersteller; gleiche Maße oder bloße Erwähnung reichen nicht',()=>{
 const t={...target,variant:'passend für PARENT-73'};
 const own=`${legal}\nSKU: ${sku}\nColour: red\nCompatible with: PARENT-73`;
 assert.equal(check(own,t).state,'matched');assert.equal(check(own,t).targets[0].variantEvidence,'explicit_manufacturer_compatibility');
 assert.equal(check(own+'\nNot compatible with: PARENT-73',t).state,'unclear');
 const ordinary=`${legal}\nSKU: ${sku}\nColour: red\nDescription: PARENT-73 has the same width`;
 assert.equal(check(ordinary,t).state,'unclear');
 const proof={state:'matched',sourceLinked:true,model:'PARENT-73',truncated:false,text:`sku: PARENT-73\naccessory: ${sku}`};
 assert.equal(check(ordinary,t,{compatibility:proof}).state,'matched');
 assert.equal(check(ordinary,t,{compatibility:{...proof,text:`sku: PARENT-73\ndescription: ${sku}`}}).state,'unclear');
});
test('Begrenzte Tabellen dürfen weiter hinten stehende Varianten nicht verdecken',()=>{
 const body=`${legal}\nSKU  Colour  Voltage\n${sku}  red  24 V\n`+Array.from({length:65},(_,i)=>`OTHER-${i}  blue  12 V`).join('\n')+`\n${sku}  blue  12 V`;
 assert.equal(check(body).state,'unclear');assert.equal(check(body).targets[0].reason,'product_table_layout_limit');
});
test('API: Quellenvertrauen dauerhaft protokollieren und nach neuer Registrierung identischen Fehler einmal sauber abschließen',async()=>{
 const url='https://unknown.example/product';
 const f=await fixture({setup:async({root})=>{const files=dataFilesForProject(root,'alice','same');await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:brand,typ:sku}]}]);}});
 try{
  const token=f.makeToken('alice',{scopes}).token,request=(url,options={})=>f.request(url,{token,...options});
  const a=(await request('/projects/same/datasheet-coverage?limit=1')).data.data.items[0];
  const input={articleId:a.id,outcome:'blocked',blockerCode:'MANUFACTURER_SOURCE_UNCONFIRMED',reason:'Herstellerquelle noch nicht registriert',sources:[url],evidence:{sourceLabel:'Künstliche Prüfung',sourceQuote:'source unconfirmed'}};
  const save=async()=>request('/projects/same/datasheet-searches',{method:'POST',headers:{'If-Match':(await request('/projects/same')).etag},body:input});
  assert.equal((await save()).status,200);
  assert.equal((await request('/projects/same/datasheet-coverage?limit=1')).data.data.items[0].status,'blocked');
  await writeJson(path.join(f.root,'config/manufacturerSources.json'),{[brand]:{domains:['unknown.example'],names:[legal]}});
  const reopened=(await request('/projects/same/datasheet-coverage?limit=1')).data.data.items[0];assert.equal(reopened.status,'research');assert.equal(reopened.search.retryKind,'manufacturer_links');
  assert.equal((await save()).data.data.changed,true);
  assert.equal((await request('/projects/same/datasheet-coverage?limit=1')).data.data.items[0].status,'blocked');
  assert.equal((await save()).data.data.changed,false);
 }finally{await f.cleanup();}
});

test('HTTP/MCP: neues Fabrikat mit explizitem Zubehör im separat geprüften Original, keine automatische Übernahme',async()=>{
 const parent='PARENT-'+seed,page='https://unknown.example/own',pdf='https://unknown.example/own.pdf',parentPage='https://unknown.example/parent',parentPdf='https://unknown.example/parent.pdf';let client;
 const f=await fixture({productChecks:true,setup:async({root})=>{const files=dataFilesForProject(root,'alice','same');await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:brand,typ:sku,abmessung:'passend für '+parent}]}]);await writeJson(path.join(root,'config/manufacturerSources.json'),{[brand]:{domains:['unknown.example'],names:[legal]}});}});
 try{
  const pdfLines=async(name,lines)=>{const d=await PDFDocument.create(),p=d.addPage([612,792]);[legal,...lines].forEach((text,i)=>p.drawText(text,{x:30,y:750-i*20,size:10}));await fs.writeFile(path.join(f.root,name),await d.save());};
  await pdfLines('own.pdf',['SKU: '+sku,'Colour: red','Description: Cover']);
  await pdfLines('parent.pdf',['SKU: '+parent,'Colour: red','Compatible accessory: '+sku]);
  await fs.writeFile(path.join(f.root,'own.html'),`<h1>${brand}</h1><p>SKU: ${sku}</p><a href="${pdf}">Datasheet</a>`);
  await fs.writeFile(path.join(f.root,'parent.html'),`<h1>${brand}</h1><p>SKU: ${parent}</p><a href="${parentPdf}">Datasheet</a>`);
  await writeJson(path.join(f.root,'product-source-fixture.json'),{[page]:'own.html',[pdf]:'own.pdf',[parentPage]:'parent.html',[parentPdf]:'parent.pdf'});
  const job=require('../services/documentAssistantService').createDocumentAssistantService(f.root,{db:f.db}).create('alice','same',{instruction:'Künstliche Kompatibilitätsprüfung',requirements:[]});
  client=mcpClient(f.base,f.makeToken('alice',{scopes}).token,true);await client.initialize();
  const metadata={title:'Künstliches Zubehördatenblatt',category:'Datenblätter',sourceLabel:'Künstliche Herstellerquelle',reason:'Expliziten Zusatzbeleg prüfen',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[{listId:'devices',position:1,manufacturer:brand,model:sku}]};
  const without=await client.rpc('tools/call',{name:'edoku_propose_document',arguments:{projectId:'same',jobId:job.id,mode:'check',metadata}});assert.equal(without.result.structuredContent.data.state,'unclear');
  const withProof=await client.rpc('tools/call',{name:'edoku_propose_document',arguments:{projectId:'same',jobId:job.id,metadata:{...metadata,compatibilitySource:{model:parent,manufacturerPageUrl:parentPage,sourceUrl:parentPdf}}}});
  assert.ok(!withProof.result.isError,JSON.stringify(withProof));const doc=withProof.result.structuredContent.data;
  assert.equal(doc.state,'pending');assert.equal(doc.attachmentId,null);assert.equal(doc.productVerification.targets[0].variantEvidence,'explicit_manufacturer_compatibility');
  assert.match(doc.productVerification.compatibilitySource.sha256,/^[a-f0-9]{64}$/);assert.equal(f.db.prepare('select count(*) n from document_review_views').get().n,0);
 }finally{if(client)await client.close();await f.cleanup();}
});
