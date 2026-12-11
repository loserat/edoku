const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path');
const { PDFDocument } = require('pdf-lib');
const bk = require('../services/betriebskarteiService');
const { renderBetriebskartei } = require('../services/betriebskarteiPdfService');
const { buildDocumentationPlan } = require('../services/documentationPlanService');
const matrix = [
  {id:'cards',kapitel:'1',titel:'Betriebskarteien',dokumenttyp:'Kapitel',aktiv:true,export:true,sortierung:1000},
  {id:'card-list',kapitel:'1.1',titel:'BK 01 Wartung / Prüfungen',dokumenttyp:'Betriebskartei',formularart:'Tabelle',aktiv:true,export:true,sortierung:1010},
  {id:'card-detail',kapitel:'1.2',titel:'BK 02 Anlagenbeschreibung',dokumenttyp:'Betriebskartei',formularart:'Text',aktiv:true,export:true,sortierung:1020},
  {id:'description',kapitel:'5',titel:'Anlagenbeschreibung und Betrieb',dokumenttyp:'Anlagenbeschreibung',formularart:'Text',aktiv:true,export:true,sortierung:5000}
];
function sample() {
  return bk.parseBetriebskarteien({ gemeinsam:{dienststelle:'Künstliche Bauverwaltung',verwaltung:'Künstlicher Nutzer',liegenschaft:'Testhalle',emis:'EM-TEST',linfos:'LI-TEST',stand:'11.12.2026'}, anlagen:[{id:'plant-a',nummer:'A-01',name:'Künstliche Energieversorgung',anzahl:'1',bauart:'Testanlage',montagefirma:'Künstliche Montagefirma',aufgaben:[{id:'task-a',bezeichnung:'Künstliche Prüftätigkeit',prueffrist:'Projektspezifisch festgelegt',pruefstelle:'Benannte Fachstelle',wartungsfrist:'Separat festgelegt',wartungsstelle:'Benannter Dienst'}]}] });
}
async function pdfText(bytes) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({data:new Uint8Array(bytes),useSystemFonts:true});
  try { const pdf = await task.promise; const pages=[]; for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);pages.push({text:(await page.getTextContent()).items.map(item=>item.str).join(' '),items:(await page.getTextContent()).items});} return pages; }
  finally { await task.destroy(); }
}

test('Gemeinsame Daten bleiben projektbezogen; Fristen, Rollen und Inbetriebnahme werden nicht erfunden', () => {
  const original={liegenschaft:'Testhalle',auftraggeber:'Anderer Auftraggeber',ortDatum:'01.01.1900',custom:{keep:true}};
  const before=JSON.stringify(original), data=bk.dataForProject(original);
  assert.equal(data.gemeinsam.liegenschaft,'Testhalle');assert.equal(data.gemeinsam.dienststelle,'');assert.equal(data.gemeinsam.verwaltung,'');assert.equal(data.anlagen.length,0);assert.equal(JSON.stringify(original),before);
  const value=sample();assert.equal(value.anlagen[0].inbetriebnahme,'');assert.equal(value.anlagen[0].baujahr,'');assert.equal(value.anlagen[0].aufgaben[0].gesetzlich,false);
});
test('Doppelte Anlagen-Nummern, fremde Felder und unzulässige Mengen werden abgewiesen; neue Eingaben überschreiben keine Altdaten', () => {
  const data=sample();data.anlagen.push({...data.anlagen[0],id:'plant-b'});assert.throws(()=>bk.parseBetriebskarteien(data),/eigene Anlagen-Nr/);
  assert.throws(()=>bk.parseBetriebskarteien({...sample(),approved:true}),/prüfen/);
  const negative=sample();negative.anlagen[0].anzahl='-1';assert.throws(()=>bk.parseBetriebskarteien(negative),/positive Zahl/);
  assert.throws(()=>bk.assertPrintable(bk.dataForProject({})),/mindestens eine Anlage/);
  const legal=sample();legal.anlagen[0].aufgaben[0].gesetzlich=true;assert.throws(()=>bk.assertPrintable(legal),/Grundlage/);
});
test('BK02 bleibt von der langen Anlagenbeschreibung getrennt, auch nach Import und bei dynamischen Kapiteln', () => {
  const attachments=[{id:'original',category:'Betriebskarteien',matrixDocumentId:'card-detail',mimeType:'application/pdf',export:true,title:'Original'}];
  const plan=buildDocumentationPlan(matrix,[],attachments);
  assert.equal(bk.targets(matrix,plan).length,2);assert.equal(bk.bkKind(matrix[3]),null);
  const ref=bk.descriptionReference(plan,matrix);assert.match(ref,/Anlagenbeschreibung und Betrieb/);assert.ok(!ref.includes('BK 02'));
  const target=bk.targets(matrix,plan).find(v=>v.kind==='bk02');assert.equal(target.id,'card-detail');assert.equal(target.chapter,plan.find(v=>v.matrixId==='card-detail').displayKapitel);
  assert.throws(()=>bk.resolveTarget(matrix,{matrixDocumentId:'description'}),/aktive BK01/);
});
test('Bewusstes Einrichten ergänzt fehlende Ziele ohne alte Kapitel, Bezüge oder Titel umzuschreiben', () => {
  const original=[matrix[0],matrix[3],{id:'custom',kapitel:'1.1',titel:'Vorhandenes Original',dokumenttyp:'Nachweis',aktiv:true,export:true,custom:{keep:true}}];
  const before=JSON.stringify(original), configured=bk.configureTargets(original);
  assert.equal(JSON.stringify(original),before);for(const row of original)assert.deepEqual(configured.find(v=>v.id===row.id),row);
  assert.equal(bk.targets(configured).length,2);assert.equal(new Set(configured.map(v=>v.kapitel)).size,configured.length);assert.deepEqual(bk.configureTargets(configured),configured);
  const empty=bk.configureTargets([]);assert.equal(bk.targets(empty).length,2);assert.throws(()=>bk.configureTargets([...matrix,{...matrix[1],id:'duplicate'}]),/Mehrere BK01/);
});
test('BK01 enthält alle Aufgaben; BK02 verwendet dieselbe Anlagen-Nr. und tatsächliche Kapitelverweise', async () => {
  const data=sample();data.anlagen[0].aufgaben.push({...data.anlagen[0].aufgaben[0],id:'task-b',bezeichnung:'Zweite Aufgabe'});
  const original=JSON.stringify(data), project={projektname:'Künstliches BK-Projekt',projektnummer:'BK-TEST'};
  const one=await pdfText(await renderBetriebskartei({data,kind:'bk01',project,chapter:'2.1'}));
  assert.match(one.map(p=>p.text).join(' '),/Zweite Aufgabe/);assert.match(one[0].text,/A-01/);assert.match(one[0].text,/Benannte Fachstelle/);
  const two=await pdfText(await renderBetriebskartei({data,kind:'bk02',project,chapter:'2.2',description:'Kapitel 7.3: Funktionsbeschreibung'}));
  assert.equal(two.length,1);assert.match(two[0].text,/A-01/);assert.match(two[0].text,/Kapitel 7.3/);assert.match(two[0].text,/gleiche Anlagen-Nr/);assert.ok(!two[0].text.includes('2026 Baujahr'));assert.equal(JSON.stringify(data),original);
  assert.ok(!two[0].text.includes('EINZELPRÜFUNG'));assert.ok(!two[0].text.includes('ENTWURF'));
});
test('Mehrere Anlagen erzeugen getrennte BK02-Karten; lange Zellen bleiben vollständig innerhalb der Seiten', async () => {
  const data=sample();data.anlagen.push({...data.anlagen[0],id:'plant-b',nummer:'B-02',name:'Zweite Testanlage'});
  const normal=await pdfText(await renderBetriebskartei({data,kind:'bk02'}));assert.equal(normal.length,2);assert.match(normal[0].text,/A-01/);assert.match(normal[1].text,/B-02/);
  data.anlagen[0].bemerkungen=('Langer künstlicher Anlagenhinweis mit eigenem Inhalt. ').repeat(34)+'ENDELANGTEXT';
  const long=await pdfText(await renderBetriebskartei({data,kind:'bk02'}));assert.match(long.map(p=>p.text).join(' '),/ENDELANGTEXT/);
  for(const page of long)for(const item of page.items)if(item.str.trim())assert.ok(item.transform[5]>=35&&item.transform[5]<820,`${item.str}: ${item.transform[5]}`);
});

async function login(f, email='alice') {
  const cookies=new Map();
  const request=async(url, options={})=>{const response=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return response;};
  const html=await(await request('/login')).text(),csrf=html.match(/name="csrf-token" content="([^"]+)"/)[1];
  assert.equal((await request('/login',{method:'POST',body:new URLSearchParams({_csrf:csrf,email,password:f.password})})).status,302);
  return request;
}
test('GUI speichert gemeinsam mit Versionsschutz, liefert echte Vorschau und zwei eindeutige offene PDF-Vorschläge; alte Anhänge bleiben unverändert', async () => {
  const { fixture }=require('./helpers/integrationFixture'), {writeJson,readJson}=require('../services/jsonService'), {dataFilesForProject}=require('../services/projectArchiveService');
  const f=await fixture({setup:async({root})=>{await writeJson(dataFilesForProject(root,'alice','same').dokumentenmatrix,[matrix[0],matrix[3]]);}});
  try {
    const request=await login(f),html=await(await request('/projekt/betriebskarteien')).text();assert.match(html,/Gemeinsame Kopfdaten/);assert.match(html,/BK01 Vorschau/);
    const csrf=html.match(/name="csrf-token" content="([^"]+)"/)[1];let revision=html.match(/name="edoku-project-revision" content="([^"]+)"/)[1];const oldRevision=revision;
    const post=async(route,body,rev=revision)=>request(route,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json','X-CSRF-Token':csrf,'X-Project-Revision':rev},body:JSON.stringify(body)});
    assert.match(html,/BK01 und BK02 einrichten/);
    const configured=await post('/projekt/betriebskarteien/einrichten',{});assert.equal(configured.status,200);revision=(await configured.json()).projectDataRevision;
    const files=dataFilesForProject(f.root,'alice','same'),before=await readJson(files.projekt),attachments=await readJson(files.anhaenge);
    const response=await post('/projekt/betriebskarteien',{data:sample()});assert.equal(response.status,200);revision=(await response.json()).projectDataRevision;
    const saved=await readJson(files.projekt);assert.deepEqual(saved.custom,before.custom);assert.deepEqual(saved.betriebskarteien,sample());assert.equal((await post('/projekt/betriebskarteien',{data:sample()},oldRevision)).status,409);
    const pdf=await request('/projekt/betriebskarteien/vorschau?art=bk02');assert.equal(pdf.status,200);assert.equal((await PDFDocument.load(await pdf.arrayBuffer())).getPageCount(),1);
    assert.equal((await post('/projekt/betriebskarteien/vorschlagen',{art:'bk01'})).status,200);
    const duplicate=await post('/projekt/betriebskarteien/vorschlagen',{art:'bk01'});assert.equal(duplicate.status,200);assert.match((await duplicate.json()).message,/bereits/);
    assert.equal((await post('/projekt/betriebskarteien/vorschlagen',{art:'bk02'})).status,200);
    const {createDocumentAssistantService}=require('../services/documentAssistantService');const service=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});const job=service.list('alice','same')[0],documents=service.get('alice',job.id).documents;
    assert.equal(documents.length,2);assert.ok(documents.every(v=>v.state==='pending'&&v.category==='Betriebskarteien'));const configuredMatrix=await readJson(files.dokumentenmatrix);assert.deepEqual(new Set(documents.map(v=>v.matrixDocumentId)),new Set(bk.targets(configuredMatrix).map(v=>v.id)));assert.deepEqual(configuredMatrix.find(v=>v.id===matrix[3].id),matrix[3]);assert.deepEqual(await readJson(files.anhaenge),attachments);
    const review=await(await request('/assistent/auftraege/'+job.id+'/dateien/'+documents[0].id)).text();assert.match(review,/Betriebskartei im Export/);assert.ok(review.includes(documents[0].matrixDocumentId+'"'));
    const readOnly=await login(f,'viewer'),viewerPage=await(await readOnly('/projekt/betriebskarteien')).text();const viewerCsrf=viewerPage.match(/name="csrf-token" content="([^"]+)"/)[1];assert.equal((await readOnly('/projekt/betriebskarteien',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':viewerCsrf,'X-Project-Revision':viewerPage.match(/name="edoku-project-revision" content="([^"]+)"/)[1]},body:JSON.stringify({data:sample()})})).status,403);
  } finally {await f.cleanup();}
});
test('Synthetische manuelle Einzelprüfung bindet BK01/BK02 an ihr Kapitel, erhält alte Dateien und ersetzt erst nach Sichtung',async()=>{
  const {fixture}=require('./helpers/integrationFixture'),{writeJson,readJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService'),store=require('../services/projectDataStoreService');
  const f=await fixture({setup:async({root})=>{await writeJson(dataFilesForProject(root,'alice','same').dokumentenmatrix,matrix);await writeJson(dataFilesForProject(root,'alice','same').anhaenge,[{id:'old-card',matrixDocumentId:'card-detail',category:'Betriebskarteien',mimeType:'application/pdf',export:true,custom:'Original erhalten'}]);}});
  try {
    const {createDocumentAssistantService}=require('../services/documentAssistantService');const service=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification}),job=service.create('alice','same',{instruction:'Künstlicher BK-Einzelfreigabetest ohne echte Projektdaten.'});
    const bytes=await renderBetriebskartei({data:sample(),kind:'bk02'}),proposal=await service.propose('alice',job.id,{title:'BK02 Test',category:'Betriebskarteien',matrixDocumentId:'card-detail',sourceLabel:'Künstlicher Test',reason:'Nur isolierte Einzelprüfung testen.'},{buffer:bytes,originalName:'bk02.pdf'});
    const approval={reviewed:'on',sha256:proposal.sha256,revision:store.projectDataRevision(f.root,'alice','same'),metadata:{title:proposal.title,category:proposal.category,matrixDocumentId:'card-detail'}};
    await assert.rejects(service.approve('alice',job.id,proposal.id,approval),{status:409});
    service.viewed('alice',job.id,proposal.id,proposal.sha256);await service.approve('alice',job.id,proposal.id,approval);
    const attachments=await readJson(dataFilesForProject(f.root,'alice','same').anhaenge);assert.equal(attachments.length,2);assert.equal(attachments[0].custom,'Original erhalten');assert.equal(attachments[0].export,false);assert.equal(attachments[1].matrixDocumentId,'card-detail');assert.equal(attachments[0].replacedByAttachmentId,attachments[1].id);
    const plan=buildDocumentationPlan(matrix,[],attachments);assert.equal(plan.filter(v=>v.matrixId==='card-detail').length,1);assert.equal(plan.find(v=>v.matrixId==='card-detail').attachmentId,attachments[1].id);assert.equal(bk.targets(matrix,plan).length,2);
    await assert.rejects(service.propose('alice',job.id,{title:'Falscher Zieltyp',category:'Betriebskarteien',matrixDocumentId:'description',sourceLabel:'Künstlicher Test',reason:'Darf nicht ins falsche Kapitel.'},{buffer:bytes,originalName:'wrong.pdf'}),/aktive BK01/);
  }finally{await f.cleanup();}
});
