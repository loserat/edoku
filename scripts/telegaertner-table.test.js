const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {PDFDocument}=require('pdf-lib');
const {matchDocument}=require('../services/productDocumentMatchingService');
const {retryAfterPolicyChange,POLICY}=require('../services/productDocumentVerificationService');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {writeJson,readJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {scopes}=require('../src/api/schemas');
const heading='Bestell-Nr.\nOrder no   Bezeichnung\nDescription   Barcode\nEAN 13   Farbe\nColour\nVPE\nPU\n';
const rows=[
 '100000101\nJ10000A0101   CU-Out EXAMPLE 8/8 UP/50   4000000000001   alpinweiß\nalpine white   5',
 '100000102\nJ10000A0102   CU-Out EXAMPLE 8/8 UP/0   4000000000002   5',
 '100000103\nJ10000A0103   CU-Out EXAMPLE 8 UP/50   4000000000003   alpinweiß\nalpine white   5',
 '100000104\nJ10000A0104   CU-Out EXAMPLE 8 UP/0   4000000000004   5'
];
const preamble='Telegärtner\nSYNTHETIC DATASHEET\n'+Array.from({length:10},(_,i)=>'Drawing '+i).join('\n')+'\n';
const sheet=(values=rows)=>preamble+heading+values.join('\n')+'\nBestell-Nr.\nOrder no\nVerpackung\nPacking\n100000102\nJ10000A0102\nwhite packaging\n';
const target={listId:'devices',position:1,manufacturer:'Telegärtner',model:'100000102',variant:'',pageArticleConfirmed:true};
const check=(text=sheet(),t=target,extra={})=>matchDocument({pages:[{page:1,text}],totalPages:1,sourceLinked:true,targets:[t],...extra});

test('Telegärtner: gestapelte aktuelle/alte Bestellnummern ausschließlich aus eigener Produktzeile',()=>{
 for(const [model,description]of [['100000101','8/8 UP/50'],['100000102','8/8 UP/0'],['100000103','8 UP/50'],['100000104','8 UP/0'],['J10000A0102','8/8 UP/0']]){
  const r=check(sheet(),{...target,model});assert.equal(r.state,'matched',model);assert.equal(r.targets[0].via,'pdf_article_table');
  assert.ok(r.targets[0].excerpt.includes(description));
 }
 for(const model of ['10000010','1000001020','0100000102','100000999','J10000A01020'])assert.equal(check(sheet(),{...target,model}).state,'unclear',model);
});
test('Telegärtner: Varianten werden weder aus Nachbarzeilen noch Verpackung oder Zeichnung entnommen',()=>{
 assert.equal(check(sheet(),{...target,variant:'UP/0'}).state,'matched');
 for(const variant of ['weiß','UP/50','black','100000102','4000000000002','5'])assert.equal(check(sheet(),{...target,variant}).state,'unclear',variant);
 assert.equal(check(sheet(),{...target,model:'100000101',variant:'weiß; UP/50'}).state,'matched');
 assert.equal(check(sheet(),{...target,model:'100000101',variant:'UP/0'}).state,'unclear');
});
test('Telegärtner: Quelle, Produktbindung, Tabelle, Paarung und eindeutige Zeilen bleiben erforderlich',()=>{
 assert.equal(check(sheet(),target,{sourceLinked:false}).state,'unclear');
 assert.equal(check(sheet(),{...target,pageArticleConfirmed:false}).state,'unclear');
 assert.equal(check(sheet(),{...target,manufacturer:'Other manufacturer'}).state,'unclear');
 for(const text of [
  sheet().replace('Barcode\nEAN 13','Text\nOther column'),
  sheet().replace('100000102\nJ10000A0102   CU-Out','100000999\nJ10000A0102   CU-Out'),
  sheet().replace('J10000A0102   CU-Out','UNKNOWN   CU-Out'),
  sheet().replace('4000000000002   5','400000000002   5'),
  sheet([...rows,rows[1]]),
  sheet([...rows,rows[1].replace('J10000A0102','J10000A0999')]),
  sheet([...rows,rows[1].replace('100000102','100000999')]),
  preamble+'100000102\n'+rows[1]+'\n',
  preamble+'Bestell-Nr.\nOrder no\nVerpackung\nPacking\n'+rows[1]+'\n'
 ])assert.equal(check(text).state,'unclear',text);
});
test('Telegärtner: nur belegte V15-Artikeltabellensperren werden einmal wieder prüfbar',()=>{
 const page='https://www.telegaertner.com/artikel/synthetic-100000102',pdf='https://www.telegaertner.com/fileadmin/pdms_files/synthetic.pdf';
 const old={outcome:'blocked',verificationPolicy:'manufacturer_pdf_article_variant_v15',reason:'article_not_confirmed',blockerCode:'ARTICLE_UNCONFIRMED',sources:[page,pdf]};
 assert.equal(retryAfterPolicyChange(old,target),true);
 for(const patch of [{verificationPolicy:POLICY},{verificationPolicy:undefined},{outcome:'not_found'},{reason:'variant_not_confirmed'},{reason:'SOURCE_HTTP_ERROR'},{reason:'dimension_mismatch'},{reason:'PROPOSAL_CONFLICT'},{sources:[page]},{sources:[page,pdf.replace('www.telegaertner.com','fake.invalid')]},{sources:[page.replace('100000102','100000103'),pdf]}])assert.equal(retryAfterPolicyChange({...old,...patch},target),false,JSON.stringify(patch));
 assert.equal(retryAfterPolicyChange(old,{...target,manufacturer:'Other manufacturer'}),false);
});
test('API/MCP: echte PDF-Extraktion der Tabelle, unpassende Varianten sperren, nur pending vorschlagen',async()=>{
 const page='https://www.telegaertner.com/artikel/synthetic-100000102',pdf='https://www.telegaertner.com/fileadmin/pdms_files/synthetic.pdf';
 let bytes;
 const f=await fixture({productChecks:true,setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same'),area='Datentechnik / Kommunikationsverkabelung';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Telegärtner',typ:'100000102',custom:'erhalten'},{pos:2,hersteller:'Telegärtner',typ:'100000102',farbe:'weiß'},{pos:3,hersteller:'Telegärtner',typ:'100000999'}]}]);
  const doc=await PDFDocument.create();doc.addPage().drawText(sheet(),{x:20,y:800,size:8,lineHeight:10});bytes=Buffer.from(await doc.save());
  await fs.writeFile(path.join(root,'table.pdf'),bytes);
  await fs.writeFile(path.join(root,'table.html'),'<h1>Telegärtner</h1><p>Artikelnummer: 100000102</p><a href="'+pdf+'">Datenblatt</a>');
  await writeJson(path.join(root,'product-source-fixture.json'),{[page]:'table.html',[pdf]:'table.pdf'});
 }});
 let client;
 try{
  const key=f.makeToken('alice',{scopes}),assistant=createDocumentAssistantService(f.root,{db:f.db});
  const job=assistant.create('alice','same',{instruction:'Synthetische Artikeltabelle prüfen, Dateien nur vorschlagen'});
  const files=dataFilesForProject(f.root,'alice','same'),before=await readJson(files.geraetelisten),attachments=await readJson(files.anhaenge);
  const metadata={title:'Synthetisches Telegärtner-Datenblatt',category:'Datenblätter',sourceLabel:'Synthetische Herstellerquelle',reason:'Gestapelte Artikelzelle und Variantenabgrenzung prüfen',manufacturerPageUrl:page,sourceUrl:pdf,deviceReferences:[{listId:'devices',position:1,manufacturer:'Telegärtner',model:'100000102'}]};
  for(const [position,model,reason]of [[2,'100000102','variant_not_confirmed'],[3,'100000999','manufacturer_page_article_not_confirmed']]){
   const r=await f.request('/projects/same/assistant/jobs/'+job.id+'/manufacturer-documents',{token:key.token,method:'POST',body:{metadata:{...metadata,deviceReferences:[{listId:'devices',position,manufacturer:'Telegärtner',model}]}}});
   assert.equal(r.status,422,JSON.stringify(r.data));assert.equal(r.data.error.verification.reason,reason);
  }
  assert.equal(assistant.get('alice',job.id).documents.length,0);
  client=mcpClient(f.base,key.token,true,f.root);await client.initialize();
  const r=await client.rpc('tools/call',{name:'edoku_propose_document',arguments:{projectId:'same',jobId:job.id,metadata}});
  assert.ok(!r.error&&!r.result.isError,JSON.stringify(r));
  const docs=assistant.get('alice',job.id).documents;assert.equal(docs.length,1);assert.equal(docs[0].state,'pending');
  assert.equal(docs[0].sha256,crypto.createHash('sha256').update(bytes).digest('hex'));
  assert.equal(docs[0].productVerification.policy,POLICY);assert.equal(docs[0].productVerification.targets[0].via,'pdf_article_table');
  assert.deepEqual(await readJson(files.geraetelisten),before);assert.deepEqual(await readJson(files.anhaenge),attachments);
 }finally{if(client)await client.close();await f.cleanup();}
});
