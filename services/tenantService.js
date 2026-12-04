const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const COMPANY_FIELDS = ['firma', 'anschrift', 'telefon', 'email', 'webseite', 'logoPfad'];
const LIMITS = { firma: 300, anschrift: 2000, telefon: 100, email: 254, webseite: 2000, logoPfad: 1200 };
const failure = (message, status = 400) => Object.assign(new Error(message), { status });
const database = supplied => supplied || require('./dbService').connection();
const stamp = () => new Date().toISOString();
const ownTenantId = userId => 'tenant_' + crypto.createHash('sha256').update(userId).digest('hex').slice(0, 32);
const emptyCompany = () => Object.fromEntries(COMPANY_FIELDS.map(key => [key, '']));

function existingCompany(rootDir) {
  try {
    for (const target of [path.join(rootDir, 'config'), path.join(rootDir, 'config/systemEinstellungen.json')]) {
      try { if (fs.lstatSync(target).isSymbolicLink()) throw failure('Verknüpfungen sind im Firmendatenspeicher nicht erlaubt.', 403); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    const settings = JSON.parse(fs.readFileSync(path.join(rootDir, 'config/systemEinstellungen.json'), 'utf8'));
    return Object.fromEntries(COMPANY_FIELDS.map(key => [key, typeof settings.ersteller?.[key] === 'string' ? settings.ersteller[key] : '']));
  } catch (error) {
    if (error.code === 'ENOENT') return emptyCompany();
    throw new Error('Vorhandene Firmendaten sind nicht lesbar; Mandantenübernahme wurde nicht begonnen.', { cause: error });
  }
}

function unpack(row) {
  if (!row) return null;
  return { id: row.id, name: row.name, company: JSON.parse(row.company), createdAt: row.created_at, updatedAt: row.updated_at };
}

function schema(supplied, rootDir) {
  const db = database(supplied);
  const legacyCompany = existingCompany(rootDir);
  db.transaction(() => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS tenants (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        company TEXT NOT NULL CHECK(json_valid(company) AND json_type(company)='object'),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tenant_memberships (
        user_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        source TEXT NOT NULL CHECK(source IN ('legacy','new','selected')),
        company_role TEXT NOT NULL CHECK(company_role IN ('manager','member')),
        assigned_at TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY(tenant_id) REFERENCES tenants(id)
      );
      CREATE INDEX IF NOT EXISTS tenant_memberships_tenant ON tenant_memberships(tenant_id);
      CREATE TABLE IF NOT EXISTS tenant_projects (
        owner_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        PRIMARY KEY(owner_id, project_id),
        FOREIGN KEY(project_id, owner_id) REFERENCES projects(id, user_id) ON DELETE CASCADE,
        FOREIGN KEY(tenant_id) REFERENCES tenants(id)
      );
      CREATE INDEX IF NOT EXISTS tenant_projects_tenant ON tenant_projects(tenant_id, project_id);
    `);
    for (const user of db.prepare('SELECT id FROM users ORDER BY id').all()) {
      ensureUserTenant(user.id, { db, company: legacyCompany, source: 'legacy' });
    }
    for (const project of db.prepare('SELECT user_id,id FROM projects ORDER BY user_id,id').all()) {
      enrollProject(project.user_id, project.id, { db });
    }
  })();
}

function ensureUserTenant(userId, { db: supplied, company = emptyCompany(), source = 'new', tenantId: selectedTenant } = {}) {
  const db = database(supplied);
  const current = db.prepare('SELECT tenant_id FROM tenant_memberships WHERE user_id=?').get(userId);
  if (current) return current.tenant_id;
  const user = db.prepare('SELECT id,name FROM users WHERE id=?').get(userId);
  if (!user) throw failure('Benutzerkonto wurde nicht gefunden.', 404);
  if (selectedTenant !== undefined) {
    if (!db.prepare('SELECT 1 FROM tenants WHERE id=?').get(selectedTenant)) throw failure('Mandant wurde nicht gefunden.', 404);
    db.prepare("INSERT INTO tenant_memberships(user_id,tenant_id,source,company_role,assigned_at) VALUES(?,?,'selected','member',?)").run(userId, selectedTenant, stamp());
    return selectedTenant;
  }
  const tenantId = ownTenantId(userId), now = stamp();
  db.prepare('INSERT INTO tenants(id,name,company,created_at,updated_at) VALUES(?,?,?,?,?)')
    .run(tenantId, company.firma || 'Mandant · ' + user.name, JSON.stringify(company), now, now);
  db.prepare("INSERT INTO tenant_memberships(user_id,tenant_id,source,company_role,assigned_at) VALUES(?,?,?,'manager',?)")
    .run(userId, tenantId, source, now);
  return tenantId;
}

function enrollProject(ownerId, projectId, { db: supplied } = {}) {
  const db = database(supplied);
  const current = db.prepare('SELECT tenant_id FROM tenant_projects WHERE owner_id=? AND project_id=?').get(ownerId, projectId);
  if (current) return current.tenant_id;
  const tenantId = ensureUserTenant(ownerId, { db });
  db.prepare('INSERT INTO tenant_projects(owner_id,project_id,tenant_id) VALUES(?,?,?)').run(ownerId, projectId, tenantId);
  return tenantId;
}

function tenantForUser(userId, supplied) {
  const row = database(supplied).prepare('SELECT t.*,m.company_role,u.role,u.status FROM tenants t JOIN tenant_memberships m ON m.tenant_id=t.id JOIN users u ON u.id=m.user_id WHERE m.user_id=?').get(userId);
  if (!row) return null;
  return { ...unpack(row), companyRole: row.company_role, canManageCompany: row.status === 'active' && row.role !== 'viewer' && (row.company_role === 'manager' || row.role === 'systemadmin') };
}

function listTenants(supplied) {
  return database(supplied).prepare('SELECT * FROM tenants ORDER BY lower(name),id').all().map(unpack);
}

function validateCompanyPatch(fields, tenantId, currentCompany) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw failure('Ungültige Firmendaten.');
  const values = {};
  for (const key of Object.keys(fields)) {
    if (!COMPANY_FIELDS.includes(key)) throw failure('Unbekanntes Firmenfeld: ' + key);
    const value = fields[key];
    if (typeof value !== 'string' || value.length > LIMITS[key] || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) throw failure('Ungültiges Firmenfeld: ' + key);
    values[key] = value.trim();
  }
  if (values.email && !/^[^\s@]+@[^\s@]+$/.test(values.email)) throw failure('Bitte eine gültige Firmen-E-Mail-Adresse eingeben.');
  if (values.webseite) {
    let url;
    try { url = new URL(values.webseite); } catch { throw failure('Bitte eine vollständige Firmen-Webadresse eingeben.'); }
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw failure('Ungültige Firmen-Webadresse.');
  }
  if (values.logoPfad && values.logoPfad !== currentCompany?.logoPfad) {
    const prefix = 'creator/tenants/' + tenantId + '/';
    const file = values.logoPfad.slice(prefix.length);
    if (!values.logoPfad.startsWith(prefix) || !/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*\.(png|jpe?g|webp)$/i.test(file) || file.includes('..')) throw failure('Logo gehört nicht zu diesem Mandanten.');
  }
  return values;
}

function updateCompany(actorId, fields) {
  const db = database();
  return db.transaction(() => {
    const tenant = tenantForUser(actorId, db);
    if (!tenant?.canManageCompany) throw failure('Du darfst die Firmendaten dieses Mandanten nicht ändern.', 403);
    const company = { ...tenant.company, ...validateCompanyPatch(fields, tenant.id, tenant.company) };
    db.prepare('UPDATE tenants SET name=?,company=?,updated_at=? WHERE id=?').run(company.firma || tenant.name, JSON.stringify(company), stamp(), tenant.id);
    return tenantForUser(actorId, db);
  })();
}

function assignNewUser(userId, tenantId, supplied) {
  const db = database(supplied);
  return db.transaction(() => {
    if (!db.prepare('SELECT 1 FROM tenants WHERE id=?').get(tenantId)) throw failure('Mandant wurde nicht gefunden.', 404);
    const membership = db.prepare('SELECT * FROM tenant_memberships WHERE user_id=?').get(userId);
    if (!membership || membership.source !== 'new') throw failure('Nur ein neu angelegtes Konto kann hier einem Mandanten zugeordnet werden.', 409);
    if (db.prepare('SELECT 1 FROM projects WHERE user_id=?').get(userId)
      || db.prepare('SELECT 1 FROM sessions WHERE user_id=?').get(userId)) throw failure('Das Konto wurde bereits verwendet. Eine Änderung benötigt eine gesonderte Übertragung.', 409);
    if (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='api_tokens'").get()
      && db.prepare('SELECT 1 FROM api_tokens WHERE user_id=?').get(userId)) throw failure('Das Konto besitzt bereits Integrationszugänge.', 409);
    db.prepare("UPDATE tenant_memberships SET tenant_id=?,source='selected',company_role='member',assigned_at=? WHERE user_id=?").run(tenantId, stamp(), userId);
    return tenantForUser(userId, db);
  })();
}

const PROJECT_COLUMNS = 'p.id,p.user_id AS userId,p.status,p.created_at AS erstelltAm,p.updated_at AS geaendertAm,p.original_project_id AS originalProjectId,tp.tenant_id AS tenantId';
function listAccessibleProjects(actorId, supplied) {
  const db = database(supplied);
  return db.prepare(`SELECT ${PROJECT_COLUMNS} FROM projects p
    JOIN tenant_projects tp ON tp.owner_id=p.user_id AND tp.project_id=p.id
    JOIN tenant_memberships m ON m.tenant_id=tp.tenant_id
    JOIN users u ON u.id=m.user_id
    WHERE m.user_id=? AND u.status='active'
    ORDER BY p.updated_at DESC,p.user_id,p.id`).all(actorId);
}

function resolveProject(actorId, projectId, { includeDeleted = false, db: supplied } = {}) {
  const db = database(supplied);
  const rows = db.prepare(`SELECT ${PROJECT_COLUMNS} FROM projects p
    JOIN tenant_projects tp ON tp.owner_id=p.user_id AND tp.project_id=p.id
    JOIN tenant_memberships m ON m.tenant_id=tp.tenant_id
    JOIN users u ON u.id=m.user_id
    WHERE m.user_id=? AND u.status='active' AND p.id=?${includeDeleted ? '' : " AND p.status<>'geloescht'"}`).all(actorId, projectId);
  if (!rows.length) throw failure('Projekt wurde nicht gefunden.', 404);
  if (rows.length !== 1) throw failure('Diese Projektkennung ist im Mandanten mehrfach vorhanden. Die Zuordnung muss zuerst eindeutig geklärt werden.', 409);
  return rows[0];
}

module.exports = { COMPANY_FIELDS, schema, ensureUserTenant, enrollProject, tenantForUser, listTenants, updateCompany, assignNewUser, resolveProject, listAccessibleProjects };
