const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path');
const { fixture, mcpClient } = require('./helpers/integrationFixture');
const scopes = require('../src/api/schemas').scopes;
class Browser {
  constructor(base) { this.base = base; this.cookies = new Map(); this.csrf = ''; }
  async request(route, fields) {
    const response = await fetch(this.base + route, { method: fields ? 'POST' : 'GET', redirect: 'manual', headers: {
      Cookie: [...this.cookies].map(([key,value]) => `${key}=${value}`).join('; '), ...(fields ? { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } : {}) },
      body: fields ? new URLSearchParams([['_csrf', this.csrf], ...Object.entries(fields).flatMap(([key,value]) => (Array.isArray(value) ? value : [value]).map(item => [key,item]))]) : undefined });
    for (const raw of response.headers.getSetCookie()) { const pair=raw.split(';')[0], index=pair.indexOf('='); this.cookies.set(pair.slice(0,index),pair.slice(index+1)); }
    const html = await response.text(), token = html.match(/name="csrf-token" content="([a-f0-9]+)"/); if(token)this.csrf=token[1];
    return { status:response.status, location:response.headers.get('location'), html };
  }
  async login(password) { await this.request('/login'); assert.equal((await this.request('/login',{email:'starter',password})).status,302); }
}
async function emptyUserFixture() {
  return fixture({ setup: ({ db }) => {
    db.prepare("INSERT INTO users SELECT 'starter','starter','Starter','systemadmin','active',password_hash,password_salt,NULL,created_at,updated_at FROM users WHERE id='alice'").run();
  } });
}
const count = f => f.db.prepare("SELECT count(*) n FROM projects WHERE user_id='starter'").get().n;
test('Anmeldung, Einstellungen, Direktlinks und Neustart erzeugen kein erstes Projekt', async () => {
  const f = await emptyUserFixture();
  try {
    const b = new Browser(f.base); await b.login(f.password);
    for (const route of ['/dashboard','/projekte','/einstellungen','/einstellungen/werkseinstellungen','/projektarchiv']) {
      const page = await b.request(route); assert.equal(page.status,200,route); assert.equal(count(f),0,route);
      if (route==='/dashboard'||route==='/projekte') { assert.match(page.html,/Lege dein erstes Projekt an/); assert.doesNotMatch(page.html,/href="\/geraetelisten"/); assert.match(page.html,/name="projektname" required/); }
    }
    for (const route of ['/projekt','/geraetelisten','/anhaenge','/export','/assistent']) {
      const page=await b.request(route); assert.equal(page.status,302,route); assert.equal(page.location,'/projekte',route);
    }
    assert.equal((await b.request('/geraetelisten',{listId:'x'})).status,409);
    assert.equal(count(f),0);
    await assert.rejects(fs.stat(path.join(f.root,'storage/users/starter/projects')),{code:'ENOENT'});
    await f.restart(); assert.equal((await b.request('/dashboard')).status,200); assert.equal(count(f),0);
    assert.equal(f.db.prepare("SELECT count(*) n FROM projects WHERE user_id<>'starter'").get().n,6);
  } finally { await f.cleanup(); }
});
test('MCP-Zugang lässt sich vor dem ersten Projekt einrichten; GUI-Anlage benötigt einen bewussten Auftrag', async () => {
  const f = await emptyUserFixture();
  try {
    const b = new Browser(f.base); await b.login(f.password); await b.request('/einstellungen');
    const key = await b.request('/integrationen/schluessel',{name:'Erstzugang',days:'30',projectMode:'all',scopes});
    assert.equal(key.status,200); assert.match(key.html,/data-created-key/); assert.equal(count(f),0);
    const token=key.html.match(/<textarea[^>]*data-created-key[^>]*>([^<]+)<\/textarea>/)[1];
    assert.equal((await f.request('/projects',{token})).status,200); assert.equal(count(f),0);
    assert.equal((await b.request('/projekte',{projektname:'   '})).status,400); assert.equal(count(f),0);
    const created=await b.request('/projekte',{projektname:'Bewusst angelegt',projektnummer:'NEU'});
    assert.equal(created.status,302); assert.equal(count(f),1);
    const project=f.db.prepare("SELECT id FROM projects WHERE user_id='starter'").get();
    const document=f.db.prepare("SELECT payload FROM project_documents WHERE user_id='starter' AND project_id=? AND name='geraetelisten.json'").get(project.id);
    assert.deepEqual(JSON.parse(document.payload),[]);
    const dashboard=await b.request('/dashboard');assert.equal(dashboard.status,200);assert.match(dashboard.html,/href="\/geraetelisten"/);assert.equal(count(f),1);
  } finally { await f.cleanup(); }
});
test('Explizite MCP-Neuanlage ohne bestehendes Projekt erzeugt genau das angeforderte Projekt', async () => {
  const f=await emptyUserFixture(),token=f.makeToken('starter',{scopes}).token,client=mcpClient(f.base,token,true);
  try {
    await client.initialize();
    const result=(await client.rpc('tools/call',{name:'edoku_create_project',arguments:{input:{projektname:'MCP Erstanlage',projektnummer:'NEU-MCP'},requestId:'onboarding_first_project_001'}})).result;
    assert.ok(!result.isError,JSON.stringify(result));assert.equal(count(f),1);
    assert.equal(f.db.prepare("SELECT current_project_id FROM users WHERE id='starter'").get().current_project_id,null);
    const b=new Browser(f.base);await b.login(f.password);assert.equal((await b.request('/projekte')).status,200);assert.equal(count(f),1);
    assert.equal(f.db.prepare("SELECT id FROM projects WHERE user_id='starter'").get().id,result.structuredContent.data.id);
  } finally { await client.close();await f.cleanup(); }
});
