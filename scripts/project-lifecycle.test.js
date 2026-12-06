const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {createPolishFixture}=require('./gui-consistency.test');

function actionFields(html, projectId, operation) {
  const form=(html.match(/<form\b[\s\S]*?<\/form>/g)||[]).find(form=>form.includes('action="/projekte/'+projectId+'/'+operation+'"'));
  assert.ok(form,projectId+' '+operation+' action missing');
  return Object.fromEntries([...form.matchAll(/<input[^>]*name="([^"]+)"[^>]*value="([^"]*)"/g)].map(match=>[match[1],match[2]]));
}
async function browser(f,user='alice') {
  const cookies=new Map();let csrf='';
  async function request(route,fields,headers={}) {
    const response=await fetch(f.base+route,{redirect:'manual',method:fields?'POST':'GET',headers:{Cookie:[...cookies].map(([key,value])=>key+'='+value).join('; '),...(fields?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...headers},body:fields?new URLSearchParams({_csrf:csrf,...fields}):undefined});
    for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],index=pair.indexOf('=');cookies.set(pair.slice(0,index),pair.slice(index+1));}
    const text=await response.text();csrf=text.match(/name="csrf-token" content="([a-f0-9]+)"/)?.[1]||csrf;
    return {status:response.status,text,headers:response.headers};
  }
  await request('/login');assert.equal((await request('/login',{email:user,password:f.password})).status,302);return request;
}
function preserved(db) {
  const excluded=new Set(['projects','project_data_revisions']);
  return Object.fromEntries(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().filter(row=>!excluded.has(row.name)).map(row=>[row.name,db.prepare('SELECT * FROM "'+row.name+'" ORDER BY 1').all()]));
}
async function originalFiles(root) {
  const files={};
  async function visit(folder){for(const item of await fs.readdir(folder,{withFileTypes:true})){const file=path.join(folder,item.name);if(item.isDirectory())await visit(file);else if(item.isFile())files[path.relative(root,file)]=crypto.createHash('sha256').update(await fs.readFile(file)).digest('hex');}}
  await visit(path.join(root,'storage/users'));return files;
}
test('Archivieren und Wiederaktivieren ändern nur Zielstatus/Metadaten; Daten, Originale, Freigaben und Auswahl bleiben erhalten',async()=>{
  const f=await createPolishFixture();try{
    const ui=await browser(f),overview=await ui('/projekte'),target=actionFields(overview.text,'second','archivieren');
    assert.ok(target._targetRevision.startsWith('second:'));assert.equal(target._projectRevision,undefined);assert.equal(target._projectOwnerId,'alice');
    const before=preserved(f.db),files=await originalFiles(f.root),projects=f.db.prepare('SELECT * FROM projects ORDER BY user_id,id').all(),revisions=f.db.prepare('SELECT * FROM project_data_revisions ORDER BY user_id,project_id').all();
    const result=await ui('/projekte/second/archivieren',target);assert.equal(result.status,302,result.text);assert.equal(new URL(result.headers.get('location'),f.base).searchParams.get('status'),'archiviert');
    assert.equal(f.db.prepare("SELECT status FROM projects WHERE user_id='alice' AND id='second'").get().status,'archiviert');
    assert.deepEqual(preserved(f.db),before);assert.deepEqual(await originalFiles(f.root),files);
    const after=f.db.prepare('SELECT * FROM projects ORDER BY user_id,id').all();assert.deepEqual(after.filter(row=>row.user_id!=='alice'||row.id!=='second'),projects.filter(row=>row.user_id!=='alice'||row.id!=='second'));
    const changed=f.db.prepare("SELECT version FROM project_data_revisions WHERE user_id='alice' AND project_id='second'").get().version;assert.equal(changed,revisions.find(row=>row.user_id==='alice'&&row.project_id==='second').version+1);
    const archived=await ui('/projekte?status=archiviert');assert.match(archived.text,/data-project-initial-filter="archiviert"/);const restore=actionFields(archived.text,'second','reaktivieren');
    const restored=await ui('/projekte/second/reaktivieren',restore,{Accept:'application/json'});assert.equal(restored.status,200,restored.text);const body=JSON.parse(restored.text);assert.equal(body.status,'aktiv');assert.equal(new URL(body.redirect,f.base).searchParams.get('status'),'aktiv');
    assert.deepEqual(preserved(f.db),before);assert.deepEqual(await originalFiles(f.root),files);assert.equal(f.db.prepare("SELECT current_project_id FROM users WHERE id='alice'").get().current_project_id,'same');
    // Archive the currently open project too, then reactivate it from the real archive view.
    const same=actionFields((await ui('/projekte')).text,'same','archivieren');assert.equal((await ui('/projekte/same/archivieren',same)).status,302);
    const archive=await ui('/projekte?ansicht=projekt#projekt-archiv');assert.equal(archive.status,200);const again=actionFields(archive.text,'same','reaktivieren');assert.equal((await ui('/projekte/same/reaktivieren',again)).status,302);
    assert.deepEqual(preserved(f.db),before);assert.deepEqual(await originalFiles(f.root),files);
    await f.stop();const events=(await fs.readFile(path.join(f.root,'storage/audit/events.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);
    for(const event of ['project.archive','project.reactivate'])assert.ok(events.some(row=>row.event===event&&row.phase==='result'&&row.outcome==='success'&&row.actorId==='alice'&&row.projectId==='second'));
  }finally{await f.cleanup();}
});
test('CSRF, Viewer, fremde/gelöschte Projekte, falsche Zielidentität und alte Stände werden ohne Status-/Dateiänderung abgewiesen',async()=>{
  const f=await createPolishFixture();try{
    const ui=await browser(f),first=actionFields((await ui('/projekte')).text,'second','archivieren');const before=preserved(f.db),projects=f.db.prepare('SELECT * FROM projects ORDER BY user_id,id').all(),rev=f.db.prepare('SELECT * FROM project_data_revisions ORDER BY user_id,project_id').all();
    for(const [fields,status]of[[{...first,_csrf:''},403],[{...first,_targetRevision:''},428],[{...first,_targetRevision:'second:0'},409],[{...first,_projectOwnerId:'bob'},409],[{...first,_projectTenantId:'wrong'},409]]){
      assert.equal((await ui('/projekte/second/archivieren',fields,{Accept:'application/json'})).status,status);
    }
    assert.equal((await ui('/projekte/not-owned/archivieren',first,{Accept:'application/json'})).status,403);
    assert.equal((await ui('/projekte/second/reaktivieren',first,{Accept:'application/json'})).status,409);
    assert.deepEqual(preserved(f.db),before);assert.deepEqual(f.db.prepare('SELECT * FROM projects ORDER BY user_id,id').all(),projects);assert.deepEqual(f.db.prepare('SELECT * FROM project_data_revisions ORDER BY user_id,project_id').all(),rev);
    assert.equal((await ui('/projekte/second/archivieren',first,{Accept:'application/json'})).status,200);
    assert.equal((await ui('/projekte/second/archivieren',first,{Accept:'application/json'})).status,409);
    const staleRestore=actionFields((await ui('/projekte')).text,'second','reaktivieren');f.db.prepare("UPDATE projects SET status='geloescht' WHERE user_id='alice' AND id='second'").run();
    assert.equal((await ui('/projekte/second/reaktivieren',staleRestore,{Accept:'application/json'})).status,403);assert.equal(f.db.prepare("SELECT status FROM projects WHERE user_id='alice' AND id='second'").get().status,'geloescht');
    const viewer=await browser(f,'viewer'),page=await viewer('/projekte');assert.doesNotMatch(page.text,/data-project-lifecycle[ >]/);assert.equal((await viewer('/projekte/same/archivieren',first,{Accept:'application/json'})).status,403);
  }finally{await f.cleanup();}
});
module.exports={browser,actionFields};
