const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const express = require('express');
const dbs = require('../services/dbService');
const auth = require('../services/authService');
const { validateNewPassword, PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH } = require('../services/passwordPolicyService');

const strong = { strongPasswords:true,minPasswordLength:15 };
async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'edoku-system-security-'));
  const db = dbs.initDatabase(path.join(root,'storage'));
  t.after(async()=>{db.close();await fs.rm(root,{recursive:true,force:true});});
  const salt='synthetic-security-salt',password='alt';
  dbs.createUser({id:'legacy',email:'legacy@example.invalid',name:'Legacy',role:'user',status:'active',passwordHash:crypto.scryptSync(password,salt,64).toString('hex'),passwordSalt:salt,currentProjectId:null,createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z'});
  return {root,db};
}
const capture = () => ({req:{secure:true},cookie(name,value,options){this.saved={name,value,options};}});

test('Ausgeschaltete Regeln erhalten Basislänge, bisherige UTF16-Zählung und unveränderte Rückgabewerte',()=>{
  assert.equal(PASSWORD_MIN_LENGTH,12);assert.equal(PASSWORD_MAX_LENGTH,256);
  for(const security of [{},{strongPasswords:false,minPasswordLength:64},{strongPasswords:'true',minPasswordLength:64}]) {
    for(const value of [' Zwölf Zeichen! ','x'.repeat(12),'x'.repeat(256),'😀'.repeat(6),'passwordpassword'])assert.equal(validateNewPassword(value,security),value);
    for(const value of ['', 'x'.repeat(11),' '.repeat(20),'x'.repeat(257)])assert.throws(()=>validateNewPassword(value,security),{status:400});
  }
});

test('Starke Regeln zählen Unicode-Codepoints, erlauben Passphrasen ohne Kompositionszwang und normalisieren nichts',()=>{
  for(const value of ['😀'.repeat(15),'😀'.repeat(256),'e\u0301'.repeat(8),'eine ruhige lange passphrase','a'.repeat(15),' Ein langer Satz mit Randabstand '])assert.equal(validateNewPassword(value,strong),value);
  for(const value of ['😀'.repeat(14),'a'.repeat(14),'😀'.repeat(257),' '.repeat(64)])assert.throws(()=>validateNewPassword(value,strong),{status:400});
  const decomposed='e\u0301'.repeat(8);assert.notEqual(decomposed,decomposed.normalize('NFC'));assert.equal(validateNewPassword(decomposed,strong),decomposed);
  assert.equal(validateNewPassword('a'.repeat(64),{strongPasswords:true,minPasswordLength:64}),'a'.repeat(64));
  assert.throws(()=>validateNewPassword('a'.repeat(63),{strongPasswords:true,minPasswordLength:64}),{status:400});
  for(const minimum of [14,65,'20',null,NaN,Infinity])assert.throws(()=>validateNewPassword('a'.repeat(100),{strongPasswords:true,minPasswordLength:minimum}),{status:400});
});

test('Offline-Blocklist vergleicht nur vollständige triviale Passwörter und keine Wörter innerhalb einer Passphrase',()=>{
  for(const value of ['passwordpassword','passwortpasswort','123456789012345','PASSWORDPASSWORD','administrator123'])assert.throws(()=>validateNewPassword(value,strong),{status:400});
  for(const value of ['mein passwordpassword bleibt nur ein wort','eine passwortpasswort passphrase','123456789012345 ist nur ein Teil',' passwordpassword '])assert.equal(validateNewPassword(value,strong),value);
  assert.equal(validateNewPassword('passwordpassword',{strongPasswords:false}),'passwordpassword');
});

test('Registrierung verwendet neue Regeln; bestehende Hashes und kurze Altpasswörter bleiben gültig',async t=>{
  const {db}=await fixture(t),before=db.prepare("SELECT * FROM users WHERE id='legacy'").get();
  assert.equal(auth.loginUser('legacy@example.invalid','alt').id,'legacy');
  assert.throws(()=>auth.registerUser({email:'weak@example.invalid',name:'Weak',password:'passwordpassword'},strong),{status:400});
  assert.equal(db.prepare("SELECT count(*) n FROM users").get().n,1);
  const raw=' Eine lange persönliche Passphrase ',registered=auth.registerUser({email:'new@example.invalid',name:'New',password:raw},strong);
  assert.equal(auth.loginUser('new@example.invalid',raw).id,registered.id);
  assert.throws(()=>auth.loginUser('new@example.invalid',raw.trim()));
  assert.deepEqual(db.prepare("SELECT * FROM users WHERE id='legacy'").get(),before);
  assert.equal(auth.loginUser('legacy@example.invalid','alt').password_hash,before.password_hash);
});

test('Nur neue Sitzungen erhalten die gewählte Laufzeit; Cookie und Datenbank teilen denselben absoluten Ablauf',async t=>{
  const {db}=await fixture(t);
  dbs.createSession('synthetic-existing','legacy','2099-01-01T00:00:00.000Z');
  const existing=db.prepare("SELECT * FROM sessions WHERE token='synthetic-existing'").get();
  for(const hours of [1,8,24,168,336]) {
    const res=capture(),before=Date.now();auth.startSession(res,'legacy',{sessionHours:hours});const after=Date.now();
    const saved=dbs.getSession(res.saved.value),expiry=res.saved.options.expires.getTime();
    assert.equal(saved.expires_at,res.saved.options.expires.toISOString());
    assert.ok(expiry>=before+hours*3600000-1000&&expiry<=after+hours*3600000);
    assert.equal(res.saved.options.httpOnly,true);assert.equal(res.saved.options.secure,true);assert.equal(res.saved.options.path,'/');
    assert.equal(res.saved.options.maxAge,undefined);
  }
  const fallback=capture(),before=Date.now();auth.startSession(fallback,'legacy');
  assert.ok(fallback.saved.options.expires.getTime()>=before+336*3600000-1000);
  assert.deepEqual(db.prepare("SELECT * FROM sessions WHERE token='synthetic-existing'").get(),existing);
  const request={cookies:{[process.env.SESSION_COOKIE_NAME||'dm_session']:'synthetic-existing'}},response={locals:{}};let next=false;
  auth.attachUser(request,response,()=>{next=true;});assert.equal(next,true);assert.equal(request.user.id,'legacy');
  assert.deepEqual(db.prepare("SELECT * FROM sessions WHERE token='synthetic-existing'").get(),existing);
});

test('Ungültige neue Sitzungsdauern verändern weder Datenbank noch Cookie und führen keine Bereinigung aus',async t=>{
  const {db}=await fixture(t);dbs.createSession('synthetic-expired','legacy','2000-01-01T00:00:00.000Z');
  const before=db.prepare('SELECT * FROM sessions ORDER BY token').all();
  for(const hours of [0,2,7,9,25,48,167,169,337,-1,Infinity,NaN,null,'24',1.5]) {
    const res=capture();assert.throws(()=>auth.startSession(res,'legacy',{sessionHours:hours}),{status:400});assert.equal(res.saved,undefined);
    assert.deepEqual(db.prepare('SELECT * FROM sessions ORDER BY token').all(),before);
  }
  for(const options of [null,[],'24'])assert.throws(()=>auth.startSession(capture(),'legacy',options),{status:400});
});

test('Echter HTTP-Cookie-Expires entspricht der gespeicherten neuen Sitzungsfrist',async t=>{
  const {db}=await fixture(t),app=express();
  app.get('/synthetic-session',(_req,res)=>{auth.startSession(res,'legacy',{sessionHours:8});res.json({ok:true});});
  const server=await new Promise(resolve=>{const running=app.listen(0,'127.0.0.1',()=>resolve(running));});
  try {
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/synthetic-session');assert.equal(response.status,200);
    const cookie=response.headers.get('set-cookie'),token=cookie.split(';')[0].split('=').slice(1).join('=');
    const expires=/Expires=([^;]+)/i.exec(cookie)[1],row=db.prepare('SELECT * FROM sessions WHERE token=?').get(token);
    assert.equal(new Date(expires).toISOString(),row.expires_at);assert.match(cookie,/HttpOnly/i);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
