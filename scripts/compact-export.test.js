const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), os = require('node:os');
const { PDFDocument } = require('pdf-lib');
const pdf = require('../services/pdfService');
const { mergeFormTemplates, statementsForKonformitaet } = require('../services/formTemplateService');
const { buildDocumentationPlan } = require('../services/documentationPlanService');
const { createDefaultDocumentMatrix } = require('../services/documentMatrixDefaults');
const area = 'Elektroinstallation / DIN VDE 0100';
const project = { projektname: 'Synthetische Exportprüfung', projektnummer: 'COMPACT-TEST', auftraggeber: 'Muster Auftraggeber', liegenschaft: 'Muster Halle', baumassnahme: 'Montage und Anschluss', ausfuehrendeFirma: 'Muster Elektro', firmenanschrift: 'Musterweg 1, Prüfstadt' };
const settings = { lizenz: { brandingAktiv: false } };
const declaration = { id: 'decl', kapitel: '2.1', titel: 'Konformitätserklärung', dokumenttyp: 'Konformitätserklärung', aktiv: true, export: true, pflicht: true, leistungsbereich: area, ebene: 2 };
async function read(file) {
 const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs'); const task = getDocument({data:new Uint8Array(await fs.readFile(file)),useSystemFonts:true});
 try { const doc=await task.promise,pages=[];for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);pages.push({width:p.view[2],height:p.view[3],items:(await p.getTextContent()).items.filter(x=>x.str?.trim())});}return pages;}finally{await task.destroy();}
}
const text = pages => pages.flatMap(p=>p.items.map(x=>x.str)).join(' ');

test('Konformität: alle Standardvarianten einseitig, vollständig, lesbar und mit Unterzeichnung',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-onepage-'));
 try {
  const template=mergeFormTemplates({}).konformitaet;
  for(const [key,variant]of Object.entries(template.textVarianten)){
   const selected=variant.match?.length?variant.match:['Sonstiger Leistungsbereich'];
   const matrix=[{...declaration,leistungsbereich:selected[0],leistungsbereiche:selected}];
   const files=await pdf.generateFormularPdfs(root,project,matrix,{aktiv:selected},[],[],{},settings);
   assert.equal(files.length,1,key);const pages=await read(files[0]);assert.equal(pages.length,1,key);
   const all=text(pages);for(const statement of statementsForKonformitaet(template,selected))assert.ok(all.replace(/\s/g,'').includes(statement.text.replace(/\s/g,'')),key);
   for(const expected of ['Konformitätserklärung','Technische Grundlagen','Unterzeichnung','Firmenstempel','COMPACT-TEST'])assert.ok(all.includes(expected),key+':'+expected);
   for(const item of pages[0].items)assert.ok(item.transform[5]>=48&&item.transform[5]+item.height<=pages[0].height-30,key+':Text außerhalb Satzbereich');
  }
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('Gerätelisten: nur Hersteller/Typ und vorhandene strukturierte Kennungen, keine internen Angaben',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-public-devices-'));
 try {
  const rows=[{pos:99,hersteller:'ABB',typ:'S2C-H10',ean:'4016779600000',bestellnummer:'2CDS200912R0001',beschreibung:'Einbau nicht belegt INTERNAL-DESCRIPTION',bemerkung:'INTERNAL-SECRET',system:'INTERNAL-SYSTEM',lvPosition:'INTERNAL-LV',quelle:'INTERNAL-SOURCE',datenblattId:'INTERNAL-DOC',spannung:'INTERNAL-VOLTAGE',abmessung:'INTERNAL-DIMENSIONS'},{pos:100,hersteller:'Merten',typ:'MEG1010-9019'}];
  const lists=[{id:'public',kapitel:'6.4',titel:'Geräteliste',leistungsbereich:area,aktiv:true,export:true,positionen:rows}];const before=JSON.stringify(lists);
  let files=await pdf.generateGeraetelisten(root,project,lists,settings,[],{aktiv:[area]});let all=text(await read(files[0]));
  for(const expected of ['Hersteller','Typ','EAN','Bestellnummer','ABB','S2C-H10','4016779600000','2CDS200912R0001','MEG1010-9019'])assert.ok(all.includes(expected),expected);
  for(const forbidden of ['INTERNAL-','Einbau nicht belegt','Beschreibung','LV-Pos.','Spannung','Pos.'])assert.ok(!all.includes(forbidden),forbidden);
  assert.equal(JSON.stringify(lists),before);
  const doc=await PDFDocument.load(await fs.readFile(files[0]));assert.equal(JSON.parse(doc.getSubject()).deviceListVersion,6);
  const original=await fs.readFile(files[0]);
  doc.setSubject(JSON.stringify({...JSON.parse(doc.getSubject()),deviceListVersion:3}));await fs.writeFile(files[0],await doc.save());
  const exportPath=path.join(root,'exportliste.json'),build=require('../services/exportService').buildExportliste;
  let plan=await build(root,project,[],exportPath,[],[],lists,{aktiv:[area]});assert.equal(plan.find(e=>e.deviceListId==='public').status,'veraltet');
  await fs.writeFile(files[0],original);plan=await build(root,project,[],exportPath,[],[],lists,{aktiv:[area]});assert.equal(plan.find(e=>e.deviceListId==='public').status,'vorhanden');
  files=await pdf.generateGeraetelisten(root,project,[{...lists[0],positionen:[rows[1]]}],settings,[],{aktiv:[area]});all=text(await read(files[0]));assert.ok(!all.includes('EAN'));assert.ok(!all.includes('Bestellnummer'));
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('Sparse Projektmatrix: richtige Kapiteltitel in Plan, Deckblatt und Inhaltsverzeichnis; eigene Titel bleiben',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-title-recovery-'));
 try {
  const defaults=createDefaultDocumentMatrix();
  const matrix=defaults.filter(x=>['doc-2-1','doc-3-1'].includes(x.id)).map(x=>({...x,aktiv:true,export:true}));
  const before=JSON.stringify(matrix),plan=buildDocumentationPlan(matrix,[],[],{aktiv:[area]},project);
  for(const chapter of ['2','3'])assert.equal(plan.find(x=>x.originalKapitel===chapter).titel,defaults.find(x=>x.kapitel===chapter).titel);
  assert.ok(!plan.some(x=>x.titel==='Dokumentation'));assert.equal(JSON.stringify(matrix),before);
  const files=await pdf.generateDeckblaetter(root,project,matrix,settings,[],[],{aktiv:[area]});
  for(const file of files){const title=(await PDFDocument.load(await fs.readFile(file))).getTitle();assert.ok(title&&title!=='Dokumentation');assert.ok(text(await read(file)).includes(title));}
  const [toc]=await pdf.generateInhaltsverzeichnis(root,project,matrix,settings,[],[],{aktiv:[area]});const all=text(await read(toc));
  for(const chapter of ['2','3'])assert.ok(all.includes(defaults.find(x=>x.kapitel===chapter).titel));
  const own=[{id:'custom',kapitel:'2',titel:'Eigene Kapitelbezeichnung',aktiv:false,export:false,dokumenttyp:'Kapitel'},...matrix];
  assert.equal(buildDocumentationPlan(own,[],[],{aktiv:[area]},project).find(x=>x.originalKapitel==='2').titel,'Eigene Kapitelbezeichnung');
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
