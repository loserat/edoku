const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), os = require('node:os');
const { PDFDocument } = require('pdf-lib');
const { generateGeraetelisten, generateInhaltsverzeichnis } = require('../services/pdfService');
const { buildExportliste } = require('../services/exportService');
const { buildDocumentationPlan, filterExportGeraetelisten } = require('../services/documentationPlanService');
const { deviceDatasheetReferences } = require('../services/deviceDatasheetReferenceService');
const area = 'Elektroinstallation / DIN VDE 0100';
const project = { projektname: 'Synthetische Kapitelprüfung', projektnummer: 'CHAPTER-TEST' };
const settings = { lizenz: { brandingAktiv: false } }, areas = { aktiv: [area] };
const matrix = [{ id:'devices',kapitel:'6',titel:'Gerätelisten',aktiv:true,export:true,dokumenttyp:'Kapitel' },{ id:'sheets',kapitel:'7',titel:'Produkt-Datenblätter',aktiv:true,export:true,dokumenttyp:'Kapitel' }];
async function fixture(run) {
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-sheet-chapters-'));
 try {
  const doc=await PDFDocument.create();doc.addPage();await fs.writeFile(path.join(root,'original.pdf'),await doc.save());
  const rows=[{pos:1,hersteller:'Muster',typ:'A-1',datenblattId:'a',bemerkung:'PRIVATE-RESEARCH'},{pos:2,hersteller:'Muster',typ:'A-2',datenblattId:'a'},{pos:3,hersteller:'Muster',typ:'B-1',datenblattId:'b'},{pos:4,hersteller:'Muster',typ:'Ohne'}];
  const lists=[{id:'devices',kapitel:'6.1',titel:'Geräte',leistungsbereich:area,aktiv:true,export:true,positionen:rows}];
  const attachments=[{id:'a',title:'Alpha Datenblatt',category:'Datenblätter',mimeType:'application/pdf',relativePath:'original.pdf',export:true,deviceReferences:rows.slice(0,2).map(row=>({listId:'devices',position:row.pos,manufacturer:row.hersteller,model:row.typ}))},{id:'b',title:'Beta Datenblatt',category:'Datenblätter',mimeType:'application/pdf',relativePath:'original.pdf',export:true}];
  const plan=()=>buildDocumentationPlan(matrix,lists,attachments,areas,project);
  const refs=()=>deviceDatasheetReferences(root,project,plan(),filterExportGeraetelisten(lists,areas,project),attachments);
  await run({root,rows,lists,attachments,plan,refs});
 }finally{await fs.rm(root,{recursive:true,force:true});}
}
async function pdfText(file) {
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');const task=getDocument({data:new Uint8Array(await fs.readFile(file)),useSystemFonts:true});
 try { const doc=await task.promise;let text='';for(let i=1;i<=doc.numPages;i++)text+=(await (await doc.getPage(i)).getTextContent()).items.map(x=>x.str||'').join(' ')+'\n';return text; }finally{await task.destroy();}
}

test('Geräte-PDF verweist wie das Inhaltsverzeichnis auf das wirkliche Datenblattkapitel, gemeinsame Originale und manuelle Altbezüge',async()=>fixture(async({root,lists,attachments,plan,refs})=>{
 const before=JSON.stringify({lists,attachments}),expected=plan().filter(x=>x.attachmentId);
 const result=(await refs()).get('devices');assert.deepEqual(result.chapters,[expected.find(x=>x.attachmentId==='a').displayKapitel,expected.find(x=>x.attachmentId==='a').displayKapitel,expected.find(x=>x.attachmentId==='b').displayKapitel,'']);
 const [file]=await generateGeraetelisten(root,project,lists,settings,matrix,areas,attachments);const text=await pdfText(file);
 assert.match(text,/Datenblatt/);assert.match(text,/Kapitel/);for(const node of expected)assert.ok(text.includes(node.displayKapitel));assert.ok(!text.includes('PRIVATE-RESEARCH'));
 const [toc]=await generateInhaltsverzeichnis(root,project,matrix,settings,lists,attachments,areas);const tocText=await pdfText(toc);for(const node of expected)assert.ok(tocText.includes(node.displayKapitel)&&tocText.includes(node.titel));
 assert.equal(JSON.stringify({lists,attachments}),before);
 const entries=await buildExportliste(root,project,matrix,path.join(root,'export.json'),[],attachments,lists,areas);assert.equal(entries.find(x=>x.deviceListId==='devices').status,'vorhanden');
}));

test('Umnummerierung, Verschiebung und Exportausschluss machen alte Kapitelverweise veraltet; Neuerzeugung stimmt wieder',async()=>fixture(async({root,lists,attachments,plan,refs})=>{
 const exportPath=path.join(root,'export.json');const build=()=>buildExportliste(root,project,matrix,exportPath,[],attachments,lists,areas);
 await generateGeraetelisten(root,project,lists,settings,matrix,areas,attachments);const original=(await refs()).get('devices').chapters[0];
 attachments.push({...attachments[1],id:'first',title:'000 zuerst'});assert.notEqual((await refs()).get('devices').chapters[0],original);assert.equal((await build()).find(x=>x.deviceListId==='devices').status,'veraltet');
 await generateGeraetelisten(root,project,lists,settings,matrix,areas,attachments);assert.equal((await build()).find(x=>x.deviceListId==='devices').status,'vorhanden');
 attachments[0].kapitel='11';assert.notEqual((await refs()).get('devices').chapters[0],original);assert.equal((await build()).find(x=>x.deviceListId==='devices').status,'veraltet');
 await generateGeraetelisten(root,project,lists,settings,matrix,areas,attachments);assert.equal((await build()).find(x=>x.deviceListId==='devices').status,'vorhanden');
 attachments[0].export=false;assert.equal((await refs()).get('devices').chapters[0],'');assert.equal((await build()).find(x=>x.deviceListId==='devices').status,'veraltet');
}));

test('Fehlende, defekte, interne und unfreigegebene Originale erhalten keinen Kapitelverweis',async()=>fixture(async({root,attachments,refs})=>{
 for(const change of [{relativePath:'missing.pdf'},{relativePath:'bad.pdf'},{category:'Bedienungsanleitungen'},{assistantProvenance:{jobId:'synthetic-pending'}},{assistantProvenance:{projectDocument:{scope:'internal'},approvedAt:'2026-01-01'}}]){
  const original=structuredClone(attachments[0]);await fs.writeFile(path.join(root,'bad.pdf'),'not a PDF');Object.assign(attachments[0],change);assert.equal((await refs()).get('devices').chapters[0],'',JSON.stringify(change));attachments[0]=original;
 }
}));

test('Geänderte Typen und Varianten, fremde oder doppelte Artikelbezüge werden nicht als Datenblatt bestätigt',async()=>fixture(async({rows,attachments,refs})=>{
 rows[0].typ='Falscher Typ';assert.equal((await refs()).get('devices').chapters[0],'');assert.ok((await refs()).get('devices').chapters[1]);rows[0].typ='A-1';
 attachments[0].deviceReferences[0].variant='andere Variante';assert.equal((await refs()).get('devices').chapters[0],'');delete attachments[0].deviceReferences[0].variant;
 attachments[0].deviceReferences.push({...attachments[0].deviceReferences[0]});assert.equal((await refs()).get('devices').chapters[0],'');
}));

test('Entfernte oder defekte Datei macht die zuvor gültige Geräte-PDF veraltet; keine Datenmutation',async()=>fixture(async({root,lists,attachments,refs})=>{
 const before=JSON.stringify({lists,attachments});await generateGeraetelisten(root,project,lists,settings,matrix,areas,attachments);await fs.unlink(path.join(root,'original.pdf'));assert.ok((await refs()).get('devices').chapters.every(x=>!x));
 const entries=await buildExportliste(root,project,matrix,path.join(root,'export.json'),[],attachments,lists,areas);assert.equal(entries.find(x=>x.deviceListId==='devices').status,'veraltet');assert.equal(JSON.stringify({lists,attachments}),before);
}));

test('Ausgeschlossene Materialien bleiben aus Geräte-PDF und Referenzprojektion, gespeicherte Zuordnungen bleiben',async()=>fixture(async({root,rows,lists,attachments,plan})=>{
 rows[0].typ='Abzweigdose A-1';const excluded={...project,assistantMaterialPolicy:{version:3,exclusions:{...require('../services/documentationMaterialPolicy').newProjectExclusions,junctionBoxes:true}}};
 const before=JSON.stringify(lists),filtered=filterExportGeraetelisten(lists,areas,excluded);assert.ok(filtered[0].positionen.length<rows.length);
 const result=await deviceDatasheetReferences(root,excluded,plan(),filtered,attachments);assert.equal(result.get('devices').chapters.length,filtered[0].positionen.length);assert.equal(JSON.stringify(lists),before);
}));
