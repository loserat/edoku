const test=require('node:test'),assert=require('node:assert/strict');
const {candidateDecisionView,documentDecisionView}=require('../services/assistantDecisionViewService');

test('GUI unterscheidet Typzuordnung von tatsächlichem Einbau und bewahrt Originalangaben',()=>{
 const group={kind:'article',state:'pending',reason:'INTERNE ANWEISUNG: nie selbst bestätigen',candidates:[{manufacturer:'Muster',model:'KUS 5 FT'}]};
 const row={hersteller:'Muster',typ:'KU SS FT',farbe:'verzinkt'},before=JSON.stringify([group,row]),view=candidateDecisionView(group,row);
 assert.equal(view.current.model,'KU SS FT');assert.equal(view.current.variant,'verzinkt');assert.equal(view.title,'Artikelbezeichnung klären');
 assert.match(view.summary,/Typbezeichnung/);assert.doesNotMatch(JSON.stringify(view),/INTERNE ANWEISUNG|wurde verbaut/);assert.equal(view.actionLabel,'Zuordnung bestätigen');assert.equal(JSON.stringify([group,row]),before);
 for(const state of ['selected','none','unknown'])assert.doesNotMatch(candidateDecisionView({...group,state},row).summary,/Bitte bestätige|Welche Herstellerangabe/);
 assert.equal(candidateDecisionView(group,null).current.model,'');
});

test('Manuelle Browserquellenprüfung bleibt von Artikelprüfung und gespeicherter Dateientscheidung getrennt',()=>{
 const review={state:'pending',productVerification:{state:'matched',sourceAssurance:'client_browser_observation'}},before=JSON.stringify(review);
 const view=documentDecisionView(review);assert.equal(view.kind,'source');assert.equal(view.statusLabel,'Quelle selbst prüfen');assert.equal(view.checks.length,2);assert.match(view.summary,/von dir geprüft/);assert.doesNotMatch(view.summary,/Herkunft bestätigt/);assert.equal(JSON.stringify(review),before);
 assert.equal(documentDecisionView({state:'pending',productVerification:{state:'matched'}}).kind,'file');
 assert.equal(documentDecisionView({...review,productVerification:{state:'blocked'}}).statusLabel,'Technische Prüfung offen');
 assert.equal(documentDecisionView({...review,state:'approved'}).pending,false);
});

test('Inline-Antwort speichert im richtigen Auftrag und gibt keine Datei frei; klassische Formulare bleiben gültig',async()=>{
 const {fixture}=require('./helpers/integrationFixture'),{scopes}=require('../src/api/schemas');const f=await fixture();
 try{
  const token=f.makeToken('alice',{scopes}).token;
  const created=await f.request('/projects/same/assistant/jobs',{token,method:'POST',body:{instruction:'Künstliche Prüfung gezielter Benutzerantworten ohne Dateifreigabe.'}});assert.equal(created.status,201);
  const jobId=created.data.data.id,api='/projects/same/assistant/jobs/'+jobId;
  assert.equal((await f.request(api,{token,method:'PATCH',body:{questions:[{id:'room',prompt:'In welchem Raum?',required:true},{id:'date',prompt:'Welches Datum?',required:true}]}})).status,200);
  const cookies=new Map();const request=async(url,fields)=>{const response=await fetch(f.base+url,{redirect:'manual',method:fields?'POST':'GET',headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(fields?{Accept:'application/json'}:{})},body:fields?new URLSearchParams(fields):undefined});for(const raw of response.headers.getSetCookie()){const p=raw.split(';')[0],i=p.indexOf('=');cookies.set(p.slice(0,i),p.slice(i+1));}return response;};
  let html=await(await request('/login')).text(),csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];assert.equal((await request('/login',{_csrf:csrf,email:'alice',password:f.password})).status,302);
  html=await(await request('/assistent')).text();csrf=html.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];assert.match(html,/name="inlineAnswer" value="1"/);
  const response=await request('/assistent/auftraege/'+jobId+'/antworten',{_csrf:csrf,inlineAnswer:'1','answers[room]':'Wand zwischen Büro und Flur'});assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true,projectId:'same'});
  const saved=(await f.request(api,{token})).data.data;assert.equal(saved.questions.find(q=>q.id==='room').answer,'Wand zwischen Büro und Flur');assert.equal(saved.questions.find(q=>q.id==='date').answer,'');
  assert.equal((await request('/assistent/auftraege/'+jobId+'/antworten',{_csrf:csrf,'answers[date]':'unbekannt'})).status,302);
  assert.equal(f.db.prepare('SELECT count(*) n FROM document_proposals').get().n,0);assert.equal(f.db.prepare('SELECT count(*) n FROM document_review_views').get().n,0);
 }finally{await f.cleanup();}
});
