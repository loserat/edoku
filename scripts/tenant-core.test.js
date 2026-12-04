const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const Database = require('better-sqlite3');
const users = require('../services/dbService');
const tenants = require('../services/tenantService');
const timestamp = '2026-01-01T00:00:00.000Z';
const account = (id, patch = {}) => ({ id, email: id + '@example.invalid', name: id, role: 'systemadmin', status: 'active', passwordHash: 'synthetic-hash', passwordSalt: 'synthetic-salt', currentProjectId: null, createdAt: timestamp, updatedAt: timestamp, ...patch });
async function setup() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-tenant-core-'));
  await fs.mkdir(path.join(root, 'config'));
  return { root, storage: path.join(root, 'storage'), settings: path.join(root, 'config/systemEinstellungen.json') };
}
async function cleanup(f, db) { db?.close(); await fs.rm(f.root, { recursive: true, force: true }); }

test('Mandantenübernahme hält alte Konten und Projekte getrennt und kopiert nur Firmenfelder', async () => {
  const f = await setup(); let db;
  const original = { custom: 'unverändert', ersteller: { firma: 'Synthetische Alt-Firma', anschrift: 'Testweg 1', telefon: '123', email: 'alt@example.invalid', webseite: 'https://example.invalid', logoPfad: 'creator/old.png', name: 'Persönlicher Altname', bearbeiter: 'Persönlicher Bearbeiter' } };
  await fs.writeFile(f.settings, JSON.stringify(original));
  try {
    await fs.mkdir(f.storage);
    const old = new Database(path.join(f.storage, 'app.db'));
    old.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,role TEXT NOT NULL,status TEXT NOT NULL,password_hash TEXT NOT NULL,password_salt TEXT NOT NULL,current_project_id TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
      CREATE TABLE sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires_at TEXT NOT NULL,created_at TEXT NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id));
      CREATE TABLE projects(id TEXT NOT NULL,user_id TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,original_project_id TEXT,PRIMARY KEY(id,user_id),FOREIGN KEY(user_id) REFERENCES users(id));`);
    for (const id of ['alice', 'bob']) {
      const a = account(id);
      old.prepare('INSERT INTO users VALUES(?,?,?,?,?,?,?,?,?,?)').run(a.id,a.email,a.name,a.role,a.status,a.passwordHash,a.passwordSalt,'same',timestamp,timestamp);
      old.prepare('INSERT INTO projects VALUES(?,?,?,?,?,?)').run('same',id,'aktiv',timestamp,timestamp,null);
    }
    old.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run('synthetic-session','alice','2099-01-01T00:00:00.000Z',timestamp);
    const snapshot = Object.fromEntries(['users','sessions','projects'].map(name => [name, old.prepare('SELECT * FROM ' + name + ' ORDER BY 1,2').all()]));
    old.close(); db = users.initDatabase(f.storage);
    for (const name of Object.keys(snapshot)) assert.deepEqual(db.prepare('SELECT * FROM ' + name + ' ORDER BY 1,2').all(), snapshot[name]);
    const alice = tenants.tenantForUser('alice'), bob = tenants.tenantForUser('bob');
    assert.notEqual(alice.id, bob.id);
    assert.equal(alice.company.firma, original.ersteller.firma);
    assert.equal(alice.company.logoPfad, original.ersteller.logoPfad);
    assert.ok(!Object.hasOwn(alice.company, 'name') && !Object.hasOwn(alice.company, 'bearbeiter'));
    assert.equal(tenants.resolveProject('alice','same').userId,'alice');
    assert.equal(tenants.resolveProject('bob','same').userId,'bob');
    assert.equal(tenants.listAccessibleProjects('alice').length,1);
    assert.throws(() => tenants.assignNewUser('bob',alice.id), { status: 409 });
    assert.deepEqual(JSON.parse(await fs.readFile(f.settings,'utf8')),original);
    db.close(); db = null;
    await fs.writeFile(f.settings,JSON.stringify({ersteller:{firma:'Spätere globale Änderung'}}));
    db = users.initDatabase(f.storage);
    assert.equal(tenants.tenantForUser('alice').company.firma,original.ersteller.firma);
    users.createUser(account('new'));
    assert.ok(Object.values(tenants.tenantForUser('new').company).every(value => value === ''));
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  } finally { await cleanup(f, db); }
});

test('Neue Konten und Mandantenzuordnung werden atomar angelegt; genutzte Konten bleiben geschützt', async () => {
  const f = await setup(); let db;
  try {
    db = users.initDatabase(f.storage); users.createUser(account('alice'));
    const tenantId = tenants.tenantForUser('alice').id;
    const counts = () => ['users','tenants','tenant_memberships'].map(table => db.prepare('SELECT count(*) n FROM '+table).get().n);
    const before = counts();
    assert.throws(() => users.createUser(account('invalid',{tenantId:'missing'})),{status:404});
    assert.equal(users.getUserById('invalid'),undefined); assert.deepEqual(counts(),before);
    users.createUser(account('bob',{role:'user',tenantId}));
    assert.equal(tenants.tenantForUser('bob').id,tenantId);
    assert.equal(db.prepare('SELECT count(*) n FROM tenants').get().n,1);
    assert.throws(() => tenants.assignNewUser('bob',tenantId),{status:409});
    users.createUser(account('used'));
    users.createSession('synthetic-session','used','2099-01-01T00:00:00.000Z');
    assert.throws(() => tenants.assignNewUser('used',tenantId),{status:409});
    users.createUser(account('owner')); users.upsertProject({userId:'owner',id:'owned'});
    assert.throws(() => tenants.assignNewUser('owner',tenantId),{status:409});
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  } finally { await cleanup(f, db); }
});

test('Gemeinsame Projekte bleiben am ursprünglichen Speicherbesitzer; fremde Mandanten und doppelte Kennungen werden abgefangen', async () => {
  const f = await setup(); let db;
  try {
    db = users.initDatabase(f.storage); users.createUser(account('alice'));
    const tenantId = tenants.tenantForUser('alice').id;
    users.createUser(account('bob',{role:'user',tenantId})); users.createUser(account('other'));
    users.upsertProject({userId:'alice',id:'shared'});
    assert.equal(users.getProject('bob','shared'),undefined);
    assert.equal(tenants.resolveProject('bob','shared').userId,'alice');
    assert.equal(tenants.resolveProject('bob','shared').tenantId,tenantId);
    assert.throws(() => tenants.resolveProject('other','shared'),{status:404});
    users.updateProjectStatus('alice','shared','geloescht');
    assert.throws(() => tenants.resolveProject('bob','shared'),{status:404});
    assert.equal(tenants.resolveProject('bob','shared',{includeDeleted:true}).status,'geloescht');
    users.updateProjectStatus('alice','shared','aktiv');
    users.upsertProject({userId:'bob',id:'shared'});
    assert.throws(() => tenants.resolveProject('bob','shared'),{status:409});
    assert.throws(() => tenants.resolveProject('alice','shared'),{status:409});
    const otherTenant = tenants.tenantForUser('other').id;
    db.prepare('UPDATE tenant_memberships SET tenant_id=? WHERE user_id=?').run(otherTenant,'alice');
    assert.equal(db.prepare('SELECT tenant_id FROM tenant_projects WHERE owner_id=? AND project_id=?').get('alice','shared').tenant_id,tenantId);
    assert.throws(() => tenants.resolveProject('alice','shared'),{status:404});
    assert.equal(users.listProjectsForUser('alice').length,1);
  } finally { await cleanup(f, db); }
});

test('Firmenverwaltung bleibt bei Mandantenmanagern und zuständigen Systemadmins; Mitglieder und Lesekonten bleiben geschützt', async () => {
  const f = await setup(); let db;
  try {
    await fs.writeFile(f.settings,JSON.stringify({ersteller:{firma:'Globale Quelle bleibt'}}));
    db = users.initDatabase(f.storage); users.createUser(account('alice'));
    const tenantId = tenants.tenantForUser('alice').id;
    users.createUser(account('member',{role:'user',tenantId})); users.createUser(account('blocked',{status:'disabled'})); users.createUser(account('other'));
    users.createUser(account('businessOwner',{role:'user'})); users.createUser(account('reader',{role:'viewer'}));
    assert.equal(tenants.tenantForUser('businessOwner').companyRole,'manager');
    assert.equal(tenants.tenantForUser('businessOwner').canManageCompany,true);
    tenants.updateCompany('businessOwner',{firma:'Eigene Firma ohne globale Adminrechte'});
    assert.equal(users.getUserById('businessOwner').role,'user');
    assert.equal(tenants.tenantForUser('member').companyRole,'member');
    assert.equal(tenants.tenantForUser('member').canManageCompany,false);
    assert.equal(tenants.tenantForUser('reader').canManageCompany,false);
    assert.throws(() => tenants.updateCompany('reader',{firma:'Unzulässig'}),{status:403});
    assert.throws(() => tenants.updateCompany('member',{firma:'Unzulässig'}),{status:403});
    assert.throws(() => tenants.updateCompany('blocked',{firma:'Unzulässig'}),{status:403});
    for (const fields of [{bearbeiter:'Person'}, {firma:[]}, {email:'kein gültiger Kontakt'}, {webseite:'javascript:alert(1)'}, {logoPfad:'creator/other.png'}, {logoPfad:`creator/tenants/${tenantId}/../bad.png`}]) assert.throws(() => tenants.updateCompany('alice',fields),{status:400});
    const logoPfad=`creator/tenants/${tenantId}/synthetic-logo.png`;
    tenants.updateCompany('alice',{firma:'Neue Firma',anschrift:'Testweg 2',logoPfad});
    assert.equal(tenants.tenantForUser('member').company.firma,'Neue Firma');
    assert.equal(tenants.tenantForUser('member').name,'Neue Firma');
    assert.equal(tenants.tenantForUser('other').company.firma,'');
    tenants.updateCompany('alice',{telefon:'123'});assert.equal(tenants.tenantForUser('alice').company.logoPfad,logoPfad);
    db.prepare('UPDATE tenants SET company=? WHERE id=?').run(JSON.stringify({...tenants.tenantForUser('alice').company,logoPfad:'creator/legacy.png'}),tenantId);
    tenants.updateCompany('alice',{firma:'Altlogo bleibt',logoPfad:'creator/legacy.png'});
    assert.equal(tenants.tenantForUser('alice').company.logoPfad,'creator/legacy.png');
    assert.equal(JSON.parse(await fs.readFile(f.settings,'utf8')).ersteller.firma,'Globale Quelle bleibt');
  } finally { await cleanup(f, db); }
});
