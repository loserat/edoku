const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Database = require('better-sqlite3');
const { bootstrapStorage } = require('./bootstrapService');

const AREAS = ['data', 'config', 'storage', 'output', 'templates'];
const CONTROL = '.factory-reset';
const CONFIRMATION = 'ALLES LÖSCHEN';
const fail = message => Object.assign(new Error(message), { status: 409 });
const digest = value => crypto.createHash('sha256').update(value).digest('hex');

function safe(root, target, { allowLeafLink = false } = {}) {
  const relative = path.relative(root, target);
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw fail('Ungültiger Resetpfad.');
  let cursor = root;
  for (const component of ['', ...relative.split(path.sep).filter(Boolean)]) {
    if (component) cursor = path.join(cursor, component);
    let stat;
    try { stat = fs.lstatSync(cursor); } catch (error) { if (error.code === 'ENOENT') continue; throw error; }
    if (stat.isSymbolicLink() && allowLeafLink && cursor === target) {
      const link = fs.readlinkSync(target);
      const destination = path.relative(root, path.resolve(path.dirname(target), link));
      if (path.isAbsolute(link) || destination.startsWith('..') || path.isAbsolute(destination)) {
        throw Object.assign(fail('Eine Verknüpfung zeigt außerhalb der Installation.'), { code: 'RESET_UNSAFE_LINK' });
      }
      // Linktext sichern, niemals das Ziel öffnen oder durchlaufen. Auch fehlende
      // interne Ziele sind zulässig (z. B. öffentliche Assets in der Restorekopie).
      return;
    }
    if (stat.isSymbolicLink() || (!stat.isFile() && !stat.isDirectory())) throw Object.assign(fail('Unsichere Verknüpfung oder besondere Datei im Resetpfad.'), { code: 'RESET_UNSAFE_LINK' });
  }
}
function fileDigest(file) {
  const hash = crypto.createHash('sha256'), buffer = Buffer.alloc(1024 * 1024);
  const fd = fs.openSync(file, 'r');
  try { let count; while ((count = fs.readSync(fd, buffer, 0, buffer.length, null))) hash.update(buffer.subarray(0, count)); }
  finally { fs.closeSync(fd); }
  return hash.digest('hex');
}
function inventory(root, { runtime = false } = {}) {
  const entries = [];
  function visit(relative) {
    const target = path.join(root, relative); safe(root, target, { allowLeafLink: true });
    const stat = fs.lstatSync(target);
    if (stat.isDirectory()) {
      entries.push({ path: relative, directory: true });
      for (const name of fs.readdirSync(target).sort()) {
        if (runtime && relative === 'storage' && name === CONTROL) continue;
        visit(path.join(relative, name));
      }
    } else if (stat.isSymbolicLink()) entries.push({ path: relative, link: fs.readlinkSync(target) });
    else entries.push({ path: relative, bytes: stat.size, sha256: fileDigest(target) });
  }
  for (const area of AREAS) {
    safe(root, path.join(root, area));
    if (fs.existsSync(path.join(root, area))) visit(area);
  }
  return entries;
}
function copyEntries(from, to, entries) {
  for (const entry of entries) {
    const target = path.join(to, entry.path); safe(to, target);
    if (entry.directory) fs.mkdirSync(target, { recursive: true, mode: 0o700 });
    else if (typeof entry.link === 'string') fs.symlinkSync(entry.link, target);
    else {
      fs.copyFileSync(path.join(from, entry.path), target, fs.constants.COPYFILE_EXCL);
      fs.chmodSync(target, 0o600);
      const fd = fs.openSync(target, 'r');
      try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    }
  }
}
function writeDurable(file, data) {
  const temporary = file + '.tmp';
  const fd = fs.openSync(temporary, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_TRUNC | fs.constants.O_NOFOLLOW, 0o600);
  try { fs.writeFileSync(fd, JSON.stringify(data)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  fs.renameSync(temporary, file);
  const directory = fs.openSync(path.dirname(file), 'r');
  try { fs.fsyncSync(directory); } finally { fs.closeSync(directory); }
}
function checkDatabase(file) {
  const db = new Database(file, { readonly: true, fileMustExist: true });
  try {
    if (db.pragma('integrity_check', { simple: true }) !== 'ok') throw fail('Die Sicherungsdatenbank ist beschädigt.');
    if (db.pragma('foreign_key_check').length) throw fail('Die Sicherungsdatenbank enthält ungültige Verweise.');
  } finally { db.close(); }
}
function createFactoryResetService(directory) {
  const root = path.resolve(directory);
  const control = path.join(root, 'storage', CONTROL), marker = path.join(control, 'pending.json');
  function pending() { safe(root, marker); return fs.existsSync(marker); }
  function request(user, input) {
    if (user?.role !== 'systemadmin' || user.status !== 'active') throw Object.assign(new Error('Nur aktive Systemadmins dürfen die Installation zurücksetzen.'), { status: 403 });
    if (input.confirmation !== CONFIRMATION || input.understood !== 'yes') throw fail('Bitte alle Folgen bestätigen und ALLES LÖSCHEN eingeben.');
    if (pending()) throw fail('Ein Reset wurde bereits beauftragt.');
    for (const area of AREAS) safe(root, path.join(root, area));
    fs.mkdirSync(control, { recursive: true, mode: 0o700 });
    fs.chmodSync(control, 0o700);
    // Kein Passwort und kein frei wählbarer Dateipfad im Auftrag.
    writeDurable(marker, { version: 1, id: crypto.randomUUID(), adminId: user.id, phase: 'requested', requestedAt: new Date().toISOString() });
    return { id: JSON.parse(fs.readFileSync(marker, 'utf8')).id };
  }
  // Ausschließlich vor Öffnung der App-Datenbank und vor Start sämtlicher Worker.
  // Ein unterbrochener Löschlauf wird aus der geprüften Sicherung wiederaufgenommen.
  function applyPending() {
    if (!pending()) return null;
    const state = JSON.parse(fs.readFileSync(marker, 'utf8'));
    if (state.version !== 1 || !/^[a-f0-9-]{36}$/.test(state.id) || typeof state.adminId !== 'string'
        || !['requested', 'verified', 'clearing', 'complete'].includes(state.phase)) throw fail('Ungültiger Resetauftrag; Installation bleibt gesperrt.');
    const operation = path.join(control, state.id), backup = path.join(operation, 'backup');
    const manifestFile = path.join(operation, 'manifest.json');
    safe(root, operation);
    if (state.phase === 'complete') { fs.unlinkSync(marker); return state; }
    if (state.phase === 'requested') {
      // Vor dem ersten Löschen ist jeder Fehler folgenlos; Teilkopien dürfen erneut entstehen.
      fs.rmSync(operation, { recursive: true, force: true });
      fs.mkdirSync(backup, { recursive: true, mode: 0o700 });
      const entries = inventory(root, { runtime: true });
      const bytes = entries.reduce((sum, entry) => sum + (entry.bytes || 0), 0);
      const space = fs.statfsSync(control);
      if (space.bavail * space.bsize < bytes * 2 + 64 * 1024 ** 2) throw fail('Zu wenig Platz für Sicherung und Wiederherstellungsprobe. Es wurde nichts gelöscht.');
      copyEntries(root, backup, entries);
      if (JSON.stringify(inventory(backup)) !== JSON.stringify(entries)) throw fail('Sicherung stimmt nicht mit dem Original überein.');
      const restored = path.join(operation, 'restore-test');
      fs.mkdirSync(restored, { mode: 0o700 });
      copyEntries(backup, restored, entries);
      if (JSON.stringify(inventory(restored)) !== JSON.stringify(entries)) throw fail('Wiederherstellungsprobe fehlgeschlagen.');
      checkDatabase(path.join(restored, 'storage', 'app.db'));
      const oldDb = new Database(path.join(restored, 'storage', 'app.db'), { readonly: true, fileMustExist: true });
      let admin;
      try { admin = oldDb.prepare('SELECT * FROM users WHERE id=? AND role=\'systemadmin\' AND status=\'active\'').get(state.adminId); }
      finally { oldDb.close(); }
      if (!admin) throw fail('Der bestätigende Systemadmin ist nicht mehr verfügbar.');
      fs.rmSync(restored, { recursive: true });
      const manifest = { version: 1, entries, admin, backupVerified: true, restoreVerified: true };
      writeDurable(manifestFile, manifest);
      state.manifestHash = digest(fs.readFileSync(manifestFile));
      state.phase = 'verified'; writeDurable(marker, state);
    }
    safe(root, manifestFile);
    if (digest(fs.readFileSync(manifestFile)) !== state.manifestHash) throw fail('Reset-Sicherungsmanifest wurde verändert.');
    const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    if (JSON.stringify(inventory(backup)) !== JSON.stringify(manifest.entries)) throw fail('Reset-Sicherung ist unvollständig.');
    // Vor jedem Löschversuch erneut alle Pfade prüfen. Niemals Links verfolgen.
    inventory(root, { runtime: true });
    state.phase = 'clearing'; writeDurable(marker, state);
    for (const area of AREAS) {
      const base = path.join(root, area); safe(root, base);
      if (!fs.existsSync(base)) fs.mkdirSync(base, { mode: 0o700 });
      for (const name of fs.readdirSync(base)) {
        if (area === 'storage' && name === CONTROL) continue;
        fs.rmSync(path.join(base, name), { recursive: true, force: true });
      }
    }
    bootstrapStorage({ ROOT_DIR: root, DATA_DIR: path.join(root, 'data'), CONFIG_DIR: path.join(root, 'config'),
      OUTPUT_DIR: path.join(root, 'output'), TEMPLATES_DIR: path.join(root, 'templates'), STORAGE_DIR: path.join(root, 'storage') });
    // Kein Demo-/Altprojekt erneut einspielen, auch nicht aus globalen Startdateien.
    writeDurable(path.join(root, 'storage/projects.json'), []);
    writeDurable(path.join(root, 'data/currentProject.json'), { projectId: '' });
    writeDurable(path.join(root, 'data/projekt.json'), { projektname: 'Neues Projekt', projektnummer: '', auftraggeber: '' });
    for (const name of ['geraetelisten', 'brandschutz', 'projektSysteme', 'anhaenge', 'exportliste', 'files']) writeDurable(path.join(root, 'data', name + '.json'), []);
    writeDurable(path.join(root, 'config/geraetelistenVorlagen.json'), []);
    const database = require('./dbService');
    const db = database.initDatabase(path.join(root, 'storage'));
    try {
      const admin = manifest.admin;
      database.createUser({ id: admin.id, email: admin.email, name: admin.name, role: 'systemadmin', status: 'active',
        passwordHash: admin.password_hash, passwordSalt: admin.password_salt, currentProjectId: null,
        createdAt: admin.created_at, updatedAt: new Date().toISOString() });
      require('./projectDataStoreService').migrateProjectData(root, db, { newInstallation: true });
      require('./deviceDataStoreService').migrateDeviceData(db);
      db.pragma('wal_checkpoint(TRUNCATE)');
    } finally { require('./projectDataStoreService').disconnectProjectDataStore(root); db.close(); }
    state.phase = 'complete'; state.completedAt = new Date().toISOString();
    writeDurable(marker, state);
    writeDurable(path.join(control, 'last-reset.json'), { ...state, backupPath: path.relative(root, backup), backupVerified: true, restoreVerified: true });
    fs.unlinkSync(marker);
    // Nur eigene ältere Reset-Sicherungen ersetzen, keine Betriebs-/Installationsbackups.
    for (const name of fs.readdirSync(control)) {
      if (name !== state.id && /^[a-f0-9-]{36}$/.test(name)) { safe(root, path.join(control, name)); fs.rmSync(path.join(control, name), { recursive: true }); }
    }
    return state;
  }
  function cancel(user) {
    if (user?.role !== 'systemadmin') throw Object.assign(new Error('Nur Systemadmins.'), { status: 403 });
    if (!pending()) return;
    const state = JSON.parse(fs.readFileSync(marker, 'utf8'));
    if (state.phase !== 'requested') throw fail('Ein begonnener Reset darf nicht abgebrochen werden.');
    fs.unlinkSync(marker);
  }
  function abortUnstarted() {
    if (!pending()) return false;
    const state = JSON.parse(fs.readFileSync(marker, 'utf8'));
    if (!['requested', 'verified'].includes(state.phase)) return false;
    writeDurable(path.join(control, 'last-failure.json'), { id: state.id, time: new Date().toISOString(), dataUnchanged: true });
    fs.unlinkSync(marker);
    if (/^[a-f0-9-]{36}$/.test(state.id)) {
      const partial = path.join(control, state.id); safe(root, partial);
      try { fs.rmSync(partial, { recursive: true, force: true }); }
      catch { console.error('Unvollständige Reset-Sicherung konnte nicht entfernt werden.'); }
    }
    return true;
  }
  function lastFailure() {
    const file = path.join(control, 'last-failure.json'); safe(root, file);
    if (!fs.existsSync(file)) return false;
    const receipt = path.join(control, 'last-reset.json'); safe(root, receipt);
    return !fs.existsSync(receipt) || fs.statSync(file).mtimeMs > fs.statSync(receipt).mtimeMs;
  }
  function status(id) {
    if (!/^[a-f0-9-]{36}$/.test(id)) return 'unknown';
    for (const [file, value] of [['pending.json', 'pending'], ['last-reset.json', 'complete'], ['last-failure.json', 'failed']]) {
      const target = path.join(control, file); safe(root, target);
      if (fs.existsSync(target) && JSON.parse(fs.readFileSync(target, 'utf8')).id === id) return value;
    }
    return 'unknown';
  }
  return { request, pending, applyPending, cancel, abortUnstarted, lastFailure, status };
}
module.exports = { createFactoryResetService, CONFIRMATION };
