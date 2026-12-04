const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const profiles = require('../services/creatorProfileService');
const tenants = require('../services/tenantService');

const person = (extra = {}) => ({ name: 'Person Alpha', bearbeiter: 'Technik', telefon: '+49 123', email: 'alpha@contact.test', signaturePfad: 'creator/signatures/alpha/old.png', ...extra });
async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'edoku-user-profile-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  t.mock.method(tenants, 'tenantForUser', id => ({ id: 'tenant_' + id, company: { firma: 'Synthetische Firma', email: 'company@contact.test' } }));
  await fs.mkdir(path.join(root, 'config'), { recursive: true });
  await fs.writeFile(path.join(root, 'config/systemEinstellungen.json'), JSON.stringify({ ersteller: { name: 'Alte Person', firma: 'Altfirma', email: 'legacy@contact.test' }, unknown: 'global erhalten' }));
  async function seed(id = 'alpha', fields = person()) {
    const file = profiles.profileFile(root, id);
    await fs.mkdir(path.dirname(file), { recursive: true });
    const envelope = { version: 1, userId: id, extra: { preserve: ['metadata'] }, ersteller: { ...fields, unknownPerson: { preserve: 7 } } };
    await fs.writeFile(file, JSON.stringify(envelope, null, 3) + '\n');
    return envelope;
  }
  const read = async (id = 'alpha') => JSON.parse(await fs.readFile(profiles.profileFile(root, id), 'utf8'));
  const bytes = (id = 'alpha') => fs.readFile(profiles.profileFile(root, id));
  return { root, seed, read, bytes };
}

const revision = value => profiles.revisionForProfile(value);

test('Profilrevision enthält nur persönliche Felder und die aktuelle Unterschrift', () => {
  const first = revision(person());
  assert.match(first, /^[a-f0-9]{64}$/);
  assert.equal(first, revision({ unknown: 'ignore', ...person() }));
  assert.equal(first, revision({ ...person(), firma: 'Anders', userId: 'other', role: 'systemadmin' }));
  for (const key of ['name', 'bearbeiter', 'telefon', 'email', 'signaturePfad']) assert.notEqual(first, revision(person({ [key]: 'geändert' })));
  assert.equal(revision({}), revision({ name: '', bearbeiter: '', telefon: '', email: '', signaturePfad: '' }));
});

test('Gezielter Kontaktpatch erhält Signatur, unbekannte Profilmetadaten und andere Konten', async t => {
  const f = await fixture(t), before = await f.seed();
  await f.seed('beta', person({ name: 'Person Beta', email: 'beta@contact.test', signaturePfad: 'creator/signatures/beta/old.png' }));
  const foreign = await f.bytes('beta'), global = await fs.readFile(path.join(f.root, 'config/systemEinstellungen.json'));
  const current = (await profiles.userCreatorSettings(f.root, 'alpha')).personalProfile;
  await profiles.saveCreatorFields(f.root, 'alpha', { email: '  new@contact.test  ', profileRevision: revision(current), signaturePfad: 'evil.png', userId: 'beta', role: 'systemadmin', tenantId: 'other', login: 'changed', firma: 'evil' }, { requireRevision: true });
  const saved = await f.read();
  assert.deepEqual(saved, { ...before, ersteller: { ...before.ersteller, email: 'new@contact.test' } });
  assert.deepEqual(await f.bytes('beta'), foreign);
  assert.deepEqual(await fs.readFile(path.join(f.root, 'config/systemEinstellungen.json')), global);
});

test('Leere Angaben löschen nur das gezielt übergebene Feld; unveränderte Profile behalten ihre Originalbytes', async t => {
  const f = await fixture(t); await f.seed();
  const bytes = await f.bytes();
  await profiles.saveCreatorFields(f.root, 'alpha', { profileRevision: revision(person()) }, { requireRevision: true });
  assert.deepEqual(await f.bytes(), bytes);
  await profiles.saveCreatorFields(f.root, 'alpha', { email: '', profileRevision: revision(person()) }, { requireRevision: true });
  assert.equal((await f.read()).ersteller.email, '');
  assert.equal((await f.read()).ersteller.telefon, person().telefon);
});

test('Pflichtrevision, veraltete Revision und ungültige Kontakte werden ohne Schreiben abgewiesen', async t => {
  const f = await fixture(t); await f.seed(); const bytes = await f.bytes();
  for (const body of [{ name: 'Neu' }, { name: 'Neu', profileRevision: 'x' }, { email: 'wrong mail', profileRevision: revision(person()) }, { name: null, profileRevision: revision(person()) }, { telefon: '\u0000', profileRevision: revision(person()) }, { name: 'x'.repeat(301), profileRevision: revision(person()) }, { bearbeiter: 'x'.repeat(301), profileRevision: revision(person()) }, { telefon: 'x'.repeat(101), profileRevision: revision(person()) }, { email: 'x'.repeat(321), profileRevision: revision(person()) }]) {
    await assert.rejects(profiles.saveCreatorFields(f.root, 'alpha', body, { requireRevision: true }), { status: own(body, 'profileRevision') && body.profileRevision === revision(person()) ? 400 : 409 });
    assert.deepEqual(await f.bytes(), bytes);
  }
  await assert.rejects(profiles.saveCreatorFields(f.root, 'alpha', null), { status: 400 });
  await assert.rejects(profiles.saveCreatorFields(f.root, 'alpha', []), { status: 400 });
});
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

test('Parallel gespeicherte Profiländerungen verwenden dieselbe Queue und veraltete Revisionen überschreiben nichts', async t => {
  const f = await fixture(t); await f.seed(); const before = revision(person());
  const results = await Promise.allSettled([
    profiles.saveCreatorFields(f.root, 'alpha', { name: 'Erste Person', profileRevision: before }, { requireRevision: true }),
    profiles.saveCreatorFields(f.root, 'alpha', { email: 'other@contact.test', profileRevision: before }, { requireRevision: true })
  ]);
  assert.equal(results[0].status, 'fulfilled'); assert.equal(results[1].status, 'rejected'); assert.equal(results[1].reason.status, 409);
  assert.equal((await f.read()).ersteller.name, 'Erste Person'); assert.equal((await f.read()).ersteller.email, person().email);
  const latest = (await profiles.userCreatorSettings(f.root, 'alpha')).personalProfile;
  await profiles.saveCreatorFields(f.root, 'alpha', { email: 'latest@contact.test', profileRevision: revision(latest) }, { requireRevision: true });
  assert.equal((await f.read()).ersteller.email, 'latest@contact.test');
});

test('Ein vorgeschalteter Signaturwechsel macht das offene Kontaktformular ungültig und erhält die neue Signatur', async t => {
  const f = await fixture(t); await f.seed(); const before = revision(person());
  const signature = profiles.updateCreator(f.root, 'alpha', current => ({ ...current, signaturePfad: 'creator/signatures/alpha/new.png' }));
  const contact = profiles.saveCreatorFields(f.root, 'alpha', { email: 'stale@contact.test', profileRevision: before }, { requireRevision: true });
  await signature; await assert.rejects(contact, { status: 409 });
  const saved = await f.read(); assert.equal(saved.ersteller.signaturePfad, 'creator/signatures/alpha/new.png'); assert.equal(saved.ersteller.email, person().email); assert.deepEqual(saved.extra, { preserve: ['metadata'] });
});

test('Alter Erstelleraufruf ohne Revision bleibt möglich, prüft aber eine übergebene Revision', async t => {
  const f = await fixture(t); await f.seed();
  await profiles.saveCreatorFields(f.root, 'alpha', { name: 'Kompatible Person' });
  const bytes = await f.bytes();
  await assert.rejects(profiles.saveCreatorFields(f.root, 'alpha', { email: 'stale@contact.test', profileRevision: revision(person()) }), { status: 409 });
  assert.deepEqual(await f.bytes(), bytes); assert.equal((await f.read()).ersteller.signaturePfad, person().signaturePfad);
});

test('Legacy-Übernahme bleibt isoliert; neue Benutzer erhalten keine fremden Kontaktprofile', async t => {
  const f = await fixture(t); profiles.initializeLegacyCreators(f.root, ['legacy-user']);
  const global = await fs.readFile(path.join(f.root, 'config/systemEinstellungen.json')), marker = await fs.readFile(path.join(f.root, 'storage/creator/legacy-profiles.json'));
  const legacy = (await profiles.userCreatorSettings(f.root, 'legacy-user')).personalProfile;
  const fresh = (await profiles.userCreatorSettings(f.root, 'new-user')).personalProfile;
  assert.equal(legacy.name, 'Alte Person'); assert.equal(legacy.email, 'legacy@contact.test'); assert.equal(fresh.email, '');
  await profiles.saveCreatorFields(f.root, 'legacy-user', { email: 'legacy-new@contact.test', profileRevision: revision(legacy) }, { requireRevision: true });
  assert.deepEqual(await fs.readFile(path.join(f.root, 'config/systemEinstellungen.json')), global); assert.deepEqual(await fs.readFile(path.join(f.root, 'storage/creator/legacy-profiles.json')), marker);
  assert.equal((await profiles.userCreatorSettings(f.root, 'new-user')).personalProfile.email, '');
});


test('Nicht geänderte historische Rohwerte bleiben auch bei normalisierter Profilansicht unverändert', async t => {
  const f = await fixture(t), raw = await f.seed('alpha', person({ name: null, telefon: 123, signaturePfad: null }));
  const current = (await profiles.userCreatorSettings(f.root, 'alpha')).personalProfile;
  assert.equal(current.name, ''); assert.equal(current.telefon, '123'); assert.equal(current.signaturePfad, '');
  await profiles.saveCreatorFields(f.root, 'alpha', { email: 'only@contact.test', profileRevision: revision(current) }, { requireRevision: true });
  assert.deepEqual(await f.read(), { ...raw, ersteller: { ...raw.ersteller, email: 'only@contact.test' } });
});
