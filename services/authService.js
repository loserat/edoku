const crypto = require("crypto");
const {
  createSession,
  createUser,
  deleteExpiredSessions,
  deleteSession,
  deleteSessionsForUser,
  getSession,
  getUserByEmail,
  getUserById,
  normalizeUserRole
} = require("./dbService");
const { sanitizeId } = require("./pathService");
const { validateNewPassword } = require("./passwordPolicyService");

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || "dm_session";
const DEFAULT_SESSION_HOURS = 336;
const SESSION_HOURS = new Set([1, 8, 24, 168, 336]);

// * INFO: Erzeugt kryptografisch zufällige Tokens für Sessions und User-IDs.
function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("hex");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

// ! WICHTIG: Passwort-Hashing mit scrypt. Salt und Hash werden getrennt in SQLite gespeichert.
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return { salt, hash };
}

// ! WICHTIG: Timing-sicherer Passwortvergleich gegen den gespeicherten Hash.
function verifyPassword(password, salt, expectedHash) {
  const { hash } = hashPassword(password, salt);
  const left = Buffer.from(hash, "hex");
  const right = Buffer.from(expectedHash, "hex");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

// * INFO: Boolean-Umgebungswerte eindeutig auswerten, damit Production-Flags nicht
// * INFO: versehentlich durch beliebige Strings aktiviert werden.
function envFlag(name) {
  return ["1", "true", "yes", "on"].includes(String(process.env[name] || "").trim().toLowerCase());
}

function sameSiteValue() {
  const value = String(process.env.COOKIE_SAME_SITE || "lax").trim().toLowerCase();
  return ["lax", "strict", "none"].includes(value) ? value : "lax";
}

function requestUsesHttps(req) {
  return Boolean(req && req.secure);
}

function secureCookieEnabled(req) {
  if (envFlag("COOKIE_SECURE")) return true;
  if (String(process.env.COOKIE_SECURE || "").trim().toLowerCase() === "false") return false;
  return requestUsesHttps(req);
}

// ! WICHTIG: Gemeinsame Cookie-Basisoptionen. httpOnly verhindert Zugriff per Frontend-JS.
// ? WARUM: Secure/Domain werden per ENV gesteuert, damit lokale Entwicklung ohne HTTPS
// ? WARUM: weiter funktioniert und Production hinter HTTPS bewusst gehaertet werden kann.
function baseCookieOptions(req) {
  const options = {
    httpOnly: true,
    sameSite: sameSiteValue(),
    path: "/",
    secure: secureCookieEnabled(req)
  };

  if (process.env.COOKIE_DOMAIN) {
    options.domain = process.env.COOKIE_DOMAIN;
  }

  return options;
}

function cookieOptions(req, expires) {
  return {
    ...baseCookieOptions(req),
    expires
  };
}

// * INFO: Stabile, aber nicht erratbare User-ID aus Loginname und Zufallsanteil.
function createUserId(email) {
  return `user_${sanitizeId(email.split("@")[0], "konto")}_${randomToken(4)}`;
}

// * INFO: Registriert einen Benutzer und legt ihn in der lokalen SQLite-Datenbank an.
function registerUser({ email, name, password }, security = {}) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    throw new Error("Bitte eine gültige E-Mail-Adresse eingeben.");
  }
  password = validateNewPassword(password, security);
  if (getUserByEmail(normalizedEmail)) {
    throw new Error("Diese E-Mail-Adresse ist bereits registriert.");
  }

  const { salt, hash } = hashPassword(password);
  const timestamp = new Date().toISOString();
  const user = {
    id: createUserId(normalizedEmail),
    email: normalizedEmail,
    name: String(name || "").trim() || normalizedEmail,
    role: "user",
    status: "active",
    passwordHash: hash,
    passwordSalt: salt,
    currentProjectId: null,
    createdAt: timestamp,
    updatedAt: timestamp
  };
  createUser(user);
  return getUserById(user.id);
}

// * INFO: Prüft Login-Daten und liefert den Benutzer für die Session-Erstellung zurück.
function loginUser(email, password) {
  const user = getUserByEmail(normalizeEmail(email));
  if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) {
    throw new Error("E-Mail-Adresse oder Passwort ist falsch.");
  }
  if (user.status === "disabled") {
    throw new Error("Dieses Benutzerkonto ist gesperrt.");
  }
  return user;
}

// * INFO: Startet eine neue Server-Session und setzt das Session-Cookie im Browser.
function startSession(res, userId, options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw Object.assign(new Error('Ungültige Anmeldedauer.'), { status: 400 });
  const { sessionHours = DEFAULT_SESSION_HOURS } = options;
  if (!SESSION_HOURS.has(sessionHours)) throw Object.assign(new Error('Die Anmeldedauer muss 1, 8, 24, 168 oder 336 Stunden betragen.'), { status: 400 });
  deleteExpiredSessions();
  const token = randomToken();
  // HTTP dates have second precision. Use the same absolute date for database
  // and cookie; Express would recompute expires if maxAge were also supplied.
  const expiresAt = new Date(Math.floor((Date.now() + sessionHours * 60 * 60 * 1000) / 1000) * 1000);
  require('./dbService').connection().transaction(() => {
    createSession(token, userId, expiresAt.toISOString());
    require('./sessionOverviewService').recordSession(token, res.req);
  })();
  res.cookie(SESSION_COOKIE, token, cookieOptions(res.req, expiresAt));
}

// * INFO: Beendet die Session serverseitig und entfernt das Cookie.
function endSession(req, res) {
  if (req.cookies && req.cookies[SESSION_COOKIE]) {
    deleteSession(req.cookies[SESSION_COOKIE]);
  }
  res.clearCookie(SESSION_COOKIE, baseCookieOptions(req));
}

// * INFO: Minimaler Cookie-Parser ohne zusätzliche Middleware-Abhängigkeit.
function parseCookies(req, res, next) {
  const header = req.headers.cookie || "";
  req.cookies = Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf("=");
        if (index === -1) return [part, ""];
        try { return [decodeURIComponent(part.slice(0, index)), decodeURIComponent(part.slice(index + 1))]; }
        catch { return ["invalid_cookie", ""]; }
      })
  );
  next();
}

// * INFO: Hängt den angemeldeten Benutzer an req/res.locals, falls die Session gültig ist.
function attachUser(req, res, next) {
  const token = req.cookies ? req.cookies[SESSION_COOKIE] : "";
  const session = token ? getSession(token) : null;
  if (session && new Date(session.expires_at) > new Date() && session.status !== "disabled") {
    require('./sessionOverviewService').touchSession(token);
    req.user = {
      id: session.user_id,
      email: session.email,
      name: session.name,
      role: normalizeUserRole(session.role),
      status: session.status || "active",
      currentProjectId: session.current_project_id
    };
    res.locals.user = req.user;
  } else if (token) {
    deleteSession(token);
  }
  next();
}

// ! WICHTIG: Route-Guard für alle geschützten Seiten und Dateioperationen.
function requireAuth(req, res, next) {
  if (!req.user) {
    res.redirect(`/login?error=${encodeURIComponent("Bitte zuerst anmelden.")}`);
    return;
  }
  next();
}

function requireSystemAdmin(req, res, next) {
  if (!req.user) {
    res.redirect(`/login?error=${encodeURIComponent("Bitte zuerst anmelden.")}`);
    return;
  }
  if (req.user.role !== "systemadmin") {
    res.status(403).send("Zugriff nur für Systemadmins.");
    return;
  }
  next();
}

// ! WICHTIG: Viewer dürfen nur lesen; alle schreibenden Methoden werden serverseitig blockiert.
function blockViewerWrites(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.user && req.user.role === "viewer") {
    res.status(403).send("Viewer dürfen keine Änderungen speichern.");
    return;
  }
  next();
}

module.exports = {
  attachUser,
  blockViewerWrites,
  deleteSessionsForUser,
  endSession,
  loginUser,
  parseCookies,
  registerUser,
  requireAuth,
  requireSystemAdmin,
  startSession,
  sessionCookieName: SESSION_COOKIE
};
