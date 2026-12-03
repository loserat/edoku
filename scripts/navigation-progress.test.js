const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { fixture } = require('./helpers/integrationFixture');
const { setCurrentProject } = require('../services/projectArchiveService');
const { dataFilesForProject } = require('../services/projectArchiveService');
const { readJson, writeJson } = require('../services/jsonService');

test('Navigationsfortschritt entspricht dem Dashboard, bleibt projektbezogen und übernimmt keine Dateien', async () => {
  const f = await fixture({setup:async({root})=>{
    const files = dataFilesForProject(root,'alice','same');
    await writeJson(files.leistungsbereiche,{aktiv:['Elektroinstallation / DIN VDE 0100'],optionen:[]});
    const lists = await readJson(files.geraetelisten); lists[0].aktiv = true; await writeJson(files.geraetelisten,lists);
  }});
  try {
    assert.equal((await fetch(f.base + '/dashboard?view=progress', { redirect: 'manual' })).status, 302);
    const cookies = new Map();
    const browser = async (url, options = {}) => {
      const response = await fetch(f.base + url, { redirect: 'manual', ...options, headers: { Cookie: [...cookies].map(([k,v]) => k+'='+v).join('; '), ...options.headers } });
      for (const line of response.headers.getSetCookie()) { const pair=line.split(';')[0], i=pair.indexOf('='); cookies.set(pair.slice(0,i),pair.slice(i+1)); }
      return response;
    };
    const login = await (await browser('/login')).text(), csrf = login.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
    assert.equal((await browser('/login', { method:'POST', body:new URLSearchParams({ email:'alice', password:f.password, _csrf:csrf }) })).status, 302);
    const html = await (await browser('/dashboard')).text();
    const dashboard = Number(html.match(/class="completion-bar"[^>]*aria-valuenow="([0-9]+)"/)[1]);
    const link = html.match(/<a class="[^"]*nav-progress-link[\s\S]*?<\/a>/)[0];
    assert.match(link, new RegExp('aria-valuenow="'+dashboard+'"'));
    assert.ok(!link.replace(/<[^>]*>/g,'').includes('%'), 'keine sichtbare Prozentzahl im Button');
    const before = (await f.request('/projects/same')).data.data;
    const response = await browser('/dashboard?view=progress', { headers: { Accept:'application/json' } });
    assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { projectId:'same', percent:dashboard, projectDataRevision:html.match(/name="edoku-project-revision" content="([^"]+)"/)[1] });
    assert.deepEqual((await f.request('/projects/same')).data.data, before);
    const otherPage = await (await browser('/geraetelisten')).text();
    assert.match(otherPage, /data-nav-progress data-project-id="same"/);
    const project = await f.request('/projects/same');
    const changed = await f.request('/projects/same', { method:'PATCH', headers:{'If-Match':project.etag}, body:{ projektnummer:'SYNTHETIC', auftraggeber:'Fiktiv', liegenschaft:'Synthetisch', baumassnahme:'Test' } });
    assert.equal(changed.status,200);
    const updated = await (await browser('/dashboard?view=progress')).json();
    assert.ok(updated.percent > dashboard, 'Projektänderung umgeht den kurzen Zwischenspeicher sofort');
    await setCurrentProject(f.root, path.join(f.root,'data'), 'alice', 'second');
    const switched = await (await browser('/dashboard?view=progress')).json();
    assert.equal(switched.projectId, 'second');
    for (const table of ['document_proposals','document_review_views']) {
      if (f.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)) assert.equal(f.db.prepare('SELECT count(*) n FROM '+table).get().n, 0);
    }
  } finally { await f.cleanup(); }
});

test('Leeres Projekt bleibt in GUI/API/MCP ohne Gesamtwert, bis manueller Bestand vorliegt; Cache und Projektwechsel bleiben korrekt', async () => {
  const {mcpClient} = require('./helpers/integrationFixture');
  const {scopes} = require('../src/api/schemas');
  const area = 'Elektroinstallation / DIN VDE 0100';
  const f = await fixture({setup:async({root})=>{
    const files = dataFilesForProject(root,'alice','same');
    await writeJson(files.projekt,{projektname:'Neues DUMMY Projekt',projektnummer:'NEU',assistantMaterialImports:{version:1,imports:[]}});
    await writeJson(files.geraetelisten,[]);
  }});
  const token = f.makeToken('alice',{scopes}).token;
  const client = mcpClient(f.base,token);
  const cookies = new Map();
  const browser = async (url,options={})=>{
    const response = await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...options.headers}});
    for (const raw of response.headers.getSetCookie()) {const pair=raw.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}
    return response;
  };
  try {
    const csrf = (await (await browser('/login')).text()).match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
    await browser('/login',{method:'POST',body:new URLSearchParams({email:'alice',password:f.password,_csrf:csrf})});
    const before = (await f.request('/projects/same')).data.data;
    const html = await (await browser('/dashboard')).text();
    assert.match(html,/Dokumentationsumfang noch offen/); assert.doesNotMatch(html,/class="completion-bar"/);
    assert.match(html,/Stammdaten/); assert.doesNotMatch(html,/Unterlagen vollständig/);
    assert.match(html,/data-nav-progress[^>]*hidden/);
    for (let i=0;i<2;i++) assert.equal((await (await browser('/dashboard?view=progress')).json()).percent,null);
    const status = (await f.request('/projects/same/documentation-status?view=compact',{token})).data.data;
    assert.equal(status.progress.percent,null); assert.equal(status.progress.scope.known,false);
    await client.initialize();
    const result = (await client.rpc('tools/call',{name:'edoku_next_action',arguments:{projectId:'same',limit:1}})).result;
    assert.ok(!result.isError,JSON.stringify(result));assert.equal(result.structuredContent.data.progress.percent,null);
    assert.deepEqual((await f.request('/projects/same')).data.data,before);
    const files=dataFilesForProject(f.root,'alice','same');
    await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
    assert.equal((await (await browser('/dashboard?view=progress')).json()).percent,null);
    await writeJson(files.geraetelisten,[{id:'manual',aktiv:true,export:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'DUMMY',typ:'DUMMY-1',custom:'erhalten'}]}]);
    const inventory = await readJson(files.geraetelisten);
    const known = await (await browser('/dashboard?view=progress')).json();
    assert.ok(Number.isFinite(known.percent)); assert.ok(known.percent<100);
    const knownHtml=await (await browser('/dashboard')).text(); assert.match(knownHtml,/class="completion-bar"/);
    assert.equal((await (await browser('/dashboard?view=progress')).json()).percent,known.percent);
    await setCurrentProject(f.root,path.join(f.root,'data'),'alice','second');
    const other=await (await browser('/dashboard?view=progress')).json();
    assert.equal(other.projectId,'second');assert.equal(other.percent,null);
    assert.deepEqual(await readJson(files.geraetelisten),inventory);
    for (const table of ['document_proposals','document_review_views']) {
      if(f.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table))assert.equal(f.db.prepare('SELECT count(*) n FROM '+table).get().n,0);
    }
  } finally {await client.close();await f.cleanup();}
});

test('Navigationsbalken entfernt einen alten Wert bei offenem Umfang und zeigt später den neuen Wert', async () => {
  const fs=require('node:fs/promises'),vm=require('node:vm');
  const events={},attributes=new Map([['aria-valuenow','29']]),fill={style:{width:'29%'}},link={title:'Übersicht'};
  const bar={hidden:false,dataset:{projectId:'same'},querySelector:()=>fill,closest:()=>link,
    setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key),hasAttribute:key=>attributes.has(key)};
  let value={projectId:'same',percent:null};
  const document={hidden:false,querySelector:()=>bar,addEventListener:(name,fn)=>events[name]=fn};
  const context={document,window:{addEventListener(){}},location:{origin:'https://test.invalid'},AbortSignal,
    fetch:async()=>({ok:true,json:async()=>value})};
  vm.runInNewContext(await fs.readFile(path.join(__dirname,'../public/js/navigation-progress.js'),'utf8'),context);
  events.DOMContentLoaded(); await events['edoku-review-saved']();
  assert.equal(bar.hidden,true);assert.equal(attributes.has('aria-valuenow'),false);assert.equal(fill.style.width,'0%');assert.match(link.title,/Dokumentationsumfang noch offen/);
  value={projectId:'same',percent:42};await events['edoku-review-saved']();
  assert.equal(bar.hidden,false);assert.equal(attributes.get('aria-valuenow'),'42');assert.equal(link.title,'Übersicht');
  value={projectId:'other',percent:90};await events['edoku-review-saved']();assert.equal(bar.hidden,true);
});
