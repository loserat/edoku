const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {fixture,mcpClient}=require('./helpers/integrationFixture');
const {scopes}=require('../src/api/schemas');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {readJson,writeJson}=require('../services/jsonService');
const store=require('../services/projectDataStoreService');
const rules=require('../services/documentationMaterialPolicy');
const {filterExportGeraetelisten,buildDocumentationPlan}=require('../services/documentationPlanService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const area='Elektroinstallation / DIN VDE 0100';
const all={...rules.newProjectExclusions};
const none=Object.fromEntries(rules.keys.map(key=>[key,false]));
const entries=[
 {pos:1,hersteller:'WAGO',typ:'221-413',beschreibung:'Verbindungsklemme'},
 {pos:2,hersteller:'Eupen',typ:'NYM-J 3x2,5',beschreibung:'Installationsleitung'},
 {pos:3,hersteller:'Test',typ:'Schraube SCREWSECRET',beschreibung:'Befestigung'},
 {pos:4,hersteller:'Test',typ:'KEEP-100',beschreibung:'Unterverteilung mit Verbindungsklemmen'},
 {pos:5,hersteller:'WAGO',typ:'750-430',beschreibung:'I/O-Modul mit Verbindungsklemmen'}
];
test('Gruppen konservativ erkennen: Material, technische Geräte und Zubehörhinweise unterscheiden',()=>{
 assert.deepEqual(entries.map(r=>rules.classify(r)),['connectionTerminals','cablesAndWires','fasteningMaterial',null,null]);
 for(const row of [{typ:'ZZ330',beschreibung:'Brandschutz für Kabel'},{typ:'Leitungsschutzschalter'},{typ:'M100',beschreibung:'Messgerät für Kabel'},{typ:'N100',beschreibung:'Netzteil mit Verbindungsklemme'}])assert.equal(rules.classify(row),null,JSON.stringify(row));
 for(const row of [{typ:'RLVC60.300',kategorie:'Befestigungsmaterial'},{typ:'KTUM 300',beschreibung:'Ausleger'},{typ:'Kabelkanal'},{typ:'MS 40',beschreibung:'Montageschiene',kategorie:'Befestigungsmaterial'}]){assert.equal(rules.classify(row),'installationSystems');assert.equal(rules.excluded(row,{assistantMaterialPolicy:{version:2,exclusions:all}}),null);}
 assert.throws(()=>rules.effective({assistantMaterialPolicy:{version:99,exclusions:all}}),e=>e.apiCode==='MATERIAL_POLICY_INVALID');
 assert.throws(()=>rules.effective({assistantMaterialPolicy:null}),e=>e.apiCode==='MATERIAL_POLICY_INVALID');
 assert.equal(rules.classify({hersteller:'WAGO®',typ:'221–413'}),'connectionTerminals');
 assert.equal(rules.classify({typ:'H07V-K'}),'cablesAndWires');
 assert.equal(rules.classify({typ:'R100',beschreibung:'Datenkabel S/FTP'}),'cablesAndWires');
 assert.equal(rules.effective({}).exclusions.cablesAndWires,false);assert.deepEqual(rules.effective({assistantWorkflow:{excludeConsumables:false}}).exclusions,none);
});
test('Feinere Gruppen bleiben unabhängig; Kleinmaterial und Quellenkürzel korrekt erkennen',()=>{
 const cases=[
  [{hersteller:'Phoenix Contact',typ:'PTI 2,5',beschreibung:'Installationsetagenklemme'},'distributionTerminals'],
  [{hersteller:'WAGO',typ:'WAGO 221-413'},'connectionTerminals'],
  [{hersteller:'Mersen',typ:'D02GG40V32'},'screwFuses'],
  [{hersteller:'Klauke',typ:'102R10',beschreibung:'Rohrkabelschuh'},'cableLugsAndConnectors'],
  [{hersteller:'Klauke',typ:'SV',beschreibung:'Pressverbinder'},'cableLugsAndConnectors'],
  [{hersteller:'Berker',typ:'3036',beschreibung:'Wipptaster'},'switchMaterial'],
  [{typ:'FPKu-EM-F 32',beschreibung:'Kunststoffpanzerrohr'},'installationSystems'],
  [{hersteller:'CIMCO',typ:'123',beschreibung:'CIMCO Kabelbinder 200 mm'},'fasteningMaterial'],
  [{typ:'J-Y(St)Y 2x2x0,8',beschreibung:'Brandmeldekabel'},'cablesAndWires'],
  [{typ:'NHXMH-J 3x2,5'},'cablesAndWires'],
  [{typ:'Kleinmaterial',beschreibung:'Aderendhülsen'},'smallConsumables']
 ];
 for(const [row,key] of cases){
  assert.equal(rules.classify(row),key,JSON.stringify(row));
  assert.equal(rules.excluded(row,{assistantMaterialPolicy:{version:2,exclusions:{...none,[key]:true}}}),key);
  assert.equal(rules.excluded(row,{assistantMaterialPolicy:{version:2,exclusions:none}}),null);
 }
 for(const row of [{hersteller:'WAGO',typ:'750-430',beschreibung:'I/O-Modul'},{typ:'Sicherungsautomat D02',beschreibung:'Leitungsschutzschalter'},{typ:'PLM',beschreibung:'Installationskanal mit Brandschutzgewebe'},{typ:'ZZ330',beschreibung:'Brandschutz'}])assert.equal(rules.classify(row),null,JSON.stringify(row));
});
test('Alte Auswahl bleibt wirksam; ältere Clients setzen neue Gruppen nicht zurück und Historie bleibt',()=>{
 const legacy={assistantMaterialPolicy:{version:1,exclusions:{connectionTerminals:true,cablesAndWires:false,fasteningMaterial:true}}},before=JSON.stringify(legacy);
 legacy.assistantMaterialPolicy.exclusions.privateNote='behalten';const stored=JSON.stringify(legacy);assert.equal(rules.effective(legacy).exclusions.privateNote,undefined);assert.equal(JSON.stringify(legacy),stored);delete legacy.assistantMaterialPolicy.exclusions.privateNote;
 const effective=rules.effective(legacy);assert.equal(effective.exclusions.distributionTerminals,true);assert.equal(effective.exclusions.screwFuses,false);assert.equal(JSON.stringify(legacy),before);
 const source={actor:'test',source:'test',evidence:{sourceQuote:'Kabelschuhe ausnehmen'}};
 assert.equal(rules.save(legacy,{...effective.exclusions,cableLugsAndConnectors:true},source),true);assert.equal(legacy.assistantMaterialPolicy.version,2);
 rules.save(legacy,{connectionTerminals:false,cablesAndWires:false,fasteningMaterial:false},source);
 assert.equal(legacy.assistantMaterialPolicy.exclusions.cableLugsAndConnectors,true);assert.equal(legacy.assistantMaterialPolicy.exclusions.distributionTerminals,true);
 assert.equal(legacy.assistantMaterialHistory.length,2);
 assert.throws(()=>rules.effective({assistantMaterialPolicy:{version:2,exclusions:{connectionTerminals:true}}}),e=>e.apiCode==='MATERIAL_POLICY_INVALID');
});
async function setup({many=false,explicit=true,noJob=false}={}){
 const f=await fixture({setup:async({root})=>{
  const files=dataFilesForProject(root,'alice','same');
  await writeJson(files.leistungsbereiche,{optionen:[area],aktiv:[area]});
  const project=await readJson(files.projekt);if(explicit)project.assistantMaterialPolicy={version:1,exclusions:all};await writeJson(files.projekt,project);
  await writeJson(files.geraetelisten,[{id:'devices',leistungsbereich:area,titel:'Testgeräte',aktiv:true,export:true,kapitel:'6.4',positionen:many?Array.from({length:400},(_,i)=>({...entries[1],pos:i+1})):entries}]);
  await writeJson(files.dokumentenmatrix,[{id:'devices',kapitel:'6.4',titel:'Geräteliste',leistungsbereich:area,quelle:'data/geraetelisten.json',dokumenttyp:'Kapitel',aktiv:true,export:true}]);
 }});
 const token=f.makeToken('alice',{scopes}).token;
 const request=(route,options={})=>f.request(route,{token,...options});
 const assistant=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
 const job=noJob?null:assistant.create('alice','same',{instruction:'Synthetischen Materialumfang mit manuellen Dateientscheidungen prüfen.',requirements:[{id:'cable_sheet',title:'Kabeldatenblatt',category:'Datenblätter',device:{listId:'devices',position:2,manufacturer:'Eupen',model:'NYM-J 3x2,5'}}]});
 return {...f,token,request,assistant,job,files:dataFilesForProject(f.root,'alice','same')};
}
test('Kompakter MCP-Plan und Abdeckung lassen ausgeschlossene Artikel aus, ohne Positionen zu löschen',async()=>{
 const f=await setup(),client=mcpClient(f.base,f.token,true);try{
  const before=await readJson(f.files.geraetelisten);
  const coverage=await f.request('/projects/same/datasheet-coverage?limit=3');assert.equal(coverage.status,200);assert.equal(coverage.data.data.summary.articles,2);assert.equal(coverage.data.data.summary.excludedPositions,3);assert.deepEqual(coverage.data.data.materialExclusions,all);
  await client.initialize();const result=(await client.rpc('tools/call',{name:'edoku_next_action',arguments:{projectId:'same',jobId:f.job.id,limit:3}})).result;
  assert.ok(!result.isError,JSON.stringify(result));assert.deepEqual(result.structuredContent.data.policy.materialExclusions,all);assert.ok(Buffer.byteLength(JSON.stringify(result))<8192);
  const status=(await f.request('/projects/same/documentation-status?assistantJobId='+f.job.id)).data.data;
  const req=status.requirements.find(r=>r.id==='cable_sheet');assert.equal(req.applicable,false);assert.equal(req.fulfilled,false);assert.equal(req.exclusionReason,'material_policy');
  assert.deepEqual(await readJson(f.files.geraetelisten),before);assert.equal(f.assistant.get('alice',f.job.id).requirements.length,1);
 }finally{await client.close();await f.cleanup();}
});
test('Neue Gruppen über echten MCP auswählbar: vorhandene Daten bleiben, neue ausgeschlossene Positionen gesperrt',async()=>{
 const f=await setup(),client=mcpClient(f.base,f.token,true);try{
  const etag=async()=>(await f.request('/projects/same')).etag;
  const fuse=await f.request('/projects/same/device-lists/devices/positions',{method:'POST',headers:{'If-Match':await etag()},body:{hersteller:'Mersen',typ:'D02GG40V32'}});assert.equal(fuse.status,201,JSON.stringify(fuse.data));
  const before=await readJson(f.files.geraetelisten);
  await client.initialize();
  const selected={...all,distributionTerminals:false,screwFuses:true,cableLugsAndConnectors:true,switchMaterial:true,installationSystems:true,smallConsumables:true};
  const result=(await client.rpc('tools/call',{name:'edoku_start_workflow',arguments:{projectId:'same',etag:await etag(),input:{jobId:f.job.id,materialExclusions:selected,evidence:{sourceLabel:'Künstlicher Testauftrag',sourceQuote:'Schraubsicherungen, Kabelschuhe, Schaltermaterial, Verlegesysteme und Kleinverbrauchsmaterial ausnehmen, Verteilerklemmen behalten.'}}}})).result;
  assert.ok(!result.isError,JSON.stringify(result));assert.deepEqual((await readJson(f.files.projekt)).assistantMaterialPolicy.exclusions,selected);
  assert.deepEqual(await readJson(f.files.geraetelisten),before);
  assert.deepEqual(filterExportGeraetelisten(before,{aktiv:[area]},await readJson(f.files.projekt))[0].positionen.map(r=>r.pos),[4,5]);
  for(const body of [{hersteller:'Mersen',typ:'D02GG40V25'},{hersteller:'Klauke',typ:'102R10',beschreibung:'Rohrkabelschuh'},{hersteller:'Berker',typ:'3036',beschreibung:'Wipptaster'},{hersteller:'Niedax',typ:'RLVC60.300'},{typ:'Isolierband'}]){
   const rejected=await f.request('/projects/same/device-lists/devices/positions',{method:'POST',headers:{'If-Match':await etag()},body});assert.equal(rejected.status,409,JSON.stringify(rejected.data));assert.equal(rejected.data.error.code,'DOCUMENTATION_MATERIAL_EXCLUDED');
  }
  const kept=await f.request('/projects/same/device-lists/devices/positions',{method:'POST',headers:{'If-Match':await etag()},body:{hersteller:'Phoenix Contact',typ:'PTI2,5',beschreibung:'Reihenklemme'}});assert.equal(kept.status,201,JSON.stringify(kept.data));
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,0);
 }finally{await client.close();await f.cleanup();}
});
test('Viele ausgenommene Kabel bleiben als Zähler statt großer Ausschlussliste in der API',async()=>{
 const f=await setup({many:true});try{const result=await f.request('/projects/same/datasheet-coverage?limit=3');assert.equal(result.status,200,JSON.stringify(result.data));const d=result.data.data;assert.equal(d.summary.excludedPositions,400);assert.equal(d.exclusionsTotal,400);assert.equal(d.exclusions.length,3);assert.equal(d.exclusionsTruncated,true);assert.ok(Buffer.byteLength(JSON.stringify(result.data))<8192);}finally{await f.cleanup();}
});
test('Neue Übernahme/Unterlagen sind gesperrt, Linkermittlung lädt für ausgeschlossene Artikel nichts',async()=>{
 const f=await setup();try{
  const etag=(await f.request('/projects/same')).etag;
  const added=await f.request('/projects/same/device-lists/devices/positions',{method:'POST',headers:{'If-Match':etag},body:{hersteller:'Eupen',typ:'NYM-J 5x4'}});assert.equal(added.status,409);assert.equal(added.data.error.code,'DOCUMENTATION_MATERIAL_EXCLUDED');
  const finder=require('../services/manufacturerLinkService').createManufacturerLinkService(f.root,{sourceLoader:async()=>{throw Error('Must not load excluded product');}});
  const found=await finder.inspect('alice','same',f.job.id,{listId:'devices',position:2,manufacturerPageUrl:'https://www.eupen.com/product'});assert.equal(found.state,'excluded');assert.equal(found.htmlRequests,0);
  const guarded=createDocumentAssistantService(f.root,{db:f.db,verificationService:{technical:()=>true,check:async()=>{throw Error('Excluded PDF must not be loaded');}}});
  await assert.rejects(guarded.manufacturerDocument('alice',f.job.id,{metadata:{category:'Datenblätter',title:'Kabel',sourceLabel:'Synthetischer Hersteller',reason:'Ausnahme nicht umgehen.',manufacturerPageUrl:'https://www.eupen.com/product',sourceUrl:'https://www.eupen.com/file.pdf',deviceReferences:[{listId:'devices',position:2,manufacturer:'Eupen',model:'NYM-J 3x2,5'}]}}),e=>e.apiCode==='DOCUMENTATION_MATERIAL_EXCLUDED');
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,0);assert.equal((await readJson(f.files.geraetelisten))[0].positionen.length,5);
 }finally{await f.cleanup();}
});
test('MCP-Ablauf speichert Regeln und Beleg atomar; Legacy-Schalter überschreibt explizite Regeln nicht',async()=>{
 const f=await setup();try{
  const etag=()=>store.projectDataRevision(f.root,'alice','same');
  const start=async extra=>f.request('/projects/same/workflow',{method:'POST',headers:{'If-Match':'"'+etag()+'"'},body:{jobId:f.job.id,evidence:{sourceLabel:'Synthetischer Benutzerchat',sourceQuote:'Kabel und Verbindungsklemmen diesmal berücksichtigen.'},...extra}});
  const result=await start({materialExclusions:{...none,fasteningMaterial:true}});assert.equal(result.status,200,JSON.stringify(result.data));
  let project=await readJson(f.files.projekt);assert.equal(project.assistantMaterialHistory.length,1);assert.equal(project.assistantMaterialHistory[0].source,'mcp_workflow');
  const again=await start({excludeConsumables:true});assert.equal(again.status,200);project=await readJson(f.files.projekt);assert.deepEqual(project.assistantMaterialPolicy.exclusions,{...none,fasteningMaterial:true});assert.equal(project.assistantMaterialHistory.length,1);
 }finally{await f.cleanup();}
});
test('PDF-Geräteliste blendet Material aus und erneutes Einschalten stellt die Originalpositionen wieder dar',async()=>{
 const f=await setup();try{
  const data=await require('../services/projectWorkspaceService').loadProjectWorkspace(f.root,'alice','same'),before=JSON.stringify(data.geraetelisten);
  const lists=filterExportGeraetelisten(data.geraetelisten,data.leistungsbereiche,data.projekt);assert.deepEqual(lists[0].positionen.map(r=>r.pos),[4,5]);
  const files=await require('../services/pdfService').generateGeraetelisten(f.root,data.projekt,data.geraetelisten,data.systemSettings,data.matrix,data.leistungsbereiche,data.anhaenge);
  assert.equal(files.length,1);const parsed=await require('../services/productDocumentVerificationService').extractPdf(typeof files[0]==='string'?files[0]:files[0].filePath);
  const text=parsed.pages.map(p=>p.text).join(' ');assert.match(text,/KEEP-100/);assert.ok(!text.includes('221-413')&&!text.includes('NYM-J')&&!text.includes('SCREWSECRET'));
  assert.equal(JSON.stringify(data.geraetelisten),before);data.projekt.assistantMaterialPolicy.exclusions=none;assert.equal(filterExportGeraetelisten(data.geraetelisten,data.leistungsbereiche,data.projekt)[0].positionen.length,5);
  const justCable=[{...data.geraetelisten[0],positionen:[entries[1]]}];data.projekt.assistantMaterialPolicy.exclusions=all;assert.equal(filterExportGeraetelisten(justCable,data.leistungsbereiche,data.projekt).length,0);
  assert.ok(!buildDocumentationPlan(data.matrix,justCable,[],data.leistungsbereiche,data.projekt).some(x=>x.deviceListId));
 }finally{await f.cleanup();}
});
test('Bereits vorhandener Vorschlag und manuelle Dateientscheidung bleiben trotz neuer Materialregeln erhalten',async()=>{
 const f=await setup({explicit:false});try{
  const pdf=await require('pdf-lib').PDFDocument.create();pdf.addPage().drawText('SYNTHETIC LEGACY CABLE SHEET');
  const doc=await f.assistant.propose('alice',f.job.id,{title:'Vorhandenes Kabeldatenblatt',category:'Datenblätter',sourceLabel:'Künstliche Quelle',reason:'Bestand und manuelle Freigabe schützen.',requirementIds:['cable_sheet'],deviceReferences:[{listId:'devices',position:2,manufacturer:'Eupen',model:'NYM-J 3x2,5'}]},{buffer:Buffer.from(await pdf.save()),originalName:'synthetic.pdf'});
  const rowBefore=f.db.prepare('SELECT * FROM document_proposals WHERE id=?').get(doc.id);
  await store.withProjectDataTransaction(async()=>{const project=await readJson(f.files.projekt);rules.save(project,all,{actor:'alice',source:'manual_gui',evidence:{selection:all}});await writeJson(f.files.projekt,project);});
  assert.deepEqual(f.db.prepare('SELECT * FROM document_proposals WHERE id=?').get(doc.id),rowBefore);
  // Human viewing/approval is simulated ONLY inside this artificial fixture.
  await f.assistant.content('alice',f.job.id,doc.id);f.assistant.viewed('alice',f.job.id,doc.id,doc.sha256);
  await f.assistant.approve('alice',f.job.id,doc.id,{reviewed:'on',sha256:doc.sha256,revision:store.projectDataRevision(f.root,'alice','same'),metadata:{title:doc.title,category:doc.category}});
  const files=await readJson(f.files.anhaenge);assert.equal(files.length,1);assert.equal(files[0].export,true);assert.equal(f.assistant.get('alice',f.job.id).documents[0].state,'approved');
  const lists=await readJson(f.files.geraetelisten);assert.ok(lists[0].positionen.find(r=>r.pos===2).datenblattId);
 }finally{await f.cleanup();}
});
test('GUI zeigt alle Materialgruppen und speichert mit CSRF/Version, auch ohne Auftrag',async()=>{
 const f=await setup({explicit:false,noJob:true});try{
  const cookies=new Map();const browser=async(route,options={})=>{const r=await fetch(f.base+route,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of r.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return r;};
  let html=await(await browser('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];assert.equal((await browser('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:f.password,_csrf:csrf})})).status,302);
  html=await(await browser('/assistent')).text();assert.match(html,/Verbindungsklemmen \(z\. B\. WAGO\)/);assert.match(html,/Kabel und Leitungen/);assert.match(html,/Befestigungsmaterial/);
  for(const key of rules.keys)assert.match(html,new RegExp('name="'+key+'"'));assert.doesNotMatch(html,/name="manual_consumable"/);
  csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];const revision='"'+store.projectDataRevision(f.root,'alice','same')+'"',before=await readJson(f.files.geraetelisten);
  assert.equal((await browser('/assistent/materialregeln',{method:'POST',body:new URLSearchParams({projectId:'same',revision})})).status,403);
  const r=await browser('/assistent/materialregeln',{method:'POST',body:new URLSearchParams({_csrf:csrf,projectId:'same',revision,materialPolicyFormVersion:'2',connectionTerminals:'on',cablesAndWires:'on',fasteningMaterial:'on'})});assert.equal(r.status,302);
  const project=await readJson(f.files.projekt);assert.deepEqual(project.assistantMaterialPolicy.exclusions,{...all,distributionTerminals:false});assert.equal(project.assistantMaterialHistory[0].source,'manual_gui');assert.deepEqual(await readJson(f.files.geraetelisten),before);
  assert.equal((await browser('/assistent/materialregeln',{method:'POST',body:new URLSearchParams({_csrf:csrf,projectId:'same',revision})})).status,412);
 }finally{await f.cleanup();}
});
