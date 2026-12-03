const test=require('node:test'),assert=require('node:assert/strict');
const {PDFDocument}=require('pdf-lib');
const {fixture}=require('./helpers/integrationFixture');
const {scopes}=require('../src/api/schemas');
const {createDocumentAssistantService}=require('../services/documentAssistantService');

test('Prüfreihenfolge bleibt nach Statusänderungen stabil und springt am Ende nicht zurück',()=>{
 const {compareReviewDocuments,reviewNavigation}=require('../services/assistantReviewNavigation');
 const docs=[{id:'a',title:'GIRA offen',category:'Datenblätter',state:'pending'},{id:'b',title:'NIEDAX aktuell',category:'Datenblätter',state:'approved'},{id:'c',title:'OBO 10',category:'Datenblätter',state:'withdrawn'},{id:'d',title:'OBO 2',category:'Datenblätter',state:'pending'}];
 assert.deepEqual([...docs].sort(compareReviewDocuments).map(x=>x.id),['a','b','d','c']);
 const nav=reviewNavigation(docs,'b');assert.equal(nav.next.id,'d');assert.equal(nav.earlierPending,1);assert.equal(nav.remainingPending,2);
 const end=reviewNavigation(docs.map(x=>x.id==='d'?{...x,state:'approved'}:x),'d');assert.equal(end.next,null);assert.equal(end.earlierPending,1);assert.equal(end.remainingPending,1);
 assert.equal(reviewNavigation(docs,'missing').next,null);
});

test('GUI: nach Freigabe in der Mitte weiter, auch ohne JavaScript; frühere Gira-Datei bleibt offen',async()=>{
 const f=await fixture();try{
  const token=f.makeToken('alice',{scopes}).token,req=(url,options={})=>f.request(url,{token,...options});
  const service=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
  const job=service.create('alice','same',{instruction:'Synthetische Prüfung: frühere Datei überspringen und in sichtbarer Reihenfolge weiterprüfen.'});
  const docs={};
  for(const title of ['GIRA offen','OBO nächstes','NIEDAX aktuell','TRILUX letztes']){
   const pdf=await PDFDocument.create();pdf.addPage().drawText('Test '+title.replace(/[^a-zA-Z ]/g,''));
   docs[title]=await service.propose('alice',job.id,{title,category:'Nachweise',sourceLabel:'Synthetischer Test',reason:'Reihenfolge prüfen; keine echten Projektdateien.'},{buffer:Buffer.from(await pdf.save()),originalName:'test.pdf'});
  }
  const cookies=new Map();const browser=async(url,options={})=>{const response=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}return response;};
  let html=await(await browser('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
  assert.equal((await browser('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:f.password,_csrf:csrf})})).status,302);
  const base='/assistent/auftraege/'+job.id;
  html=await(await browser(base+'?ansicht=dateien')).text();csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
  const links=Object.values(docs).map(d=>({title:d.title,index:html.indexOf('href="'+base+'/dateien/'+d.id+'"')})).sort((a,b)=>a.index-b.index);
  assert.deepEqual(links.map(x=>x.title),['GIRA offen','NIEDAX aktuell','OBO nächstes','TRILUX letztes']);
  async function approve(title,json=true){
   const d=docs[title];await(await browser(base+'/dateien/'+d.id+'/inhalt')).arrayBuffer();
   const revision=(await req('/projects/same')).etag.slice(1,-1);
   return browser(base+'/dateien/'+d.id+'/uebernehmen',{method:'POST',headers:json?{Accept:'application/json'}:{},body:new URLSearchParams({_csrf:csrf,_projectRevision:revision,title:d.title,category:d.category,sha256:d.sha256,revision,reviewed:'on',continueReview:'1',panel:'1'})});
  }
  let response=await approve('NIEDAX aktuell');assert.equal(response.status,200);let value=await response.json();
  assert.equal(value.nextUrl,base+'/dateien/'+docs['OBO nächstes'].id);assert.equal(value.earlierPending,1);
  response=await approve('OBO nächstes',false);assert.equal(response.status,302);assert.ok(response.headers.get('location').startsWith(base+'/dateien/'+docs['TRILUX letztes'].id+'?panel=1&'));
  response=await approve('TRILUX letztes');assert.equal(response.status,200);value=await response.json();assert.equal(value.nextUrl,null);assert.equal(value.earlierPending,1);assert.equal(value.remainingPending,1);
  const current=service.get('alice',job.id);assert.equal(current.documents.filter(x=>x.state==='approved').length,3);assert.equal(current.documents.find(x=>x.title==='GIRA offen').state,'pending');
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM document_review_views WHERE proposal_id=?').get(docs['GIRA offen'].id).n,0);
  response=await approve('GIRA offen');assert.equal(response.status,200);value=await response.json();
  assert.equal(value.remainingPending,0);assert.equal(value.earlierPending,0);assert.equal(value.nextUrl,null);
  assert.equal(service.get('alice',job.id).documents.filter(x=>x.state==='approved').length,4);
 }finally{await f.cleanup();}
});

// Execute the actual browser scripts against a small DOM/event contract. HTTP and
// message boundaries stay controlled; real project files and approvals are absent.
async function reviewClient(options={}){
 const {embedded=true,nextUrl=null,state='approved',ok=true}=options,remainingPending=Object.hasOwn(options,'remainingPending')?options.remainingPending:0;
 const fs=require('node:fs/promises'),vm=require('node:vm');
 const listeners=new Map(),messages=[],events=[],children=[],navigations=[];
 const node=()=>({hidden:false,setAttribute(){},removeAttribute(){},addEventListener(){},focus(){}});
 const tabs=node(),actions=node();
 const review={dataset:{reviewProject:'synthetic',reviewJob:'job_test',reviewId:'doc_test'},querySelector:s=>s==='[data-review-tabs]'?tabs:s==='[data-review-actions]'?actions:null,querySelectorAll:()=>[]};
 let current=review;
 const host={querySelector:s=>s==='[data-review-id]'?current:null,querySelectorAll:()=>[],contains:()=>true,setAttribute(){},removeAttribute(){},append:n=>children.push(n),replaceChildren(){current=null;children.length=0;}};
 const document={querySelector:s=>s==='[data-review-host]'?host:null,createElement:tag=>({...node(),tag,textContent:''}),addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);},dispatchEvent(event){events.push(event.type);for(const fn of listeners.get(event.type)||[])fn(event);}};
 const window={},parent=embedded?{postMessage:data=>messages.push(data)}:window;
 const location={origin:'https://edoku.invalid',href:'https://edoku.invalid/assistent/auftraege/job_test/dateien/doc_test',search:'',replace:url=>navigations.push(url)};
 const context={document,window,parent,location,URL,URLSearchParams,Event,AbortSignal,FormData:class{*[Symbol.iterator](){yield ['reviewed','on'];}},history:{replaceState(){}},fetch:async(url,options)=>({ok,status:ok?200:409,json:async()=>options?.method==='POST'?{ok,projectId:'synthetic',jobId:'job_test',proposalId:'doc_test',state,nextUrl,remainingPending,earlierPending:remainingPending}:{ok:true,projectId:'synthetic',jobId:'job_test',proposalId:'next',state:'pending',html:'next file',viewVersion:'v2'}})};
 vm.runInNewContext(await fs.readFile(require('node:path').join(__dirname,'../public/js/assistant-review.js'),'utf8'),context);
 for(const fn of listeners.get('DOMContentLoaded'))fn();
 const form={action:'/decision',matches:()=>true,reportValidity:()=>true};
 for(const fn of listeners.get('submit'))await fn({target:form,preventDefault(){}});
 return {saved:messages.find(x=>x.type==='edoku-review-saved'),events,children,navigations,reviewPresent:!!current};
}

test('Prüfclient beendet erst nach bestätigter letzter Einzelentscheidung; Standalone kehrt zur Liste zurück',async()=>{
 for(const state of ['approved','rejected','withdrawn']){
  const result=await reviewClient({state});assert.equal(result.saved.queueComplete,true,state);assert.equal(result.saved.state,state);assert.equal(result.reviewPresent,false);assert.equal(result.children.length,0);assert.ok(result.events.includes('edoku-review-dispose'));assert.deepEqual(result.navigations,[]);
 }
 const standalone=await reviewClient({embedded:false});assert.equal(standalone.saved,undefined);assert.deepEqual(standalone.navigations,['/assistent/auftraege/job_test?ansicht=dateien&filter=pending']);
 for(const options of [{remainingPending:1},{remainingPending:undefined},{nextUrl:'/assistent/auftraege/job_test/dateien/next'},{ok:false}]){
  // An explicitly absent count must stay absent rather than receive the default.
  const result=await reviewClient({...options,remainingPending:Object.hasOwn(options,'remainingPending')?options.remainingPending:0});
  if(options.ok===false)assert.equal(result.saved,undefined);else assert.equal(result.saved.queueComplete,false);
  assert.deepEqual(result.navigations,[]);
 }
});

async function workspaceClient(options={}){
 const {origin='https://edoku.invalid',sourceMatches=true,projectId='synthetic',refreshFails=false,type='edoku-review-saved',requestNext=false,outcome='select',applicationBlocked=false}=options,queueComplete=Object.hasOwn(options,'queueComplete')?options.queueComplete:true;
 const fs=require('node:fs/promises'),vm=require('node:vm'),listeners=new Map(),messages=new Map();let frame={},closed=0,fetches=0;
 let nextOpened=0;const feedback={textContent:'',hidden:true};
 const text={textContent:''},updates={dataset:{projectId:'synthetic'},hidden:true,querySelector:()=>text},target={innerHTML:'before',querySelector:()=>null};
 const drawer={querySelector:s=>s==='iframe'?(frame?{contentWindow:frame,src:'https://edoku.invalid/assistent/kandidaten/current?panel=1'}:null):s==='[data-drawer-content]'?{replaceChildren(){frame=null;}}:null,addEventListener:(type,fn)=>listeners.set('drawer:'+type,fn),close(){closed++;listeners.get('drawer:close')?.();}};
 const links=[{href:'/assistent/kandidaten/current',closest:()=>null,click(){throw Error('Erledigte Auswahl erneut geöffnet');}},{href:'/assistent/kandidaten/hidden',closest:()=>({hidden:true}),click(){throw Error('Ausgefilterte Auswahl geöffnet');}},{href:'/assistent/kandidaten/next',closest:()=>null,click(){nextOpened++;}}];
 const document={querySelector:s=>s==='[data-work-drawer]'?drawer:s==='[data-assistant-updates]'?updates:s==='[data-workspace-content]'?target:s==='[data-decision-feedback]'?feedback:null,querySelectorAll:s=>s==='a[data-candidate-choice][data-choice-state="pending"]'?links:[],addEventListener:(type,fn)=>{if(type==='DOMContentLoaded')listeners.set(type,fn);},getElementById:()=>null};
 const window={addEventListener:(type,fn)=>messages.set(type,fn)},location={origin:'https://edoku.invalid',href:'https://edoku.invalid/assistent/auftraege/job_test?ansicht=dateien',search:'?ansicht=dateien'};
 const context={document,window,location,URL,URLSearchParams,Event,HTMLIFrameElement:class{},confirm:()=>true,fetch:async()=>{fetches++;if(refreshFails)throw Error('offline');return{ok:true,json:async()=>({ok:true,projectId:'synthetic',html:'empty current file list',viewVersion:'v2'})};}};
 vm.runInNewContext(await fs.readFile(require('node:path').join(__dirname,'../public/js/assistant-workspace.js'),'utf8'),context);listeners.get('DOMContentLoaded')();
 await messages.get('message')({origin,source:sourceMatches?frame:{},data:{type,projectId,jobId:'job_test',queueComplete,requestNext,outcome,applicationBlocked}});
 await new Promise(resolve=>setImmediate(resolve));return{closed,fetches,html:target.innerHTML,notice:text.textContent,updatesHidden:updates.hidden,nextOpened,feedback:feedback.textContent};
}

test('Prüfdialog schließt und aktualisiert einmal; fremde oder nicht abgeschlossene Meldungen schließen ihn nicht',async()=>{
 const done=await workspaceClient();assert.equal(done.closed,1);assert.equal(done.fetches,1);assert.equal(done.html,'empty current file list');
 for(const queueComplete of [false,undefined,'true'])assert.equal((await workspaceClient({queueComplete})).closed,0);
 for(const options of [{origin:'https://foreign.invalid'},{sourceMatches:false},{projectId:'other'}]){const result=await workspaceClient(options);assert.equal(result.closed,0);assert.equal(result.fetches,0);}
 const offline=await workspaceClient({refreshFails:true});assert.equal(offline.closed,1);assert.equal(offline.fetches,1);assert.equal(offline.updatesHidden,false);assert.match(offline.notice,/Entscheidung gespeichert/);
});

test('Artikelentscheidung öffnet nur nach erfolgreichem Neuladen die nächste sichtbare unbeantwortete Auswahl',async()=>{
 const done=await workspaceClient({type:'edoku-candidate-saved',requestNext:true});assert.equal(done.closed,1);assert.equal(done.fetches,1);assert.equal(done.nextOpened,1);assert.match(done.feedback,/Zuordnung gespeichert/);
 for(const requestNext of [false,undefined,'true'])assert.equal((await workspaceClient({type:'edoku-candidate-saved',requestNext})).nextOpened,0);
 const failed=await workspaceClient({type:'edoku-candidate-saved',requestNext:true,refreshFails:true});assert.equal(failed.nextOpened,0);assert.equal(failed.updatesHidden,false);
 for(const options of [{origin:'https://foreign.invalid'},{sourceMatches:false},{projectId:'other'}])assert.equal((await workspaceClient({type:'edoku-candidate-saved',requestNext:true,...options})).nextOpened,0);
 for(const outcome of ['none','unknown'])assert.match((await workspaceClient({type:'edoku-candidate-saved',outcome})).feedback,/gespeichert/i);
 assert.match((await workspaceClient({type:'edoku-candidate-saved',applicationBlocked:true})).feedback,/Verknüpfungen müssen noch technisch geklärt/);
});
