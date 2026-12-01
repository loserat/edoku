const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {PDFDocument}=require('pdf-lib');
const core=require('../public/js/separator-layout');
const {generateTrennstreifen,getTrennstreifenEntries}=require('../services/pdfService');
const matrix=[{id:'root',kapitel:'1',titel:'Unterlagen',dokumenttyp:'Kapitel',ebene:1,aktiv:true,export:true,sortierung:1},...['Alpha','Beta','Gamma'].map((title,i)=>({id:title.toLowerCase(),kapitel:`1.${i+1}`,titel:title,dokumenttyp:'Kapitel',ebene:2,aktiv:true,export:true,sortierung:i+2}))];
const project={projektname:'Künstliches Streifenprojekt',projektnummer:'TEST-SEP'};
const config={lizenz:{brandingAktiv:true}};
async function pdfPages(file){const {getDocument,OPS}=await import('pdfjs-dist/legacy/build/pdf.mjs');const task=getDocument({data:new Uint8Array(await fs.readFile(file)),useSystemFonts:true});try{const d=await task.promise,out=[];for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i),items=(await p.getTextContent()).items,ops=await p.getOperatorList();out.push({width:p.view[2],height:p.view[3],text:items.map(x=>x.str).join(' '),images:ops.fnArray.filter(x=>x===OPS.paintImageXObject||x===OPS.paintInlineImageXObject).length});}return out;}finally{await task.destroy();}}

test('Trennstreifen-Kern läuft eigenständig, erhält Reihenfolge und plant native/A4-Ausgabe ohne Eingabeänderung',async()=>{
 const entries=[{id:'a',chapter:'1.1',title:'Alpha'},{id:'b',chapter:'1.2',title:'Beta'},{id:'c',chapter:'1.3',title:'Gamma'}],before=JSON.stringify(entries);
 const native=core.createPlan(entries);assert.equal(native.pages,3);assert.ok(Math.abs(native.width-240*72/25.4)<0.001);assert.ok(Math.abs(native.height-105*72/25.4)<0.001);
 const a4=core.createPlan(entries,{format:'a4'});assert.equal(a4.pages,2);assert.equal(a4.items[1].page,0);assert.equal(a4.items[2].page,1);assert.equal(a4.cutLines.length,3);
 assert.deepEqual(core.createPlan(entries,{selectedIds:['c','a']}).items.map(x=>x.entry.id),['a','c']);assert.equal(JSON.stringify(entries),before);
 const vm=require('node:vm'),browser={};vm.runInNewContext(await fs.readFile(path.join(__dirname,'../public/js/separator-layout.js'),'utf8'),browser);
 assert.equal(JSON.stringify(browser.SeparatorLayout.createPlan(entries,{format:'a4'})),JSON.stringify(a4));
 assert.throws(()=>core.createPlan(entries,{selectedIds:[]}),RangeError);assert.throws(()=>core.createPlan(entries,{selectedIds:['unknown']}),RangeError);assert.throws(()=>core.createPlan(entries,{format:'other'}),RangeError);
 assert.equal(core.createPlan([]).pages,0);const layout=core.createLayout();assert.ok(layout.chapter.x>=72&&layout.title.x>=72&&layout.project.x>=72);
});

test('Echte PDF-Ausgabe verwendet dieselben Kapitel; A4 hat zwei Streifen und eine leere Resthälfte',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-separator-pages-'));
 try {
  const entries=getTrennstreifenEntries(project,matrix);assert.deepEqual(entries.map(x=>x.id),['alpha','beta','gamma']);
  const [native]=await generateTrennstreifen(root,project,matrix,config,[],[],{}, {showInnenText:true,showRegisterTitel:true});
  const first=await pdfPages(native);assert.equal(first.length,3);assert.ok(first[0].text.includes('Alpha'));assert.ok(!first[0].text.includes('Gamma'));assert.ok(first.every(p=>Math.abs(p.width-240*72/25.4)<0.02&&Math.abs(p.height-105*72/25.4)<0.02&&p.images===0));
  const original=await fs.readFile(native);
  for(const options of [{format:'other'},{selectedIds:[]},{selectedIds:['gone']}]){await assert.rejects(generateTrennstreifen(root,project,matrix,config,[],[],{},options),RangeError);assert.deepEqual(await fs.readFile(native),original);}
  const [a4]=await generateTrennstreifen(root,project,matrix,config,[],[],{}, {format:'a4',showInnenText:true,showRegisterTitel:true});
  const pages=await pdfPages(a4);assert.equal(pages.length,2);assert.ok(pages[0].text.includes('Alpha')&&pages[0].text.includes('Beta'));assert.ok(!pages[0].text.includes('Gamma'));assert.ok(pages[1].text.includes('Gamma')&&!pages[1].text.includes('Alpha')&&!pages[1].text.includes('Beta'));
  assert.ok(pages.every(p=>Math.abs(p.width-297*72/25.4)<0.02&&Math.abs(p.height-210*72/25.4)<0.02&&p.images===0));
  const history=path.join(path.dirname(native),'.previous'),versions=await fs.readdir(history);assert.ok((await Promise.all(versions.map(async v=>{try{return (await fs.readFile(path.join(history,v,path.basename(native)))).equals(original);}catch{return false;}}))).some(Boolean));
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('Logo/Projektinfo sind optional; lange Registertitel bleiben innerhalb der vorhandenen Seiten',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-separator-labels-'));
 try {
  await fs.mkdir(path.join(root,'storage/creator'),{recursive:true});await fs.copyFile(require('../services/brandingAssetService').pdfBrandIcon(),path.join(root,'storage/creator/test.png'));
  const settings={...config,ersteller:{logoPfad:'creator/test.png'}},long=matrix.map(e=>e.id==='alpha'?{...e,titel:('Langer Registertitel ').repeat(100)}:e);
  const [enabled]=await generateTrennstreifen(root,project,long,settings,[],[],{}, {format:'a4',showInnenText:true,showRegisterTitel:true,showLogo:true,showProjektinfo:true});
  const pages=await pdfPages(enabled);assert.equal(pages.length,2);assert.equal(pages[0].images,2);assert.equal(pages[1].images,1);assert.ok(pages[0].text.includes('TEST-SEP'));
  const [disabled]=await generateTrennstreifen(root,project,matrix,settings,[],[],{}, {format:'a4',selectedIds:['beta'],showLogo:false,showProjektinfo:false,showGuides:false,showCutMarks:false});
  const bare=await pdfPages(disabled);assert.equal(bare.length,1);assert.equal(bare[0].images,0);assert.ok(!bare[0].text.includes('TEST-SEP')&&!bare[0].text.includes('Beta'));
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('GUI-POST prüft Auswahl vor Speicherung und übernimmt keine Kapitelauswahl in globale Einstellungen',async()=>{
 const {fixture}=require('./helpers/integrationFixture'),{dataFilesForProject}=require('../services/projectArchiveService'),{writeJson}=require('../services/jsonService');
 const f=await fixture({setup:async({root})=>{await writeJson(dataFilesForProject(root,'alice','same').dokumentenmatrix,matrix);}});
 try {
  const cookies=new Map(),request=async(url,options={})=>{const r=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of r.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return r;};
  const login=await(await request('/login')).text(),csrf=login.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];assert.equal((await request('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:f.password,_csrf:csrf})})).status,302);
  const html=await(await request('/export')).text();assert.match(html,/data-separator-printing/);assert.match(html,/separator-layout.js/);assert.match(html,/name="entryIds" value="alpha" checked/);
  const fields={_csrf:html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1],_projectRevision:html.match(/name="_projectRevision" value="([^"]+)"/)[1],selectionPresent:'1',format:'a4',showInnenText:'1',showRegisterTitel:'1',showGuides:'1',showCutMarks:'1'},settingsPath=path.join(f.root,'config/systemEinstellungen.json'),original=await fs.readFile(settingsPath);
  for(const ids of [[],['unknown']]){const body=new URLSearchParams(fields);ids.forEach(id=>body.append('entryIds',id));const r=await request('/export/trennstreifen',{method:'POST',body});assert.equal(r.status,400);await r.text();assert.deepEqual(await fs.readFile(settingsPath),original);}
  const body=new URLSearchParams(fields);['gamma','beta'].forEach(id=>body.append('entryIds',id));assert.equal((await request('/export/trennstreifen',{method:'POST',body})).status,302);
  const saved=JSON.parse(await fs.readFile(settingsPath));assert.equal(saved.export.trennstreifen.format,'a4');assert.equal(saved.export.trennstreifen.showRegisterTitel,true);assert.ok(!('selectedIds' in saved.export.trennstreifen));assert.deepEqual(saved.export.ordnerruecken,require('../services/settingsService').mergeSystemSettings(JSON.parse(original)).export.ordnerruecken);
  const fresh=await(await request('/export')).text();assert.match(fresh,/name="entryIds" value="alpha" checked/);assert.match(fresh,/value="a4" selected/);
  async function filesIn(dir){return(await Promise.all((await fs.readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?filesIn(path.join(dir,e.name)):path.join(dir,e.name)))).flat();}
  const pdf=(await filesIn(path.join(f.root,'storage'))).find(p=>p.endsWith('Trennstreifen_A4_quer.pdf'));assert.ok(pdf);const pages=await pdfPages(pdf);assert.equal(pages.length,1);assert.ok(!pages[0].text.includes('Alpha')&&pages[0].text.includes('Beta')&&pages[0].text.includes('Gamma'));
  assert.deepEqual(await fs.readFile(path.join(f.root,'storage/users/alice/projects/same/data/projekt.json')),f.original);
 }finally{await f.cleanup();}
});
