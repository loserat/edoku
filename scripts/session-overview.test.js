const test = require('node:test');
const assert = require('node:assert/strict');
const { fixture } = require('./helpers/integrationFixture');
const database = require('../services/dbService');
const sessions = require('../services/sessionOverviewService');
const safari = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36';
const exists = db => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE name='session_activity'").get());
const rows = (db, table) => JSON.stringify(db.prepare('SELECT * FROM '+table+' ORDER BY 1').all());
const token = n => String(n).padStart(64,'0');
const add = (user,n,expires=Date.now()+86400000) => { database.createSession(token(n),user,new Date(expires).toISOString()); return token(n); };
async function client(f, user='alice', agent=safari, initialToken) {
  const cookies=new Map(initialToken?[['dm_session',initialToken]]:[]);let csrf='';
  async function get(url,options={}){
    const response=await fetch(f.base+url,{redirect:'manual',...options,headers:{Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),'User-Agent':agent,...options.headers}});
    for(const line of response.headers.getSetCookie()){const pair=line.split(';')[0],i=pair.indexOf('=');cookies.set(pair.slice(0,i),pair.slice(i+1));}
    const text=await response.text();csrf=text.match(/name="csrf-token" content="([a-f0-9]+)"/)?.[1]||csrf;
    return {status:response.status,text,headers:response.headers};
  }
  const post=(url,body={},secure=true)=>get(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...body,_csrf:secure?csrf:''})});
  if(!initialToken){await get('/login');assert.equal((await post('/login',{email:user,password:f.password})).status,302);}
  await get('/konto/anmeldungen');
  return {get,post,get token(){return cookies.get('dm_session');}};
}
const setup=({db})=>{db.prepare("UPDATE users SET role='user' WHERE id='bob'").run();};

test('Geräteangaben sind begrenzte Labels ohne rohe Browserkennung oder Fingerabdruck',()=>{
  assert.deepEqual(sessions.describeAgent(safari),{browser:'Safari',os:'macOS',device:'Computer'});
  assert.deepEqual(sessions.describeAgent(chrome),{browser:'Chrome',os:'Windows',device:'Computer'});
  assert.equal(sessions.describeAgent(chrome.replace('Chrome/','Edg/')).browser,'Edge');
  assert.equal(sessions.describeAgent('Mozilla/5.0 (iPad) Version/18 Safari/605').device,'Tablet');
  assert.equal(sessions.describeAgent('Mozilla/5.0 (Macintosh) Mobile/20 Safari/605').os,'iOS / iPadOS');
  assert.equal(sessions.describeAgent('Android Mobile Chrome/130').device,'Mobilgerät');
  assert.equal(sessions.describeAgent('Android Chrome/130').device,'Tablet');
  assert.deepEqual(sessions.describeAgent('<script>alert(1)</script>'),{browser:'Browser unbekannt',os:'System unbekannt',device:'Gerät unbekannt'});
});

test('Bestehende Sessions bleiben ohne Metadatentabelle gültig; GET erzeugt keine neue Tabelle',async()=>{
  const f=await fixture({setup});try{
    const own=add('bob',1);add('bob',2);add('alice',3);const before=rows(f.db,'sessions');assert.equal(exists(f.db),false);
    const view=sessions.overview('bob',own,{request:{headers:{'user-agent':safari}}});
    assert.equal(view.total,2);assert.equal(view.rows.find(v=>v.current).agent.browser,'Safari');assert.equal(view.rows.find(v=>!v.current).agent,null);
    assert.equal(exists(f.db),false);assert.equal(rows(f.db,'sessions'),before);
    const ui=await client(f,'bob',safari,own),page=await ui.get('/konto/anmeldungen');assert.equal(page.status,200);assert.match(page.text,/Gerät nicht erfasst/);assert.match(page.text,/Noch nicht erfasst/);assert.ok(!page.text.includes(own));assert.equal(exists(f.db),false);
  }finally{await f.cleanup();}
});

test('Neue Logins erfassen nur grobe Angaben und drosseln Aktivität auf fünf Minuten',async()=>{
  const f=await fixture({setup});try{
    const ui=await client(f),page=await ui.get('/konto/anmeldungen');assert.equal(page.status,200);assert.equal(page.headers.get('cache-control'),'no-store');assert.match(page.text,/Safari · macOS/);assert.match(page.text,/Dieses Gerät/);
    const meta=f.db.prepare('SELECT * FROM session_activity WHERE session_token=?').get(ui.token);assert.deepEqual(Object.keys(meta).sort(),['browser','device','last_active_at','operating_system','session_token']);
    const before=rows(f.db,'session_activity');await ui.get('/dashboard');assert.equal(rows(f.db,'session_activity'),before);
    f.db.prepare('UPDATE session_activity SET last_active_at=? WHERE session_token=?').run(new Date(Date.now()-600000).toISOString(),ui.token);
    await ui.get('/konto/anmeldungen');assert.ok(Date.parse(f.db.prepare('SELECT last_active_at FROM session_activity WHERE session_token=?').get(ui.token).last_active_at)>Date.now()-10000);
    assert.ok(!page.text.includes(ui.token));assert.ok(!page.text.includes(safari));
  }finally{await f.cleanup();}
});

test('Eigene Ansicht, Firmen-/Benutzersuche und seitenweise Adminübersicht bleiben sauber getrennt',async()=>{
  const f=await fixture({setup});try{
    const a=await client(f),b=await client(f,'bob',chrome),v=await client(f,'viewer');
    for(let n=100;n<130;n++)add('bob',n);
    const own=sessions.overview('bob',b.token);assert.equal(own.total,31);assert.equal(own.rows.length,25);assert.equal(sessions.overview('bob',b.token,{page:'2'}).rows.length,6);
    assert.throws(()=>sessions.overview('bob',b.token,{scope:'all'}),{status:403});assert.throws(()=>sessions.overview('viewer',v.token,{scope:'all'}),{status:403});
    assert.equal((await b.get('/konto/anmeldungen?scope=all')).status,403);assert.equal((await v.get('/konto/anmeldungen?scope=all')).status,403);
    const all=await a.get('/konto/anmeldungen?scope=all&q=bob');assert.equal(all.status,200);assert.match(all.text,/Seite 1 von 2/);
    assert.match((await a.get('/konto/anmeldungen?scope=all&q=bob&page=2')).text,/Chrome · Windows/);
    assert.equal(sessions.overview('alice',a.token,{scope:'all',q:'%'}).total,0);
    assert.throws(()=>sessions.overview('alice',a.token,{q:['x']}),{status:400});assert.equal((await a.get('/konto/anmeldungen?page=-1')).status,400);
    add('bob',888,Date.now()-1000);assert.equal(sessions.overview('bob',b.token).total,31);
  }finally{await f.cleanup();}
});

test('Einzelabmeldung ist CSRF-geschützt, wirkungsvoll und lässt API/MCP und Projektdaten bestehen',async()=>{
  const f=await fixture({setup});try{
    const a=await client(f,'bob'),other=await client(f,'bob',chrome),foreign=await client(f,'viewer');
    const original={users:rows(f.db,'users'),projects:rows(f.db,'projects'),api:rows(f.db,'api_tokens')};
    const target=sessions.sessionId(other.token),route='/konto/anmeldungen/'+target+'/beenden';
    assert.equal((await a.post(route,{},false)).status,403);assert.ok(database.getSession(other.token));
    assert.equal((await foreign.post(route,{userId:'bob'})).status,404);assert.ok(database.getSession(other.token));
    assert.equal((await a.post(route)).status,302);assert.equal(database.getSession(other.token),undefined);
    assert.equal(f.db.prepare('SELECT count(*) AS n FROM session_activity WHERE session_token=?').get(other.token).n,0);
    assert.match((await other.get('/dashboard')).headers.get('location'),/login/);assert.equal((await a.get('/konto/anmeldungen')).status,200);
    assert.equal((await f.request('/projects')).status,200);assert.deepEqual({users:rows(f.db,'users'),projects:rows(f.db,'projects'),api:rows(f.db,'api_tokens')},original);
    assert.equal((await a.post(route)).status,404);
  }finally{await f.cleanup();}
});

test('Alle anderen abmelden betrifft nur das eigene Konto, auch für Nur-lesen-Konten',async()=>{
  const f=await fixture({setup});try{
    const viewer=await client(f,'viewer'),other=await client(f,'viewer',chrome),bob=await client(f,'bob');
    assert.equal((await viewer.post('/konto/anmeldungen/andere-beenden')).status,302);
    assert.ok(database.getSession(viewer.token));assert.equal(database.getSession(other.token),undefined);assert.ok(database.getSession(bob.token));
    assert.equal((await viewer.get('/konto/anmeldungen')).status,200);
    const self=await viewer.post('/konto/anmeldungen/'+sessions.sessionId(viewer.token)+'/beenden');assert.equal(self.headers.get('location'),'/login');assert.match(self.headers.getSetCookie().join(' '),/dm_session=;/);
  }finally{await f.cleanup();}
});

test('Systemadmins können fremde Sitzungen beenden; herabgestufte Konten verlieren dieses Recht sofort',async()=>{
  const f=await fixture({setup});try{
    const a=await client(f),bob=await client(f,'bob');
    const route='/konto/anmeldungen/'+sessions.sessionId(bob.token)+'/beenden';assert.equal((await a.post(route,{scope:'all'})).status,302);assert.equal(database.getSession(bob.token),undefined);
    const again=await client(f,'bob');f.db.prepare("UPDATE users SET role='user' WHERE id='alice'").run();
    assert.throws(()=>sessions.revoke('alice',sessions.sessionId(again.token),a.token),{status:404});assert.ok(database.getSession(again.token));
    f.db.prepare("UPDATE users SET status='disabled' WHERE id='alice'").run();assert.throws(()=>sessions.overview('alice',a.token),{status:401});
  }finally{await f.cleanup();}
});
