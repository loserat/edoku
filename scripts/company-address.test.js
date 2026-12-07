const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { fixture } = require('./helpers/integrationFixture');
const tenants = require('../services/tenantService');
const address = require('../services/companyAddressService');
const profiles = require('../services/creatorProfileService');
const dbService = require('../services/dbService');

const fields = { zusatz:'Technik', strasse:'Teststraße', hausnummer:'12 a', postleitzahl:'01234', ort:'Teststadt', land:'Deutschland' };
function body(userId, patch = {}) {
  const tenant = tenants.tenantForUser(userId);
  const current = address.view(tenant);
  return { _companyTenantId:tenant.id, _companyRevision:current.revision, adressModus:current.mode, anschrift:current.original, adresse:current.address, ...patch };
}
const company = () => tenants.tenantForUser('alice').company;

test('Firmenadresse: Altanschrift bytegetreu, strukturierte Speicherung und PDF-Erstellerquelle; fremde Daten bleiben erhalten', async () => {
  const f = await fixture();
  try {
    const old = '\r\n  c/o Altbestand\r\nPostfach 012\r\n12345 Teststadt\r\nAusland  ';
    const id = tenants.tenantForUser('alice').id;
    f.db.prepare('UPDATE tenants SET company=? WHERE id=?').run(JSON.stringify({ ...company(), anschrift:old, logoPfad:'creator/legacy.png', custom:{ retained:true } }), id);
    const foreign = tenants.tenantForUser('bob');
    const tables = ['users','projects','sessions','tenant_memberships','tenant_projects','project_documents'];
    const before = Object.fromEntries(tables.map(table => [table,f.db.prepare('SELECT * FROM '+table+' ORDER BY 1,2').all()]));
    await profiles.saveCreatorFields(f.root,'alice',{name:'Synthetische Person'});
    const profileBefore = await fs.readFile(profiles.profileFile(f.root,'alice'));
    const configBefore = await fs.readFile(path.join(f.root,'config/systemEinstellungen.json'));
    assert.equal(address.view(tenants.tenantForUser('alice')).mode,'frei');
    assert.equal(address.save('alice',body('alice')).changed,false);
    address.save('alice',body('alice',{telefon:'123'}));
    assert.equal(company().anschrift,old);
    address.save('alice',body('alice',{anschrift:old.replace(/\r\n/g,'\n'),telefon:'456'}));
    assert.equal(company().anschrift,old);
    const result = address.save('alice',body('alice',{adressModus:'strukturiert',adresse:fields}));
    assert.equal(result.anschrift,'Technik\nTeststraße 12 a\n01234 Teststadt\nDeutschland');
    assert.equal(address.view(tenants.tenantForUser('alice')).mode,'strukturiert');
    assert.equal(address.save('alice',body('alice')).changed,false);
    assert.equal((await profiles.userCreatorSettings(f.root,'alice')).ersteller.anschrift,result.anschrift);
    assert.equal(company().logoPfad,'creator/legacy.png');
    assert.deepEqual(company().custom,{retained:true});
    assert.deepEqual(tenants.tenantForUser('bob'),foreign);
    for (const table of tables) assert.deepEqual(f.db.prepare('SELECT * FROM '+table+' ORDER BY 1,2').all(),before[table],table);
    assert.deepEqual(await fs.readFile(profiles.profileFile(f.root,'alice')),profileBefore);
    assert.deepEqual(await fs.readFile(path.join(f.root,'config/systemEinstellungen.json')),configBefore);
  } finally { await f.cleanup(); }
});

test('Firmenadresse: Konflikte, Rechte, leere Übertragung und ungültige Felder verhindern Teiländerungen', async () => {
  const f = await fixture();
  try {
    tenants.updateCompany('alice',{anschrift:'Altweg 1\n12345 Teststadt'});
    const original = JSON.stringify(company());
    for (const patch of [
      {adressModus:'strukturiert',adresse:{},firma:'Darf nicht gespeichert werden'},
      {adressModus:'strukturiert',adresse:{...fields,strasse:'x\nNeue Zeile'}},
      {adressModus:'strukturiert',adresse:{...fields,ort:['unzulässig']}},
      {adressModus:'strukturiert',adresse:{...fields,extra:'unbekannt'}},
      {adressModus:'strukturiert',adresse:{...fields,hausnummer:'1'.repeat(41)}},
      {adressModus:'frei',anschrift:['unzulässig']},
      {adressModus:'frei',anschrift:'x\u0000'},
      {adressModus:'andere'},
    ]) {
      assert.throws(() => address.save('alice',body('alice',patch)),{status:400});
      assert.equal(JSON.stringify(company()),original);
    }
    assert.throws(() => address.save('alice',body('alice',{_companyRevision:''})),{status:428});
    assert.throws(() => address.save('alice',body('alice',{_companyTenantId:tenants.tenantForUser('bob').id})),{status:409});
    const stale = body('alice',{adressModus:'strukturiert',adresse:fields});
    tenants.updateCompany('alice',{telefon:'Zwischenänderung'});
    assert.throws(() => address.save('alice',stale),{status:409});
    assert.equal(company().telefon,'Zwischenänderung');
    assert.equal(company().anschrift,'Altweg 1\n12345 Teststadt');
    const seeded = f.db.prepare("SELECT * FROM users WHERE id='alice'").get();
    dbService.createUser({id:'member',email:'member',name:'Member',role:'user',status:'active',passwordHash:seeded.password_hash,passwordSalt:seeded.password_salt,currentProjectId:null,createdAt:seeded.created_at,updatedAt:seeded.updated_at,tenantId:tenants.tenantForUser('alice').id});
    assert.throws(() => address.save('member',body('member',{firma:'Verboten'})),{status:403});
    assert.throws(() => address.save('viewer',body('viewer',{firma:'Verboten'})),{status:403});
    address.save('alice',body('alice',{adressModus:'strukturiert',adresse:{...fields,postleitzahl:'SW1A 1AA',ort:'London',land:'United Kingdom'}}));
    assert.match(company().anschrift,/SW1A 1AA London/);
    address.save('alice',body('alice',{adressModus:'frei',anschrift:'Postfach 99\nSonderanschrift'}));
    assert.equal(address.view(tenants.tenantForUser('alice')).mode,'frei');
    assert.deepEqual(company().adresse,{...fields,postleitzahl:'SW1A 1AA',ort:'London',land:'United Kingdom'});
    address.save('alice',body('alice',{adressModus:'frei',anschrift:''}));
    assert.equal(address.view(tenants.tenantForUser('alice')).mode,'frei');
  } finally { await f.cleanup(); }
});

test('Firmenadresse: echter GUI-Speicherweg mit CSRF, Revision, getrenntem Tenant und anschließender Anzeige', async () => {
  const f = await fixture();
  try {
    const login = await fetch(f.base+'/login');
    const cookie = login.headers.getSetCookie().map(line=>line.split(';')[0]).join('; ');
    const csrf = (await login.text()).match(/name="_csrf" value="([^"]+)"/)[1];
    const response = await fetch(f.base+'/login',{method:'POST',redirect:'manual',headers:{Cookie:cookie},body:new URLSearchParams({_csrf:csrf,email:'alice',password:f.password})});
    const cookies = [...cookie.split('; '),...response.headers.getSetCookie().map(line=>line.split(';')[0])].join('; ');
    const get = () => fetch(f.base+'/einstellungen',{headers:{Cookie:cookies}});
    const html = await (await get()).text();
    const token = html.match(/name="csrf-token" content="([^"]+)"/)[1];
    assert.match(html,/data-company-form/);
    assert.doesNotMatch(html.match(/<form[^>]*data-company-form[^>]*>/)[0],/data-autosave/);
    const input = {...body('alice',{adressModus:'strukturiert',firma:'Synthetische Firma'}),_csrf:token};
    delete input.adresse;
    for (const [key,value] of Object.entries(fields)) input['adresse['+key+']']=value;
    const post = data => fetch(f.base+'/einstellungen/mandant',{method:'POST',headers:{Cookie:cookies,Accept:'application/json'},body:new URLSearchParams(data)});
    assert.equal((await post({...input,_csrf:'invalid'})).status,403);
    const saved = await post(input); assert.equal(saved.status,200);
    const value = await saved.json(); assert.equal(value.ok,true); assert.equal(value.anschrift,address.format(fields));
    assert.equal((await post(input)).status,409);
    const reloaded = await (await get()).text();
    assert.ok(reloaded.includes('name="_companyRevision" value="'+value.companyRevision+'"'));
    assert.match(reloaded,/value="Teststraße"/);
    assert.equal(tenants.tenantForUser('bob').company.firma,'');
  } finally { await f.cleanup(); }
});
