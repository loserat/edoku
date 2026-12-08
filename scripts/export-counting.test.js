const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");
const { PDFDocument, PDFName, PDFDict, PDFArray } = require("pdf-lib");
const { applyLogicalChapterNumbers } = require("../services/chapterNumberingService");
const { buildDocumentationPlan, numberMatrixForExport, summarizeExportEntries, estimateBinderCount } = require("../services/documentationPlanService");
const { buildExportPreview } = require("../services/exportPreviewService");
const { buildDashboardStats } = require("../services/dashboardService");
const { buildExportliste, prepareFinalExport } = require("../services/exportService");
const { generateDeckblaetter, generateGeraetelisten, generateInhaltsverzeichnis } = require("../services/pdfService");
const { createProjectFolder } = require("../services/projectService");
const settings = { lizenz: { brandingAktiv: false } };

test('Exportansicht stellt gespeicherte Ordnerrückenoptionen mit gemeinsamen Layoutprofilen vollständig dar', async () => {
  const { fixture } = require('./helpers/integrationFixture');const f=await fixture();
  try {
    const cookies=new Map();const request=async(url,options={})=>{const response=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],index=pair.indexOf('=');cookies.set(pair.slice(0,index),pair.slice(index+1));}return response;};
    const login=await(await request('/login')).text(),csrf=login.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
    assert.equal((await request('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:f.password,_csrf:csrf})})).status,302);
    const response=await request('/export');assert.equal(response.status,200);const html=await response.text();
    assert.match(html,/data-binder-printing/);assert.match(html,/data-binder-zoom-in/);assert.doesNotMatch(html,/data-binder-view|data-binder-current-field|data-binder-reading-field/);assert.match(html,/data-layouts=/);assert.match(html,/38x192-r/);assert.match(html,/61x192-r/);assert.match(html,/L4758 · 38 × 297 mm/);assert.match(html,/L4759 · 61 × 297 mm/);
    for(const name of ['anzahlModus','ordnerAnzahl','seitenProOrdner','showProjektname','showOrdnernummer','showFormatHint','textausrichtung','showLogo'])assert.ok(html.includes('name="'+name+'"'));
    assert.equal((html.match(/type="radio" name="format"/g)||[]).length,4);
    assert.equal((html.match(/type="radio" name="textausrichtung"/g)||[]).length,2);
    assert.doesNotMatch(html,/<select name="textausrichtung"/);
    assert.match(html,/Layoutschema/);assert.match(html,/PDF erzeugen/);
    assert.match(html,/name="ausgelasseneFelder" value="\[\]"/);assert.match(html,/Alle Felder nutzen/);
    const settingsPath=path.join(f.root,'config/systemEinstellungen.json'),originalSettings=await fs.readFile(settingsPath);
    const token=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
    const fields={_csrf:token,_projectRevision:html.match(/name="_projectRevision" value="([^"]+)"/)[1],format:'61x192-r',anzahlModus:'manuell',ordnerAnzahl:'3',seitenProOrdner:'80',textausrichtung:'quer',showLogo:'1',showProjektname:'1',showOrdnernummer:'1'};
    const invalid=await request('/export/ordnerruecken',{method:'POST',body:new URLSearchParams({...fields,ausgelasseneFelder:'[-1]'})});
    assert.equal(invalid.status,400);await invalid.text();assert.deepEqual(await fs.readFile(settingsPath),originalSettings);
    const generated=await request('/export/ordnerruecken',{method:'POST',body:new URLSearchParams({...fields,ausgelasseneFelder:'[0,2]'})});
    assert.equal(generated.status,302);
    assert.match(generated.headers.get('location'),/#ordnerruecken$/);
    const saved=JSON.parse(await fs.readFile(settingsPath));assert.equal(saved.export.ordnerruecken.ordnerAnzahl,3);assert.equal(saved.export.ordnerruecken.textausrichtung,'quer');assert.equal(saved.export.ordnerruecken.showLogo,true);assert.equal(Object.hasOwn(saved.export.ordnerruecken,'ausgelasseneFelder'),false);
    const reopened=await(await request('/export')).text();assert.match(reopened,/data-pdf-preview-search/);assert.match(reopened,/data-pdf-current-title/);assert.match(reopened,/data-pdf-preview-open/);assert.match(reopened,/pdf-workspace\.css/);assert.doesNotMatch(reopened.slice(reopened.indexOf('<section id="pdf"'),reopened.indexOf('<section id="trennstreifen"')),/<small>[^<]*04_Generiert\//);assert.match(reopened,/name="ausgelasseneFelder" value="\[\]"/);
    async function filesIn(dir){const entries=await fs.readdir(dir,{withFileTypes:true});return(await Promise.all(entries.map(e=>e.isDirectory()?filesIn(path.join(dir,e.name)):path.join(dir,e.name)))).flat();}
    const files=(await filesIn(path.join(f.root,'storage'))).filter(p=>p.includes('Ordnerruecken')&&p.endsWith('.pdf'));
    assert.equal(files.length,1);const output=await PDFDocument.load(await fs.readFile(files[0]));assert.equal(output.getPageCount(),2);
    for(const format of ['38x297-r','61x297-r']){
      const pageHtml=await(await request('/export')).text();
      const posted=await request('/export/ordnerruecken',{method:'POST',body:new URLSearchParams({...fields,format,ordnerAnzahl:'6',_projectRevision:pageHtml.match(/name="_projectRevision" value="([^"]+)"/)[1],ausgelasseneFelder:'[0]'})});
      assert.equal(posted.status,302);
      assert.equal(JSON.parse(await fs.readFile(settingsPath)).export.ordnerruecken.format,format);
      const freshHtml=await(await request('/export')).text();assert.match(freshHtml,new RegExp('type="radio" name="format" value="'+format+'"[^>]* checked'));assert.match(freshHtml,/type="radio" name="textausrichtung" value="quer"[^>]* checked/);
      const outputs=(await filesIn(path.join(f.root,'storage'))).filter(p=>p.includes('Ordnerruecken_Avery_Zweckform_'+format.toUpperCase())&&!p.includes('.previous')&&p.endsWith('.pdf'));
      assert.equal(outputs.length,1);const actual=await PDFDocument.load(await fs.readFile(outputs[0]));assert.equal(actual.getPageCount(),format==='61x297-r'?3:2);
    }
    let revision=(await(await request('/export')).text()).match(/name="_projectRevision" value="([^"]+)"/)[1];
    for(const count of ['4','5']){
      const generated=await request('/export/ordnerruecken',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({...fields,ordnerAnzahl:count,_projectRevision:revision,ausgelasseneFelder:'[0]'})});
      assert.equal(generated.status,200);assert.equal(generated.headers.get('location'),null);
      const result=await generated.json();assert.equal(result.ok,true);assert.match(result.projectDataRevision,/^same:/);assert.match(result.pdfUrl,/^\/export\/pdf-preview\?file=/);revision=result.projectDataRevision;
      const pdf=await request(result.pdfUrl);assert.equal(pdf.status,200);assert.match(pdf.headers.get('content-type'),/application\/pdf/);assert.ok((await PDFDocument.load(await pdf.arrayBuffer())).getPageCount()>0);
    }
    const beforeInvalid=await fs.readFile(settingsPath);
    const invalidJson=await request('/export/ordnerruecken',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({...fields,_projectRevision:revision,ausgelasseneFelder:'[-1]'})});assert.equal(invalidJson.status,400);assert.equal((await invalidJson.json()).ok,false);assert.deepEqual(await fs.readFile(settingsPath),beforeInvalid);
    assert.deepEqual(await fs.readFile(path.join(f.root,'storage/users/alice/projects/same/data/projekt.json')),f.original);

  } finally { await f.cleanup(); }
});

test('Ordnerrücken: gemeinsame A4-Positionen, Bogenwechsel und gespeicherte Beschriftungsoptionen bleiben druckbar', async () => {
  const { getOrdnerRueckenLayouts, generateOrdnerruecken } = require('../services/pdfService');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-binder-layout-'));
  try {
    const layouts=getOrdnerRueckenLayouts();
    assert.deepEqual(layouts.map(x=>[x.key,x.rowsPerPage]),[['38x192-r',7],['61x192-r',4],['38x297-r',5],['61x297-r',3]]);
    layouts[0].positions[0].x=-100;
    for (const layout of getOrdnerRueckenLayouts()) {
      assert.equal(layout.positions.length,layout.rowsPerPage);
      for (const p of layout.positions) { assert.ok(p.x>0&&p.y>=0);assert.ok(p.x+p.width<=layout.pageWidth&&p.y+p.height<=layout.pageHeight); }
      if(layout.key.endsWith('297-r')){
        const mm=2.83464567,width=layout.key==='38x297-r'?38:61,left=width===38?10:13.5;
        layout.positions.forEach((p,i)=>{assert.ok(Math.abs(p.x/mm-(left+i*width))<1e-6);assert.equal(p.y,0);assert.ok(Math.abs(p.width/mm-width)<1e-6);assert.ok(Math.abs(p.height/mm-297)<1e-6);});
      }
      const count=layout.rowsPerPage+1;
      const files=await generateOrdnerruecken(root,{projektname:'Kuenstlicher Ordnertest',projektnummer:'BINDER-TEST',liegenschaft:'Testhalle'},settings,{format:layout.key,ordnerAnzahl:count,showFormatHint:true});
      const pdf=await PDFDocument.load(await fs.readFile(files[0]));assert.equal(pdf.getPageCount(),2);
      for(const page of pdf.getPages()){assert.ok(Math.abs(page.getWidth()-595.28)<0.02);assert.ok(Math.abs(page.getHeight()-841.89)<0.02);}
      const text=await pdfText(files[0]);assert.match(text,/Kuenstlicher Ordnertest/);assert.ok(text.includes(`Ordner ${count} / ${count}`));assert.ok(text.includes(layout.label));
    }
  } finally { await fs.rm(root,{recursive:true,force:true}); }
});
test('Ordnerrücken lassen verbrauchte Felder im echten PDF frei und nummerieren über Bögen fortlaufend', async () => {
  const { getOrdnerRueckenLayouts, getOrdnerRueckenPrintPlan, generateOrdnerruecken } = require('../services/pdfService');
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-binder-fields-'));
  try {
    for(const layout of getOrdnerRueckenLayouts()) {
      const options={format:layout.key,ordnerAnzahl:layout.rowsPerPage-1,ausgelasseneFelder:[0,2,4],showOrdnernummer:true};
      const plan=getOrdnerRueckenPrintPlan(options);assert.equal(plan.sheets,2);
      assert.deepEqual(plan.placements.slice(0,2).map(p=>p.row),[1,3%layout.rowsPerPage]);
      const [file]=await generateOrdnerruecken(root,{projektname:'Synthetic fields'},settings,options);
      const loading=getDocument({data:new Uint8Array(await fs.readFile(file)),useSystemFonts:true});
      try {
        const document=await loading.promise;assert.equal(document.numPages,plan.sheets);
        for(let sheet=0;sheet<document.numPages;sheet++) {
          const page=await document.getPage(sheet+1),items=(await page.getTextContent()).items.filter(i=>i.str.trim());
          for(const item of items) {
            const x=item.transform[4],y=layout.pageHeight-item.transform[5];
            const row=layout.positions.findIndex(p=>x>=p.x&&x<=p.x+p.width&&y>=p.y&&y<=p.y+p.height);
            assert.ok(plan.placements.some(p=>p.sheet===sheet&&p.row===row),'PDF-Text in abgewähltem Feld: '+item.str);
          }
          for(const p of plan.placements.filter(p=>p.sheet===sheet))assert.ok(items.some(i=>i.str===`Ordner ${p.index+1} / ${plan.count}`));
        }
      } finally {await loading.destroy();}
      const before=await fs.readFile(file);
      for(const invalid of ['null','{}','[0.5]','[-1]','[1998]','invalid',Array(1000).fill(0)]) {
        await assert.rejects(generateOrdnerruecken(root,{projektname:'Synthetic fields'},settings,{...options,ausgelasseneFelder:invalid}),{status:400});
        assert.deepEqual(await fs.readFile(file),before,'Ungültige Auswahl darf vorhandenes PDF nicht entfernen');
      }
    }
    const [blank]=await generateOrdnerruecken(root,{projektname:'Synthetic blank sheet'},settings,{format:'61x192-r',ordnerAnzahl:2,ausgelasseneFelder:[0,1,2,3]});
    const loading=getDocument({data:new Uint8Array(await fs.readFile(blank)),useSystemFonts:true});
    try {const d=await loading.promise;assert.equal(d.numPages,2);assert.equal((await(await d.getPage(1)).getTextContent()).items.length,0);}finally{await loading.destroy();}
  } finally {await fs.rm(root,{recursive:true,force:true});}
});

test('Ordnerrücken-Firmenlayout druckt Logo und beide Textausrichtungen innerhalb der gewählten Etiketten', async () => {
  const {generateOrdnerruecken,getOrdnerRueckenLayouts}=require('../services/pdfService');
  const {getDocument,OPS,Util}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-binder-company-'));
  try {
    await fs.mkdir(path.join(root,'storage/creator'),{recursive:true});
    await fs.copyFile(require('../services/brandingAssetService').pdfBrandIcon(),path.join(root,'storage/creator/test.png'));
    const config={...settings,ersteller:{logoPfad:'creator/test.png'}};
    for(const layout of getOrdnerRueckenLayouts())for(const direction of ['laengs','quer'])for(const showLogo of [true,false]) {
      const [file]=await generateOrdnerruecken(root,{projektname:'Projekt',projektnummer:'TEST',liegenschaft:'Testhalle'},config,{format:layout.key,ordnerAnzahl:2,ausgelasseneFelder:[0],textausrichtung:direction,showLogo});
      const bytes=await fs.readFile(file),document=await PDFDocument.load(bytes);assert.equal(document.getPageCount(),1);
      const objects=document.getPages()[0].node.Resources().lookupMaybe(PDFName.of('XObject'),PDFDict);
      const images=objects?objects.values().filter(ref=>document.context.lookup(ref).dict?.get(PDFName.of('Subtype'))?.toString()==='/Image'):[];
      assert.equal(images.length>0,showLogo,'Firmenlogo-Option muss tatsächliche Bildressourcen steuern');
      const task=getDocument({data:new Uint8Array(bytes),useSystemFonts:true});
      try {
        const pdf=await task.promise,items=(await(await pdf.getPage(1)).getTextContent()).items.filter(i=>i.str.trim());
        const title=items.find(i=>i.str==='Projekt');assert.ok(title);
        const angle=layout.labelLayouts[direction].mitLogo.angle*Math.PI/180;
        assert.ok(Math.abs(title.transform[0]/title.height-Math.cos(angle))<0.01&&Math.abs(title.transform[1]/title.height+Math.sin(angle))<0.01,'Tatsächliche Textrotation');
        const horizontal=(direction==='quer')===(layout.positions[0].height>layout.positions[0].width);
        for(const item of items){
          const x=item.transform[4]+item.width*Math.cos(angle)/2,y=layout.pageHeight-item.transform[5]+item.width*Math.sin(angle)/2,position=layout.positions.slice(1,3).find(p=>x>=p.x&&x<=p.x+p.width&&y>=p.y&&y<=p.y+p.height);
          assert.ok(position,'Text in verbrauchtem oder fremdem Feld');
          const actual=horizontal?x:y;
          const origin=layout.labelLayouts[direction].mitLogo.origin;
          const expected=horizontal?position.x+(origin?.x??position.width/2):position.y+(origin?.y??position.height/2);
          assert.ok(Math.abs(actual-expected)<0.7,'Textzeile nicht mittig: '+item.str);
        }
        if(layout.cutout)for(const item of items){
          const maxY=layout.pageHeight-item.transform[5]+Math.max(0,item.width*Math.sin(angle))+item.height;
          assert.ok(maxY<layout.cutout.y-layout.cutout.radius-layout.cutout.safeMargin,'Text reicht in den Griffloch-Sicherheitsbereich: '+item.str);
        }
        const page=await pdf.getPage(1),operators=await page.getOperatorList(),stack=[],centres=[];
        let transform=[1,0,0,1,0,0];
        for(let i=0;i<operators.fnArray.length;i++){
          const op=operators.fnArray[i],args=operators.argsArray[i];
          if(op===OPS.save)stack.push([...transform]);
          else if(op===OPS.restore)transform=stack.pop();
          else if(op===OPS.transform)transform=Util.transform(transform,args);
          else if(op===OPS.paintImageXObject||op===OPS.paintInlineImageXObject){
            centres.push({x:transform[0]/2+transform[2]/2+transform[4],y:layout.pageHeight-(transform[1]/2+transform[3]/2+transform[5])});
            if(layout.cutout){const bottom=layout.pageHeight-Math.min(transform[5],transform[1]+transform[5],transform[3]+transform[5],transform[1]+transform[3]+transform[5]);assert.ok(bottom<layout.cutout.y-layout.cutout.radius-layout.cutout.safeMargin,'Firmenlogo ragt in die Griffloch-Sicherheitszone');}
          }
        }
        assert.equal(centres.length,showLogo?2:0);
        for(const centre of centres){const position=layout.positions.slice(1,3).find(p=>centre.x>=p.x&&centre.x<=p.x+p.width&&centre.y>=p.y&&centre.y<=p.y+p.height);assert.ok(position);assert.ok(Math.abs(horizontal?centre.x-position.x-(layout.labelLayouts[direction].mitLogo.origin?.x??position.width/2):centre.y-position.y-(layout.labelLayouts[direction].mitLogo.origin?.y??position.height/2))<0.7,'Logo nicht mittig');}

      } finally {await task.destroy();}
    }
    const [long]=await generateOrdnerruecken(root,{projektname:('Langes Projekt ').repeat(12)},config,{format:'38x192-r',textausrichtung:'quer',showLogo:true});
    assert.equal((await PDFDocument.load(await fs.readFile(long))).getPageCount(),1,'Lange Angaben dürfen nicht auf fremde Etiketten überlaufen');
    const [missing]=await generateOrdnerruecken(root,{projektname:'Projekt'},{...settings,ersteller:{logoPfad:'creator/missing.png'}},{textausrichtung:'quer',showLogo:true});
    assert.match(await pdfText(missing),/Projekt/);
  } finally {await fs.rm(root,{recursive:true,force:true});}
});

test('Quer bedruckte Klebeetiketten haben feste Tabellenabschnitte und eigene Informationszeilen', async () => {
  const {generateOrdnerruecken,getOrdnerRueckenLayouts}=require('../services/pdfService');
  const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-binder-table-'));
  try {
    await fs.mkdir(path.join(root,'storage/creator'),{recursive:true});
    await fs.copyFile(require('../services/brandingAssetService').pdfBrandIcon(),path.join(root,'storage/creator/test.png'));
    const project={projektname:'Gitterprojekt',projektnummer:'PN-TEST',liegenschaft:'Testhalle',auftraggeber:'Musterbetrieb',baumassnahme:'Sanierung'};
    for(const layout of getOrdnerRueckenLayouts()) {
      const spec=layout.labelLayouts.quer.mitLogo;
      assert.deepEqual(spec.table,layout.labelLayouts.quer.ohneLogo.table,'Logooption verschiebt keine Tabellenabschnitte');
      assert.equal(spec.tableLines.length,3);assert.ok(!layout.labelLayouts.laengs.mitLogo.table,'Längslayout bleibt ohne Tabelle');
      let titlePosition;
      for(const showLogo of [true,false]) {
        const [file]=await generateOrdnerruecken(root,project,{...settings,ersteller:{logoPfad:'creator/test.png'}},{format:layout.key,ordnerAnzahl:1,textausrichtung:'quer',ausgelasseneFelder:[0],showLogo,showAuftraggeber:true,showBaumassnahme:true});
        const task=getDocument({data:new Uint8Array(await fs.readFile(file)),useSystemFonts:true});
        try {
          const pdf=await task.promise;assert.equal(pdf.numPages,1);
          const items=(await(await pdf.getPage(1)).getTextContent()).items;
          const title=items.find(i=>i.str==='Gitterprojekt'||i.str==='Gitter');assert.ok(title);
          if(titlePosition)assert.deepEqual(title.transform,titlePosition,'Logo aus darf Projektzeile nicht versetzen');else titlePosition=title.transform;
          const position=layout.positions[1],centreX=position.x+(spec.origin?.x??position.width/2),centreY=position.y+(spec.origin?.y??position.height/2),rowHeight=spec.details.height/4;
          const fields=[['Projektnummer','PN-TEST'],['Liegenschaft','Testhalle'],['Auftraggeber','Musterbetrieb'],['Baumaßnahme','Sanierung']];
          fields.forEach((texts,row)=>texts.forEach(value=>{const item=items.find(i=>i.str===value);assert.ok(item,'Tabelleninhalt fehlt: '+value);const a=spec.angle*Math.PI/180,localY=-Math.sin(a)*(item.transform[4]-centreX)+Math.cos(a)*(layout.pageHeight-item.transform[5]-centreY);assert.ok(localY>=spec.details.y+row*rowHeight&&localY<=spec.details.y+(row+1)*rowHeight,'Inhalt außerhalb seiner Tabellenzeile: '+value);}));
        } finally {await task.destroy();}
      }
      const [hidden]=await generateOrdnerruecken(root,project,settings,{format:layout.key,textausrichtung:'quer',showProjektnummer:false,showLiegenschaft:false,showAuftraggeber:false,showBaumassnahme:false});
      const text=await pdfText(hidden);assert.ok(!text.includes('PN-TEST')&&!text.includes('Musterbetrieb')&&!text.includes('Sanierung'),'Ausgeblendete Angaben bleiben im PDF ausgeblendet');
    }
  } finally {await fs.rm(root,{recursive:true,force:true});}
});

test('Etiketten-Layoutkern funktioniert ohne edoku, DOM oder PDF-Abhängigkeit in Node und Browser', async () => {
  const vm=require('node:vm'),layoutCore=require('../public/js/binder-label-layout');
  const source=await fs.readFile(path.join(__dirname,'../public/js/binder-label-layout.js'),'utf8'),browser={};
  vm.runInNewContext(source,browser);
  for(const dimensions of [[544,173],[544,108],[108,842],[173,842]]) {
    const server=layoutCore.createLayout(...dimensions,true,true),client=browser.BinderLabelLayout.createLayout(...dimensions,true,true);
    assert.equal(JSON.stringify(client),JSON.stringify(server));
    const fields=[{label:'Projekt',value:'TEST'},{label:'Objekt',value:'Halle'}],before=JSON.stringify({server,fields});
    assert.equal(JSON.stringify(layoutCore.tableRows(server,fields)),JSON.stringify(browser.BinderLabelLayout.tableRows(client,fields)));
    assert.equal(JSON.stringify({server,fields}),before,'Wiederverwendbarer Kern verändert keine Eingabedaten');
    assert.equal(layoutCore.tableRows(server,[]).length,0);
    assert.throws(()=>layoutCore.tableRows(server,Array(5).fill({label:'Zu viele',value:'Zeilen'})),RangeError);
  }
  assert.throws(()=>layoutCore.createLayout(-1,173,true,true),TypeError);
});

test('Aufrechte Leseansicht erhält Druckfelder und Druckgeometrie in allen Formaten und Richtungen', () => {
  const {previewLayout}=require('../public/js/binder-label-layout');
  for(const profile of require('../services/pdfService').getOrdnerRueckenLayouts()){
    const original=JSON.stringify(profile);
    for(const crosswise of [false,true]){
      const sheet=previewLayout(profile,crosswise),spec=profile.labelLayouts[crosswise?'quer':'laengs'].mitLogo;
      const rotate=crosswise!==(profile.positions[0].height>profile.positions[0].width);
      assert.equal(sheet.width,rotate?profile.pageHeight:profile.pageWidth);
      assert.equal(sheet.height,rotate?profile.pageWidth:profile.pageHeight);
      assert.deepEqual(sheet.positions.map(p=>p.row),profile.positions.map((p,row)=>row));
      if(profile.cutout){
        assert.ok(Math.abs(profile.cutout.y/2.83464567-219)<1e-6);assert.ok(Math.abs(profile.cutout.radius/2.83464567-14.5)<1e-6);
        for(const field of sheet.positions){assert.equal(field.cutout.x,rotate?profile.cutout.y:profile.cutout.x);assert.equal(field.cutout.y,rotate?profile.positions[0].width-profile.cutout.x:profile.cutout.y);}
      }
      for(const field of sheet.positions){
        assert.ok(field.x>=0&&field.y>=0&&field.x+field.width<=sheet.width&&field.y+field.height<=sheet.height);
        assert.equal(field.width,spec.width);assert.equal(field.height,spec.height);
        const detail=previewLayout(profile,crosswise,field.row);
        assert.equal(detail.positions.length,1);assert.equal(detail.positions[0].row,field.row);
        assert.equal(detail.width,spec.width+24);assert.equal(detail.height,spec.height+24);
      }
    }
    assert.equal(JSON.stringify(profile),original,'Leserichtung verändert weder Druckprofil noch Inhaltsflächen');
    assert.throws(()=>previewLayout(profile,true,profile.positions.length),RangeError);
  }
});

const doc = (id, kapitel, extra = {}) => ({ id, kapitel, titel: id, aktiv: true, export: true, sortierung: kapitel.split(".").reduce((n, p, i) => n + Number(p) * (i ? 10 : 1000), 0), ...extra });
const attachment = (id, extra = {}) => ({ id, title: id, relativePath: `${id}.pdf`, mimeType: "application/pdf", category: "Stromlaufpläne", kapitel: "12.1", ...extra });
const device = (id, extra = {}) => ({ id, kapitel: "6.4", titel: `Geräteliste ${id}`, leistungsbereich: "Elektroinstallation / DIN VDE 0100", aktiv: true, export: true, positionen: [{ pos: 1, beschreibung: "Testgerät" }], ...extra });
async function pdf(file, pages = 1, title = "Künstliche Prüfdaten") {
  const document = await PDFDocument.create();
  for (let i = 0; i < pages; i += 1) document.addPage().drawText(`${title} - ${i + 1}/${pages}`, { x: 48, y: 740, size: 12 });
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, await document.save());
}
function unique(plan) {
  const chapters = plan.map((entry) => entry.displayKapitel);
  assert.equal(new Set(chapters).size, chapters.length);
  for (const entry of plan) if (entry.parentId) {
    const parent = plan.find((candidate) => candidate.id === entry.parentId);
    assert.ok(parent && entry.displayKapitel.startsWith(parent.displayKapitel + "."));
  }
}

async function pdfText(file) {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loading = getDocument({ data: new Uint8Array(await fs.readFile(file)), useSystemFonts: true });
  try {
    const document = await loading.promise;
    const pages = [];
    for (let page = 1; page <= document.numPages; page++) {
      pages.push((await (await document.getPage(page)).getTextContent()).items.map(item => item.str).join(" "));
    }
    return pages.join("\n");
  } finally { await loading.destroy(); }
}

test("Interne Gerätebemerkungen bleiben gespeichert und fehlen auch im mehrseitigen Kunden-PDF", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "edoku-internal-notes-"));
  try {
    const project = { projektname: "Künstlicher Exporttest", projektnummer: "NOTES-TEST" };
    const matrix = [doc("devices", "6", { dokumenttyp: "Kapitel" })];
    const lists = ["Elektroinstallation / DIN VDE 0100", "Kabeltragsysteme / Verlegesysteme"].map((area, index) => device(`notes-${index}`, {
      leistungsbereich: area,
      positionen: Array.from({ length: 45 }, (_, row) => ({ pos: row + 1, hersteller: "TESTHERSTELLER", system: "TESTSYSTEM", typ: `GERAET-${index}-${row}`,
        beschreibung: "Fachlicher Quellenbezug bleibt in der Beschreibung", abmessung: "60 x 300 mm", spannung: "230 V", leistung: "125 W",
        bemerkung: `INTERNE_RECHERCHE_${index}_${row} Quelle: https://quelle.example.invalid/intern; Zuordnung aus Agentenchat.` }))
    }));
    const original = JSON.stringify(lists);
    await createProjectFolder(root, project);
    const files = await generateGeraetelisten(root, project, lists, settings, matrix);
    assert.equal(files.length, 2);
    for (const file of files) {
      assert.ok((await PDFDocument.load(await fs.readFile(file))).getPageCount() > 1);
      const text = await pdfText(file);
      assert.doesNotMatch(text, /Bemerkung|INTERNE_RECHERCHE|quelle\.example|Agentenchat|Spannung|Leistung|230 V|125 W/);
      assert.doesNotMatch(text, /Fachlicher Quellenbezug|TESTSYSTEM|60 x 300 mm/);
      assert.match(text, /GERAET-[01]-44/);
    }
    assert.equal(JSON.stringify(lists), original);
    await generateInhaltsverzeichnis(root, project, matrix, settings, lists);
    await generateDeckblaetter(root, project, matrix, settings, lists);
    const exportPath = path.join(root, "exportliste.json");
    await buildExportliste(root, project, matrix, exportPath, [], [], lists);
    const result = await prepareFinalExport(root, project, matrix, exportPath, { systemSettings: settings });
    assert.equal(result.missingFiles.length, 0);
    const text = await pdfText(result.completePdfPath);
    assert.doesNotMatch(text, /Bemerkung|INTERNE_RECHERCHE|quelle\.example|Agentenchat|Spannung|Leistung|230 V|125 W/);
    assert.match(text, /GERAET-0-44/); assert.match(text, /GERAET-1-44/);
    assert.equal(JSON.stringify(lists), original);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test("Geräte-PDFs mit altem Spaltenlayout werden bis zur Neuerzeugung nicht exportiert", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "edoku-old-device-pdf-"));
  try {
    const project = { projektname: "Künstlicher Alt-PDF-Test", projektnummer: "OLD-NOTES" };
    const lists = [device("old-notes")], matrix = [];
    const [file] = await generateGeraetelisten(root, project, lists, settings, matrix);
    const old = await PDFDocument.load(await fs.readFile(file));
    const metadata = JSON.parse(old.getSubject());
    metadata.deviceListVersion = 2;
    old.setSubject(JSON.stringify(metadata));
    old.getPage(0).drawText("INTERNE_ALTE_QUELLE", { x: 40, y: 100 });
    await fs.writeFile(file, await old.save());
    await generateInhaltsverzeichnis(root, project, matrix, settings, lists);
    const bytes = await fs.readFile(file), exportPath = path.join(root, "exportliste.json");
    const entries = await buildExportliste(root, project, matrix, exportPath, [], [], lists);
    const blocked = entries.find(entry => entry.deviceListId === "old-notes");
    assert.equal(blocked.status, "veraltet"); assert.equal(blocked.seiten, 0);
    const partial = await prepareFinalExport(root, project, matrix, exportPath, { systemSettings: settings });
    assert.doesNotMatch(await pdfText(partial.completePdfPath), /INTERNE_ALTE_QUELLE/);
    await generateGeraetelisten(root, project, lists, settings, matrix);
    const current = await buildExportliste(root, project, matrix, exportPath, [], [], lists);
    assert.equal(current.find(entry => entry.deviceListId === "old-notes").status, "vorhanden");
    const history = path.join(path.dirname(file), ".previous");
    const [folder] = await fs.readdir(history);
    assert.deepEqual(await fs.readFile(path.join(history, folder, path.basename(file))), bytes);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test("Fehlende Eltern und doppelte Originalkapitel bleiben eindeutig", () => {
  const input = [doc("orphan", "4.1"), doc("root", "5"), doc("a", "5.1"), doc("b", "5.1")];
  const before = JSON.stringify(input);
  const result = applyLogicalChapterNumbers(input, { exportOnly: true });
  assert.deepEqual(result.map((entry) => entry.displayKapitel), ["1.1", "2", "2.1", "2.2"]);
  assert.equal(JSON.stringify(input), before);
});

test("Importe teilen sich den Zähler mit vorhandenen Unterkapiteln", () => {
  const matrix = [doc("root", "12", { dokumenttyp: "Kapitel" }), doc("group", "12.1", { ebene: 2, dokumenttyp: "Plan", formularart: "Dateiliste" }), doc("existing", "12.1.1")];
  const plan = buildDocumentationPlan(matrix, [], [attachment("import")]);
  unique(plan);
  assert.equal(plan.find((entry) => entry.attachmentId).displayKapitel, "1.1.2");
  assert.equal(plan.find((entry) => entry.id === "group").requiresFile, false);
});

test("Abgewählte Dokumente verbrauchen keine Nummer; notwendige Vorfahren bleiben", () => {
  const matrix = [doc("root", "2", { dokumenttyp: "Kapitel" }), doc("off", "2.1", { export: false }), doc("on", "2.7"), doc("second", "2.7")];
  const plan = buildDocumentationPlan(matrix);
  assert.deepEqual(plan.map((entry) => entry.displayKapitel), ["1", "1.1", "1.2"]);
  const numbered = numberMatrixForExport(matrix);
  assert.equal(numbered.find((entry) => entry.id === "off").displayKapitel, "");
  assert.equal(numbered.find((entry) => entry.id === "second").displayKapitel, "1.2");
});

test("Mehrere Gerätelisten erhalten eigene Kapitel und eine Strukturüberschrift", () => {
  const plan = buildDocumentationPlan([doc("root", "6", { dokumenttyp: "Kapitel" }), doc("group", "6.4", { quelle: "data/geraetelisten.json" })], [device("a"), device("b")]);
  unique(plan);
  assert.equal(plan.filter((entry) => entry.deviceListId).length, 2);
  assert.equal(plan.find((entry) => entry.id === "group").requiresFile, false);
  assert.deepEqual(plan.filter((entry) => entry.deviceListId).map((entry) => entry.displayKapitel), ["1.1.1", "1.1.2"]);
});

test("Leere Leistungsbereichsauswahl exportiert keine Gerätelisten", () => {
  assert.equal(buildDocumentationPlan([], [device("a")], [], { aktiv: [] }).filter((entry) => entry.deviceListId).length, 0);
});

test("Stockwerke werden natürlich und bei Vorgaben in Projektreihenfolge sortiert", () => {
  const imports = ["DG", "5. OG", "EG", "UG", "1. OG"].map((stockwerk) => attachment(stockwerk, { stockwerk }));
  const natural = buildDocumentationPlan([], [], imports).filter((entry) => entry.attachmentId);
  assert.deepEqual(natural.map((entry) => entry.attachmentId), ["UG", "EG", "1. OG", "5. OG", "DG"]);
  const configured = buildDocumentationPlan([], [], imports, {}, { stockwerke: ["DG", "EG"] }).filter((entry) => entry.attachmentId);
  assert.deepEqual(configured.slice(0, 2).map((entry) => entry.attachmentId), ["DG", "EG"]);
});

test("Status gleicher Originalkapitel überschreibt keine andere Datei", () => {
  const preview = buildExportPreview({ exportliste: [{ kapitel: "1.1", originalKapitel: "2.7", titel: "A", status: "vorhanden", seiten: 3 }, { kapitel: "1.2", originalKapitel: "2.7", titel: "B", status: "fehlt" }] });
  assert.equal(preview.stats.vorhandeneDateien, 1);
  assert.equal(preview.stats.fehlendeDateien, 1);
  assert.equal(preview.stats.seiten, 3);
});

test("Überschriften werden nicht als fehlende Dateien gezählt; Ordner folgen Seiten", () => {
  const entries = [{ requiresFile: false, status: "struktur" }, { status: "vorhanden", seiten: 160 }, { status: "vorhanden", seiten: 1 }, { status: "fehlerhaft", pflicht: true }];
  const count = summarizeExportEntries(entries);
  assert.equal(count.files, 3);
  assert.equal(count.invalid, 1);
  assert.equal(count.requiredMissing, 1);
  assert.equal(estimateBinderCount(entries, 80), 3);
  assert.equal(estimateBinderCount([{ status: "vorhanden", seiten: 1700 }]), 22);
});

test("Dashboard zeigt unbekannte Pflichtdateien offen und zählt sie nicht doppelt", () => {
  const stats = buildDashboardStats({ projekt: { projektname: "Test" }, leistungsbereiche: { aktiv: [] }, matrix: [doc("root", "2", { dokumenttyp: "Kapitel", pflicht: true })], geraetelisten: [], brandschutz: [{ aktiv: true }], exportliste: [] });
  assert.ok(stats.dokumente.fehlendePflicht > 0);
  assert.ok(stats.completion.percent < 100);
  assert.equal(stats.completion.checks.find((check) => check.label === "Brandschutz").applicable, false);
  assert.equal(stats.completion.total, stats.completion.checks.filter((check) => !check.informational).reduce((sum, check) => sum + check.total, 0));
});

async function mixedFixture() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "edoku-export-test-"));
  const project = { projektname: "Kapitel-Prüfprojekt - Beispieldaten", projektnummer: "TEST-001", stockwerke: ["UG", "EG", "1. OG"] };
  const matrix = [doc("devices", "6", { titel: "Gerätelisten", dokumenttyp: "Kapitel" }), doc("devicegroup", "6.4", { titel: "Elektroinstallation", quelle: "data/geraetelisten.json" }), doc("measure", "10", { titel: "Messprotokolle", dokumenttyp: "Kapitel" }), doc("report", "10.1", { titel: "Prüfbericht" }), doc("plans", "12", { titel: "Bestandspläne", dokumenttyp: "Kapitel" }), doc("plangroup", "12.1", { titel: "Stromlaufpläne", ebene: 2, dokumenttyp: "Plan", formularart: "Dateiliste" }), doc("existing", "12.1.1", { titel: "Vorhandener Plan" })];
  const lists = [device("a"), device("b")];
  const attachments = [attachment("plan-ug", { stockwerk: "UG", relativePath: "imports/ug.pdf" }), attachment("plan-eg", { stockwerk: "EG", relativePath: "imports/eg.pdf" }), attachment("manual", { title: "Bedienungsanleitung", category: "Bedienungsanleitungen", kapitel: "3.2", relativePath: "imports/manual.pdf" })];
  lists[0].positionen[0].bedienungsanleitungId = "manual";
  await pdf(path.join(root, "imports/ug.pdf"), 2);
  await pdf(path.join(root, "imports/eg.pdf"), 3);
  await pdf(path.join(root, "imports/manual.pdf"), 4);
  const paths = await createProjectFolder(root, project);
  await pdf(path.join(paths.configPath, "10_Messprotokolle/10_1_Pruefbericht.pdf"), 3);
  await pdf(path.join(paths.configPath, "12_Bestandsplaene/12_1_1_Vorhandener_Plan.pdf"), 1);
  await generateInhaltsverzeichnis(root, project, matrix, settings, lists, attachments);
  await generateDeckblaetter(root, project, matrix, settings, lists, attachments);
  await generateGeraetelisten(root, project, lists, settings, matrix, {}, attachments);
  const exportPath = path.join(root, "exportliste.json");
  const entries = await buildExportliste(root, project, matrix, exportPath, [], attachments, lists);
  return { root, project, matrix, lists, attachments, paths, exportPath, entries };
}

test("Freigegebene Datenblätter erscheinen im Produktkapitel und im Gesamt-PDF", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "edoku-datasheet-export-"));
  try {
    const project = { projektname: "Künstlicher Datenblatttest", projektnummer: "DATA-TEST" };
    const attachments = [attachment("datasheet", { category: "Datenblätter", kapitel: "", title: "Technische Produktdaten", relativePath: "imports/datasheet.pdf" })];
    await pdf(path.join(root, "imports/datasheet.pdf"), 2);
    const plan = buildDocumentationPlan([], [], attachments);
    const imported = plan.find(entry => entry.attachmentId === "datasheet");
    const parent = plan.find(entry => entry.id === imported.parentId);
    assert.equal(parent.titel, "Produkt-Datenblätter");
    assert.equal(parent.originalKapitel, "7");
    const excluded = buildDocumentationPlan([], [], [{ ...attachments[0], export: false }]);
    assert.equal(excluded.filter(entry => entry.attachmentId).length, 0);
    await createProjectFolder(root, project);
    await generateInhaltsverzeichnis(root, project, [], settings, [], attachments);
    await generateDeckblaetter(root, project, [], settings, [], attachments);
    const entries = await buildExportliste(root, project, [], path.join(root, "exportliste.json"), [], attachments, []);
    assert.equal(entries.find(entry => entry.attachmentId === "datasheet").seiten, 2);
    assert.equal(summarizeExportEntries(entries).missing, 0);
    const result = await prepareFinalExport(root, project, [], path.join(root, "exportliste.json"), { systemSettings: settings });
    const merged = await PDFDocument.load(await fs.readFile(result.completePdfPath));
    assert.equal(merged.getPageCount(), result.summary.pages);
    assert.equal(result.missingFiles.length, 0);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test("PDFs, mehrseitige Anhänge und Gerätelisten haben denselben Plan", async () => {
  const f = await mixedFixture();
  const count = summarizeExportEntries(f.entries);
  assert.equal(count.missing, 0, JSON.stringify(f.entries.filter((entry) => entry.status === "fehlt")));
  assert.equal(f.entries.filter((entry) => entry.deviceListId && entry.status === "vorhanden").length, 2);
  assert.equal(f.entries.find((entry) => entry.attachmentId === "manual").seiten, 4);
  assert.equal(new Set(f.entries.map((entry) => entry.kapitel)).size, f.entries.length);
  const result = await prepareFinalExport(f.root, f.project, f.matrix, f.exportPath, { systemSettings: settings });
  assert.equal(result.missingRequired.length, 0);
  const merged = await PDFDocument.load(await fs.readFile(result.completePdfPath));
  const finalEntries = JSON.parse(await fs.readFile(f.exportPath));
  assert.equal(merged.getPageCount(), summarizeExportEntries(finalEntries).pages);
  for (const entry of finalEntries.filter((entry) => entry.requiresFile && entry.status === "vorhanden")) assert.equal(entry.endeSeite - entry.startSeite + 1, entry.seiten);
  const preview = buildExportPreview({ exportliste: finalEntries });
  assert.equal(preview.stats.vorhandeneDateien, result.summary.present);
  assert.equal(preview.stats.seiten, result.completePdfPages);
  const stats = buildDashboardStats({ projekt: f.project, leistungsbereiche: {}, matrix: f.matrix, geraetelisten: f.lists, anhaenge: f.attachments, brandschutz: [], exportliste: finalEntries });
  assert.equal(stats.export.gesamt, result.summary.files);
  assert.equal(stats.export.seiten, result.completePdfPages);
  await fs.mkdir(path.join(__dirname, "../output/pdf"), { recursive: true });
  await fs.copyFile(result.completePdfPath, path.join(__dirname, "../output/pdf/Kapitelpruefung_Beispieldaten.pdf"));
  await fs.mkdir(path.join(__dirname, "../output/counting-review"), { recursive: true });
  await fs.writeFile(path.join(__dirname, "../output/counting-review/mixed-result.json"), JSON.stringify({ root: f.root, inputs: { project: f.project, matrix: f.matrix, lists: f.lists, attachments: f.attachments }, ...result, entries: finalEntries }, null, 2));
});

test("Alte PDFs abgewählter Dokumente zählen nicht mit; Dateiquellen nur einmal", async () => {
  const f = await mixedFixture();
  const updated = await buildExportliste(f.root, f.project, f.matrix.map((entry) => entry.id === "report" ? { ...entry, export: false } : entry), f.exportPath, [], f.attachments, f.lists);
  assert.ok(!updated.some((entry) => entry.id === "report"));
  const paths = updated.filter((entry) => entry.status === "vorhanden").map((entry) => entry.dateipfad);
  assert.equal(paths.length, new Set(paths).size);
});

test("Nicht lesbare Anhänge werden gemeldet und verbrauchen keine PDF-Seiten", async () => {
  const f = await mixedFixture();
  await fs.writeFile(path.join(f.root, "imports/eg.pdf"), "Kein PDF");
  const entries = await buildExportliste(f.root, f.project, f.matrix, f.exportPath, [], f.attachments, f.lists);
  assert.equal(entries.find((entry) => entry.attachmentId === "plan-eg").status, "fehlerhaft");
  const result = await prepareFinalExport(f.root, f.project, f.matrix, f.exportPath, { systemSettings: settings });
  assert.equal(result.missingFiles.length, 1);
  assert.equal(result.completePdfPages, result.summary.pages);
  assert.match(await fs.readFile(result.orderFile, "utf8"), /NICHT ENTHALTENE DATEIEN/);
});

test("Mehrseitiges Inhaltsverzeichnis: Seitenzahlen und gemessene Sprungflächen stimmen", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "edoku-toc-test-"));
  const project = { projektname: "Lange Titel - Beispieldaten", projektnummer: "TEST-002" };
  const matrix = [doc("root", "1", { titel: "Prüfunterlagen", dokumenttyp: "Kapitel" }), ...Array.from({ length: 55 }, (_, i) => doc(`leaf-${i}`, `1.${i + 1}`, { titel: `Prüfdokument ${i + 1} mit einer ausführlichen Beschreibung zur Prüfung mehrzeiliger Kapitelüberschriften und korrekter Seitenwechsel im Inhaltsverzeichnis`, sortierung: 1000 + i + 1 }))];
  const paths = await createProjectFolder(root, project);
  for (let i = 0; i < 55; i += 1) await pdf(path.join(paths.configPath, `01_Betriebskarteien/1_${i + 1}_Pruefdokument.pdf`), i === 54 ? 3 : 1, `Dokument ${i + 1}`);
  await generateInhaltsverzeichnis(root, project, matrix, settings);
  await generateDeckblaetter(root, project, matrix, settings);
  const exportPath = path.join(root, "exports.json");
  await buildExportliste(root, project, matrix, exportPath);
  const result = await prepareFinalExport(root, project, matrix, exportPath, { systemSettings: settings });
  const entries = JSON.parse(await fs.readFile(exportPath));
  const toc = entries[0];
  assert.ok(toc.seiten > 1);
  assert.equal(result.missingFiles.length, 0);
  const layout = JSON.parse(await fs.readFile(path.join(root, toc.dateipfad) + ".layout.json"));
  const merged = await PDFDocument.load(await fs.readFile(result.completePdfPath));
  assert.equal(merged.getPageCount(), result.summary.pages);
  let checked = 0;
  for (const row of layout.rows) {
    const entry = entries.find((item) => item.id === row.id);
    assert.equal(row.startSeite, entry.startSeite);
    const page = merged.getPage(row.pageIndex);
    const annotations = page.node.Annots();
    let matched = false;
    for (let i = 0; i < (annotations?.size() || 0); i += 1) {
      const annotation = merged.context.lookup(annotations.get(i), PDFDict);
      const action = annotation.lookupMaybe(PDFName.of("A"), PDFDict);
      if (!action || String(action.get(PDFName.of("S"))) !== "/GoTo") continue;
      const rect = annotation.lookup(PDFName.of("Rect"), PDFArray).asArray().map((n) => n.asNumber());
      if (Math.abs(rect[3] - (page.getHeight() - row.y)) > .01) continue;
      const destination = action.lookup(PDFName.of("D"), PDFArray).get(0);
      assert.equal(String(destination), String(merged.getPage(entry.startSeite - 1).ref));
      matched = true; checked += 1; break;
    }
    assert.ok(matched, row.kapitel);
  }
  assert.equal(checked, layout.rows.length);
  await fs.writeFile(path.join(__dirname, "../output/counting-review/long-toc-result.json"), JSON.stringify({ root, tocPages: toc.seiten, totalPages: result.completePdfPages, checkedLinks: checked, pdf: result.completePdfPath }, null, 2));
});


test("Nicht zuordenbare externe PDFs werden ausdrücklich ausgewiesen", async () => {
  const f = await mixedFixture();
  await pdf(path.join(f.paths.configPath, "10_Messprotokolle/Unbekannter_Nachweis.pdf"), 2);
  const entries = await buildExportliste(f.root, f.project, f.matrix, f.exportPath, [], f.attachments, f.lists);
  assert.equal(entries[0].unzugeordneteDateien.length, 1);
  const result = await prepareFinalExport(f.root, f.project, f.matrix, f.exportPath, { systemSettings: settings });
  assert.equal(result.unassignedFiles.length, 1);
  assert.match(await fs.readFile(result.orderFile, "utf8"), /NICHT ZUGEORDNETE EXTERNE PDFS/);
});

test("Standardstruktur aus Code: jede erzeugte PDF ist genau einmal zugeordnet", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "edoku-default-test-"));
  const read = async (name) => JSON.parse(await fs.readFile(path.join(root, name), "utf8"));
  require('../services/bootstrapService').bootstrapStorage(Object.fromEntries(['DATA','CONFIG','OUTPUT','TEMPLATES','STORAGE'].map(name=>[name+'_DIR',path.join(root,name.toLowerCase())])));
  const project = { ...await read("data/projekt.json"), projektname: "Generatortest - Beispieldaten", projektnummer: "TEST-003" };
  const matrix = await read("data/dokumentenmatrix.json");
  assert.deepEqual(matrix.filter(entry => entry.ebene === 1).map(entry => entry.kapitel), Array.from({length:13}, (_,index) => String(index+1)));
  assert.ok(matrix.some(entry => entry.dokumenttyp === "Geräteliste"));
  assert.ok(matrix.some(entry => entry.dokumenttyp === "Konformitätserklärung"));
  const lists = await read("data/geraetelisten.json");
  const areas = await read("data/leistungsbereiche.json");
  const systems = await read("data/systeme.json");
  const selectedSystems = await read("data/projektSysteme.json");
  const templates = await read("config/formularTemplates.json");
  const { generateFormularPdfs, generateBrandschutzPdf } = require("../services/pdfService");
  const generated = [
    ...await generateInhaltsverzeichnis(root, project, matrix, settings, lists, [], areas),
    ...await generateFormularPdfs(root, project, matrix, areas, systems, selectedSystems, templates, settings, lists, []),
    ...await generateDeckblaetter(root, project, matrix, settings, lists, [], areas),
    ...await generateGeraetelisten(root, project, lists, settings, matrix, areas),
    ...await generateBrandschutzPdf(root, project, [], settings, matrix, lists, areas)
  ];
  const entries = await buildExportliste(root, project, matrix, path.join(root, "exports.json"), selectedSystems, [], lists, areas);
  const present = entries.filter((entry) => entry.status === "vorhanden");
  assert.equal(new Set(present.map((entry) => entry.dateipfad)).size, present.length);
  for (const file of generated) assert.ok(present.some((entry) => path.join(root, entry.dateipfad) === file), path.basename(file));
  assert.equal(present.length, generated.length);
});


test("Alte generierte PDFs werden nach Kapitelverschiebungen nicht falsch zugeordnet", async () => {
  const f = await mixedFixture();
  const changed = f.matrix.map((entry) => entry.id === "devices" ? { ...entry, id: "other-devices", titel: "Andere Unterlagen" } : entry);
  const entries = await buildExportliste(f.root, f.project, changed, f.exportPath, [], f.attachments, f.lists);
  assert.equal(entries.find((entry) => entry.id === "other-devices").status, "veraltet");
  assert.ok(summarizeExportEntries(entries).invalid >= 1);
});


test("Fremde PDF-Metadaten verändern die Lesbarkeit und Seitenzahl nicht", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "edoku-metadata-test-"));
  const file = path.join(root, "external.pdf");
  const document = await PDFDocument.create(); document.addPage(); document.setSubject("null");
  await fs.writeFile(file, await document.save());
  const { inspectPdf } = require("../services/exportService");
  const result = await inspectPdf(file);
  assert.equal(result.status, "vorhanden"); assert.equal(result.seiten, 1);
});


test("Strukturüberschriften verbrauchen keine Dateinummer; finale Dateien sind lückenlos", async () => {
  const f = await mixedFixture();
  const files = f.entries.filter((entry) => entry.requiresFile);
  assert.deepEqual(files.map((entry) => entry.reihenfolge), Array.from({ length: files.length }, (_, i) => i + 1));
  assert.ok(f.entries.filter((entry) => !entry.requiresFile).every((entry) => entry.reihenfolge === null));
  const result = await prepareFinalExport(f.root, f.project, f.matrix, f.exportPath, { systemSettings: settings });
  const copied = (await fs.readdir(f.paths.finalPath)).filter((name) => /^\d{3}_.*\.pdf$/.test(name)).sort();
  assert.equal(copied.length, result.summary.present);
  assert.deepEqual(copied.map((name) => Number(name.slice(0, 3))), Array.from({ length: copied.length }, (_, i) => i + 1));
});

test('PDF-Fußlogo entspricht der GUI-Bildmarke, bleibt verlinkt und lässt sich deaktivieren',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-footer-branding-'));
  const {decodePDFRawStream,PDFRawStream}=require('pdf-lib'),PNG=require('png-js');
  const iconFile=require('../services/brandingAssetService').pdfBrandIcon();
  const pixels=await new Promise(resolve=>PNG.decode(iconFile,resolve));
  const expectedRGB=Buffer.alloc(256*256*3),expectedAlpha=Buffer.alloc(256*256);
  for(let pixel=0;pixel<256*256;pixel++){expectedRGB.set(pixels.subarray(pixel*4,pixel*4+3),pixel*3);expectedAlpha[pixel]=pixels[pixel*4+3];}
  const check=async(file,enabled)=>{
    const pdf=await PDFDocument.load(await fs.readFile(file));
    for(const page of pdf.getPages()){
      const resources=page.node.Resources(),objects=resources.lookupMaybe(PDFName.of('XObject'),PDFDict);
      const images=objects?objects.values().map(ref=>pdf.context.lookup(ref)).filter(object=>object instanceof PDFRawStream&&object.dict.get(PDFName.of('Subtype'))?.toString()==='/Image'):[];
      const logos=images.filter(image=>image.dict.get(PDFName.of('Width'))?.asNumber()===256&&image.dict.get(PDFName.of('Height'))?.asNumber()===256);
      assert.equal(logos.length,enabled?1:0);
      if(enabled){
        assert.deepEqual(Buffer.from(decodePDFRawStream(logos[0]).decode()),expectedRGB);
        const mask=pdf.context.lookup(logos[0].dict.get(PDFName.of('SMask')));assert.deepEqual(Buffer.from(decodePDFRawStream(mask).decode()),expectedAlpha);
      }
      const annotations=page.node.Annots(),links=annotations?annotations.asArray().map(ref=>pdf.context.lookup(ref)).filter(annotation=>{
        const action=annotation.lookupMaybe(PDFName.of('A'),PDFDict);return action?.get(PDFName.of('URI'))?.decodeText?.()==='https://nickgm.de';
      }):[];
      assert.equal(links.length,enabled?1:0);
    }
    return pdf.getPageCount();
  };
  try{
    const project={projektname:'Künstlicher Logo-Test',projektnummer:'LOGO-TEST'};
    const lists=[device('brand-icon',{positionen:Array.from({length:45},(_,i)=>({pos:i+1,hersteller:'Test',system:'Testsystem',typ:'Testgerät '+i,beschreibung:'Künstlicher Nachweis, keine reale Anlagendokumentation'}))})];
    const original=JSON.stringify(lists),matrix=[];
    const [file]=await generateGeraetelisten(root,project,lists,{},matrix);assert.ok(await check(file,true)>1);
    await generateInhaltsverzeichnis(root,project,matrix,{},lists);
    const exportPath=path.join(root,'exportliste.json');await buildExportliste(root,project,matrix,exportPath,[],[],lists);
    const result=await prepareFinalExport(root,project,matrix,exportPath,{systemSettings:{}});await check(result.completePdfPath,true);
    await generateGeraetelisten(root,project,lists,settings,matrix);await check(file,false);
    assert.equal(JSON.stringify(lists),original);
  }finally{await fs.rm(root,{recursive:true,force:true});}
});
