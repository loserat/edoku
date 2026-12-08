const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {PDFDocument}=require('pdf-lib');
const {matchDocument,hasIdentifier,hasProductIdentifier}=require('../services/productDocumentMatchingService');
const {pageEvidence}=require('../services/manufacturerPageService');
const {fixture}=require('./helpers/integrationFixture');
const {readJson,writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {scopes}=require('../src/api/schemas');

const target={listId:'devices',position:1,manufacturer:'ABB',model:'F204 A-40/0,03',variant:'',pageArticleConfirmed:true};
const check=(model,t=target)=>matchDocument({pages:[{page:1,text:`${t.manufacturer}\nTechnisches Datenblatt\nTyp: ${model}\nBemessungsstrom: 40 A`}],totalPages:1,truncated:false,sourceLinked:true,manual:false,targets:[t]});

test('Eigene Typkennung bestätigt keine nur als Präfix enthaltene Suffixvariante',()=>{
 for(const model of ['F204 A-40/0,03-L','F204 A-40/0,03-X','F204 A-40/0,03/S','F204 A-40/0,03_L','F204 A-40/0,03.1']){
  const result=check(model);assert.equal(result.state,'unclear',model);assert.equal(result.targets[0].articleMatched,false,model);
 }
 assert.equal(check('F204 A-40/0,03').state,'matched');
 assert.equal(check('F204 A-40/0,03-L',{...target,model:'F204 A-40/0,03-L'}).state,'matched');
 assert.equal(check('F204A40/0,03L',{...target,model:'F204 A-40/0,03-L'}).state,'matched','Erlaubte Zwischenräume und Typstriche bleiben äquivalent');
 assert.equal(check('F204 A-40/0,03 – Technisches Datenblatt').state,'matched','Abgesetzter Beschreibungstext ist kein Typensuffix');
 assert.ok(hasIdentifier('Testhersteller-GmbH','Testhersteller'),'Allgemeine Marken-/Textkennung bleibt unverändert');
});

test('Eigene Typkennung bestätigt keine angehängte Präfixvariante; abgesetzte Marken und Labels bleiben möglich',()=>{
 const t={...target,model:'MOD-100'};
 const webpage=heading=>pageEvidence({html:`<h1>${heading}</h1><a href="https://manufacturer.example/original.pdf">Datenblatt</a>`,pageUrl:'https://manufacturer.example/product',sourceUrl:'https://manufacturer.example/original.pdf',model:t.model});
 for(const model of ['X-MOD-100','X_MOD-100','X/MOD-100','X.MOD-100','X–MOD-100','X- MOD-100','X-\tMOD-100']){
  const result=check(model,t);assert.equal(result.state,'unclear',model);assert.equal(result.targets[0].articleMatched,false,model);
  assert.equal(hasProductIdentifier(model,t.model),false,model);
  assert.equal(webpage('ABB '+model).matched,false,model);
 }
 for(const text of ['MOD-100','ABB MOD-100','ABB – MOD-100','ABB - MOD-100','Typ: MOD-100','MOD - 100'])assert.equal(hasProductIdentifier(text,t.model),true,text);
 assert.equal(check('MOD - 100',t).state,'matched');
 assert.equal(webpage('ABB – MOD-100').matched,true,'Abgesetzte Marke auf der echten Produktseite bleibt möglich');
 assert.equal(check('X-MOD-100',{...t,model:'X-MOD-100'}).state,'matched','Vollständige tatsächlich angefragte Variante bleibt gültig');
 assert.equal(hasIdentifier('X-MOD-100',t.model),true,'Allgemeiner Textmatcher wird nicht zu einer Produktprüfung umgedeutet');
});

test('Beschrifteter Datenblattkopf bindet nur die vollständige eigene Kennung und keine fremden Varianten',()=>{
 const t={...target,manufacturer:'Testhersteller',model:'MOD-100'};
 const inspect=(lines,options={})=>matchDocument({pages:[{page:1,text:lines.join('\n')}],totalPages:1,truncated:false,sourceLinked:true,manual:false,targets:[t],...options});
 for(const label of ['PRODUKTDATENBLATT |','Produktdatenblatt:','Product datasheet |','Product data sheet:']){
  const result=inspect([label+' MOD-100','Testhersteller','Technische Daten']);
  assert.equal(result.state,'matched',label);assert.equal(result.targets[0].via,'pdf_product_heading');
 }
 for(const model of ['MOD-100-L','X-MOD-100','X_MOD-100','X/MOD-100','MOD-100 / MOD-200','MOD-100 - Zubehör']){
  assert.equal(inspect(['PRODUKTDATENBLATT | '+model,'Testhersteller']).state,'unclear',model);
 }
 assert.equal(inspect(['PRODUKTDATENBLATT | MOD - 100','Testhersteller']).state,'matched');
 assert.equal(inspect(['Einleitung','Eigenschaften','Hinweise','PRODUKTDATENBLATT | MOD-100','Testhersteller']).state,'unclear','Erwähnung im Seitenkörper ist kein Artikelkopf');
 assert.equal(inspect(['PRODUKTDATENBLATT | MOD-100','Testhersteller'],{truncated:true}).state,'unclear');
 assert.equal(inspect(['PRODUKTDATENBLATT | MOD-100','Testhersteller'],{sourceLinked:false}).state,'unclear');
 assert.equal(inspect(['PRODUKTDATENBLATT | MOD-100','Testhersteller'],{targets:[{...t,pageArticleConfirmed:false}]}).state,'unclear');
 assert.equal(inspect(['PRODUKTDATENBLATT | MOD-100','Fremder Hersteller']).state,'unclear');
 assert.equal(inspect(['PRODUKTDATENBLATT | MOD-100','Testhersteller','Farbe: schwarz'],{targets:[{...t,variant:'weiß'}]}).state,'unclear');
 assert.equal(inspect(['PRODUKTDATENBLATT | MOD-100','Testhersteller','Farbe: weiß'],{targets:[{...t,variant:'weiß'}]}).state,'unclear','Seitenkörper wird durch den neuen Kopfbeleg nicht als Variantenbeleg hinzugeborgt');
 const pages=[1,2].map(page=>({page,text:'PRODUKTDATENBLATT | MOD-100\nTesthersteller'}));
 assert.equal(inspect([],{pages,totalPages:2}).state,'matched','Wiederholte identische Seitenköpfe sind eindeutig');
 assert.equal(inspect([],{pages:[pages[0],{page:2,text:'PRODUKTDATENBLATT | MOD-200\nTesthersteller'}],totalPages:2}).state,'unclear','Gemischte Artikelköpfe bestätigen keine einzelne Identität');
 assert.notEqual(inspect(['PRODUKTDATENBLATT | MOD-100','Testhersteller'],{manual:true}).targets[0].via,'pdf_product_heading','Neue Erkennung gilt nur für Datenblätter');
});

async function bytes(model){const pdf=await PDFDocument.create(),page=pdf.addPage();['Testhersteller','Technisches Datenblatt','Typ: '+model].forEach((text,i)=>page.drawText(text,{x:30,y:760-i*24,size:12}));return Buffer.from(await pdf.save());}
test('Reguläre API prüft echte PDF-Artikelköpfe und erstellt ausschließlich einen ungesichteten Einzelvorschlag',async()=>{
 const area='Elektroinstallation / DIN VDE 0100';
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');
  await writeJson(files.geraetelisten,[{id:'devices',leistungsbereich:area,aktiv:true,export:true,positionen:[{pos:1,hersteller:'Testhersteller',typ:'MOD-100',beschreibung:'Synthetisches Testgerät',system:'Installation'}]}]);
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(path.join(root,'config/manufacturerSources.json'),{testhersteller:['manufacturer.example']});
 }});
 try{
  const token=f.makeToken('alice',{scopes}).token,request=(route,options={})=>f.request(route,{token,...options});
  const devicesBefore=await readJson(dataFilesForProject(f.root,'alice','same').geraetelisten);
  const job=(await request('/projects/same/assistant/jobs',{method:'POST',body:{instruction:'Nur synthetischen Datenblattkopf prüfen, keine Datei freigeben.'}})).data.data;
  const dir=path.join(f.root,'synthetic-products');await fs.mkdir(dir);
  const map={};
  for(const [name,model] of [['wrong','MOD-100-L'],['exact','MOD-100']]){
   const pageUrl='https://manufacturer.example/product/'+name,sourceUrl='https://manufacturer.example/'+name+'.pdf';
   await fs.writeFile(path.join(dir,name+'.html'),`<h1>Testhersteller MOD-100</h1><p>Typ: MOD-100</p><a href="${sourceUrl}">Datenblatt</a>`);
   const pdf=await PDFDocument.create();
   for(let i=0;i<2;i++){
    const page=pdf.addPage();['PRODUKTDATENBLATT | '+model,'Testhersteller','Technische Daten'].forEach((text,j)=>page.drawText(text,{x:30,y:760-j*24,size:12}));
   }
   await fs.writeFile(path.join(dir,name+'.pdf'),Buffer.from(await pdf.save()));
   map[pageUrl]='synthetic-products/'+name+'.html';map[sourceUrl]='synthetic-products/'+name+'.pdf';
   await writeJson(path.join(f.root,'product-source-fixture.json'),map);
   const metadata={title:'Synthetischer Artikelkopftest',category:'Datenblätter',sourceLabel:'Künstliche Herstellerquelle',reason:'Expliziten Artikelkopf mit vollständiger Kennung prüfen.',manufacturerPageUrl:pageUrl,sourceUrl,deviceReferences:[{listId:'devices',position:1,manufacturer:'Testhersteller',model:'MOD-100'}]};
   const route='/projects/same/assistant/jobs/'+job.id+'/manufacturer-documents';
   const checked=await request(route,{method:'POST',body:{mode:'check',metadata}});
   assert.equal(checked.status,200,JSON.stringify(checked.data));
   assert.equal(checked.data.data.state,name==='exact'?'matched':'unclear',JSON.stringify(checked.data));
   assert.equal(checked.data.data.proposalCreated,false);
   const proposed=await request(route,{method:'POST',body:{metadata}});
   if(name==='exact'){
    assert.equal(proposed.status,201,JSON.stringify(proposed.data));assert.equal(proposed.data.data.state,'pending');
    assert.equal(proposed.data.data.productVerification.targets[0].via,'pdf_product_heading');
   }else{
    assert.equal(proposed.status,422,JSON.stringify(proposed.data));assert.equal(proposed.data.error.code,'PRODUCT_DOCUMENT_UNCONFIRMED');
   }
  }
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,1);
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
  assert.equal((await readJson(dataFilesForProject(f.root,'alice','same').anhaenge)).length,0);
  assert.deepEqual(await readJson(dataFilesForProject(f.root,'alice','same').geraetelisten),devicesBefore);
 }finally{await f.cleanup();}
});
test('Reguläre API mit echter PDF-Extraktion sperrt falsche Präfix-/Suffixvarianten trotz passender Produktseite',async()=>{
 const area='Elektroinstallation / DIN VDE 0100';
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');
  await writeJson(files.geraetelisten,[{id:'devices',leistungsbereich:area,aktiv:true,export:true,positionen:[{pos:1,hersteller:'Testhersteller',typ:'MOD-100',beschreibung:'Synthetisches Testgerät',system:'Installation'}]}]);
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(path.join(root,'config/manufacturerSources.json'),{testhersteller:['manufacturer.example']});
 }});
 try{
  const token=f.makeToken('alice',{scopes}).token,request=(route,options={})=>f.request(route,{token,...options});
  const job=(await request('/projects/same/assistant/jobs',{method:'POST',body:{instruction:'Nur synthetische Typgrenzen prüfen, keine Datei freigeben.'}})).data.data;
  const dir=path.join(f.root,'synthetic-products');await fs.mkdir(dir);
  const map={};
  for(const [name,model] of [['suffix','MOD-100-L'],['prefix-hyphen','X-MOD-100'],['prefix-underscore','X_MOD-100'],['prefix-slash','X/MOD-100'],['exact','MOD-100']]){
   const pageUrl='https://manufacturer.example/product/'+name,sourceUrl='https://manufacturer.example/'+name+'.pdf';
   await fs.writeFile(path.join(dir,name+'.html'),`<h1>Testhersteller MOD-100</h1><p>Typ: MOD-100</p><a href="${sourceUrl}">Datenblatt</a>`);
   await fs.writeFile(path.join(dir,name+'.pdf'),await bytes(model));
   map[pageUrl]='synthetic-products/'+name+'.html';map[sourceUrl]='synthetic-products/'+name+'.pdf';
   await writeJson(path.join(f.root,'product-source-fixture.json'),map);
   const metadata={title:'Synthetischer Typgrenzentest',category:'Datenblätter',sourceLabel:'Künstliche Herstellerquelle',reason:'Exakte Modellkennung statt Präfix prüfen.',manufacturerPageUrl:pageUrl,sourceUrl,deviceReferences:[{listId:'devices',position:1,manufacturer:'Testhersteller',model:'MOD-100'}]};
   const result=await request('/projects/same/assistant/jobs/'+job.id+'/manufacturer-documents',{method:'POST',body:{mode:'check',metadata}});
   assert.equal(result.status,200,JSON.stringify(result.data));
   assert.equal(result.data.data.state,name==='exact'?'matched':'unclear',JSON.stringify(result.data));
   if(name!=='exact'){
    assert.equal(result.data.data.verification.reason,'article_not_confirmed');
    const proposal=await request('/projects/same/assistant/jobs/'+job.id+'/manufacturer-documents',{method:'POST',body:{metadata}});
    assert.equal(proposal.status,422,JSON.stringify(proposal.data));
    assert.equal(proposal.data.error.code,'PRODUCT_DOCUMENT_UNCONFIRMED');
    assert.equal(proposal.data.error.verification.reason,'article_not_confirmed');
   }
   assert.equal(result.data.data.proposalCreated,false);
  }
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,0);
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
  assert.equal((await readJson(dataFilesForProject(f.root,'alice','same').anhaenge)).length,0);
 }finally{await f.cleanup();}
});
