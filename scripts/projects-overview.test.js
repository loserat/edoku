const test=require('node:test'),assert=require('node:assert/strict');
const {summarizeProjectStatus}=require('../services/projectsOverviewService');

test('Projektübersicht unterscheidet offenen Umfang, wartende Einzelprüfung und vollständige Unterlagen',()=>{
  const assessment={projectId:'synthetic',revision:'synthetic:1',issues:[],progress:{scope:{known:false},percent:null,complete:false,data:{missing:3},documents:{missing:2},review:{pending:0}}};
  const original=JSON.stringify(assessment),unknown=summarizeProjectStatus(assessment);
  assert.equal(unknown.percent,null);assert.equal(unknown.state,'scope_open');assert.equal(JSON.stringify(assessment),original);
  const review=summarizeProjectStatus({...assessment,progress:{...assessment.progress,scope:{known:true},percent:65,review:{pending:2}}});
  assert.equal(review.pendingFiles,2);assert.equal(review.state,'review');assert.equal(review.percent,65);
  const complete=summarizeProjectStatus({...assessment,progress:{...assessment.progress,scope:{known:true},percent:100,complete:true,data:{missing:0},documents:{missing:0}}});
  assert.equal(complete.label,'Unterlagen vollständig');assert.equal(complete.professionalApproval,'not_assessed');
});

test('Gesamtübersicht liest eigene Projektstände ohne Projektwechsel, neue PDFs oder Dateientscheidung',async()=>{
  const {fixture}=require('./helpers/integrationFixture'),{writeJson}=require('../services/jsonService'),{dataFilesForProject}=require('../services/projectArchiveService');
  const f=await fixture({setup:async({root,db})=>{
    await writeJson(dataFilesForProject(root,'alice','second').leistungsbereiche,{aktiv:['Elektroinstallation / DIN VDE 0100'],optionen:[]});
    await writeJson(dataFilesForProject(root,'alice','second').geraetelisten,[{id:'devices',aktiv:true,export:true,leistungsbereich:'Elektroinstallation / DIN VDE 0100',positionen:[{pos:1,hersteller:'Berker',typ:'1675'}]}]);
    require('../services/dbService').upsertProject({id:'foreign-only',userId:'bob'});
    const jobs=require('../services/documentAssistantService').createDocumentAssistantService(root,{db});
    const job=jobs.create('alice','second',{instruction:'Künstliche offene Dateiprüfung für Projektübersicht.'});
    db.prepare("INSERT INTO document_proposals(id,job_id,metadata,filename,mime_type,bytes,sha256,state,created_at) VALUES(?,?,?,?,?,?,?,'pending',?)").run('synthetic-pending',job.id,JSON.stringify({title:'Künstlicher Vorschlag',category:'Nachweise',requirementIds:[],deviceReferences:[]}),'synthetic.pdf','application/pdf',1,'0'.repeat(64),new Date().toISOString());
    db.prepare("UPDATE projects SET status='archiviert' WHERE user_id='alice' AND id='second'").run();
  }});
  try{
    const cookies=new Map();let csrf='';
    const request=async(route,fields)=>{
      const response=await fetch(f.base+route,{redirect:'manual',method:fields?'POST':'GET',headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(fields?{'Content-Type':'application/x-www-form-urlencoded'}:{})},body:fields?new URLSearchParams({_csrf:csrf,...fields}):undefined});
      for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],index=pair.indexOf('=');cookies.set(pair.slice(0,index),pair.slice(index+1));}
      const text=await response.text();csrf=text.match(/name="csrf-token" content="([a-f0-9]+)"/)?.[1]||csrf;
      return {response,text};
    };
    assert.notEqual((await request('/projekte/same/status')).response.status,200);
    await request('/login');assert.equal((await request('/login',{email:'alice',password:f.password})).response.status,302);
    const snapshot=()=>JSON.stringify({projects:f.db.prepare('SELECT * FROM projects ORDER BY user_id,id').all(),documents:f.db.prepare('SELECT * FROM project_documents ORDER BY user_id,project_id,name').all(),revisions:f.db.prepare('SELECT * FROM project_data_revisions ORDER BY user_id,project_id').all(),current:f.db.prepare("SELECT current_project_id FROM users WHERE id='alice'").get(),proposals:f.db.prepare('SELECT * FROM document_proposals ORDER BY id').all()});
    const before=snapshot(),overview=await request('/projekte');assert.equal(overview.response.status,200);
    assert.match(overview.text,/data-projects-overview/);assert.match(overview.text,/data-project-id="same"/);assert.match(overview.text,/data-project-id="second"/);assert.doesNotMatch(overview.text,/bob same|bob second|viewer same/);
    assert.doesNotMatch(overview.text,/name="projektname"/);
    const current=await request('/projekte/same/status');assert.equal(current.response.status,200);assert.equal(current.response.headers.get('cache-control'),'no-store');const unknown=JSON.parse(current.text);assert.equal(unknown.percent,null);assert.equal(unknown.state,'scope_open');
    const second=await request('/projekte/second/status');assert.equal(second.response.status,200);const status=JSON.parse(second.text);assert.equal(status.projectId,'second');assert.equal(status.pendingFiles,1);assert.equal(status.state,'review');assert.ok(Number.isFinite(status.percent)&&status.percent<100);assert.equal(status.professionalApproval,'not_assessed');
    assert.equal((await request('/projekte/not-owned/status')).response.status,404);
    assert.equal((await request('/projekte/foreign-only/status')).response.status,404);
    assert.equal(snapshot(),before,'Statusabrufe dürfen Projekte, Revisionen, Auswahl oder Vorschläge nicht ändern.');
    const editor=await request('/projekte?ansicht=projekt');assert.match(editor.text,/action="\/projekt"/);assert.match(editor.text,/action="\/leistungsbereiche"/);
    const opened=await request('/projekte/second/oeffnen',{ziel:'dateien'});assert.equal(opened.response.status,302);assert.equal(new URL(opened.response.headers.get('location'),f.base).pathname,'/assistent');assert.equal(new URL(opened.response.headers.get('location'),f.base).searchParams.get('ansicht'),'dateien');
    assert.equal(f.db.prepare("SELECT current_project_id FROM users WHERE id='alice'").get().current_project_id,'second');
    const safe=await request('/projekte/same/oeffnen',{ziel:'https://example.invalid'});assert.equal(new URL(safe.response.headers.get('location'),f.base).pathname,'/projekte');assert.equal(new URL(safe.response.headers.get('location'),f.base).searchParams.get('ansicht'),'projekt');
  }finally{await f.cleanup();}
});
