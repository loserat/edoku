const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), vm = require('node:vm');
const ejs = require('ejs');
const { buildWorkspace } = require('../services/assistantWorkspaceService');
const entry = (overrides = {}) => ({ job:{id:'job',projectId:'synthetic'},pending:[],approved:[],openQuestions:[],workItems:[],projectReadiness:{requirements:[]},agentIssues:[],datasheetCoverage:{summary:{articles:1,approved:0},items:[]},...overrides });
const group = (id,kind,patch = {}) => ({ id,kind,state:'pending',candidateCount:1,...patch });
const article = groups => ({ id:'a',manufacturer:'Muster',model:'A100',status:'needs_identity',references:[{}],candidateGroups:groups });
const doc = {id:'pdf',title:'Künstliches PDF',category:'Nachweise',mimeType:'application/pdf',state:'pending',bytes:1024};
async function renderFiles(review,filter='pending',documents=[doc]) {
 return ejs.renderFile(path.join(__dirname,'../views/partials/assistantFiles.ejs'),{section:'dateien',fileFilter:filter,base:'/assistent/auftraege/job',showControls:false,pending:documents.filter(d=>d.state==='pending'),approved:[],documentGroups:documents.filter(d=>filter==='all'||d.state===filter).length?[{category:'Nachweise',documents:documents.filter(d=>filter==='all'||d.state===filter)}]:[],reviewChoices:review.choices,blockedChoices:review.blockedChoices});
}
test('Prüfliste bündelt jede vorhandene Artikel- und Dokumentgruppe genau einmal, ohne Primärdaten zu ändern',async()=>{
 const coverage={summary:{articles:1,approved:0},items:[article([group('source','document'),group('identity','article')])]};
 const entries=[entry({pending:[doc],datasheetCoverage:coverage}),entry({job:{id:'second',projectId:'synthetic'},datasheetCoverage:coverage})];
 const before=JSON.stringify(entries),w=buildWorkspace(entries);
 assert.equal(w.review.pendingCount,3);assert.equal(w.review.choices.length,2);assert.equal(JSON.stringify(entries),before);
 const html=await renderFiles(w.review);assert.match(html,/Quelle auswählen/);assert.match(html,/Artikel zuordnen/);assert.match(html,/id="review-pdf"/);
 for(const id of ['source','identity'])assert.match(html,new RegExp('id="review-'+id+'"[^>]+href="/assistent/kandidaten/'+id+'"'));
 assert.equal((html.match(/data-review-entry/g)||[]).length,3);assert.doesNotMatch(html,/<form|uebernehmen|name="outcome"/);
});
test('Blockierte Auswahlen bleiben Status und werden weder als fehlende Datei noch als Pflichtauswahl gezählt',async()=>{
 const groups=[group('blocked','document',{attempt:{state:'blocked'}}),group('protected','article',{state:'selected',application:{state:'blocked'}}),group('saved','document',{state:'selected'}),group('old','article',{state:'superseded'})];
 const w=buildWorkspace([entry({datasheetCoverage:{summary:{articles:1,approved:0},items:[article(groups)]}})]);
 assert.equal(w.review.pendingCount,0);assert.equal(w.review.choices.length,0);assert.equal(w.review.blockedChoices.length,2);
 const html=await renderFiles(w.review,'pending',[]);assert.match(html,/Technisch blockiert/);assert.doesNotMatch(html,/data-review-entry|Keine Prüfung offen|Quelle auswählen|Artikel zuordnen/);
 assert.doesNotMatch(await renderFiles(w.review,'approved',[]),/review-blocked|review-protected/);
});
test('Dateifilter erhalten Original-PDFs und zeigen Quellenauswahlen nur in Zu prüfen oder Alle',async()=>{
 const w=buildWorkspace([entry({pending:[doc],datasheetCoverage:{summary:{articles:1,approved:0},items:[article([group('source','document')])]}})]);
 const docs=[doc,{...doc,id:'approved',state:'approved',title:'Übernommenes Original'}];
 const approved=await renderFiles(w.review,'approved',docs);assert.match(approved,/Übernommenes Original/);assert.doesNotMatch(approved,/review-source|review-pdf"/);
 const all=await renderFiles(w.review,'all',docs);for(const id of ['pdf','approved','source'])assert.match(all,new RegExp('id="review-'+id+'"'));
});
async function mixedClient({type='edoku-candidate-saved',links=[],foreign=false,refreshFails=false}={}){
 const callbacks=new Map(),events=new Map(),source={},opened=[];let closed=0,fetches=0;
 const frame={contentWindow:source,src:'https://synthetic.invalid/assistent/kandidaten/finished?panel=1'};
 const updates={dataset:{projectId:'synthetic'},querySelector:()=>({})},target={innerHTML:'old',querySelector:()=>null};
 const drawer={querySelector:s=>s==='iframe'?frame:s==='[data-drawer-content]'?{replaceChildren(){}}:null,addEventListener:(name,fn)=>callbacks.set(name,fn),close(){closed++;callbacks.get('close')?.();}};
 const rows=links.map(x=>({href:x.href,closest:()=>x.hidden?{}:null,click:()=>opened.push(x.href)}));
 const document={addEventListener:(name,fn)=>events.set(name,fn),querySelector:s=>({'[data-work-drawer]':drawer,'[data-assistant-updates]':updates,'[data-workspace-content]':target,'[data-file-list]':{}}[s]||null),querySelectorAll:s=>s==='a[data-review-entry][data-review-state="pending"]'?rows:[],getElementById:()=>null};
 const window={addEventListener:(name,fn)=>events.set('window:'+name,fn)};
 vm.runInNewContext(await fs.readFile(path.join(__dirname,'../public/js/assistant-workspace.js'),'utf8'),{document,window,location:{origin:'https://synthetic.invalid',href:'https://synthetic.invalid/assistent?ansicht=dateien',search:'?ansicht=dateien'},URL,URLSearchParams,Event,HTMLIFrameElement:class{},confirm:()=>true,fetch:async()=>{fetches++;if(refreshFails)throw Error('offline');return{ok:true,json:async()=>({ok:true,projectId:'synthetic',html:'new',viewVersion:'v2'})};}});
 events.get('DOMContentLoaded')();await events.get('window:message')({origin:foreign?'https://foreign.invalid':'https://synthetic.invalid',source,data:{type,projectId:'synthetic',queueComplete:true,requestNext:true}});
 return{closed,opened,fetches};
}
test('Gemischte Prüfserie wechselt PDF und Quelle, respektiert Suche und beendet den letzten Dialog',async()=>{
 const source='/assistent/kandidaten/source',pdf='/assistent/auftraege/job/dateien/pdf';
 for(const [type,href] of [['edoku-review-saved',source],['edoku-candidate-saved',pdf]]){
  const r=await mixedClient({type,links:[{href:'/assistent/kandidaten/hidden',hidden:true},{href}]});assert.equal(r.closed,1);assert.deepEqual(r.opened,[href]);assert.equal(r.fetches,1);
 }
 assert.deepEqual((await mixedClient()).opened,[]);assert.equal((await mixedClient()).closed,1);
 assert.deepEqual((await mixedClient({links:[{href:source,hidden:true}]})).opened,[]);
 assert.equal((await mixedClient({foreign:true,links:[{href:source}]})).fetches,0);
 assert.deepEqual((await mixedClient({refreshFails:true,links:[{href:source}]})).opened,[]);
});

test('GUI-Route: Dateien prüfen zeigt PDF und beide bestehenden Auswahlarten; POST bleibt Auswahl ohne Dateifreigabe',async()=>{
 const {fixture}=require('./helpers/integrationFixture'),{seed}=require('./helpers/reviewWorkspaceFixture');
 const f=await fixture();try{
  const seeded=await seed(f),cookies=new Map();
  const browser=async(url,fields)=>{const r=await fetch(f.base+url,{redirect:'manual',method:fields?'POST':'GET',headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; ')},body:fields?new URLSearchParams(fields):undefined});for(const raw of r.headers.getSetCookie()){const p=raw.split(';')[0],i=p.indexOf('=');cookies.set(p.slice(0,i),p.slice(i+1));}return r;};
  let html=await(await browser('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];assert.equal((await browser('/login',{_csrf:csrf,email:'alice',password:f.password})).status,302);
  html=await(await browser('/assistent?ansicht=dateien')).text();for(const id of [seeded.pdfId,seeded.articleGroup.id,seeded.documentGroup.id])assert.match(html,new RegExp('id="review-'+id+'"'));
  assert.doesNotMatch(await(await browser('/assistent?ansicht=dateien&filter=approved')).text(),/data-review-entry/);
  html=await(await browser('/assistent/kandidaten/'+seeded.documentGroup.id)).text();csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
  const revision=html.match(/name="_projectRevision" value="([^"]+)"/)[1];
  const response=await browser('/assistent/kandidaten/'+seeded.documentGroup.id+'/entscheidung',{_csrf:csrf,_projectRevision:revision,projectId:'same',version:seeded.documentGroup.version,outcome:'unknown'});
  assert.equal(response.status,302);assert.match(response.headers.get('location'),/ansicht=dateien/);
  assert.equal(f.db.prepare("SELECT count(*) n FROM document_proposals WHERE state='approved'").get().n,0);
 }finally{await f.cleanup();}
});

test('Prüfliste verlinkt projektweite Bestandsdateien in den tatsächlich besitzenden Auftrag',async()=>{
 const html=await ejs.renderFile(path.join(__dirname,'../views/partials/assistantDatasheets.ejs'),{base:'/assistent/auftraege/current',coverageFilter:'all',datasheetCoverage:{summary:{approved:1,articles:1,positions:1,pending:0},items:[{...article([]),status:'approved',documents:[{id:'anh_pdf',title:'Original aus anderem Auftrag',url:'/assistent/auftraege/owner/dateien/pdf'}]}]}});
 assert.match(html,/href="\/assistent\/auftraege\/owner\?ansicht=dateien&amp;filter=all#review-pdf"/);
 assert.doesNotMatch(html,/current\?ansicht=dateien[^"\n]*#review-pdf/);
});

test('Gemischte Prüfserie erhält einen während verzögertem Refresh neu geöffneten Dialog samt Entwurf',async()=>{
 for(const type of ['edoku-candidate-saved','edoku-review-saved']){
  const handlers=new Map(),windowHandlers=new Map();let frame,closed=0,automatic=0,release,started;
  const fetchStarted=new Promise(resolve=>started=resolve),pendingFetch=new Promise(resolve=>release=resolve);
  class Frame{constructor(){this.dataset={};this.contentWindow={};this.draft='';}addEventListener(){}}
  frame=new Frame();frame.src='https://synthetic.invalid/assistent/kandidaten/finished';const oldSource=frame.contentWindow;
  const slot={replaceChildren(value){frame=value||null;}};
  const drawer={open:true,classList:{toggle(){}},querySelector:s=>s==='iframe'?frame:s==='[data-drawer-content]'?slot:s==='.assistant-drawer-bar strong'?{}:{focus(){}},setAttribute(){},addEventListener:(name,fn)=>handlers.set('drawer:'+name,[fn]),showModal(){this.open=true;},close(){this.open=false;closed++;for(const fn of handlers.get('drawer:close')||[])fn();}};
  const updates={dataset:{projectId:'synthetic'},querySelector:()=>({})},target={innerHTML:'old',querySelector:()=>null};
  const link=href=>({href,dataset:{},closest:s=>s==='[hidden]'?null:null,focus(){}});
  function clickLink(item){const event={target:{closest:s=>s==='a[data-candidate-choice]'?item:null},button:0,preventDefault(){}};for(const fn of handlers.get('click')||[])fn(event);}
  const next=link('https://synthetic.invalid/assistent/kandidaten/automatic');next.click=()=>{automatic++;clickLink(next);};
  const document={addEventListener:(name,fn)=>handlers.set(name,[...(handlers.get(name)||[]),fn]),querySelector:s=>({'[data-work-drawer]':drawer,'[data-assistant-updates]':updates,'[data-workspace-content]':target,'[data-file-list]':{}}[s]||null),querySelectorAll:s=>s==='a[data-review-entry][data-review-state="pending"]'?[next]:[],getElementById:()=>null,createElement:()=>new Frame()};
  vm.runInNewContext(await fs.readFile(path.join(__dirname,'../public/js/assistant-workspace.js'),'utf8'),{document,window:{addEventListener:(name,fn)=>windowHandlers.set(name,fn)},location:{origin:'https://synthetic.invalid',href:'https://synthetic.invalid/assistent?ansicht=dateien',search:'?ansicht=dateien'},URL,URLSearchParams,Event,HTMLIFrameElement:Frame,confirm:()=>true,fetch:async()=>{started();await pendingFetch;return{ok:true,json:async()=>({ok:true,projectId:'synthetic',html:'new',viewVersion:'v2'})};}});
  for(const fn of handlers.get('DOMContentLoaded'))fn();
  const saving=windowHandlers.get('message')({origin:'https://synthetic.invalid',source:oldSource,data:{type,projectId:'synthetic',queueComplete:true,requestNext:true}});
  await fetchStarted;
  clickLink(link('https://synthetic.invalid/assistent/kandidaten/new-user-choice'));
  const draftFrame=frame;draftFrame.draft='Neue ungespeicherte Eingabe';
  await windowHandlers.get('message')({origin:'https://synthetic.invalid',source:draftFrame.contentWindow,data:{type:'edoku-review-dirty',dirty:true}});
  // Ein verspätetes natives close darf den inzwischen neuen Frame nicht leeren.
  for(const fn of handlers.get('drawer:close')||[])fn();
  assert.equal(frame,draftFrame);
  release();await saving;
  assert.equal(automatic,0,type);assert.equal(frame,draftFrame,type);assert.equal(frame.draft,'Neue ungespeicherte Eingabe');assert.equal(drawer.open,true);assert.equal(closed,1);
 }
});
