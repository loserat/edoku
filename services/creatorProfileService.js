const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { readJson, writeJson } = require('./jsonService');
const { assertSafePath } = require('./pathService');
const { mergeSystemSettings, DEFAULT_SYSTEM_SETTINGS } = require('./settingsService');

const profileKey = id => {
  if (typeof id !== 'string' || !id || id.length > 300) throw new Error('Benutzerkonto fehlt.');
  return crypto.createHash('sha256').update(id).digest('hex');
};
const profileFile = (root, id) => path.join(root, 'storage/creator/profiles', profileKey(id), 'profile.json');
const legacyFile = root => path.join(root, 'storage/creator/legacy-profiles.json');
const queues = new Map();
const PERSONAL_FIELDS = ['name', 'bearbeiter', 'telefon', 'email', 'signaturePfad'];
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
function revisionForProfile(person = {}) {
  const fields = Object.fromEntries(PERSONAL_FIELDS.map(key => [key, String(person[key] || '')]));
  return crypto.createHash('sha256').update(JSON.stringify(fields)).digest('hex');
}

// Freeze the former shared values only for accounts existing at the upgrade.
// New accounts never inherit another account's company or logo.
function initializeLegacyCreators(root, userIds) {
  const file = legacyFile(root);
  const base = path.join(root, 'storage');
  let cursor = base;
  for (const part of ['creator', 'legacy-profiles.json']) {
    cursor = path.join(cursor, part);
    try { if (fs.lstatSync(cursor).isSymbolicLink()) throw new Error('Ungültiger Erstellerspeicher.'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  if (fs.existsSync(file)) {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (saved.version !== 1 || !Array.isArray(saved.userIds) || !saved.ersteller) throw new Error('Erstellerübernahme ist nicht lesbar.');
    return;
  }
  const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/systemEinstellungen.json'), 'utf8'));
  const value = { version: 1, userIds: [...userIds], ersteller: mergeSystemSettings(settings).ersteller };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = file + '.' + crypto.randomUUID() + '.tmp';
  try { fs.writeFileSync(temporary, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 }); fs.renameSync(temporary, file); }
  finally { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); }
}

async function userCreatorSettings(root, id, settings = {}) {
  const file = profileFile(root, id);
  await assertSafePath(root, file, { allowMissing: true, type: 'file' });
  const saved = await readJson(file, null);
  let creator;
  if (saved) {
    if (saved.version !== 1 || saved.userId !== id || !saved.ersteller || typeof saved.ersteller !== 'object') throw new Error('Erstellerprofil passt nicht zum Benutzerkonto.');
    creator = saved.ersteller;
  } else {
    await assertSafePath(root, legacyFile(root), { allowMissing: true, type: 'file' });
    const legacy = await readJson(legacyFile(root), null);
    creator = legacy?.userIds?.includes(id) ? legacy.ersteller : DEFAULT_SYSTEM_SETTINGS.ersteller;
  }
  const result = mergeSystemSettings(settings);
  const tenant = require('./tenantService').tenantForUser(id);
  const company = tenant?.company || {};
  const person = Object.fromEntries(PERSONAL_FIELDS.map(key => [key, String(creator[key] || '')]));
  return { ...result, ersteller: { ...DEFAULT_SYSTEM_SETTINGS.ersteller, ...company,
    name: person.name, bearbeiter: person.bearbeiter,
    telefon: person.telefon || company.telefon || '', email: person.email || company.email || '' },
    personalProfile: person, tenant,
    personalSignature: { enabled: false, path: person.signaturePfad, name: person.name || person.bearbeiter } };

}

async function updateCreator(root, id, mutate) {
  const file = profileFile(root, id);
  const before = queues.get(file) || Promise.resolve();
  const task = before.catch(() => {}).then(async () => {
    const current = (await userCreatorSettings(root, id)).personalProfile;
    const original = { ...current };
    const currentBytes = JSON.stringify(original);
    const creator = await mutate(current);
    if (!creator || typeof creator !== 'object' || Array.isArray(creator)) throw Object.assign(new Error('Ungültiges persönliches Profil.'), { status: 400 });
    if (JSON.stringify(creator) === currentBytes) return creator;
    await assertSafePath(root, file, { allowMissing: true, type: 'file' });
    const saved = await readJson(file, null);
    const changed = Object.fromEntries(Object.entries(creator).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(original[key])));
    await writeJson(file, { ...saved, version: 1, userId: id, ersteller: { ...(saved?.ersteller || original), ...changed } });
    return creator;
  });
  queues.set(file, task);
  try { return await task; } finally { if (queues.get(file) === task) queues.delete(file); }
}
const saveCreatorFields = (root, id, body, { requireRevision = false } = {}) => updateCreator(root, id, current => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('Ungültige persönliche Angaben.'), { status: 400 });
  if (requireRevision || own(body, 'profileRevision')) {
    if (typeof body.profileRevision !== 'string' || body.profileRevision !== revisionForProfile(current)) {
      throw Object.assign(new Error('Das persönliche Profil oder die Unterschrift wurde inzwischen geändert. Bitte den aktuellen Stand neu laden.'), { status: 409 });
    }
  }
  const values = {};
  for (const [key, limit] of Object.entries({ name: 300, bearbeiter: 300, telefon: 100, email: 320 })) {
    if (!own(body, key)) continue;
    const value = body[key];
    if (typeof value !== 'string' || value.length > limit || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) throw Object.assign(new Error('Ungültige persönliche Angabe: ' + key), { status: 400 });
    values[key] = value.trim();
  }
  if (values.email && !/^[^\s@]+@[^\s@]+$/.test(values.email)) throw Object.assign(new Error('Bitte eine gültige persönliche E-Mail-Adresse eingeben.'), { status: 400 });
  return { ...current, ...values };
});
module.exports = { revisionForProfile, profileKey, profileFile, initializeLegacyCreators, userCreatorSettings, updateCreator, saveCreatorFields };
