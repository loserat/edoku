const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {pageEvidence,manualLabel}=require('../services/manufacturerPageService');
const {matchDocument}=require('../services/productDocumentMatchingService');
const {createProductDocumentVerificationService,compactVerification,retryAfterPolicyChange,POLICY}=require('../services/productDocumentVerificationService');
const {classify}=require('../services/workflowBlockerService');
const {fixture}=require('./helpers/integrationFixture');
const {writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const store=require('../services/projectDataStoreService');
const {PDFDocument}=require('pdf-lib');
const page='https://products.niedax.de/niedax_de/rlvc-60-200.html',pdf='https://products.niedax.de/media/leaflet/de/de/pdf_datasheets/NIEDAX-RLVC-60-200-de.pdf';
const longTable=body=>'<table>'+body+'</table>';
const rows=Array.from({length:65},(_,i)=>'<tr><td>EF'+i+'</td><td>Information</td></tr>').join('');
const product='<div id="leafletProductContainer" data-mage-init=\'{"leafletProduct":{"ajaxUrl":"/niedax_de/leafletproduct/catalog/leafletproduct/product_id/87231/"}}\'></div><p>'+('Technische Informationen '.repeat(160))+'</p><p>NIEDAX Modell-Nr.: RLVC 60.200</p><a href="'+pdf+'">Datenblatt</a>';
test('Große fremde ETIM-Tabelle sperrt keinen eindeutig gebundenen Produktbeleg; relevante Überlänge bleibt gesperrt',()=>{
 assert.equal(pageEvidence({html:product+longTable(rows),pageUrl:page,sourceUrl:pdf,model:'RLVC 60.200'}).matched,true);
 const relevant=product+longTable(rows+'<tr><td>RLVC 60.200</td><td>Andere Variante</td></tr>');
 assert.equal(pageEvidence({html:relevant,pageUrl:page,sourceUrl:pdf,model:'RLVC 60.200'}).reason,'product_table_layout_limit');
 assert.equal(pageEvidence({html:product+longTable(rows),pageUrl:page.replace('60-200','60-300'),sourceUrl:pdf,model:'RLVC 60.200'}).matched,false);
 assert.equal(pageEvidence({html:product+longTable(rows),pageUrl:page,sourceUrl:pdf,model:'RLVC 60.300'}).matched,false);
});
test('Getrennte Artikelnummern in Befestigungstabellen binden genau die eigene Zeile; Gewicht ist kein Maß',()=>{
 const text='FRÄNKISCHE\nAKS-E\nArt-Nr.: Type Inhalt VPE Gewicht Gesamt- Gesamt- Gesamt-\nVPE/kg breite mm höhe mm länge mm\n209 70 020   20   50   STK   0,400   18,0   27,0   25,0\n209 70 025   25   50   STK   0,500   18,0   30,0   30,0';
 const check=(body,model='20970025',variant='')=>matchDocument({pages:[{page:1,text:body}],totalPages:1,truncated:false,sourceLinked:true,targets:[{manufacturer:'Fränkische',model:'AKS-E 25',documentModel:model,pageArticleConfirmed:true,variant}]});
 assert.equal(check(text).state,'matched');
 assert.equal(check(text,'20970032').state,'unclear');
 assert.equal(check(text+'\n209 70 025   25   50   STK   0,500   99,0   30,0   30,0').state,'unclear');
 assert.equal(check(text,undefined,'50 mm').state,'unclear');
});
test('Katalogmodell, Bestellnummer und Original bleiben in derselben beschrifteten Zeile; kein Nachbar-PDF',()=>{
 const original='https://www.indexa.de/w2/datenblatt/33098_datenblatt.pdf',pageUrl='https://www.indexa.de/w2/products.htm';
 const row=(model,id)=>`<tr><td><b>${model}</b></td><td>Kontakt <a href="datenblatt/${id}_datenblatt.pdf">Datenblatt</a></td><td>Bild</td><td>${id}</td></tr>`;
 const table='<table><tr><th>Bezeichnung</th><th>Beschreibung</th><th>Abbildung</th><th>Art.-Nr.</th></tr>'+row('MK07-<br>\nBRAUN','33098')+row('MK07-WEISS','33097')+'</table>';
 const check=html=>pageEvidence({html,pageUrl,sourceUrl:original,model:'MK07-BRAUN'});
 const r=check(table);assert.equal(r.matched,true);assert.equal(r.documentModel,'33098');assert.equal(r.pageModel.replace(/\s/g,''),'MK07-BRAUN');
 assert.equal(check(table.replace('33098_datenblatt','33097_datenblatt')).matched,false);
 assert.equal(check(table.replace('</table>',row('MK07-BRAUN','33099')+'</table>')).matched,false);
 assert.equal(check(table.replace('BRAUN','BRAUN1')).matched,false);
});
test('Veröffentlichte fremdsprachige Montagebezeichnung ist eine Anleitung, Datenblattbeschriftung bleibt getrennt',()=>{
 for(const name of ['Montageanleitung','Installation instructions','Instrucțiuni de instalare'])assert.equal(manualLabel(name),true);
 for(const name of ['Produktdatenblatt','Datenblatt herunterladen','Zertifikat'])assert.equal(manualLabel(name),false);
});
test('Englische Gira-Tabelle bindet Bestellnummer und Farbe derselben Zeile einschließlich zweistelliger Variante',()=>{
 const text='Gira\nSpecification   Order No.   Packing unit   GBP/piece\nwithout VAT\nPS   EAN\npure white glossy   0268 03   1/10/100   11.05   01   4010337268031\nblack matt   0268 005   1/10   17.48   11   4010337037040';
 const check=(body,model='026803',variant='')=>matchDocument({pages:[{page:1,text:body}],totalPages:1,truncated:false,sourceLinked:true,targets:[{manufacturer:'Gira',model,variant,pageArticleConfirmed:true}]});
 assert.equal(check(text).state,'matched');assert.equal(check(text,undefined,'schwarz').state,'unclear');
 assert.equal(check(text,'026800').state,'unclear');assert.equal(check(text.replace('Specification   Order No.','Notes')).state,'unclear');
 assert.equal(check(text+'\npure white glossy   0268 03   1/10/100   11.05   01   4010337268031').state,'unclear');
});
test('Gira: siebenstellige PDF-Originalzeile bindet nur den eigenen Artikel und dessen Farbe',()=>{
 const header='Gira\nSpecification   Order No.   Packing unit   GBP/piece\nwithout VAT\nPS   EAN\n';
 const white='pure white glossy   0268 03   1/10/100   11.05   01   4010337268031';
 const black='black matt   0268 005   1/10   17.48   11   4010337037040';
 const target={manufacturer:'Gira',model:'268005',documentModel:'0268005',variant:'schwarz',pageArticleConfirmed:true,sourceGtins:['4010337037040']};
 const check=(text,changes={},sourceLinked=true)=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,sourceLinked,targets:[{...target,...changes}]});
 const text=header+white+'\n'+black,before=JSON.stringify(target),found=check(text);
 assert.equal(found.state,'matched');assert.equal(found.targets[0].model,'268005');assert.equal(found.targets[0].documentModel,'0268005');assert.equal(found.targets[0].gtin,'4010337037040');assert.equal(JSON.stringify(target),before);
 assert.equal(check(text,{model:'0268005',documentModel:undefined}).state,'matched');
 for(const [name,body,changes,linked]of [
  ['fremde Farbe',text,{variant:'weiß'}],['Nachbarartikel',text,{documentModel:'0268006'}],
  ['sechsstelliger Präfix',text,{documentModel:'026800'}],['achtstellige Kennung',text,{documentModel:'00268005'}],
  ['doppelte eigene Zeile',text+'\n'+black,{}],['zweite widersprüchliche eigene Zeile',text+'\n'+black.replace('black matt','pure white glossy').replace('4010337037040','4010337268031'),{}],
  ['fremder Hersteller',text,{manufacturer:'Andere Marke'}],['fehlender Seitenbeleg',text,{pageArticleConfirmed:false}],
  ['fehlender Original-Link',text,{},false],['fehlender Tabellenkopf',text.replace('Specification   Order No.','Notes'),{}],
  ['nur freie Erwähnung','Gira\n0268 005 black matt 4010337037040',{}]
 ])assert.equal(check(body,changes,linked).state,'unclear',name);
 const german='Gira\nSpezifikation  Bestell-Nr.  VE  EUR/Stück  EAN\n0268 005  schwarz matt  1/10  17,48  11  4010337037040\n0268 03  reinweiß glänzend  1/10  11,05  01  4010337268031';
 assert.equal(check(german).state,'matched');assert.equal(check(german,{variant:'weiß'}).state,'unclear');
 assert.equal(check(german+'\n0268 005  schwarz matt  1/10  17,48  11  4010337037040').state,'unclear');
});
test('Unspezifischer Altfehler bleibt unbekannter Technikfehler; HTTP, PDF und Prozessgrenzen werden getrennt',()=>{
 assert.equal(classify({outcome:'blocked',reason:'source_or_text_check_failed'}).code,'VERIFICATION_BLOCKED');
 assert.equal(classify({outcome:'blocked',blockerCode:'PDF_TEXT_UNAVAILABLE',reason:'Herstellerprüfung: source_or_text_check_failed'}).code,'VERIFICATION_BLOCKED');
 assert.equal(classify({outcome:'blocked',reason:'product_verification_failed'}).owner,'maintainer');
 assert.equal(classify({outcome:'blocked',reason:'PDF_TEXT_UNAVAILABLE'}).code,'PDF_TEXT_UNAVAILABLE');
 assert.equal(classify({outcome:'blocked',reason:'PDF_TEXT_TIMEOUT'}).code,'PDF_EXTRACTION_FAILED');
 assert.equal(classify({outcome:'blocked',reason:'SOURCE_HTTP_ERROR'}).code,'SOURCE_HTTP_ERROR');
});
test('Nur durch V19 betroffene Altfehler werden einmal wiederaufgenommen; Konflikte und HTTP-Sperren bleiben erhalten',()=>{
 const target={manufacturer:'NIEDAX',model:'RLVC 60.200'},record={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v18',reason:'manufacturer_page_article_not_confirmed',sources:[page,pdf]};
 assert.equal(retryAfterPolicyChange(record,target),true);
 for(const patch of [{verificationPolicy:POLICY},{verificationPolicy:undefined},{reason:'SOURCE_HTTP_ERROR'},{reason:'variant_not_confirmed'},{reason:'dimension_mismatch'},{reason:'PROPOSAL_CONFLICT'},{sources:['https://untrusted.invalid/product']}])assert.equal(retryAfterPolicyChange({...record,...patch},target),false);
 assert.equal(retryAfterPolicyChange({...record,reason:'source_or_text_check_failed',blockerCode:'PDF_TEXT_UNAVAILABLE'},target),true);
});
test('Verifikation erhält 409-Konflikte und Mehrdeutigkeit statt sie als PDF-Fehler zu tarnen',async()=>{
 const target={listId:'devices',position:1,manufacturer:'NIEDAX',model:'B 14'};
 const f=await fixture({setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,positionen:[{pos:1,hersteller:'NIEDAX',typ:'B 14'}]}]);
 }});
 try{
  store.configureProjectDataStore(f.root,f.db);
  require('../services/documentAssistantService').createDocumentAssistantService(f.root,{db:f.db}).create('alice','same',{instruction:'Künstliche isolierte Quellenprüfung'});
  const metadata={category:'Datenblätter',manufacturerPageUrl:'https://products.niedax.de/niedax_de/b-14.html',sourceUrl:'https://products.niedax.de/b-14.pdf',deviceReferences:[target]};
  const loader=async url=>({finalUrl:url,bytes:Buffer.from(url.endsWith('.pdf')?'%PDF-synthetic':'<h1>B 14</h1><a href="https://products.niedax.de/b-14.pdf">Datenblatt</a>')});
  const extracted={pages:[{page:1,text:'NIEDAX\nTyp: B 14'}],totalPages:1,truncated:false};
  const limited=createProductDocumentVerificationService(f.root,{sourceLoader:async url=>({finalUrl:url,bytes:Buffer.from('<h1>B 14</h1><a href="'+metadata.sourceUrl+'">Datenblatt</a><table>'+rows+'<tr><td>B 14</td><td>red</td></tr></table>')}),extract:async()=>{throw Error('PDF extraction must not be needed');}});
  const layout=await limited.check('alice','same','layout-limit',metadata);
  assert.equal(layout.report.reason,'product_table_layout_limit');assert.equal(compactVerification(layout.report).resolution.code,'PDF_TABLE_LAYOUT_LIMIT');
  const verifier=createProductDocumentVerificationService(f.root,{sourceLoader:loader,extract:async()=>{
   f.db.prepare('UPDATE project_data_revisions SET version=version+1 WHERE project_id=? AND user_id=?').run('same','alice');
   return extracted;
  }});
  await assert.rejects(verifier.check('alice','same','conflict-case',metadata),error=>error.status===409);
  const ambiguous=createProductDocumentVerificationService(f.root,{sourceLoader:loader,extract:async()=>({pages:[{page:1,text:'NIEDAX\nSKU  Colour\nB 14  red\nB 14  blue'}],totalPages:1,truncated:false})});
  const result=await ambiguous.check('alice','same','ambiguous-case',metadata);
  assert.equal(result.report.state,'unclear');assert.equal(result.report.reason,'ambiguous_article_table');
  assert.equal(compactVerification(result.report).resolution.code,'ARTICLE_TABLE_AMBIGUOUS');
  const crash=createProductDocumentVerificationService(f.root,{sourceLoader:loader,extract:async()=>{throw Error('internal private details');}});
  const failed=await crash.check('alice','same','crash-case',metadata);
  assert.equal(failed.report.reason,'product_verification_failed');assert.ok(!JSON.stringify(failed.report).includes('private details'));
  assert.equal(f.db.prepare("select count(*) n from document_proposals where state='approved'").get().n,0);
 }finally{await f.cleanup();}
});
test('GUI bündelt Folgeaufträge zu einer Dateiliste, zeigt den Leerzustand einmal und behält richtige Prüflinks',async()=>{
 const f=await fixture();
 try{
  const assistant=require('../services/documentAssistantService').createDocumentAssistantService(f.root,{db:f.db});
  const first=assistant.create('alice','same',{instruction:'Künstlicher erster Auftrag'}),second=assistant.create('alice','same',{instruction:'Künstlicher Folgeauftrag'});
  const cookies=new Map(),browser=async(url,options={})=>{
   const response=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});
   for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],at=pair.indexOf('=');cookies.set(pair.slice(0,at),pair.slice(at+1));}return response;
  };
  let html=await(await browser('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
  await browser('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:f.password,_csrf:csrf})});
  const url='/assistent?ansicht=dateien';html=await(await browser(url)).text();
  assert.equal((html.match(/Keine Prüfung offen/g)||[]).length,1);
  assert.equal((html.match(/class="assistant-dashboard-job"/g)||[]).length,0);
  const d=await PDFDocument.create();d.addPage().drawText('Synthetic evidence');const bytes=Buffer.from(await d.save());
  const docs=[];for(const job of [first,second])docs.push(await assistant.propose('alice',job.id,{title:'Prüfdatei '+job.id,category:'Nachweise',sourceLabel:'Künstliche Quelle',reason:'Gemeinsame GUI-Dateiliste prüfen'},{buffer:bytes,originalName:'synthetic.pdf'}));
  html=await(await browser(url)).text();assert.equal((html.match(/data-file-list/g)||[]).length,1);assert.equal((html.match(/data-file-row/g)||[]).length,2);
  for(let i=0;i<docs.length;i++)assert.ok(html.includes('/assistent/auftraege/'+[first,second][i].id+'/dateien/'+docs[i].id));
  const fragment=await(await browser(url+'&fragment=workspace')).json();assert.equal(fragment.ok,true);assert.equal((fragment.html.match(/data-file-list/g)||[]).length,1);
  assert.equal(f.db.prepare("select count(*) n from document_proposals where state='approved'").get().n,0);
 }finally{await f.cleanup();}
});
test('Grafisches Logo: Bindestrich im vollständigen Herstellernamen benötigt weiterhin exakt gebundenes Zubehöroriginal',async()=>{
 const maker='Sikora Notlicht',model='BNW-S',pageUrl='https://www.sikora-notlicht.de/system',pdfUrl='https://www.sikora-notlicht.de/BNW-S.pdf';
 const f=await fixture({setup:async({root})=>{
  await writeJson(dataFilesForProject(root,'alice','same').geraetelisten,[{id:'devices',aktiv:true,positionen:[{pos:1,hersteller:maker,typ:model}]}]);
 }});
 try{
  const data={category:'Datenblätter',manufacturerPageUrl:pageUrl,sourceUrl:pdfUrl,deviceReferences:[{listId:'devices',position:1,manufacturer:maker,model}]};
  const original=await PDFDocument.create();original.addPage();const bytes=Buffer.from(await original.save());
  const check=async(text,html='<h1>System</h1><h2>BNW-S</h2><a href="'+pdfUrl+'">BNW-S Datenblatt</a>')=>createProductDocumentVerificationService(f.root,{sourceLoader:async url=>({finalUrl:url,bytes:url===pdfUrl?bytes:Buffer.from(html)}),extract:async()=>({pages:[{page:1,text}],totalPages:1,truncated:false})}).check('alice','same','origin-'+Math.random().toString(16).slice(2),data);
  const valid=await check('BNW-S\nTechnische Daten');assert.equal(valid.report.state,'matched');assert.equal(valid.report.targets[0].manufacturerEvidence,'manufacturer_accessory_origin');
  assert.equal((await check('BNW-S\nManufacturer: Other factory')).report.state,'unclear');
  assert.equal((await check('BNW-S2\nTechnische Daten')).report.state,'unclear');
  assert.equal((await check('BNW-S\nTechnische Daten','<h1>System</h1><a href="'+pdfUrl+'">BNW-S Datenblatt</a>')).report.state,'unclear');
 }finally{await f.cleanup();}
});
