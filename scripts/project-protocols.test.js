const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {PDFDocument}=require('pdf-lib');
const {protocolTargets,resolveProtocolTarget,assertProtocolPdf}=require('../services/projectProtocolService');
const {generateDeckblaetter,generateFormularPdfs,generateInhaltsverzeichnis}=require('../services/pdfService');
const {buildDocumentationPlan}=require('../services/documentationPlanService');
const {buildExportliste,prepareFinalExport}=require('../services/exportService');
const settings={lizenz:{brandingAktiv:false},ersteller:{firma:'Muster Elektro',anschrift:'Musterweg 1\n12345 Musterstadt'}};
const project={projektname:'Künstliches Protokollprojekt',projektnummer:'PROTO-TEST',auftraggeber:'Muster Auftraggeber',liegenschaft:'Testhalle',baumassnahme:'Sanierung',ortDatum:'01.01.1900'};
const matrix=[{id:'accept',kapitel:'8',titel:'Abnahme',dokumenttyp:'Kapitel',ebene:1,aktiv:true,export:true,sortierung:8000},{id:'train',kapitel:'9',titel:'Einweisung',dokumenttyp:'Kapitel',ebene:1,aktiv:true,export:true,sortierung:9000}];
async function text(file){const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');const t=getDocument({data:new Uint8Array(await fs.readFile(file)),useSystemFonts:true});try{const p=await t.promise;let out='';for(let i=1;i<=p.numPages;i++)out+=(await(await p.getPage(i)).getTextContent()).items.map(v=>v.str).join(' ')+'\n';return out;}finally{await t.destroy();}}
async function original(file,word='KÜNSTLICHES UNTERSCHRIEBENES ORIGINAL'){const p=await PDFDocument.create();p.addPage().drawText(word,{x:40,y:700,size:12});await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,await p.save());}

test('Protokolle befüllen bekannte Projektdaten, lassen Ausführungsdatum und Signaturen offen und verwenden keine allgemeinen Projekttermine',async()=>{
const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-protocol-'));
try{
 const files=await generateDeckblaetter(root,project,matrix,settings,[],[],{aktiv:['Elektroinstallation']});assert.equal(files.length,2);
 for(const f of files){const s=await text(f);for(const v of ['ENTWURF','Muster Elektro','Musterstadt','Muster Auftraggeber','PROTO-TEST','Testhalle','Offen','Unterschrift'])assert.ok(s.includes(v),v);assert.ok(!s.includes('01.01.1900'),'Kein erfundenes Ereignisdatum aus allgemeinem Projektfeld');assert.equal((await PDFDocument.load(await fs.readFile(f))).getPageCount(),2);}
 assert.match(await text(files[0]),/Vorbehalte/);assert.match(await text(files[0]),/Vertragsstrafe/);assert.match(await text(files[1]),/Behandelte Themen/);
 const sourceBefore=JSON.stringify({project,settings,matrix});await generateDeckblaetter(root,project,matrix,settings);assert.equal(JSON.stringify({project,settings,matrix}),sourceBefore);
}finally{await fs.rm(root,{recursive:true,force:true});}
});

test('Aktive fachliche Protokolle erhalten eigene Formulare; Hauptkapitel werden nicht zusätzlich als allgemeines Protokoll dupliziert',async()=>{
const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-protocol-fields-'));
try{
 const m=[...matrix,{id:'accept-elec',kapitel:'8.1',titel:'Elektro-Abnahme',dokumenttyp:'Abnahmeprotokoll',ebene:2,aktiv:true,export:true,sortierung:8010,leistungsbereich:'Elektroinstallation'},{id:'train-elec',kapitel:'9.1',titel:'Elektro-Einweisung',dokumenttyp:'Einweisungsprotokoll',ebene:2,aktiv:true,export:true,sortierung:9010,leistungsbereich:'Elektroinstallation'}];
 const files=await generateFormularPdfs(root,project,m,{aktiv:['Elektroinstallation']},{},[],{},settings);assert.equal(files.length,2);for(const f of files)assert.match(await text(f),/ENTWURF/);
 const custom=await generateFormularPdfs(root,project,m,{aktiv:['Elektroinstallation']},{},[],{abnahme:{leistungsbereichFormulare:{Elektroinstallation:{erzeugen:true,text:'Künstlicher individuell gepflegter Protokollhinweis'}}}},settings);assert.match(await text(custom.find(f=>f.includes('VOB_Abnahme'))),/individuell gepflegter Protokollhinweis/);
 const suppressed=await generateFormularPdfs(root,project,m,{aktiv:['Elektroinstallation']},{},[],{abnahme:{leistungsbereichFormulare:{Elektroinstallation:{erzeugen:false,text:'Nicht drucken'}}}},settings);assert.equal(suppressed.length,1);assert.ok(suppressed[0].includes('Einweisungsprotokoll'));
 const covers=await generateDeckblaetter(root,project,m,settings);for(const f of covers)assert.doesNotMatch(await text(f),/ENTWURF/);
 assert.equal(protocolTargets(m).length,2);assert.equal(resolveProtocolTarget(m,{category:'Abnahmeprotokolle'}),'accept-elec');
 assert.throws(()=>resolveProtocolTarget([...m,{...m[2],id:'accept-other',kapitel:'8.2'}],{category:'Abnahmeprotokolle'}),{status:400});
 assert.throws(()=>resolveProtocolTarget(m,{category:'Abnahmeprotokolle',matrixDocumentId:'train-elec'}),{status:400});assert.throws(()=>assertProtocolPdf('Abnahmeprotokolle','image/png'),{status:415});
}finally{await fs.rm(root,{recursive:true,force:true});}
});

test('Zugeordnete Original-PDF ersetzt den Entwurf vollständig; Bytes und sichtbare Signatur bleiben bei Regeneration und Export erhalten',async()=>{
const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-protocol-original-'));
try{
 await generateDeckblaetter(root,project,matrix,settings);
 const file=path.join(root,'storage/original-signiert.pdf');await original(file);const bytes=await fs.readFile(file);
 const attachments=[{id:'signed',category:'Abnahmeprotokolle',title:'Unterschriebenes Original',mimeType:'application/pdf',relativePath:'storage/original-signiert.pdf',export:true}];
 const technical={id:'technical',kapitel:'8.1',titel:'Technische Blitzschutzbescheinigung',dokumenttyp:'Abnahmebescheinigung',ebene:2,aktiv:true,export:true,sortierung:8010};
 const extended=[...matrix,technical],withChild=buildDocumentationPlan(extended,[],attachments);assert.equal(withChild.filter(e=>e.matrixId==='accept').length,1);assert.equal(withChild.find(e=>e.matrixId==='accept').attachmentId,'signed');assert.equal(withChild.find(e=>e.matrixId==='technical').parentId,'attachment-signed');assert.deepEqual(protocolTargets(extended).map(t=>t.id),['accept','train'],'Technische Bescheinigung darf kein VOB-Formular werden');
 const multiple=buildDocumentationPlan(extended,[],[...attachments,{...attachments[0],id:'signed2'}]);assert.equal(multiple.filter(e=>e.attachmentId).length,2);assert.ok(!multiple.some(e=>e.id==='accept'&&e.requiresFile),'Bei mehreren Originalen kein generiertes Ersatzdeckblatt');assert.equal(new Set(multiple.map(e=>e.displayKapitel)).size,multiple.length);assert.equal(require('../services/documentationPlanService').numberMatrixForExport(extended,[],[...attachments,{...attachments[0],id:'signed2'}]).find(e=>e.id==='accept').displayKapitel,multiple.find(e=>e.id==='accept').displayKapitel);
 const plan=buildDocumentationPlan(matrix,[],attachments);assert.equal(plan.filter(e=>e.matrixId==='accept').length,1);assert.equal(plan.find(e=>e.matrixId==='accept').attachmentId,'signed');
 const generated=await generateFormularPdfs(root,project,matrix,{},{},[],{},settings,[],attachments);assert.equal(generated.length,0);
 const covers=await generateDeckblaetter(root,project,matrix,settings,[],attachments);assert.equal(covers.length,1);assert.match(await text(covers[0]),/Einweisungsprotokoll/);
 await generateInhaltsverzeichnis(root,project,matrix,settings,[],attachments);
 const exportPath=path.join(root,'data/exportliste.json');await fs.mkdir(path.dirname(exportPath),{recursive:true});
 const entries=await buildExportliste(root,project,matrix,exportPath,[],attachments);const selected=entries.find(e=>e.matrixId==='accept');assert.equal(selected.attachmentId,'signed');assert.equal(selected.dateipfad,'storage/original-signiert.pdf');assert.equal(selected.quelle,'import');
 const output=await prepareFinalExport(root,project,matrix,exportPath,{anhaenge:attachments,systemSettings:settings});assert.match(await text(output.completePdfPath),/KÜNSTLICHES UNTERSCHRIEBENES ORIGINAL/);assert.deepEqual(await fs.readFile(file),bytes);
 const absent=[{...attachments[0],relativePath:'storage/fehlt.pdf'}];const missing=await buildExportliste(root,project,matrix,exportPath,[],absent);assert.equal(missing.find(e=>e.matrixId==='accept').status,'fehlt','Fehlendes Original darf nicht still durch Entwurf ersetzt werden');
 const disabled=[{...attachments[0],export:false}];assert.ok(!buildDocumentationPlan(matrix,[],disabled).find(e=>e.attachmentId==='signed'));assert.equal(buildDocumentationPlan(matrix,[],disabled).find(e=>e.matrixId==='accept').id,'accept');
}finally{await fs.rm(root,{recursive:true,force:true});}
});

test('GUI-Upload und MCP-Vorschlag nutzen Zielprotokolle; offene Vorschläge ersetzen keine Vorlage vor der manuellen Einzelprüfung',async()=>{
const {fixture}=require('./helpers/integrationFixture'),{writeJson,readJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService'),store=require('../services/projectDataStoreService');
const f=await fixture({setup:async({root})=>{await writeJson(dataFilesForProject(root,'alice','same').dokumentenmatrix,matrix);}});
try{
 const files=dataFilesForProject(f.root,'alice','same'),cookies=new Map();
 const request=async(url,options={})=>{const response=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return response;};
 let html=await(await request('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];assert.equal((await request('/login',{method:'POST',body:new URLSearchParams({_csrf:csrf,email:'alice',password:f.password})})).status,302);
 html=await(await request('/anhaenge?kategorie=Abnahmeprotokolle')).text();assert.match(html,/Protokoll im Export/);assert.match(html,/value="accept" selected/);csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
 const pdf=await PDFDocument.create();pdf.addPage().drawText('ARTIFICIAL SIGNATURE ORIGINAL');const bytes=Buffer.from(await pdf.save());
 const form=new FormData();for(const[k,v]of Object.entries({_csrf:csrf,_projectRevision:html.match(/name="_projectRevision" value="([^"]+)"/)[1],matrixDocumentId:'accept',title:'Künstliches Original'}))form.append(k,v);form.append('file',new Blob([bytes],{type:'application/pdf'}),'original.pdf');
 const uploaded=await request('/anhaenge/upload?kategorie=Abnahmeprotokolle',{method:'POST',body:form});assert.equal(uploaded.status,302);
 let attachments=await readJson(files.anhaenge,[]);assert.equal(attachments.length,1);assert.equal(attachments[0].matrixDocumentId,'accept');assert.deepEqual(await fs.readFile(path.join(f.root,attachments[0].relativePath)),bytes);
 const {createDocumentAssistantService}=require('../services/documentAssistantService');const service=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});const job=service.create('alice','same',{instruction:'Künstlicher Protokolltest mit unveränderter manueller Einzelprüfung.'});
 const proposal=await service.propose('alice',job.id,{title:'Einweisung Original',category:'Einweisungsprotokolle',matrixDocumentId:'train',sourceLabel:'Künstliche Testdatei',reason:'Manuelle Übernahme und Zuordnung prüfen.'},{buffer:bytes,originalName:'einweisung.pdf'});assert.equal(proposal.state,'pending');
 attachments=await readJson(files.anhaenge,[]);assert.equal(attachments.length,1);assert.equal(buildDocumentationPlan(matrix,[],attachments).find(e=>e.matrixId==='train').attachmentId,undefined);
 const review=await(await request('/assistent/auftraege/'+job.id+'/dateien/'+proposal.id)).text();assert.match(review,/name="matrixDocumentId"/);assert.match(review,/value="train"[^>]* selected/);
 const approval={reviewed:'on',sha256:proposal.sha256,revision:store.projectDataRevision(f.root,'alice','same'),metadata:{title:proposal.title,category:proposal.category,matrixDocumentId:'train'}};
 await assert.rejects(service.approve('alice',job.id,proposal.id,approval),{status:409});
 service.viewed('alice',job.id,proposal.id,proposal.sha256);await service.approve('alice',job.id,proposal.id,approval);
 attachments=await readJson(files.anhaenge,[]);assert.equal(attachments.length,2);assert.equal(attachments[1].matrixDocumentId,'train');assert.equal(buildDocumentationPlan(matrix,[],attachments).find(e=>e.matrixId==='train').attachmentId,attachments[1].id);
 const changedPdf=await PDFDocument.create();changedPdf.addPage().drawText('CATEGORY SWITCH ORIGINAL');const other=await service.propose('alice',job.id,{title:'Nach Sichtung anders zugeordnet',category:'Einweisungsprotokolle',matrixDocumentId:'train',sourceLabel:'Künstliche Testdatei',reason:'Explizite Benutzerkorrektur der Protokollart ohne Übernahme des alten Agentenziels prüfen.'},{buffer:Buffer.from(await changedPdf.save()),originalName:'anderes-protokoll.pdf'});
 service.viewed('alice',job.id,other.id,other.sha256);await service.approve('alice',job.id,other.id,{reviewed:'on',sha256:other.sha256,revision:store.projectDataRevision(f.root,'alice','same'),metadata:{title:other.title,category:'Abnahmeprotokolle'}});
 attachments=await readJson(files.anhaenge,[]);assert.equal(attachments.length,3);assert.equal(attachments[2].matrixDocumentId,'accept','Benutzerkategorie muss Vorrang vor altem Agentenziel haben');assert.deepEqual(await fs.readFile(path.join(f.root,attachments[0].relativePath)),bytes);
 assert.deepEqual(await fs.readFile(path.join(f.root,'storage/users/alice/projects/same/data/projekt.json')),f.original);
}finally{await f.cleanup();}
});
