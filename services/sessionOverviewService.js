const crypto = require('node:crypto');
const database = require('./dbService');
const failure = (message, status = 400) => Object.assign(new Error(message), { status });
const sessionId = token => crypto.createHash('sha256').update('edoku-session-id:' + token).digest('hex');
const hasMetadata = db => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='session_activity'").get());

// Store only coarse display labels, never raw user agents, IP addresses or device fingerprints.
function describeAgent(value) {
  const agent = typeof value === 'string' ? value.slice(0, 1024) : '';
  const browser = /Edg(?:e|A|iOS)?\//.test(agent) ? 'Edge' : /(?:OPR|Opera)\//.test(agent) ? 'Opera'
    : /(?:Firefox|FxiOS)\//.test(agent) ? 'Firefox' : /(?:Chrome|CriOS)\//.test(agent) ? 'Chrome'
      : /Safari\//.test(agent) ? 'Safari' : 'Browser unbekannt';
  const os = /(?:iPhone|iPad|iPod)/.test(agent) || /Macintosh.*Mobile\//.test(agent) ? 'iOS / iPadOS'
    : /Android/.test(agent) ? 'Android' : /CrOS/.test(agent) ? 'ChromeOS' : /Windows/.test(agent) ? 'Windows'
      : /Macintosh|Mac OS X/.test(agent) ? 'macOS' : /Linux/.test(agent) ? 'Linux' : 'System unbekannt';
  const device = /iPad|Macintosh.*Mobile\//.test(agent) || /Android/.test(agent) && !/Mobile/.test(agent) ? 'Tablet'
    : /iPhone|iPod|Mobile/.test(agent) ? 'Mobilgerät' : os !== 'System unbekannt' ? 'Computer' : 'Gerät unbekannt';
  return { browser, os, device };
}

function recordSession(token, request, now = Date.now()) {
  const db = database.connection();
  db.exec(`CREATE TABLE IF NOT EXISTS session_activity (
    session_token TEXT PRIMARY KEY REFERENCES sessions(token) ON DELETE CASCADE,
    browser TEXT NOT NULL, operating_system TEXT NOT NULL, device TEXT NOT NULL, last_active_at TEXT NOT NULL
  )`);
  const agent = describeAgent(request?.headers?.['user-agent']);
  db.prepare('INSERT INTO session_activity VALUES(?,?,?,?,?)').run(token, agent.browser, agent.os, agent.device, new Date(now).toISOString());
}

function touchSession(token, now = Date.now()) {
  const db = database.connection();
  if (!hasMetadata(db)) return;
  const cutoff = new Date(now - 300000).toISOString();
  if (!db.prepare('SELECT 1 FROM session_activity WHERE session_token=? AND last_active_at<=?').get(token, cutoff)) return;
  db.prepare('UPDATE session_activity SET last_active_at=? WHERE session_token=? AND last_active_at<=?')
    .run(new Date(now).toISOString(), token, cutoff);
}

function actor(id) {
  const user = database.getUserById(id);
  if (!user || user.status === 'disabled') throw failure('Bitte erneut anmelden.', 401);
  return user;
}

function overview(actorId, currentToken, { scope = 'mine', q = '', page = '1', request } = {}) {
  const db = database.connection(), user = actor(actorId);
  if (!['mine', 'all'].includes(scope)) throw failure('Ungültige Ansicht.');
  if (scope === 'all' && user.role !== 'systemadmin') throw failure('Nur Systemadmins sehen fremde Anmeldungen.', 403);
  if (typeof q !== 'string' || q.length > 100 || typeof page !== 'string' || !/^\d{1,7}$/.test(page) || Number(page) < 1) throw failure('Ungültiger Suchfilter.');
  const search = q.trim(), now = new Date().toISOString(), metadata = hasMetadata(db);
  const conditions = ['julianday(s.expires_at)>julianday(@now)', "u.status<>'disabled'"];
  if (scope === 'mine') conditions.push('s.user_id=@actor');
  if (search) conditions.push("(u.name LIKE @search ESCAPE '\\' OR u.email LIKE @search ESCAPE '\\' OR t.name LIKE @search ESCAPE '\\')");
  const from = `FROM sessions s JOIN users u ON u.id=s.user_id
    LEFT JOIN tenant_memberships m ON m.user_id=u.id LEFT JOIN tenants t ON t.id=m.tenant_id
    ${metadata ? 'LEFT JOIN session_activity a ON a.session_token=s.token' : ''} WHERE ${conditions.join(' AND ')}`;
  const params = { now, ...(scope === 'mine' ? { actor: user.id } : {}), ...(search ? { search: '%' + search.replace(/[\\%_]/g, '\\$&') + '%' } : {}) };
  const total = db.prepare('SELECT count(*) AS count ' + from).get(params).count;
  const pages = Math.max(1, Math.ceil(total / 25)), selected = Math.min(Number(page), pages);
  const rows = db.prepare(`SELECT s.token,s.user_id,s.created_at,s.expires_at,u.name,u.email,u.role,t.name AS company,
    ${metadata ? 'a.browser,a.operating_system,a.device,a.last_active_at' : 'NULL AS browser,NULL AS operating_system,NULL AS device,NULL AS last_active_at'}
    ${from} ORDER BY ${metadata ? 'coalesce(a.last_active_at,s.created_at)' : 's.created_at'} DESC,s.token LIMIT 25 OFFSET @offset`).all({ ...params, offset: (selected - 1) * 25 }).map(row => {
    const current = row.token === currentToken && row.user_id === user.id;
    const display = row.browser ? { browser: row.browser, os: row.operating_system, device: row.device } : current ? describeAgent(request?.headers?.['user-agent']) : null;
    return { id: sessionId(row.token), current, userId: row.user_id, name: row.name, login: row.email, role: row.role,
      company: row.company || 'Keine Firma hinterlegt', createdAt: row.created_at, expiresAt: row.expires_at,
      lastActiveAt: row.last_active_at || null, agent: display, legacy: !row.browser };
  });
  const ownOtherCount = db.prepare('SELECT count(*) AS count FROM sessions WHERE user_id=? AND token<>? AND julianday(expires_at)>julianday(?)').get(user.id, currentToken, now).count;
  return { scope, search, page: selected, pages, total, rows, ownOtherCount, isSystemAdmin: user.role === 'systemadmin' };
}

function revoke(actorId, targetId, currentToken) {
  if (typeof targetId !== 'string' || !/^[a-f0-9]{64}$/.test(targetId)) throw failure('Anmeldung nicht gefunden.', 404);
  const db = database.connection();
  db.function('edoku_session_id', { deterministic: true }, sessionId);
  return db.transaction(() => {
    const user = actor(actorId);
    const target = db.prepare('SELECT token,user_id FROM sessions WHERE edoku_session_id(token)=?').get(targetId);
    if (!target || user.role !== 'systemadmin' && target.user_id !== user.id) throw failure('Anmeldung nicht gefunden.', 404);
    db.prepare('DELETE FROM sessions WHERE token=?').run(target.token);
    return { current: target.token === currentToken && target.user_id === user.id };
  })();
}

function revokeOthers(actorId, currentToken) {
  const db = database.connection();
  return db.transaction(() => {
    const user = actor(actorId);
    if (!db.prepare('SELECT 1 FROM sessions WHERE token=? AND user_id=?').get(currentToken, user.id)) throw failure('Bitte erneut anmelden.', 401);
    return db.prepare('DELETE FROM sessions WHERE user_id=? AND token<>?').run(user.id, currentToken).changes;
  })();
}

module.exports = { describeAgent, sessionId, recordSession, touchSession, overview, revoke, revokeOthers };
