const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const ids=require('../services/articleIdentifierService');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {readJson,writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {scopes,positionPatch}=require('../src/api/schemas');
const area='Elektroinstallation / DIN VDE 0100';
const row={pos:1,hersteller:'Testhersteller',typ:'CP5/6-50',system:'Technisches System',custom:{keep:true},datenblattId:'retained-original'};
const values={gtin:'0 4000000000006',gtinArt:'product',bestellnummer:'357683',kennungsQuelle:'Materialliste, Originalzeile 3'};
function code(payload){let sum=0;for(let i=payload.length-1,w=3;i>=0;i--,w=4-w)sum+=+payload[i]*w;return payload+(10-sum%10)%10;}
async function setup(){
 const f=await fixture({setup:async({root})=>{const files=dataFilesForProject(root,'alice','same');await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,export:true,titel:'Künstliche Liste',leistungsbereich:area,positionen:[row]}]);}});
 const token=f.makeToken('alice',{scopes});return Object.assign(f,{token,api:(url,opts={})=>f.request(url,{token:token.token,...opts}),files:dataFilesForProject(f.root,'alice','same')});
}
test('GTIN: alle Längen, Prüfziffer, führende Nullen und unveränderte Originalschreibweise',()=>{
 for(const length of [8,12,13,14]){const value=code('1'.repeat(length-1));assert.ok(ids.validGtin(value));assert.ok(!ids.validGtin(value.slice(0,-1)+(Number(value.at(-1))+1)%10));}
 assert.equal(ids.canonicalGtin(values.gtin),'04000000000006');assert.equal(ids.canonicalGtin('4000000000006'),'04000000000006');
 for(const v of ['00000000','1e13','4000000000007','<script>4000000000006</script>',4000000000006,'+4000000000006'])assert.ok(!ids.validGtin(v),String(v));
 assert.equal(positionPatch.parse(values).gtin,values.gtin);assert.equal(ids.canonicalGtin(code('1'+'4'.repeat(12))),code('1'+'4'.repeat(12)));
 assert.equal(ids.compatible(values,{...values,gtin:'4000000000006'}),true);assert.equal(ids.compatible(values,{...values,gtin:code('4'.repeat(12))}),false);
});
test('Suchplan: Produkt-/Verpackungsrolle, Konflikte, keine privaten Angaben und keine implizite Artikeländerung',()=>{
 const before=JSON.stringify(row),p=ids.discovery(row.hersteller,row.typ,[{...row,...values,beschreibung:'PRIVATE-DESCRIPTION',kennungsQuelle:'PRIVATE-PATH'}]);
 assert.deepEqual(p.queries.map(q=>q.kind),['order_number','product_gtin','model']);assert.equal(p.alternative.trust,'discovery_only');assert.ok(!p.alternative.url.includes('PRIVATE'));assert.ok(!p.alternative.url.includes('Verpackung'));assert.equal(JSON.stringify(row),before);
 const search=new URL(p.alternative.url);assert.equal(search.origin,'https://www.google.com');assert.equal(search.pathname,'/search');
 assert.equal(search.searchParams.get('q'),'(site:ausschreiben.de OR site:reichelt.de OR site:cdn-reichelt.de) '+p.queries[0].query);assert.match(p.alternative.label,/Reichelt.*ausschreiben/);
 assert.deepEqual(Object.keys(p.alternative).sort(),['label','trust','url']);assert.equal(ids.discovery('','',[]).alternative,undefined);
 const long=ids.discovery('Ü'.repeat(200),'漢'.repeat(200),[]);assert.ok(Buffer.byteLength(JSON.stringify(long.alternative))<8192);assert.equal(ids.discoverySchema.safeParse(long).success,true);
 const packaging=ids.discovery(row.hersteller,row.typ,[{...values,gtinArt:'packaging',bestellnummer:''}]);assert.deepEqual(packaging.queries.map(q=>q.kind),['model']);
 const unknown=ids.discovery(row.hersteller,row.typ,[{...values,gtinArt:'unknown',bestellnummer:''}]);assert.deepEqual(unknown.queries.map(q=>q.kind),['model']);
 const conflict=ids.discovery(row.hersteller,row.typ,[values,{...values,gtin:code('4'.repeat(12)),bestellnummer:'OTHER'}]);assert.equal(conflict.conflict,true);assert.deepEqual(conflict.queries.map(q=>q.kind),['model']);
 const invalid=ids.discovery(row.hersteller,row.typ,[{...values,gtin:'bad'}]);assert.equal(invalid.invalid,true);assert.ok(!invalid.queries.some(q=>q.kind==='product_gtin'));
 assert.equal(ids.discovery(row.hersteller,row.typ,[values,{...values,gtinArt:'packaging'}]).conflict,true);
});
test('API und echter MCP: Materialbeleg bis Gerätekennung, Suche und unveränderte Dokumentbezüge',async()=>{
 const f=await setup(),m=mcpClient(f.base,f.token.token,true);try{
  const etag=async()=>(await f.api('/projects/same')).etag;
  const post=async(input)=>f.api('/projects/same/material-import',{method:'POST',headers:{'If-Match':await etag()},body:{importId:'identity-test',evidence:{sourceLabel:'Künstliche Materialliste',sourceQuote:'Original CP5/6-50 EAN 04000000000006 Bestellnummer 357683'},...input}});
  assert.equal((await post({operation:'begin',expectedRows:1})).status,200);
  const candidate={hersteller:row.hersteller,typ:row.typ,...values};assert.equal((await post({operation:'stage',rows:[{rowId:'r1',text:'Original CP5/6-50 EAN 04000000000006 Bestellnummer 357683',candidate}]})).status,200);
  assert.equal((await post({operation:'resolve',rows:[{rowId:'r1',disposition:'existing',device:{listId:'devices',position:1}}]})).status,409,'Kennungen nicht still beim Zuordnen verlieren');
  await m.initialize();const catalog=(await m.rpc('tools/list',{})).result.tools;assert.ok(!catalog.some(t=>/approve|freigeben/i.test(t.name)));
  const saved=await m.rpc('tools/call',{name:'edoku_patch_device_position',arguments:{projectId:'same',listId:'devices',position:1,etag:await etag(),changes:values}});assert.ok(!saved.result.isError,JSON.stringify(saved));
  assert.equal((await post({operation:'resolve',rows:[{rowId:'r1',disposition:'existing',device:{listId:'devices',position:1}}]})).status,200);assert.equal((await post({operation:'finish'})).status,200);
  const actual=(await readJson(f.files.geraetelisten))[0].positionen[0];assert.deepEqual(actual,{...row,...values});assert.equal(actual.datenblattId,'retained-original');
  const coverage=await m.rpc('tools/call',{name:'edoku_datasheet_coverage',arguments:{projectId:'same',limit:1,offset:0}});assert.ok(!coverage.result.isError,JSON.stringify(coverage));const article=coverage.result.structuredContent.data.items[0];assert.equal(article.identifiers.gtins[0].value,values.gtin);assert.equal(article.identifiers.orderNumbers[0].value,'357683');
  const before=await readJson(f.files.geraetelisten),invalid=await f.api('/projects/same/device-lists/devices/positions/1',{method:'PATCH',headers:{'If-Match':await etag()},body:{gtin:'4000000000007'}});assert.equal(invalid.status,400);assert.deepEqual(await readJson(f.files.geraetelisten),before);
  const read=(await f.api('/projects/same/material-import?status=all')).data.data.items[0];assert.equal(read.candidate.gtin,values.gtin);assert.equal(read.status,'existing');
 }finally{await m.close();await f.cleanup();}
});
test('GUI: eigene Kennungsfelder und echte Einzelpositionsspeicherung mit Konflikt-/Prüfzifferschutz',async()=>{
 const f=await setup();try{
  const cookies=new Map();async function request(url,opts={}){const r=await fetch(f.base+url,{redirect:'manual',...opts,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...opts.headers}});for(const line of r.headers.getSetCookie()){const [pair]=line.split(';'),i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return {status:r.status,text:await r.text()};}
  const field=(html,name)=>html.match(new RegExp('name="'+name.replace(/[\[\]]/g,'\\$&')+'"[^>]*value="([^"]*)"'))?.[1];
  const login=await request('/login');assert.equal((await request('/login',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({_csrf:field(login.text,'_csrf'),email:'alice',password:f.password})})).status,302);
  const view=await request('/geraetelisten?ansicht=seiten&liste=devices&bearbeiten=1');assert.equal(view.status,200);assert.match(view.text,/name="fields\[gtinArt\]"/);assert.match(view.text,/Verpackung/);assert.match(view.text,/Quellhinweis zur Kennung/);
  const form=view.text.match(/<form id="device-row-1"[\s\S]*?<\/form>/)[0],body=new URLSearchParams({_csrf:field(form,'_csrf'),_projectRevision:field(form,'_projectRevision'),listId:'devices',position:'1',rowToken:field(form,'rowToken'),...Object.fromEntries(Object.entries(values).map(([k,v])=>['fields['+k+']',v]))});
  const save=await request('/geraetelisten/position',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body});assert.equal(save.status,200,save.text);assert.deepEqual((await readJson(f.files.geraetelisten))[0].positionen[0],{...row,...values});
  const stale=await request('/geraetelisten/position',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body});assert.equal(stale.status,409);
 }finally{await f.cleanup();}
});
test('Produktprüfung: widersprechende eigene Produkt-GTIN sperrt, Verpackung erweitert keine Herstellerfreigabe',async()=>{
 const f=await setup();try{
  await writeJson(path.join(f.root,'config/manufacturerSources.json'),{testhersteller:['manufacturer.example']});
  const pageUrl='https://manufacturer.example/product/357683',sourceUrl='https://manufacturer.example/TD_CP_357683_EN.PDF';
  const html='<h1>CP</h1><p>Selected Article: 357683</p><tr><td>Typ description</td><td>CP5/6-50</td></tr><tr><td>EAN/GTIN</td><td>4000000000006</td></tr><a href="'+sourceUrl+'">TD_CP_357683_EN.PDF</a>';
  const assistant=require('../services/documentAssistantService').createDocumentAssistantService(f.root,{db:f.db});const job=assistant.create('alice','same',{instruction:'Synthetische Kennungsprüfung ohne Dateifreigabe.'});
  const verifier=require('../services/productDocumentVerificationService').createProductDocumentVerificationService(f.root,{sourceLoader:async url=>({bytes:Buffer.from(html),finalUrl:url})});
  const lists=await readJson(f.files.geraetelisten);Object.assign(lists[0].positionen[0],{...values,gtin:code('4'.repeat(12))});await writeJson(f.files.geraetelisten,lists);
  const input={category:'Datenblätter',manufacturerPageUrl:pageUrl,sourceUrl,deviceReferences:[{listId:'devices',position:1,manufacturer:row.hersteller,model:row.typ}]};const result=await verifier.check('alice','same',job.id,input);assert.equal(result.report.state,'unclear');assert.equal(result.report.reason,'stored_product_gtin_conflict');assert.equal(result.bytes,null);assert.deepEqual(await readJson(f.files.anhaenge),[]);
 }finally{await f.cleanup();}
});
test('Kunden-PDF: strukturierte Produkt-GTIN drucken, Verpackung/unklar und Quellen intern behalten',async()=>{
 const os=require('node:os'),root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-identifiers-pdf-'));
 try{
  const pdf=require('../services/pdfService'),{getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const project={projektname:'Künstliche Kennungsprüfung',projektnummer:'GTIN-TEST'},settings={lizenz:{brandingAktiv:false}};
  async function render(positions){const lists=[{id:'devices',aktiv:true,export:true,titel:'Künstliche Liste',leistungsbereich:area,positionen:positions}],before=JSON.stringify(lists);const files=await pdf.generateGeraetelisten(root,project,lists,settings,[],{aktiv:[area]});assert.equal(JSON.stringify(lists),before);const task=getDocument({data:new Uint8Array(await fs.readFile(files[0])),useSystemFonts:true});try{const d=await task.promise;let text='';for(let i=1;i<=d.numPages;i++)text+=(await (await d.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ');return text;}finally{await task.destroy();}}
  const product=await render([{...row,...values,gtin:'4000000000006'}]);assert.match(product,/4000000000006/);assert.match(product,/357683/);assert.doesNotMatch(product,/Originalzeile|Materialliste|kennungsQuelle|Verpackung/);
  for(const role of ['packaging','unknown','']){const text=await render([{...row,...values,gtinArt:role}]);assert.doesNotMatch(text,/EAN|4000000000006|Materialliste/);assert.match(text,/357683/);}
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
