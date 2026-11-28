const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {mergeFormTemplates,statementsForKonformitaet,formEnabledForLeistungsbereiche}=require('../services/formTemplateService');
const {generateFormularPdfs}=require('../services/pdfService');
const {PDFDocument}=require('pdf-lib');
const area='Elektroinstallation / DIN VDE 0100',other='Datentechnik / Kommunikationsverkabelung';
const matrix=[{id:'root',kapitel:'2',titel:'Erklärungen',dokumenttyp:'Kapitel',aktiv:true,export:true,pflicht:true,ebene:1},{id:'declaration',kapitel:'2.1',titel:'Konformitätserklärung',dokumenttyp:'Konformitätserklärung',formularart:'Text',leistungsbereich:area,leistungsbereiche:[area,other],aktiv:true,export:true,pflicht:true,ebene:2}];
async function content(file){const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');const task=getDocument({data:new Uint8Array(await fs.readFile(file)),useSystemFonts:true});const pdf=await task.promise;try {const pages=[];for(let i=1;i<=pdf.numPages;i++)pages.push((await(await pdf.getPage(i)).getTextContent()).items.filter(x=>x.str).map(x=>x.str).join(' '));return pages;}finally{await task.destroy();}}

test('Erklärungstexte: alte Standards nur berechnet erneuern, eigene Texte und Abschaltungen erhalten',async()=>{
 const raw=JSON.parse(await fs.readFile(path.join(__dirname,'../config/formularTemplates.json'))),before=JSON.stringify(raw),merged=mergeFormTemplates(raw);
 assert.equal(JSON.stringify(raw),before);assert.match(merged.konformitaet.textVarianten.elektroinstallation.text,/ausführendes Unternehmen/);
 const custom='Eigener, unverändert zu erhaltender Erklärungstext mit konkreter Abgrenzung.';
 const input={konformitaet:{leistungsbereichFormulare:{[area]:{erzeugen:true,text:custom},[other]:{erzeugen:false,text:'Eigener Datentext'}}}};
 const once=mergeFormTemplates(input),twice=mergeFormTemplates(once);
 assert.deepEqual(twice,once);assert.equal(statementsForKonformitaet(twice.konformitaet,[area])[0].text,custom);
 assert.equal(formEnabledForLeistungsbereiche(twice.konformitaet,other),false);
 const grouped=statementsForKonformitaet(merged.konformitaet,[other,'Telekommunikation',other]);assert.equal(grouped.length,1);assert.equal(grouped[0].areas.length,2);
});

test('PDF: mehrere Bereiche vollständig, Dokumentarten nicht als Normen, eigene Texte und Altdateien erhalten',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-declaration-test-'));
 try {
  const project={projektname:'DUMMY Testprojekt',projektnummer:'TEST-DECL',auftraggeber:'DUMMY Auftraggeber',liegenschaft:'DUMMY Halle',baumassnahme:'DUMMY beauftragte Arbeiten',ausfuehrendeFirma:'DUMMY Fachbetrieb',firmenanschrift:'DUMMY Anschrift'};
  const templates={konformitaet:{leistungsbereichFormulare:{[area]:{erzeugen:true,text:'INDIVIDUELL-ELEKTRO: Nur dieser Leistungsumfang.'},[other]:{erzeugen:true,text:'INDIVIDUELL-DATEN: Eigener zweiter Leistungsumfang.'}}}};
  const systems={leistungsbereiche:[{name:area,hersteller:[{name:'Testhersteller',dokumentarten:['Datenblatt','Montageanleitung','DIN EN 61439-1']}]}]};
  const files=await generateFormularPdfs(root,project,matrix,{aktiv:[area,other]},systems,[],templates,{lizenz:{brandingAktiv:false}});
  assert.equal(files.length,1);const original=await fs.readFile(files[0]);const text=(await content(files[0])).join(' ');
  for(const value of ['Projekt und ausführendes Unternehmen','Gegenstand und Geltungsbereich','Technische Grundlagen','Erklärung zur Ausführung','Unterzeichnung','INDIVIDUELL-ELEKTRO','INDIVIDUELL-DATEN','DIN EN 61439-1','Name / Funktion'])assert.ok(text.includes(value),value);
  const grounds=text.split('Technische Grundlagen')[1].split('Erklärung zur Ausführung')[0];assert.ok(!grounds.includes('Datenblatt'));assert.ok(!grounds.includes('Montageanleitung'));
  const regenerated=await generateFormularPdfs(root,{...project,auftraggeber:'DUMMY anderer Auftraggeber'},matrix,{aktiv:[area,other]},systems,[],templates,{lizenz:{brandingAktiv:false}});
  assert.equal(regenerated[0],files[0]);const history=path.join(path.dirname(files[0]),'.previous');const dirs=await fs.readdir(history);
  assert.ok((await Promise.all(dirs.map(async d=>{try{return (await fs.readFile(path.join(history,d,path.basename(files[0])))).equals(original);}catch{return false;}}))).some(Boolean));
  const incomplete=await generateFormularPdfs(root,{projektname:'DUMMY unvollständig'},matrix,{aktiv:[area,other]},[],[],{}, {lizenz:{brandingAktiv:false}});
  const missing=(await content(incomplete[0])).join(' ');assert.ok(missing.includes('nicht angegeben'));assert.ok(missing.includes('vor Unterzeichnung'));
 } finally {await fs.rm(root,{recursive:true,force:true});}
});

test('PDF: lange Angaben und mehrseitige eigene Texte bleiben lesbar und projektbezogen',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-declaration-long-'));
 try {
  const custom=('Projektbezogene eigene Aussage mit unverändertem Wortlaut.\n').repeat(100)+' ENDE-DES-EIGENEN-TEXTES';
  const project={projektname:'DUMMY Langtext',projektnummer:'LONG-DECL',ausfuehrendeFirma:'DUMMY '+('Langer Firmenname ').repeat(30)+'FIRMENENDE',firmenanschrift:'DUMMY lange Anschrift',auftraggeber:'DUMMY',liegenschaft:'DUMMY',baumassnahme:'DUMMY'};
  const files=await generateFormularPdfs(root,project,matrix,{aktiv:[area,other]},[],[],{konformitaet:{leistungsbereichFormulare:{[area]:{erzeugen:true,text:custom},[other]:{erzeugen:false,text:'NICHT-AUSGEBEN'}}}},{lizenz:{brandingAktiv:false}});
  const pages=await content(files[0]);assert.ok(pages.length>1);assert.ok(pages.join(' ').includes('FIRMENENDE'));assert.ok(pages.join(' ').includes('ENDE-DES-EIGENEN-TEXTES'));assert.ok(!pages.join(' ').includes('NICHT-AUSGEBEN'));
  for(const p of pages){assert.ok(p.includes('LONG-DECL'));assert.ok(p.includes('Seite '));}
  const pdf=await PDFDocument.load(await fs.readFile(files[0]));assert.equal(pdf.getPageCount(),pages.length);
 } finally {await fs.rm(root,{recursive:true,force:true});}
});
