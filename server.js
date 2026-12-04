const {protocolKind,protocolTargets,resolveProtocolTarget,assertProtocolPdf}=require('./services/projectProtocolService');
const SeparatorLayout=require('./public/js/separator-layout');
const crypto = require("crypto");
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const express = require("express");
const packageInfo = require("./package.json");
const { jsonForHtml } = require("./services/htmlDataService");
const { createStorageBudget } = require("./services/storageBudgetService");

const { bootstrapStorage, DEFAULT_LEISTUNGSBEREICHE } = require("./services/bootstrapService");
const { readJson, writeJson } = require("./services/jsonService");
const {
  initDatabase,
  connection,
  getUserByEmail,
  getUserById,
  getProject,
  createUser,
  deleteSessionsForUser,
  listUsers,
  migrateProjectsJson,
  normalizeUserRole,
  updateUserPassword,
  updateUserRole,
  updateUserStatus,
  USER_ROLES,
  USER_ROLE_LABELS
} = require("./services/dbService");
const { attachUser, blockViewerWrites, endSession, loginUser, parseCookies, registerUser, requireAuth, requireSystemAdmin, startSession } = require("./services/authService");
const { PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, validateNewPassword } = require("./services/passwordPolicyService");
const projectStore = require("./services/projectDataStoreService");
const { initialAdminFromEnvironment, readiness } = require("./services/deploymentService");
const {
  createProject,
  ensureCurrentProject,
  getCurrentDataFiles,
  exportProject,
  dataFilesForProject,
  importProject,
  listExports,
  listProjects,
  setCurrentProject,
  updateProjectStatus,
  resolveArchiveDownload,
  resolveImportDirectory,
  upsertProjectFromData
} = require("./services/projectArchiveService");
const { createProjectFolder, fileSafeName, bindProjectScope, legacyOutputStatus, resolveProjectSource } = require("./services/projectService");
const { installAsyncHandlers, createCsrfProtection, createAuthLimiter, createRequestLimiter, createResourceGuard, createBodyLimiter } = require("./services/requestSecurityService");
const { createAuditService } = require("./services/auditService");
const { buildDashboardStats } = require("./services/dashboardService");
const { brandschutzPhotosRelevant, inspectBrandschutzPhotos } = require("./services/brandschutzPhotoService");
const { buildExportPreview } = require("./services/exportPreviewService");
const { listPdfPreviewFiles, listFinalExportFiles, resolvePdfPreviewFile, resolveExportDownloadFile } = require("./services/pdfPreviewService");
const { buildExportliste, prepareFinalExport } = require("./services/exportService");
const { generateBrandschutzPdf, generateDeckblaetter, generateFormularPdfs, generateGeraetelisten, generateInhaltsverzeichnis, generateOrdnerruecken, generateTrennstreifen, getOrdnerRueckenLayouts, getOrdnerRueckenPrintPlan, getTrennstreifenEntries } = require("./services/pdfService");
const { sortDocuments } = require("./services/chapterNumberingService");
const { BRANDSCHUTZ_REQUIRED_FIELDS, addBrandschutzEintrag, normalizeBrandschutz, normalizePostedBrandschutz } = require("./services/brandschutzService");
const {
  addGeraetelistenVorlage,
  applyGeraetelistenVorlage,
  deviceListFieldsForLeistungsbereich,
  normalizeGeraetelisten,
  normalizeGeraetelistenVorlagen,
  normalizePostedGeraetelisten,
  normalizePostedGeraetelistenVorlagen,
  syncGeraetelistenFromLeistungsbereiche
} = require("./services/geraetelistenService");
const { formEnabledForLeistungsbereiche, mergeFormTemplates, normalizePostedFormTemplates } = require("./services/formTemplateService");
const {
  flattenSystemConfigForLegacy,
  buildGeraetelistenSuggestions,
  normalizePostedProjektSysteme,
  normalizePostedSystemConfig,
  normalizeSystemConfig,
  selectionByLeistungsbereich,
  syncProjektSysteme
} = require("./services/systemService");
const {
  DEFAULT_SYSTEM_SETTINGS,
  DEFAULT_THEME_SETTINGS,
  THEME_PRESETS,
  mergeSystemSettings,
  normalizePostedErstellerStammdaten,
  normalizePostedLeistungsbereiche,
  normalizePostedOrdnerstruktur,
  normalizePostedSystemSettings,
  normalizePostedThemeSettings
} = require("./services/settingsService");
const { resolveCreatorLogo, saveCreatorLogo } = require("./services/logoService");
const { safeJoin } = require("./services/pathService");
const {
  PHOTO_CATEGORIES,
  attachmentDisplayCategory,
  validatePhotoCategory,
  assignAttachmentToBrandschutz,
  clearAttachmentReferencesFromBrandschutz,
  deleteAttachment,
  normalizeAttachments,
  parseMultipartUpload,
  saveAttachment,
  resolveAttachmentFile,
  attachmentPreviewMime,
  syncAttachmentFileName
} = require("./services/attachmentService");
const {
  DOCUMENT_ATTACHMENT_CATEGORIES,
  defaultDocumentMetaForCategory,
  updateAttachmentDocumentMeta
} = require("./services/documentAttachmentService");
const { buildDocumentationAttachmentEntries, numberMatrixForExport, estimateBinderCount: countBinders } = require("./services/documentationPlanService");
const apiRoutes = require("./src/routes/api.routes");
const { createIntegrationRouter } = require("./src/routes/integration.routes");
const { createApiTokenService } = require("./services/apiTokenService");
const { prepareResponse: prepareApiResponse, apiError } = require("./src/api/http");
const { scopes: apiScopes } = require("./src/api/schemas");
const { createIntegrationSettingsService } = require("./services/integrationSettingsService");
const { createDocumentAssistantRouter } = require("./src/routes/documentAssistant.routes");
const workspace = require("./services/projectWorkspaceService");
const { generateCompleteDocumentation } = workspace;
const { createExportJobService } = require("./services/exportJobService");

// ! WICHTIG: Zentrale Pfade der Anwendung. Alle Dateioperationen werden relativ zu
// ! WICHTIG: diesen Ordnern aufgebaut, damit lokaler Start und Docker-Start gleich laufen.
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const CONFIG_DIR = path.join(ROOT_DIR, "config");
const OUTPUT_DIR = path.join(ROOT_DIR, "output");
const TEMPLATES_DIR = path.join(ROOT_DIR, "templates");
const STORAGE_DIR = path.join(ROOT_DIR, "storage");
const GERAETELISTEN_VORLAGEN_FILE = path.join(CONFIG_DIR, "geraetelistenVorlagen.json");
const PORT = Number(process.env.PORT || 3000);
const APP_VERSION = packageInfo.version || "0.0.0";
const { HTTP_API_VERSION, MCP_VERSION } = require("./services/interfaceVersions");
const APP_NAME = packageInfo.name || "edoku";
const DEFAULT_STOCKWERKE = ["UG", "EG", "1. OG", "2. OG", "3. OG", "4. OG", "5. OG", "DG", "Dach"];

const factoryReset = require('./services/factoryResetService').createFactoryResetService(ROOT_DIR);
// Kaltstart: Es existieren noch keine offenen Datenbanken, Anfragen oder Worker.
try { factoryReset.applyPending(); }
catch (error) {
  // Vor Beginn der Löschung bleibt die alte Installation benutzbar. Nach Beginn
  // ausschließlich die geprüfte Fortsetzung zulassen, niemals einen Teilbestand.
  if (!factoryReset.abortUnstarted()) throw error;
  console.error('Werkseinstellungen vor der Löschung abgebrochen:', error.code || 'RESET_CHECK_FAILED');
}
let resetting = false;

// Bestehende Konto-/Projektzeilen bleiben erhalten; neue Mandantenzuordnungen werden getrennt ergänzt.
// * INFO: Startkonten und das alte JSON-Projektregister gelten nur für die Erstinstallation.
const existingDatabase = fs.existsSync(path.join(STORAGE_DIR, "app.db"));
// Ungültige Startzugänge vor dem Anlegen einer Datenbank ablehnen.
const initialAdmin = existingDatabase ? null : initialAdminFromEnvironment();
bootstrapStorage({ ROOT_DIR, DATA_DIR, CONFIG_DIR, OUTPUT_DIR, TEMPLATES_DIR, STORAGE_DIR });
initDatabase(STORAGE_DIR);
if (!existingDatabase) {
  ensureDefaultUser();
  migrateProjectsJson(ROOT_DIR);
  projectStore.migrateProjectData(ROOT_DIR, connection(), { newInstallation: true });
  require("./services/deviceDataStoreService").migrateDeviceData(connection());
}
projectStore.configureProjectDataStore(ROOT_DIR, connection());
const tenantAccess = require("./services/tenantService");
const creatorProfiles = require("./services/creatorProfileService");
creatorProfiles.initializeLegacyCreators(ROOT_DIR, listUsers().map(account => account.id));

const app = express();
// Routen und ihre Sicherheitsregeln müssen denselben Pfad vergleichen.
// Varianten mit anderer Schreibweise oder zusätzlichem Slash sind keine zweite Route.
app.enable("case sensitive routing");
app.enable("strict routing");
installAsyncHandlers(app, { runHeavy: createResourceGuard({ checkStorage: createStorageBudget(ROOT_DIR) }) });
app.disable("x-powered-by");
app.get("/ready", (_req, res) => {
  res.set("Cache-Control", "no-store");
  if (resetting) return res.status(503).json({ status: 'resetting' });
  try {
    const state = readiness(ROOT_DIR, connection(), { requireSQLite: process.env.EDOKU_REQUIRE_SQLITE === "true" });
    return res.json({ ...state, version: packageInfo.version });
  } catch (error) {
    console.error("Bereitschaftsprüfung fehlgeschlagen:", error.message);
    return res.status(503).json({ status: "unavailable" });
  }
});
const authLimiter = createAuthLimiter();
const resetLimiter = createAuthLimiter({ maxFailures: 5 });
const apiTokens = createApiTokenService(connection());
const integrationSettings = createIntegrationSettingsService(ROOT_DIR);
const systemPolicy=require('./services/systemPolicyService').createSystemPolicyService(ROOT_DIR);
const systemUpdates=require('./services/systemUpdateService').createSystemUpdateService(ROOT_DIR,{appVersion:APP_VERSION,appName:APP_NAME,readPolicy:()=>systemPolicy.read()});
const audit = createAuditService(ROOT_DIR, { resolveTarget: req => {
  if (req.params?.userId && getUserById(req.params.userId)) return req.params.userId;
  if (req.params?.projectId && req.user) {
    try { tenantAccess.resolveProject((req.actorUser || req.user).id, req.params.projectId, { includeDeleted: true }); return req.params.projectId; } catch { return null; }
  }
  return null;
} });
const exportJobs = createExportJobService(ROOT_DIR, { audit, checkStorage: createStorageBudget(ROOT_DIR) });
const remoteMcp = require('./services/remoteMcpService').createRemoteMcpHandler({tokens:apiTokens,settings:integrationSettings,apiBaseUrl:'http://127.0.0.1:'+PORT});
if (["1", "true", "yes", "on"].includes(String(process.env.TRUST_PROXY || "").trim().toLowerCase())) {
  app.set("trust proxy", 1);
}
app.set("view engine", "ejs");
app.set("views", path.join(ROOT_DIR, "views"));
app.set("query parser", "extended");
Object.assign(app.locals, {
  jsonForHtml,
  passwordMinLength: PASSWORD_MIN_LENGTH, passwordMaxLength: PASSWORD_MAX_LENGTH,
  projectDataRevision: "",
  csrfToken: "", user: null, currentProjectId: "", currentProjectName: "", currentProjectNumber: "",
  projectSidebarProjects: [], showBrandschutzNavigation: false, storageWarning: "", deleteConfirmDialogs: true,
  systemSettings: mergeSystemSettings(DEFAULT_SYSTEM_SETTINGS)
});

app.use((req, res, next) => {
  const nonce = crypto.randomBytes(18).toString("base64");
  res.locals.cspNonce = nonce;
  res.set("Content-Security-Policy", `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'`);
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "SAMEORIGIN");
  res.set("Referrer-Policy", "same-origin");
  next();
});
app.use("/api/v1", prepareApiResponse);
app.use(createRequestLimiter());
// Die Bestätigungsseite verliert beim Reset ihre Sitzung. Der zufällige Vorgangs-
// schlüssel erlaubt ausschließlich diese grobe Statusauskunft, keine Datenabfrage.
app.get('/werkseinstellungen/status/:resetId', (req, res) => {
  res.set('Cache-Control', 'no-store').json({ state: factoryReset.status(req.params.resetId) });
});
app.use(createBodyLimiter());
app.use((req, res, next) => {
  if (resetting) return res.status(503).set('Retry-After', '5').send('edoku wird zurückgesetzt. Bitte kurz warten und anschließend neu anmelden.');
  next();
});
// Canonical remote MCP endpoint before cookie parsing, body parsers and form CSRF.
// Authentication is exclusively an existing API Bearer token; no browser session fallback.
app.all('/mcp', (req,res,next) => remoteMcp(req,res).catch(next));
app.use(express.static(path.join(ROOT_DIR, "public")));
app.use(express.urlencoded({ extended: true, limit: "2mb", parameterLimit: 10000, depth: 16 }));
app.use(express.json({ limit: "2mb" }));
app.use(parseCookies);
app.use(attachUser);
// API und der oben getrennte MCP-Zugang nutzen Bearer vor der Formular-CSRF-Prüfung.
// Browser-Cookies werden hier nicht als API-Anmeldung akzeptiert.
app.use("/api/v1", createIntegrationRouter({ root: ROOT_DIR, tokens: apiTokens, audit, exportJobs, checkStorage: createStorageBudget(ROOT_DIR) }));
app.use((req,res,next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "SAMEORIGIN");
  res.set("Referrer-Policy", "same-origin");
  if (req.user) res.set("Cache-Control", "no-store");
  next();
});
// Uploads werden einmal begrenzt gelesen; derselbe Parser liefert den CSRF-Token und die Datei.
app.use((req,res,next) => {
  if (!req.is("multipart/form-data")) return next();
  if (!["/anhaenge/upload", "/einstellungen/ersteller-logo", "/einstellungen/unterschrift"].includes(req.path)) return next(Object.assign(new Error("Dieser Bereich erwartet kein Upload-Formular."), { status: 415 }));
  if (!req.user) return res.status(401).send("Bitte zuerst anmelden.");
  if (req.path === "/einstellungen/ersteller-logo" && !tenantAccess.tenantForUser(req.user.id)?.canManageCompany) return res.status(403).send("Firmendaten werden von deiner Mandantenverwaltung gepflegt.");
  express.raw({ type: "multipart/form-data", limit: req.path.startsWith("/einstellungen/") ? "10mb" : "15mb" })(req,res,async(error) => {
    if (error) return next(error);
    try { req.multipartUpload = await parseMultipartUpload(req); next(); } catch(e) { next(e); }
  });
});
app.use(createCsrfProtection());
app.use((req, res, next) => {
  if (req.method === "POST" && req.path === "/login") return authLimiter.check(req, res, next);
  if (req.method === "POST" && req.path === "/register") return authLimiter.registration(req, res, next);
  next();
});
app.use(audit.middleware);
// Der Prüfbereich bindet Aufträge und Freigaben an das aktuell geöffnete Projekt.
// Die Einzelprüfung läuft weiterhin in einer eigenen geschützten Speichertransaktion.
app.use("/assistent", createDocumentAssistantRouter({ root: ROOT_DIR, audit, exportJobs, checkStorage: createStorageBudget(ROOT_DIR) }));
app.use("/api", apiRoutes);
app.use(projectStore.projectDataRequest(ROOT_DIR));

// * INFO: Gemeinsamer Template-Kontext für eingeloggte Benutzer. Die Views nutzen diese
// * INFO: Werte für Flash-Meldungen, Projektanzeige und die Projektliste in der Sidebar.
app.use(async (req, res, next) => {
  res.locals.flash = flashFromQuery(req);
  res.locals.currentProjectId = "";
  res.locals.currentProjectName = "";
  res.locals.currentProjectNumber = "";
  res.locals.projectSidebarProjects = [];
  res.locals.showBrandschutzNavigation = false;
  res.locals.storageWarning = "";
  res.locals.deleteConfirmDialogs = true;
  res.locals.systemSettings = mergeSystemSettings(DEFAULT_SYSTEM_SETTINGS);

  try {
    const systemSettings = mergeSystemSettings(await readJson(path.join(CONFIG_DIR, "systemEinstellungen.json"), DEFAULT_SYSTEM_SETTINGS));
    res.locals.systemSettings = systemSettings;
    res.locals.deleteConfirmDialogs = systemSettings.deleteConfirmDialogs !== false;
  } catch (error) {
    console.error("Systemeinstellungen konnten nicht vorbereitet werden:", error.message);
  }

  if (!req.user) return next();

  try {
    const current = await ensureCurrentProject(ROOT_DIR, DATA_DIR, req.user.id);
    if (!current) return next();
    res.locals.currentProjectId = current.projectId;
    res.locals.projectOwnerId = current.userId;
    res.locals.projectDataRevision = projectStore.projectDataRevision(ROOT_DIR,current.userId,current.projectId);
    res.locals.projectSidebarProjects = await listProjects(ROOT_DIR, req.user.id);
    const currentProject = res.locals.projectSidebarProjects.find((project) => project.id === current.projectId);
    if (currentProject && legacyOutputStatus(ROOT_DIR, bindProjectScope(currentProject, current.userId, current.projectId)) === "ambiguous") {
      res.locals.storageWarning = "Gemeinsam genutzte Alt-Ausgaben bleiben als historischer Bestand erhalten. Neue Ausgaben werden getrennt gespeichert. Projektarchive enthalten nur eindeutig zugehörige Dateien; der alte Exportindex bleibt als Begleitmetadaten erhalten.";
    }
    res.locals.currentProjectName = currentProject ? currentProject.projektname || currentProject.id : current.projectId;
    res.locals.currentProjectNumber = currentProject ? currentProject.projektnummer || "" : "";
    const files = await getCurrentDataFiles(ROOT_DIR, DATA_DIR, req.user.id);
    const leistungsbereiche = await readJson(files.leistungsbereiche, { aktiv: [] });
    res.locals.showBrandschutzNavigation = Array.isArray(leistungsbereiche.aktiv) && leistungsbereiche.aktiv.includes("Brandschutzabschottungen");
  } catch (error) {
    console.error("Projektkontext konnte nicht vorbereitet werden:", error.message);
    return next(error);
  }

  next();
});

// Direkte Projektlinks und alte Formulare dürfen keinen Ersatzbestand erzeugen.
app.use((req, res, next) => {
  if (!req.user || res.locals.currentProjectId || !/^\/(dashboard|projekt|leistungsbereiche|systemauswahl|dokumente|geraetelisten|brandschutz|anhaenge|export)(?:\/|$)/.test(req.path)) return next();
  if (req.method === 'GET' || req.method === 'HEAD') {
    if (req.path === '/dashboard') return res.render('projectStart', { active: 'projekte' });
    return res.redirect('/projekte');
  }
  if (req.user.role === 'viewer') return blockViewerWrites(req, res, next);
  return next(Object.assign(new Error('Bitte zuerst ein Projekt anlegen oder öffnen.'), { status: 409 }));
});

// Veraltete Formulare dürfen neuere Daten und ein inzwischen gewechseltes Projekt nicht überschreiben.
app.use((req,res,next) => {
  const token=req.get("X-Project-Revision") || req.multipartUpload?.fields?._projectRevision || req.body?._projectRevision;
  if(req.body && !Buffer.isBuffer(req.body))delete req.body._projectRevision;
  if(req.multipartUpload?.fields)delete req.multipartUpload.fields._projectRevision;
  if(req.method!=="POST" || !req.user || !/^\/(projekt(?:$|\/)|leistungsbereiche(?:$|\/)|systemauswahl(?:$|\/)|dokumente(?:$|\/)|geraetelisten(?:$|\/)|brandschutz(?:$|\/)|anhaenge(?:$|\/)|export(?:$|\/))/.test(req.path))return next();
  try {
    if(res.locals.projectDataRevision)projectStore.assertProjectRevision(ROOT_DIR,res.locals.projectOwnerId||req.user.id,res.locals.currentProjectId,token);
    next();
  } catch(error) { next(error); }
});

// * INFO: Startkonten werden ausschließlich für eine neue Installation angelegt.
// ! WICHTIG: Vorhandene Passwörter, Rollen, Namen und Kontosperren bleiben erhalten.
function hashSeedPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { passwordHash, salt };
}

function ensureSeedUser({ id, email, name, password, role = "user", status = "active", currentProjectId = null }) {
  if (getUserByEmail(email)) return;
  const { passwordHash, salt } = hashSeedPassword(password);
  const now = new Date().toISOString();

  createUser({
    id,
    email,
    name,
    role: normalizeUserRole(role),
    status,
    passwordHash,
    passwordSalt: salt,
    currentProjectId,
    createdAt: now,
    updatedAt: now
  });
}

function ensureDefaultUser() {
  if (listUsers().length) return;
  if (initialAdmin) { ensureSeedUser(initialAdmin); return; }
  [
    { id: "user_demo", email: "admin", name: "admin", password: "admin", role: "systemadmin" },
    { id: "user_marx", email: "marx", name: "Marx", password: "marx" },
    { id: "user_berg", email: "berg", name: "Berg", password: "berg", role: "systemadmin" }
  ].forEach(ensureSeedUser);
}

function flashFromQuery(req) {
  return {
    success: req.query.success || "",
    warning: req.query.warning || "",
    error: req.query.error || ""
  };
}

// * INFO: Liest die lokal gepflegten Release Notes fuer die Anzeige im Systembereich.
async function readReleaseNotes() {
  try {
    return await fsp.readFile(path.join(ROOT_DIR, "docs", "RELEASE_NOTES.md"), "utf8");
  } catch (error) {
    console.error("Release Notes konnten nicht gelesen werden:", error.message);
    return "Release Notes konnten nicht geladen werden.";
  }
}

// * INFO: Fügt nach einem Redirect eine Erfolg- oder Fehlermeldung als Query-Parameter an.
function redirectWithFlash(res, target, type, message) {
  const [baseTarget, hash = ""] = target.split("#");
  const joiner = baseTarget.includes("?") ? "&" : "?";
  const hashSuffix = hash ? `#${hash}` : "";
  res.redirect(`${baseTarget}${joiner}${type}=${encodeURIComponent(message)}${hashSuffix}`);
}

// * INFO: Einheitlicher Erfolgsweg für normale Formular-POSTs und Auto-Save-Requests.
function okOrRedirect(req, res, target, message = "Gespeichert.") {
  if ((req.headers.accept || "").includes("application/json")) {
    res.json({ ok: true, message });
    return;
  }
  redirectWithFlash(res, target, "success", message);
}

// * INFO: Einheitliche Fehlerantwort für HTML-Formulare und JSON-basierte Auto-Saves.
function fail(req, res, target, error) {
  const message = error?.code && /^E[A-Z]+$/.test(error.code) ? "Die Datei konnte nicht gespeichert oder gelesen werden. Bitte Zugriffsrechte und Speicherplatz prüfen." : error && error.message ? error.message : String(error || "Fehler");
  if ((req.headers.accept || "").includes("application/json")) {
    res.status(error.status || 500).json({ ok: false, error: message });
    return;
  }
  redirectWithFlash(res, target, "error", message);
}

// * INFO: Normalisiert frei eingegebene Stockwerke zu einer eindeutigen Liste.
function normalizeStockwerke(value) {
  const raw = Array.isArray(value) ? value : String(value || "").split(/[\n,;]/);
  return [...new Set(raw
    .map((entry) => String(entry || "").trim())
    .filter(Boolean))];
}

// * INFO: Kombiniert Preset-Auswahl und freie Stockwerksangaben aus dem Projektformular.
function normalizePostedStockwerke(body) {
  return normalizeStockwerke([
    ...(Array.isArray(body.stockwerkePreset) ? body.stockwerkePreset : body.stockwerkePreset ? [body.stockwerkePreset] : []),
    ...(String(body.stockwerkeCustom || "").split(/[\n,;]/))
  ]);
}

// * INFO: Bereitet Stockwerke für Textarea-Ausgaben als mehrzeiligen Text vor.
function stockwerkeText(projekt) {
  return normalizeStockwerke(projekt.stockwerke || []).join("\n");
}

// * INFO: Erweitert Dropdown-Optionen um bereits gespeicherte Werte aus vorhandenen Daten.
function mergeStockwerkOptions(stockwerke, values = []) {
  return [...new Set([
    ...normalizeStockwerke(stockwerke),
    ...values.map((value) => String(value || "").trim()).filter(Boolean)
  ])];
}

// ! WICHTIG: Prüft projektbezogene Anhangspfade innerhalb des erlaubten Root-Verzeichnisses.
async function fileExistsForAttachment(relativePath, files) {
  if (!relativePath) return false;
  try {
    await resolveAttachmentFile(ROOT_DIR, files, relativePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * * INFO: Baut die View-Daten für die Anhangsverwaltung.
 * * INFO: Ergänzt Rohdaten um Dateistatus, Typ-Erkennung, Inhaltsverzeichnis-Zuordnung
 * * INFO: und Brandschutz-Fotoverweise.
 */
async function buildAttachmentViewModel(attachments, brandschutz, matrix, projekt = {}, geraetelisten = [], leistungsbereiche = {}, files) {
  const tocEntries = buildDocumentationAttachmentEntries(matrix, attachments, projekt, geraetelisten, leistungsbereiche);
  const tocByAttachmentId = new Map(tocEntries.map((entry) => [entry.attachmentId, entry]));
  const rows = await Promise.all(normalizeAttachments(attachments).map(async (entry) => {
    const assignedFoto1 = (brandschutz || []).filter((schottung) => schottung.foto_vorher === entry.relativePath);
    const assignedFoto2 = (brandschutz || []).filter((schottung) => schottung.foto_nachher === entry.relativePath);
    const tocEntry = tocByAttachmentId.get(entry.id);
    const exists = await fileExistsForAttachment(entry.relativePath, files);
    const isPdf = entry.mimeType === "application/pdf";
    const isImage = entry.mimeType.startsWith("image/");

    return {
      ...entry,
      displayCategory: attachmentDisplayCategory(entry, brandschutz),
      exists,
      isPdf,
      isImage,
      sizeKb: Math.max(1, Math.round(entry.size / 1024)),
      uploadedLabel: entry.uploadedAt ? new Date(entry.uploadedAt).toLocaleString("de-DE") : "-",
      tocEntry,
      documentStatus: entry.assistantProvenance?.projectDocument && entry.export === false
        ? "Interner Projekttext · nicht im Kundenexport"
        : isPdf && tocEntry
          ? `Kapitel ${tocEntry.displayKapitel || tocEntry.kapitel}`
        : isPdf
          ? "Nicht als Dokumentations-PDF einsortiert"
          : "Bildanhang",
      assignedFoto1,
      assignedFoto2,
      assignedCount: assignedFoto1.length + assignedFoto2.length
    };
  }));

  const stats = {
    total: rows.length,
    pdfs: rows.filter((entry) => entry.isPdf).length,
    images: rows.filter((entry) => entry.isImage).length,
    export: rows.filter((entry) => entry.export !== false).length,
    missing: rows.filter((entry) => !entry.exists).length,
    assignedImages: rows.filter((entry) => entry.isImage && entry.assignedCount > 0).length
  };
  const countsByCategory = rows.reduce((counts, entry) => {
    counts[entry.displayCategory] = (counts[entry.displayCategory] || 0) + 1;
    return counts;
  }, {});

  return { rows, stats, countsByCategory };
}

// * INFO: Baut eine Browser-URL für vorhandene PDF-Vorschauen innerhalb des Projektordners.
function pdfPreviewUrl(file) {
  return file ? `/export/pdf-preview?file=${encodeURIComponent(file.id)}#toolbar=1` : "";
}

// * INFO: Sucht in den generierten PDFs nach einem Dateinamen-Muster, ohne Kapitelnummern
// * INFO: doppelt berechnen zu müssen. Die Kapitelnummer steht im Dateipräfix und darf
// * INFO: sich durch aktive Leistungsbereiche logisch ändern.
function findGeneratedPdf(pdfPreviewFiles, folderName, suffix) {
  const normalizedSuffix = String(suffix || "").toLowerCase();
  return (pdfPreviewFiles || []).find((file) => {
    const relativePath = String(file.relativePath || file.id || "").replaceAll("\\", "/");
    return relativePath.startsWith(`04_Generiert/${folderName}/`) && String(file.name || "").toLowerCase().endsWith(normalizedSuffix);
  });
}

// * INFO: Ordnet jeder Geräteliste die vorhandene generierte PDF zu, falls diese bereits
// * INFO: erzeugt wurde. Fehlt die Datei, bleibt die Liste ohne Vorschau-Button.
function buildGeraetelistenPreviewMap(geraetelisten, pdfPreviewFiles) {
  return (geraetelisten || []).reduce((previewMap, liste) => {
    const suffix = `_${fileSafeName(liste.leistungsbereich)}_${fileSafeName(liste.titel)}.pdf`;
    const previewFile = findGeneratedPdf(pdfPreviewFiles, "Geraetelisten", suffix);
    if (previewFile) previewMap[liste.id] = pdfPreviewUrl(previewFile);
    return previewMap;
  }, {});
}

// * INFO: Brandschutz wird aktuell als ein zusammenhängendes Dokument generiert; die
// * INFO: Tabellenzeilen verweisen deshalb alle auf dieselbe vorhandene PDF-Vorschau.
function buildBrandschutzPreviewUrl(pdfPreviewFiles) {
  const previewFile = findGeneratedPdf(pdfPreviewFiles, "Brandschutz", "_Bilddokumentation_Brandschottungen.pdf");
  return pdfPreviewUrl(previewFile);
}

async function currentFiles(req) {
  // Der zu Beginn geprüfte Projektkontext bleibt für die gesamte Anfrage stabil.
  if(!req.res.locals.currentProjectId)throw Object.assign(new Error("Bitte zuerst ein Projekt anlegen oder öffnen."),{status:409});
  return dataFilesForProject(ROOT_DIR,req.res.locals.projectOwnerId||req.user.id,req.res.locals.currentProjectId);
}

// * INFO: Lädt den vollständigen Projektzustand aus JSON/Config-Dateien und normalisiert
// * INFO: die Daten für Views, Services und PDF-Ausgabe.
async function loadCurrent(req) {
  const files = await currentFiles(req);
  const data = await workspace.loadProjectWorkspace(ROOT_DIR, files.userId, files.projectId);
  data.systemSettings = await creatorProfiles.userCreatorSettings(ROOT_DIR, req.user.id, data.systemSettings);
  return data;
}

// Dateistatus und Seitenzahlen werden gelesen, ohne Projektdaten zu verändern.
async function currentExportEntries(data) {
  return buildExportliste(ROOT_DIR, data.projekt, data.matrix, data.files.exportliste, data.projektSysteme, data.anhaenge, data.geraetelisten, data.leistungsbereiche, { persist: false, brandschutz: data.brandschutz });
}

// * INFO: Leitet aus aktiven Leistungsbereichen und Systemzuordnungen ab,
// * INFO: welche Matrixeinträge aktiv und exportierbar sind.
// * INFO: Übernimmt manuelle Checkbox-Änderungen aus der Dokumentenmatrix.
function updatePostedMatrix(matrix, body) {
  const activeIds = new Set(Array.isArray(body.aktiv) ? body.aktiv : body.aktiv ? [body.aktiv] : []);
  const exportIds = new Set(Array.isArray(body.export) ? body.export : body.export ? [body.export] : []);
  return (matrix || []).map((entry) => ({
    ...entry,
    aktiv: Boolean(entry.pflicht || activeIds.has(entry.id)),
    export: exportIds.has(entry.id)
  }));
}

// * INFO: Die Export-Matrix steuert nur die Ausgabe. Systemeinträge bleiben erhalten.
function updateMatrixOutputSelection(matrix, body) {
  const exportIds = new Set(Array.isArray(body.export) ? body.export : body.export ? [body.export] : []);
  return (matrix || []).map((entry) => ({
    ...entry,
    aktiv: Boolean(entry.aktiv || exportIds.has(entry.id)),
    export: exportIds.has(entry.id)
  }));
}

// * INFO: Synchronisiert Folge-Daten nach Änderungen an Leistungsbereichen.
// * INFO: Dadurch bleiben Systemauswahl, Matrix und Gerätelisten im gleichen Stand.
async function syncProjectDerivedData(files) {
  return workspace.syncProjectDerivedData(ROOT_DIR, files);
}

// * INFO: Startseite: angemeldete Benutzer landen immer im Dashboard.
app.get("/", requireAuth, (req, res) => res.redirect("/dashboard"));

// * INFO: Login, Registrierung und Logout.
app.get("/login", (req, res) => {
  if (req.user) return res.redirect("/dashboard");
  res.render("login", { flash: flashFromQuery(req) });
});

app.post("/login", async (req, res) => {
  try {
    const user = loginUser(req.body.email, req.body.password);
    res.locals.auditIdentity = { actorId: user.id, actorRole: user.role };
    authLimiter.succeeded(req);
    startSession(res, user.id, {sessionHours:(await systemPolicy.read()).security.sessionHours});
    res.redirect("/dashboard");
  } catch (error) {
    authLimiter.failed(req);
    redirectWithFlash(res, "/login", "error", error.message);
  }
});

app.get("/register", async (req, res) => {
  if (req.user) return res.redirect("/dashboard");
  const policy=await systemPolicy.read();res.render("register", { flash: flashFromQuery(req),passwordMinLength:policy.security.strongPasswords?policy.security.minPasswordLength:PASSWORD_MIN_LENGTH });
});

app.post("/register", async (req, res) => {
  if (!res.locals.systemSettings.selfRegistrationEnabled) {
    return res.status(403).render("register", { flash: { error: "Die Selbstregistrierung ist geschlossen. Bitte wende dich an einen Systemadmin." } });
  }
  try {
    const user = registerUser(req.body,(await systemPolicy.read()).security);
    res.locals.auditIdentity = { actorId: user.id, actorRole: user.role };
    startSession(res, user.id, {sessionHours:(await systemPolicy.read()).security.sessionHours});
    res.redirect("/dashboard");
  } catch (error) {
    redirectWithFlash(res, "/register", "error", error.message);
  }
});

app.post("/logout", (req, res) => {
  endSession(req, res);
  res.redirect("/login");
});

app.use(blockViewerWrites);
app.use((req,res,next) => {
  const accountPaths = new Set(['/einstellungen/ersteller','/einstellungen/unterschrift','/einstellungen/unterschrift/entfernen','/einstellungen/mandant','/einstellungen/ersteller-logo','/einstellungen/ersteller-logo/loeschen']);
  if (!["GET","HEAD","OPTIONS"].includes(req.method) && ((req.path.startsWith("/einstellungen") && !accountPaths.has(req.path)) || /^\/geraetelisten\/[^/]+\/vorlagen$/.test(req.path))) return requireSystemAdmin(req,res,next);
  next();
});

// * INFO: Dashboard: fasst Projektfortschritt, fehlende Angaben und nächste Schritte zusammen.
const navigationProgressCache = new Map();
app.get("/dashboard", requireAuth, async (req, res, next) => {
  try {
    const progressKey = JSON.stringify([req.user.id, res.locals.currentProjectId]);
    const revision = res.locals.projectDataRevision;
    const cached = navigationProgressCache.get(progressKey);
    if (req.query.view === 'progress' && revision && cached?.revision === revision && Date.now() - cached.updatedAt < 5000) {
      res.set('Cache-Control', 'no-store');
      return res.json({ projectId: res.locals.currentProjectId, percent: cached.percent });
    }
    const data = await loadCurrent(req);
    const assessment = await require('./services/documentationReadinessService').createDocumentationReadinessService(ROOT_DIR).inspect(res.locals.projectOwnerId||req.user.id, res.locals.currentProjectId, { data, includeExport: false });
    if (req.query.view !== 'progress') data.exportliste = await currentExportEntries(data);
    const stats = buildDashboardStats({
      projekt: data.projekt,
      leistungsbereiche: data.leistungsbereiche,
      matrix: data.matrix,
      geraetelisten: data.geraetelisten,
      brandschutz: data.brandschutz,
      exportliste: data.exportliste,
      projektSysteme: data.projektSysteme,
      anhaenge: data.anhaenge,
      progress: assessment.progress
    });
    navigationProgressCache.delete(progressKey);
    navigationProgressCache.set(progressKey, { revision, percent: stats.completion.percent, updatedAt: Date.now() });
    if (navigationProgressCache.size > 128) navigationProgressCache.delete(navigationProgressCache.keys().next().value);
    if (req.query.view === 'progress') {
      res.set('Cache-Control', 'no-store');
      return res.json({ projectId: res.locals.currentProjectId, percent: stats.completion.percent });
    }
    res.render("dashboard", { active: "dashboard", stats });
  } catch (error) {
    next(error);
  }
});

// * INFO: Projektverwaltung: Projekte anzeigen, öffnen, archivieren, löschen und exportieren.
app.get("/projekte", requireAuth, async (req, res, next) => {
  try {
    if (!res.locals.currentProjectId || req.query.neu === '1') return res.render('projectStart', { active: 'projekte', additionalProject: Boolean(res.locals.currentProjectId) });
    const projects=await listProjects(ROOT_DIR,req.user.id);
    if(req.query.ansicht!=='projekt') {
      res.set('Cache-Control','no-store');
      return res.render('projectsOverview',{active:'projekte',projects,projectOverviewActive:true});
    }
    const data = await loadCurrent(req);
    res.render("projekte", {
      active: "projekte",
      projects,
      currentProjectId: res.locals.currentProjectId,
      projekt: data.projekt, stockwerkeText: stockwerkeText(data.projekt), defaultStockwerke: DEFAULT_STOCKWERKE,
      optionen: data.leistungsbereiche.optionen, aktiv: data.leistungsbereiche.aktiv
    });
  } catch (error) {
    next(error);
  }
});

app.get('/projekte/:projectId/status',requireAuth,async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{
    const assessment=await require('./services/documentationReadinessService').createDocumentationReadinessService(ROOT_DIR).inspect(tenantAccess.resolveProject(req.user.id,req.params.projectId).userId,req.params.projectId,{includeExport:false});
    return res.json({ok:true,...require('./services/projectsOverviewService').summarizeProjectStatus(assessment)});
  }catch(error){
    return res.status([403,404,409].includes(error.status)?error.status:500).json({ok:false,error:'Projektstatus konnte nicht ermittelt werden.'});
  }
});

app.post("/projekte", requireAuth, async (req, res) => {
  try {
    if (typeof req.body.projektname !== 'string' || !req.body.projektname.trim()) throw Object.assign(new Error('Bitte einen Projektnamen eingeben.'), { status: 400 });
    const created = await createProject(ROOT_DIR, DATA_DIR, req.user.id, req.body);
    res.locals.auditIdentity = { targetId: created.projectId };
    redirectWithFlash(res, "/projekte?ansicht=projekt", "success", "Projekt wurde angelegt. Bitte Basisdaten erfassen.");
  } catch (error) {
    fail(req, res, "/projekte", error);
  }
});

app.post("/projekte/:projectId/oeffnen", requireAuth, async (req, res) => {
  try {
    await setCurrentProject(ROOT_DIR, DATA_DIR, req.user.id, req.params.projectId);
    const target=req.body.ziel==='assistent'?'/assistent':req.body.ziel==='dateien'?'/assistent?ansicht=dateien':'/projekte?ansicht=projekt';
    redirectWithFlash(res, target, "success", "Projekt wurde geöffnet.");
  } catch (error) {
    fail(req, res, "/projekte", error);
  }
});

app.post("/projekte/:projectId/archivieren", requireAuth, async (req, res) => {
  await updateProjectStatus(ROOT_DIR, req.user.id, req.params.projectId, "archiviert");
  redirectWithFlash(res, "/projekte", "success", "Projekt wurde archiviert.");
});

app.post("/projekte/:projectId/loeschen", requireAuth, async (req, res) => {
  await updateProjectStatus(ROOT_DIR, req.user.id, req.params.projectId, "geloescht");
  redirectWithFlash(res, "/projekte", "success", "Projekt wurde als gelöscht markiert.");
});

app.post("/projekte/:projectId/exportieren", requireAuth, async (req, res) => {
  try {
    const result = await exportProject(ROOT_DIR, req.params.projectId, req.user.id, {});
    redirectWithFlash(res, "/projekte", result.complete ? "success" : "warning", result.complete ? "Projektpaket wurde geprüft und erstellt." : "Projektpaket mit Hinweisen erstellt. Fehlende Quelldateien und separat erhaltene Alt-Ausgaben stehen im Manifest.");
  } catch (error) {
    fail(req, res, "/projekte", error);
  }
});

// * INFO: Projektstammdaten inklusive Objektstruktur und Stockwerksauswahl.
app.get("/projekt", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    res.render("projekt", {
      active: "projekt",
      projekt: data.projekt,
      stockwerkeText: stockwerkeText(data.projekt),
      defaultStockwerke: DEFAULT_STOCKWERKE
    });
  } catch (error) {
    next(error);
  }
});

app.post("/projekt", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    const currentProjekt = await readJson(files.projekt, {});
    await writeJson(files.projekt, {
      ...currentProjekt,
      ...req.body,
      stockwerke: normalizePostedStockwerke(req.body)
    });
    await upsertProjectFromData(ROOT_DIR, res.locals.projectOwnerId||req.user.id, res.locals.currentProjectId);
    okOrRedirect(req, res, "/projekt");
  } catch (error) {
    fail(req, res, "/projekt", error);
  }
});

// * INFO: Leistungsbereiche steuern, welche Dokumente und Gerätelisten projektbezogen aktiv werden.
app.get("/leistungsbereiche", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    res.render("leistungsbereiche", {
      active: "leistungsbereiche",
      optionen: data.leistungsbereiche.optionen,
      aktiv: data.leistungsbereiche.aktiv
    });
  } catch (error) {
    next(error);
  }
});

app.post("/leistungsbereiche", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    const current = await readJson(files.leistungsbereiche, {});
    const leistungsbereiche = {
      optionen: current.optionen || DEFAULT_LEISTUNGSBEREICHE,
      aktiv: Array.isArray(req.body.leistungsbereiche)
        ? req.body.leistungsbereiche
        : req.body.leistungsbereiche ? [req.body.leistungsbereiche] : [],
      systemAuswahl: req.body.systemAuswahl || current.systemAuswahl || {}
    };
    await writeJson(files.leistungsbereiche, leistungsbereiche);
    await syncProjectDerivedData(files);
    okOrRedirect(req, res, "/leistungsbereiche");
  } catch (error) {
    fail(req, res, "/leistungsbereiche", error);
  }
});

// * INFO: Projektspezifische Systemauswahl je Leistungsbereich.
app.get("/systemauswahl", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    const synced = require("./services/systemService").systemSelectionsWithIds(data.projektSysteme);
    res.render("systemauswahl", {
      active: "systemauswahl",
      systemConfig: data.systemConfig,
      activeAreas: data.leistungsbereiche.aktiv,
      selections: selectionByLeistungsbereich(synced)
    });
  } catch (error) {
    next(error);
  }
});

app.post("/systemauswahl", requireAuth, async (req, res) => {
  try {
    const data = await loadCurrent(req);
    const fields=['leistungsbereich','selectionId','hersteller','systemart','herstellerSystem'];
    const item=Object.fromEntries(fields.filter(key=>req.body[key]!==undefined).map(key=>[key,req.body[key]]));
    item.enabled=req.body.enabled==='1';
    if(req.body.add==='1')item.add=true;
    item.dokumentarten=Array.isArray(req.body.dokumentarten)?req.body.dokumentarten:req.body.dokumentarten?[req.body.dokumentarten]:[];
    await require('./services/systemSelectionService').saveSystemSelections(data,{items:[item]});
    okOrRedirect(req, res, "/systemauswahl");
  } catch (error) {
    fail(req, res, "/systemauswahl", error);
  }
});

// * INFO: Dokumentenmatrix: fachliche Dokumente prüfen und Exportstatus verwalten.
app.get("/dokumente", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    res.render("dokumente", {
      active: "dokumente",
      dokumente: sortDocuments(numberMatrixForExport(data.matrix, data.geraetelisten, data.anhaenge, data.leistungsbereiche, data.projekt))
    });
  } catch (error) {
    next(error);
  }
});

app.post("/dokumente", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    await writeJson(files.dokumentenmatrix, updatePostedMatrix(await readJson(files.dokumentenmatrix, []), req.body));
    okOrRedirect(req, res, "/dokumente");
  } catch (error) {
    fail(req, res, "/dokumente", error);
  }
});

app.post("/dokumente/aktualisieren", requireAuth, async (req, res) => {
  const files = await currentFiles(req);
  await syncProjectDerivedData(files);
  redirectWithFlash(res, "/dokumente", "success", "Dokumentenmatrix wurde aktualisiert.");
});

// * INFO: Gerätelisten: Positionen pro aktivem Leistungsbereich tabellarisch bearbeiten.
app.get("/geraetelisten", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    const nurAktive = req.query.aktiv === "1";
    const listen = nurAktive ? data.geraetelisten.filter((liste) => liste.aktiv) : data.geraetelisten;
    const bedienungsanleitungen = normalizeAttachments(data.anhaenge)
      .filter((entry) => entry.category === "Bedienungsanleitungen" && entry.mimeType === "application/pdf")
      .sort((a, b) => String(a.title || a.originalName || "").localeCompare(String(b.title || b.originalName || ""), "de", {
        numeric: true,
        sensitivity: "base"
      }));
    const fieldProfiles = Object.fromEntries(listen.map((liste) => [
      liste.leistungsbereich,
      deviceListFieldsForLeistungsbereich(liste.leistungsbereich)
    ]));
    const datenblaetter = normalizeAttachments(data.anhaenge).filter(entry => entry.category === "Datenblätter" && entry.mimeType === "application/pdf")
      .sort((a, b) => a.title.localeCompare(b.title, "de", { numeric: true, sensitivity: "base" }));
    const pdfPreviewFiles = await listPdfPreviewFiles(ROOT_DIR, data.projekt);
    const geraetelistenVorlagen = normalizeGeraetelistenVorlagen(await readJson(GERAETELISTEN_VORLAGEN_FILE, []));
    res.render("geraetelisten", {
      active: "geraetelisten",
      geraetelisten: listen,
      aktiveLeistungsbereiche: data.leistungsbereiche.aktiv,
      nurAktive,
      suggestions: buildGeraetelistenSuggestions(data.systemConfig),
      fieldProfiles,
      bedienungsanleitungen,
      datenblaetter,
      geraetelistenVorlagen,
      previewByListId: buildGeraetelistenPreviewMap(listen, pdfPreviewFiles)
    });
  } catch (error) {
    next(error);
  }
});

app.post("/geraetelisten", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    await writeJson(files.geraetelisten, normalizePostedGeraetelisten(req.body.geraetelisten, await readJson(files.geraetelisten, [])));
    okOrRedirect(req, res, "/geraetelisten");
  } catch (error) {
    fail(req, res, "/geraetelisten", error);
  }
});

app.post("/geraetelisten/aktualisieren", requireAuth, async (req, res) => {
  const files = await currentFiles(req);
  await syncProjectDerivedData(files);
  redirectWithFlash(res, "/geraetelisten", "success", "Gerätelisten wurden aktualisiert.");
});

app.post("/geraetelisten/:listId/vorlagen", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    const listen = normalizeGeraetelisten(await readJson(files.geraetelisten, []));
    const liste = listen.find((entry) => entry.id === req.params.listId);
    if (!liste) throw new Error("Geräteliste wurde nicht gefunden.");
    const currentTemplates = await readJson(GERAETELISTEN_VORLAGEN_FILE, []);
    await writeJson(GERAETELISTEN_VORLAGEN_FILE, addGeraetelistenVorlage(currentTemplates, liste, req.body.name));
    redirectWithFlash(res, "/geraetelisten", "success", "Geräteliste wurde als Systemvorlage gespeichert.");
  } catch (error) {
    fail(req, res, "/geraetelisten", error);
  }
});

app.post("/geraetelisten/:listId/vorlagen/:templateId/laden", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    const listen = normalizeGeraetelisten(await readJson(files.geraetelisten, []));
    const templates = normalizeGeraetelistenVorlagen(await readJson(GERAETELISTEN_VORLAGEN_FILE, []));
    const template = templates.find((entry) => entry.id === req.params.templateId);
    if (!template) throw new Error("Gerätelisten-Vorlage wurde nicht gefunden.");

    let foundList = false;
    const updated = listen.map((liste) => {
      if (liste.id !== req.params.listId) return liste;
      foundList = true;
      if (liste.leistungsbereich !== template.leistungsbereich) {
        throw new Error("Diese Vorlage passt nicht zum ausgewählten Leistungsbereich.");
      }
      return applyGeraetelistenVorlage(liste, template);
    });

    if (!foundList) throw new Error("Geräteliste wurde nicht gefunden.");
    await writeJson(files.geraetelisten, normalizeGeraetelisten(updated));
    redirectWithFlash(res, "/geraetelisten", "success", "Gerätelisten-Vorlage wurde geladen.");
  } catch (error) {
    fail(req, res, "/geraetelisten", error);
  }
});

// * INFO: Brandschutz: Brandschottungen erfassen und Pflichtangaben prüfen.
app.get("/brandschutz", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    const pdfPreviewFiles = await listPdfPreviewFiles(ROOT_DIR, data.projekt);
    res.render("brandschutz", {
      active: "brandschutz",
      brandschutz: data.brandschutz,
      photoWarnings: await inspectBrandschutzPhotos(ROOT_DIR, data.projekt, data.brandschutz),
      brandschutzPreviewUrl: buildBrandschutzPreviewUrl(pdfPreviewFiles),
      stockwerke: mergeStockwerkOptions(
        data.projekt.stockwerke,
        data.brandschutz.map((entry) => entry.geschoss)
      ),
      requiredBrandschutzFields: BRANDSCHUTZ_REQUIRED_FIELDS
    });
  } catch (error) {
    next(error);
  }
});

app.post("/brandschutz", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    await writeJson(files.brandschutz, normalizePostedBrandschutz(req.body.brandschutz, await readJson(files.brandschutz, [])));
    okOrRedirect(req, res, "/brandschutz");
  } catch (error) {
    fail(req, res, "/brandschutz", error);
  }
});

app.post("/brandschutz/hinzufuegen", requireAuth, async (req, res) => {
  const files = await currentFiles(req);
  await writeJson(files.brandschutz, addBrandschutzEintrag(await readJson(files.brandschutz, [])));
  redirectWithFlash(res, "/brandschutz", "success", "Brandschutz-Eintrag wurde hinzugefügt.");
});

// * INFO: Export: Vorschau, PDF-Erzeugung, Exportliste und finaler Projekt-Export.
app.get("/export", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    data.exportliste = await currentExportEntries(data);
    const pdfPreviewFiles = await listPdfPreviewFiles(ROOT_DIR, data.projekt);
    const finalExportFiles = await listFinalExportFiles(ROOT_DIR, data.projekt);
    const ordnerrueckenSettings = (((data.systemSettings || {}).export || {}).ordnerruecken || {});

    res.render("export", {
      active: "export",
      systemSettings: data.systemSettings,
      exportliste: data.exportliste,
      ordnerstruktur: data.ordnerstruktur,
      dokumente: sortDocuments(numberMatrixForExport(data.matrix, data.geraetelisten, data.anhaenge, data.leistungsbereiche, data.projekt)),
      preview: buildExportPreview({
        projekt: data.projekt,
        matrix: data.matrix,
        exportliste: data.exportliste,
        projektSysteme: data.projektSysteme,
        geraetelisten: data.geraetelisten, anhaenge: data.anhaenge, leistungsbereiche: data.leistungsbereiche
      }),
      pdfPreviewFiles,
      finalExportFiles,
      ordnerrueckenSettings,
      binderLayouts: getOrdnerRueckenLayouts(),
      separatorEntries:getTrennstreifenEntries(data.projekt,data.matrix,data.geraetelisten,data.anhaenge,data.leistungsbereiche),
      estimatedBinderCount: estimateBinderCount(data)
    });
  } catch (error) {
    next(error);
  }
});

app.post("/export/matrix", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    await writeJson(files.dokumentenmatrix, updateMatrixOutputSelection(await readJson(files.dokumentenmatrix, []), req.body));
    okOrRedirect(req, res, "/export");
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

app.post("/export/matrix/aktualisieren", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    await syncProjectDerivedData(files);
    redirectWithFlash(res, "/export", "success", "Dokumentenmatrix wurde aktualisiert.");
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

app.get("/export/pdf-preview", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    res.sendFile(await resolvePdfPreviewFile(ROOT_DIR, data.projekt, req.query.file));
  } catch (error) {
    next(error);
  }
});

app.get("/export/download", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    res.download(await resolveExportDownloadFile(ROOT_DIR, data.projekt, req.query.file));
  } catch (error) {
    next(error);
  }
});

async function deletePdfFilesRecursive(folderPath) {
  let deleted = 0;
  let entries = [];

  try {
    entries = await fsp.readdir(folderPath, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return 0;
    throw error;
  }

  for (const entry of entries) {
    const entryPath = path.join(folderPath, entry.name);
    if (entry.isDirectory()) {
      deleted += await deletePdfFilesRecursive(entryPath);
    } else if (entry.isFile() && path.extname(entry.name).toLowerCase() === ".pdf") {
      await fsp.unlink(entryPath);
      deleted += 1;
    }
  }

  return deleted;
}

async function projectPhotoWarnings(data) {
  return brandschutzPhotosRelevant(data.matrix, data.leistungsbereiche)
    ? inspectBrandschutzPhotos(ROOT_DIR, data.projekt, data.brandschutz) : [];
}


function estimateBinderCount(data, capacity) {
  const pagesPerBinder = capacity || data.systemSettings?.export?.ordnerruecken?.seitenProOrdner || 80;
  return countBinders(data.exportliste, pagesPerBinder);
}

app.post("/export/projektordner", requireAuth, async (req, res) => {
  await createProjectFolder(ROOT_DIR, (await loadCurrent(req)).projekt);
  redirectWithFlash(res, "/export", "success", "Projektordner wurde erstellt.");
});

app.post("/export/dokumentation", requireAuth, async (req, res) => {
  try {
    const data = await loadCurrent(req);
    data.systemSettings.personalSignature.enabled = req.body.includeSignature === 'on';
    await require("./services/signaturePdfService").loadPersonalSignature(ROOT_DIR,data.systemSettings);
    const generated = await generateCompleteDocumentation(ROOT_DIR, data);
    const photoWarnings = await projectPhotoWarnings(data);
    redirectWithFlash(res, "/export", photoWarnings.length ? "warning" : "success", `Dokumentation wurde generiert (${generated.length} PDFs).${photoWarnings.length ? ` ${photoWarnings.length} Brandschutz-Fotoverweis(e) führen zu fehlenden oder nicht zugreifbaren Dateien.` : ""}`);
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

app.post("/export/pdfs-loeschen", requireAuth, async (req, res) => {
  try {
    const data = await loadCurrent(req);
    const paths = await createProjectFolder(ROOT_DIR, data.projekt);
    const deleted = await deletePdfFilesRecursive(paths.generatedPath) + await deletePdfFilesRecursive(paths.finalPath);
    await buildExportliste(ROOT_DIR, data.projekt, data.matrix, data.files.exportliste, data.projektSysteme, data.anhaenge, data.geraetelisten, data.leistungsbereiche, { brandschutz: data.brandschutz });
    redirectWithFlash(res, "/export", "success", `${deleted} PDF-Datei(en) wurden gelöscht.`);
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

app.post("/export/inhaltsverzeichnis", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  await generateInhaltsverzeichnis(ROOT_DIR, data.projekt, data.matrix, data.systemSettings, data.geraetelisten, data.anhaenge, data.leistungsbereiche);
  redirectWithFlash(res, "/export", "success", "Inhaltsverzeichnis wurde generiert.");
});

app.post("/export/formulare", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
    data.systemSettings.personalSignature.enabled = req.body.includeSignature === 'on';
    await require("./services/signaturePdfService").loadPersonalSignature(ROOT_DIR,data.systemSettings);
  await generateFormularPdfs(ROOT_DIR, data.projekt, data.matrix, data.leistungsbereiche, data.systemConfig, data.projektSysteme, data.templates, data.systemSettings, data.geraetelisten, data.anhaenge);
  redirectWithFlash(res, "/export", "success", "Formular-PDFs wurden generiert.");
});

app.post("/export/geraetelisten", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  await generateGeraetelisten(ROOT_DIR, data.projekt, data.geraetelisten, data.systemSettings, data.matrix, data.leistungsbereiche, data.anhaenge);
  redirectWithFlash(res, "/export", "success", "Gerätelisten wurden generiert.");
});

app.post("/export/brandschutz", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  await generateBrandschutzPdf(ROOT_DIR, data.projekt, data.brandschutz, data.systemSettings, data.matrix, data.geraetelisten, data.leistungsbereiche, data.anhaenge);
  const photoWarnings = await inspectBrandschutzPhotos(ROOT_DIR, data.projekt, data.brandschutz);
  redirectWithFlash(res, "/export", photoWarnings.length ? "warning" : "success", `Brandschutzdokumentation wurde generiert.${photoWarnings.length ? ` ${photoWarnings.length} Fotoverweis(e) führen zu fehlenden oder nicht zugreifbaren Dateien.` : ""}`);
});

app.post("/export/trennstreifen", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  const settingsPath = path.join(CONFIG_DIR, "systemEinstellungen.json");
  // * INFO: Die Trennstreifen-Optionen werden gespeichert, damit die UI nach dem Generieren stabil bleibt.
  const modern=req.body.selectionPresent==='1';
  let separatorOptions,selectedIds;
  try {
    separatorOptions=SeparatorLayout.normalizeOptions({format:req.body.format,
      showInnenText:req.body.showInnenText==='1',showRegisterTitel:req.body.showRegisterTitel==='1',
      showProjektinfo:req.body.showProjektinfo==='1',showLogo:req.body.showLogo==='1',
      showGuides:modern?req.body.showGuides==='1':true,showCutMarks:modern?req.body.showCutMarks==='1':true});
    selectedIds=modern?(req.body.entryIds===undefined?[]:Array.isArray(req.body.entryIds)?req.body.entryIds:[req.body.entryIds]):undefined;
    SeparatorLayout.createPlan(getTrennstreifenEntries(data.projekt,data.matrix,data.geraetelisten,data.anhaenge,data.leistungsbereiche),{...separatorOptions,selectedIds});
  }catch(error){error.status=400;throw error;}
  const currentSettings = mergeSystemSettings(await readJson(settingsPath, DEFAULT_SYSTEM_SETTINGS));
  const updatedSettings = {
    ...currentSettings,
    export: {
      ...currentSettings.export,
      trennstreifen: separatorOptions
    }
  };
  await writeJson(settingsPath, updatedSettings);
  const generated = await generateTrennstreifen(ROOT_DIR, data.projekt, data.matrix, updatedSettings, data.geraetelisten, data.anhaenge, data.leistungsbereiche, {...separatorOptions,selectedIds});
  redirectWithFlash(res, "/export", "success", `Trennstreifen wurden separat generiert (${generated.length} PDF).`);
});

app.post("/export/ordnerruecken", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  data.exportliste = await currentExportEntries(data);
  const settingsPath = path.join(CONFIG_DIR, "systemEinstellungen.json");
  const currentSettings = mergeSystemSettings(await readJson(settingsPath, DEFAULT_SYSTEM_SETTINGS));
  const pagesPerBinder = Math.max(1, Math.min(5000, Number(req.body.seitenProOrdner) || currentSettings.export.ordnerruecken.seitenProOrdner || 80));
  const mode = req.body.anzahlModus === "auto" ? "auto" : "manuell";
  const format = req.body.format === "schmal"
    ? "38x192-r"
    : req.body.format === "breit"
      ? "61x192-r"
      : getOrdnerRueckenLayouts().some(layout => layout.key === req.body.format)
        ? req.body.format
        : "61x192-r";
  const binderOptions = {
    format,
    anzahlModus: mode,
    ordnerAnzahl: mode === "auto" ? estimateBinderCount(data, pagesPerBinder) : Math.max(1, Math.min(999, Math.trunc(Number(req.body.ordnerAnzahl) || 1))),
    seitenProOrdner: pagesPerBinder,
    textausrichtung: req.body.textausrichtung === "quer" ? "quer" : "laengs",
    showLogo: req.body.showLogo === "1",
    showProjektname: req.body.showProjektname === "1",
    showProjektnummer: req.body.showProjektnummer === "1",
    showAuftraggeber: req.body.showAuftraggeber === "1",
    showLiegenschaft: req.body.showLiegenschaft === "1",
    showBaumassnahme: req.body.showBaumassnahme === "1",
    showOrdnernummer: req.body.showOrdnernummer === "1",
    showFormatHint: req.body.showFormatHint === "1"
  };
  // Vor Speicherung/Dateierzeugung prüfen; die Bogenbelegung nicht dauerhaft speichern.
  const printOptions = { ...binderOptions, ausgelasseneFelder: req.body.ausgelasseneFelder ?? [] };
  getOrdnerRueckenPrintPlan(printOptions);
  const updatedSettings = {
    ...currentSettings,
    export: {
      ...currentSettings.export,
      ordnerruecken: binderOptions
    }
  };
  await writeJson(settingsPath, updatedSettings);
  const generated = await generateOrdnerruecken(ROOT_DIR, data.projekt, updatedSettings, printOptions);
  const message = `Ordnerrücken wurden generiert (${generated.length} PDF, ${binderOptions.ordnerAnzahl} Ordner).`;
  if ((req.headers.accept || "").includes("application/json")) {
    const paths = await createProjectFolder(ROOT_DIR, data.projekt);
    const pdfId = path.relative(paths.projectPath, generated[0]).split(path.sep).join("/");
    return res.json({ ok: true, message, pdfUrl: `/export/pdf-preview?file=${encodeURIComponent(pdfId)}` });
  }
  redirectWithFlash(res, "/export#ordnerruecken", "success", message);
});

app.post("/export/exportliste", requireAuth, async (req, res) => {
  const data = await loadCurrent(req);
  await buildExportliste(ROOT_DIR, data.projekt, data.matrix, data.files.exportliste, data.projektSysteme, data.anhaenge, data.geraetelisten, data.leistungsbereiche, { brandschutz: data.brandschutz });
  redirectWithFlash(res, "/export", "success", "Exportliste wurde aktualisiert.");
});

app.post("/export/final", requireAuth, async (req, res) => {
  try {
    const data = await loadCurrent(req);
    data.systemSettings.personalSignature.enabled = req.body.includeSignature === 'on';
    await require("./services/signaturePdfService").loadPersonalSignature(ROOT_DIR,data.systemSettings);
    await generateCompleteDocumentation(ROOT_DIR, data);
    const result = await prepareFinalExport(ROOT_DIR, data.projekt, data.matrix, data.files.exportliste, { systemSettings: data.systemSettings, brandschutz: data.brandschutz, leistungsbereiche: data.leistungsbereiche });
    const missingPdfs = result.missingFiles.length + result.skippedMergeFiles.length + result.unassignedFiles.length;
    const warnings = missingPdfs + result.photoWarnings.length;
    const notes = [missingPdfs ? `${missingPdfs} PDF-Datei(en) fehlen oder konnten nicht übernommen werden.` : "",
      result.photoWarnings.length ? `${result.photoWarnings.length} Brandschutz-Fotoverweis(e) führen zu fehlenden oder nicht zugreifbaren Dateien.` : ""].filter(Boolean);
    const message = `${warnings ? "Unvollständiger Export" : "Export erstellt"}: Gesamt-PDF mit ${result.completePdfPages} Seiten, ${result.summary.present} Einzel-PDFs.${notes.length ? ` ${notes.join(" ")} Details in der Reihenfolge-Datei.` : ""}`;
    // Die vollständige Indexberechnung bleibt auch bei fachlich unvollständiger Ausgabe gültig.
    res.locals.projectDataCommitOnWarning = true;
    redirectWithFlash(res, "/export", warnings ? "error" : "success", message.trim());
  } catch (error) {
    fail(req, res, "/export", error);
  }
});

// * INFO: Einstellungen: Systemvorgaben, Erstellerstammdaten, Ordnerstruktur und Formulare.
async function renderSettings(req, res, { createdToken = null, integrationError = "", initialSettingsTab = "" } = {}) {
    res.set("Cache-Control", "no-store");
    const data = res.locals.currentProjectId ? await loadCurrent(req) : await workspace.loadSettingsWorkspace(ROOT_DIR,req.user.id);
    const isSystemAdmin = req.user && req.user.role === "systemadmin";
    const areaFiles=res.locals.currentProjectId?await currentFiles(req):null;
    const areaEditorState=require('./services/areaSettingsPresentation').areaEditorView({areas:areaFiles?await readJson(areaFiles.leistungsbereiche,data.leistungsbereiche):data.leistungsbereiche,rawTemplates:await readJson(path.join(CONFIG_DIR,'formularTemplates.json'),{}),projectName:res.locals.currentProjectName,hasProject:Boolean(areaFiles)});
    const policySnapshot=await systemPolicy.snapshot();
    res.render("einstellungen", {
      active: "einstellungen",
      systemSettings: data.systemSettings,
      areaEditorState,
      runtimePolicy:policySnapshot.policy, policyRevision:policySnapshot.revision, updateState:await systemUpdates.readStatus(),
      passwordMinLength:policySnapshot.policy.security.strongPasswords?policySnapshot.policy.security.minPasswordLength:PASSWORD_MIN_LENGTH,
      themePresets: THEME_PRESETS,
      ordnerstruktur: data.ordnerstruktur,
      leistungsbereiche: data.leistungsbereiche,
      systemConfig: data.systemConfig,
      templates: data.templates,
      geraetelistenVorlagen: normalizeGeraetelistenVorlagen(await readJson(GERAETELISTEN_VORLAGEN_FILE, [])),
      isSystemAdmin,
      integrationSettings: await integrationSettings.read(),
      apiKeys: apiTokens.list(req.user.id), apiScopes, createdToken, integrationError, initialSettingsTab,
      integrationOverview: require('./services/integrationPresentationService').summary(),
      availableProjects: (await listProjects(ROOT_DIR, req.user.id)).filter(project => project.status !== "geloescht"),
      integrationOrigin: process.env.APP_ORIGIN || `${req.protocol}://${req.get("host")}`,
      users: isSystemAdmin ? listUsers().map(account => ({ ...account, tenant: tenantAccess.tenantForUser(account.id) })) : [],
      currentTenant: tenantAccess.tenantForUser(req.user.id),
      tenants: isSystemAdmin ? tenantAccess.listTenants() : [],
      personalProfile: data.systemSettings.personalProfile,
      userRoles: USER_ROLES,
      userRoleLabels: USER_ROLE_LABELS,
      appVersion: APP_VERSION,
      apiVersion: HTTP_API_VERSION,
      mcpVersion: MCP_VERSION,
      appName: APP_NAME,
      releaseNotes: await readReleaseNotes()
    });
}
app.get("/einstellungen", requireAuth, async (req, res) => renderSettings(req, res));
app.get('/einstellungen/werkseinstellungen', requireSystemAdmin, (req, res) => {
  res.render('factoryReset', { active: 'einstellungen', scheduled: false, failed: factoryReset.lastFailure(),
    counts: { projects: connection().prepare('SELECT count(*) n FROM projects').get().n,
      users: connection().prepare('SELECT count(*) n FROM users').get().n } });
});
app.post('/einstellungen/werkseinstellungen', requireSystemAdmin, resetLimiter.check, (req, res, next) => {
  try {
    if (typeof req.body.password !== 'string' || req.body.password.length > PASSWORD_MAX_LENGTH) throw Object.assign(new Error('Bitte dein aktuelles Passwort eingeben.'), { status: 400 });
    let user;
    try { user = loginUser(req.user.email, req.body.password); }
    catch { throw Object.assign(new Error('Das aktuelle Passwort ist falsch.'), { status: 403 }); }
    if (user.id !== req.user.id) throw Object.assign(new Error('Passwortprüfung fehlgeschlagen.'), { status: 403 });
    const reset = factoryReset.request(user, req.body);
    resetting = true;
    // Nach der Antwort Anfragen und Hintergrundarbeiten beenden. Erst der neue
    // Prozess darf die geprüfte Sicherung und den eigentlichen Reset ausführen.
    res.once('finish', () => {
      server.close(async () => {
        try { await systemUpdates.stop(); await exportJobs.stop(); await audit.flush(); process.exit(75); }
        catch { process.exit(1); } // Marker bleibt für den nächsten Kaltstart erhalten.
      });
      server.closeIdleConnections();
      // Langlebige MCP-/Vorschauverbindungen dürfen den Kaltstart nicht verhindern.
      setTimeout(() => server.closeAllConnections(), 5000).unref();
    });
    res.render('factoryReset', { active: 'einstellungen', scheduled: true, counts: null, resetId: reset.id });
  } catch (error) { resetLimiter.failed(req); next(error); }
});
app.get("/einstellungen/api", requireAuth, (_req, res) => res.redirect("/einstellungen#api"));

app.get(["/einstellungen/log", "/einstellungen/protokoll"], requireSystemAdmin, async (req,res) => {
  res.set('Cache-Control','no-store');
  const presentation=require('./services/auditLogPresentationService');
  let view;
  try { view=await presentation.logView({audit,query:req.query,users:listUsers()}); }
  catch(error) {
    const invalid=error.status===400;
    res.status(invalid?400:503);
    view={events:[],auditError:invalid?'Filter oder Seitenverweis sind ungültig. Bitte neu auswählen.':'Log kann nicht sicher gelesen werden. Bitte eine Kopie sichern und die Protokollablage prüfen.'};
  }
  res.render('audit',view);
});

app.get("/integrationen", requireAuth, (_req, res) => res.redirect("/einstellungen#api"));
// Sitzungsgebundene GUI-Hilfen, keine neuen öffentlichen API-/MCP-Rechte.
app.get('/integrationen/werkzeuge', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const { z } = require('./src/api/schemas');
    const presentation = require('./services/integrationPresentationService');
    const query = z.object({ search: z.string().max(80).default(''), group: z.enum(['all', ...Object.keys(presentation.groupLabels)]).default('all'), mode: z.enum(['all','read','write','sensitive']).default('all'), offset: z.coerce.number().int().min(0).max(1000).default(0), limit: z.coerce.number().int().min(1).max(12).default(12) }).strict().parse(req.query);
    res.json(presentation.toolPage(query));
  } catch (error) { const invalid = error.name === 'ZodError'; res.status(invalid ? 400 : 503).json({ message: invalid ? 'Werkzeugauswahl ungültig.' : 'Werkzeugkatalog nicht verfügbar. Bitte Softwarestand prüfen.' }); }
});
app.get('/integrationen/diagnose', requireAuth, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const { z } = require('./src/api/schemas');
    const query = z.object({ keyId: z.string().regex(/^[a-f0-9]{24}$/).optional(), projectId: z.string().min(1).max(100).optional(), profile: z.enum(['read','research','full']).default('read') }).strict().parse(req.query);
    const result = require('./services/integrationPresentationService').diagnose({ ...query, settings: await integrationSettings.read(), keys: apiTokens.list(req.user.id), projects: (await listProjects(ROOT_DIR, req.user.id)).filter(project => project.status !== 'geloescht'), role: req.user.role });
    res.json(result);
  } catch (error) { res.status(error.status === 404 ? 404 : error.name === 'ZodError' ? 400 : 503).json({ message: error.status === 404 ? error.message : error.name === 'ZodError' ? 'Diagnoseauswahl ungültig.' : 'Integrationseinstellungen nicht verfügbar. Bitte Serverkonfiguration prüfen.' }); }
});
app.post("/einstellungen/integrationen", requireSystemAdmin, async (req, res) => {
  try {
    await integrationSettings.save({
      apiEnabled: req.body.apiEnabled === "on", allowWrites: req.body.allowWrites === "on",
      remoteMcpEnabled: req.body.remoteMcpEnabled === "on",
      defaultTokenDays: Number(req.body.defaultTokenDays), maxTokenDays: Number(req.body.maxTokenDays)
    });
    redirectWithFlash(res, "/einstellungen#api", "success", "API-Einstellungen gespeichert. Die Änderungen gelten sofort.");
  } catch (error) {
    res.status(error.status || 500);
    await renderSettings(req, res, { integrationError: error.message, initialSettingsTab: "api" });
  }
});
app.post("/integrationen/schluessel", requireAuth, async (req, res) => {
  try {
    const settings = await integrationSettings.read();
    const days = Number(req.body.days);
    if (!Number.isInteger(days) || days < 1 || days > settings.maxTokenDays) throw Object.assign(new Error(`Die Gültigkeit muss zwischen 1 und ${settings.maxTokenDays} Tagen liegen.`), { status: 400 });
    if (!["selected", "all"].includes(req.body.projectMode)) throw Object.assign(new Error("Bitte den Projektzugriff ausdrücklich auswählen."), { status: 400 });
    const scopes = Array.isArray(req.body.scopes) ? req.body.scopes : req.body.scopes ? [req.body.scopes] : [];
    const projectIds = req.body.projectMode === "selected"
      ? (Array.isArray(req.body.projectIds) ? req.body.projectIds : req.body.projectIds ? [req.body.projectIds] : []) : null;
    const created = apiTokens.create(req.user.id, { name: req.body.name, scopes, projectIds, days });
    await renderSettings(req, res, { createdToken: created, initialSettingsTab: "api" });
  } catch (error) {
    res.status(error.status || 400);
    await renderSettings(req, res, { integrationError: error.message, initialSettingsTab: "api" });
  }
});
app.post("/integrationen/schluessel/:tokenId/widerrufen", requireAuth, async (req, res) => {
  apiTokens.revoke(req.user.id, req.params.tokenId);
  redirectWithFlash(res, "/einstellungen#api", "success", "API-Schlüssel wurde widerrufen.");
});

app.get("/einstellungen/update-check", requireAuth, async (req,res) => {
  res.set('Cache-Control','no-store');res.json(await systemUpdates.check());
});
app.post('/einstellungen/system-policy',requireSystemAdmin,async(req,res)=>{
 try {
  await systemPolicy.save({security:{strongPasswords:req.body.strongPasswords==='on',minPasswordLength:Number(req.body.minPasswordLength),sessionHours:Number(req.body.sessionHours)},updates:{autoCheck:req.body.autoCheck==='on',intervalHours:Number(req.body.intervalHours)}},{expectedRevision:req.body._policyRevision});
  await systemUpdates.reschedule();
  okOrRedirect(req,res,'/einstellungen#system','Sicherheits- und Updatevorgaben gespeichert.');
 } catch(error){fail(req,res,'/einstellungen#system',error);}
});

app.post("/einstellungen/system", requireAuth, async (req, res) => {
  try {
    const current = mergeSystemSettings(await readJson(path.join(CONFIG_DIR, "systemEinstellungen.json"), {}));
    const next = { ...current, ...normalizePostedSystemSettings(req.body), ersteller: current.ersteller };
    // ! WICHTIG: Branding-/Lizenzwerte duerfen nur Systemadmins veraendern.
    if (req.user && req.user.role === "systemadmin") {
      next.lizenz = {
        ...current.lizenz,
        brandingAktiv: req.body.brandingAktiv === "on"
      };
    }
    await writeJson(path.join(CONFIG_DIR, "systemEinstellungen.json"), next);
    okOrRedirect(req, res, "/einstellungen#system");
  } catch (error) {
    fail(req, res, "/einstellungen#system", error);
  }
});

app.post("/einstellungen/registrierung", requireSystemAdmin, async (req, res) => {
  try {
    const file = path.join(CONFIG_DIR, "systemEinstellungen.json");
    const current = await readJson(file, {});
    await writeJson(file, { ...current, selfRegistrationEnabled: req.body.selfRegistrationEnabled === "on" });
    okOrRedirect(req, res, "/einstellungen#benutzer", "Registrierungseinstellung wurde gespeichert.");
  } catch (error) { fail(req, res, "/einstellungen#benutzer", error); }
});

app.post("/einstellungen/benutzer", requireSystemAdmin, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const name = String(req.body.name || "").trim() || email;
    const password = validateNewPassword(req.body.password,(await systemPolicy.read()).security);
    if (!email) throw Object.assign(new Error("Bitte eine Loginkennung angeben."), { status: 400 });
    if (getUserByEmail(email)) throw Object.assign(new Error("Dieser Benutzer existiert bereits."), { status: 409 });
    if (!USER_ROLES.includes(req.body.role)) throw Object.assign(new Error("Ungültige Benutzerrolle."), { status: 400 });
    const { passwordHash, salt } = hashSeedPassword(password);
    const now = new Date().toISOString();
    createUser({
      id: `user_${email.replace(/[^a-z0-9_-]+/gi, "_").toLowerCase()}_${crypto.randomBytes(3).toString("hex")}`,
      email,
      name,
      role: normalizeUserRole(req.body.role),
      status: "active",
      ...(req.body.tenantId ? { tenantId: req.body.tenantId } : {}),
      passwordHash,
      passwordSalt: salt,
      currentProjectId: "projekt_demo",
      createdAt: now,
      updatedAt: now
    });
    okOrRedirect(req, res, "/einstellungen#benutzer", "Benutzer wurde angelegt.");
  } catch (error) {
    fail(req, res, "/einstellungen#benutzer", error);
  }
});

app.post("/einstellungen/benutzer/:userId/rolle", requireSystemAdmin, async (req, res) => {
  try {
    const nextRole = req.body.role;
    if (req.params.userId === req.user.id && nextRole !== "systemadmin") {
      throw new Error("Du kannst deinem eigenen Konto nicht die Systemadmin-Rolle entziehen.");
    }
    updateUserRole(req.params.userId, nextRole);
    okOrRedirect(req, res, "/einstellungen#benutzer", "Benutzerrolle wurde aktualisiert.");
  } catch (error) {
    fail(req, res, "/einstellungen#benutzer", error);
  }
});

app.post("/einstellungen/benutzer/:userId/passwort", requireSystemAdmin, async (req, res) => {
  try {
    if (!getUserById(req.params.userId)) throw Object.assign(new Error("Das Benutzerkonto wurde nicht gefunden. Bitte die Benutzerliste neu laden."), { status: 404 });
    const password = validateNewPassword(req.body.password,(await systemPolicy.read()).security);
    const { passwordHash, salt } = hashSeedPassword(password);
    updateUserPassword(req.params.userId, passwordHash, salt);
    deleteSessionsForUser(req.params.userId);
    okOrRedirect(req, res, "/einstellungen#benutzer", "Benutzerpasswort wurde zurückgesetzt.");
  } catch (error) {
    fail(req, res, "/einstellungen#benutzer", error);
  }
});

app.post("/einstellungen/benutzer/:userId/status", requireSystemAdmin, async (req, res) => {
  try {
    const nextStatus = req.body.status;
    if (req.params.userId === req.user.id && nextStatus === "disabled") {
      throw new Error("Du kannst dein eigenes Konto nicht sperren.");
    }
    updateUserStatus(req.params.userId, nextStatus);
    if (nextStatus === "disabled") deleteSessionsForUser(req.params.userId);
    okOrRedirect(req, res, "/einstellungen#benutzer", nextStatus === "disabled" ? "Benutzer wurde gesperrt." : "Benutzer wurde aktiviert.");
  } catch (error) {
    fail(req, res, "/einstellungen#benutzer", error);
  }
});

app.post("/einstellungen/theme", requireAuth, async (req, res) => {
  try {
    const current = mergeSystemSettings(await readJson(path.join(CONFIG_DIR, "systemEinstellungen.json"), {}));
    await writeJson(path.join(CONFIG_DIR, "systemEinstellungen.json"), {
      ...current,
      theme: normalizePostedThemeSettings(req.body, current.theme)
    });
    okOrRedirect(req, res, "/einstellungen#theme-editor", "Theme wurde gespeichert.");
  } catch (error) {
    fail(req, res, "/einstellungen#theme-editor", error);
  }
});

app.post("/einstellungen/theme/defaults", requireAuth, async (req, res) => {
  try {
    const current = mergeSystemSettings(await readJson(path.join(CONFIG_DIR, "systemEinstellungen.json"), {}));
    await writeJson(path.join(CONFIG_DIR, "systemEinstellungen.json"), {
      ...current,
      theme: DEFAULT_THEME_SETTINGS
    });
    okOrRedirect(req, res, "/einstellungen#theme-editor", "Theme wurde auf Apple Light zurückgesetzt.");
  } catch (error) {
    fail(req, res, "/einstellungen#theme-editor", error);
  }
});

app.post("/einstellungen/ersteller", requireAuth, async (req, res) => {
  try {
    await creatorProfiles.saveCreatorFields(ROOT_DIR, req.user.id, req.body);
    okOrRedirect(req, res, "/einstellungen#ersteller");
  } catch (error) {
    fail(req, res, "/einstellungen#ersteller", error);
  }
});

function requireCompanyManager(req,res,next) {
  if (!tenantAccess.tenantForUser(req.user.id)?.canManageCompany) return next(Object.assign(new Error('Firmendaten werden von deiner Mandantenverwaltung gepflegt.'),{status:403}));
  next();
}
app.post('/einstellungen/mandant', requireAuth, (req,res) => {
  try { tenantAccess.updateCompany(req.user.id,Object.fromEntries(['firma','anschrift','telefon','email','webseite'].map(key=>[key,String(req.body[key]||'').trim()])));okOrRedirect(req,res,'/einstellungen#mandant','Firmendaten gespeichert.'); }
  catch(error) {fail(req,res,'/einstellungen#mandant',error);}
});
app.get('/einstellungen/ersteller-logo', requireAuth, async (req,res,next) => {
  try {const file=resolveCreatorLogo(STORAGE_DIR,tenantAccess.tenantForUser(req.user.id).company.logoPfad);await require('./services/pathService').assertSafePath(STORAGE_DIR,file,{type:'file'});res.set('Cache-Control','private, no-store');res.sendFile(file);}catch(error){next(error);}
});
app.post('/einstellungen/ersteller-logo', requireAuth, requireCompanyManager, express.raw({type:'*/*',limit:'10mb'}), async(req,res) => {
  try {const tenant=tenantAccess.tenantForUser(req.user.id);const logoPfad=await saveCreatorLogo(STORAGE_DIR,req.body,req.headers['content-type']||'',{tenantId:tenant.id});tenantAccess.updateCompany(req.user.id,{logoPfad});redirectWithFlash(res,'/einstellungen#mandant','success','Firmenlogo gespeichert.');}
  catch(error){redirectWithFlash(res,'/einstellungen#mandant','error',error.message);}
});
app.post('/einstellungen/ersteller-logo/loeschen', requireAuth, requireCompanyManager, (req,res) => {
  try {tenantAccess.updateCompany(req.user.id,{logoPfad:''});redirectWithFlash(res,'/einstellungen#mandant','success','Firmenlogo entfernt.');}catch(error){fail(req,res,'/einstellungen#mandant',error);}
});
app.get('/einstellungen/unterschrift', requireAuth, async(req,res,next) => {
  try {const settings=await creatorProfiles.userCreatorSettings(ROOT_DIR,req.user.id);const file=resolveCreatorLogo(STORAGE_DIR,settings.personalProfile.signaturePfad);await require('./services/pathService').assertSafePath(STORAGE_DIR,file,{type:'file'});res.set('Cache-Control','private, no-store');res.sendFile(file);}catch(error){next(error);}
});
app.post('/einstellungen/unterschrift', requireAuth, express.raw({type:'*/*',limit:'10mb'}), async(req,res) => {
  try {await creatorProfiles.updateCreator(ROOT_DIR,req.user.id,async current=>({...current,signaturePfad:await require('./services/logoService').savePersonalSignature(STORAGE_DIR,req.user.id,req.body,req.headers['content-type']||'')}));redirectWithFlash(res,'/einstellungen#ersteller','success','Deine Unterschrift wurde hinterlegt.');}
  catch(error){redirectWithFlash(res,'/einstellungen#ersteller','error',error.message);}
});
app.post('/einstellungen/unterschrift/entfernen', requireAuth, async(req,res) => {
  try {await creatorProfiles.updateCreator(ROOT_DIR,req.user.id,current=>({...current,signaturePfad:''}));redirectWithFlash(res,'/einstellungen#ersteller','success','Deine Unterschrift wurde entfernt.');}catch(error){fail(req,res,'/einstellungen#ersteller',error);}
});

app.post("/einstellungen/ordnerstruktur", requireAuth, async (req, res) => {
  try {
    await writeJson(path.join(CONFIG_DIR, "ordnerstruktur.json"), normalizePostedOrdnerstruktur(req.body, await readJson(path.join(CONFIG_DIR, "ordnerstruktur.json"), {})));
    okOrRedirect(req, res, "/einstellungen#ordnerstruktur");
  } catch (error) {
    fail(req, res, "/einstellungen#ordnerstruktur", error);
  }
});

app.post("/einstellungen/geraetelisten-vorlagen", requireAuth, async (req, res) => {
  try {
    const currentTemplates = await readJson(GERAETELISTEN_VORLAGEN_FILE, []);
    await writeJson(GERAETELISTEN_VORLAGEN_FILE, normalizePostedGeraetelistenVorlagen(req.body.vorlagen, currentTemplates));
    okOrRedirect(req, res, "/einstellungen#geraetelisten-vorlagen");
  } catch (error) {
    fail(req, res, "/einstellungen#geraetelisten-vorlagen", error);
  }
});

app.post("/einstellungen/leistungsbereiche", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    await writeJson(files.leistungsbereiche, normalizePostedLeistungsbereiche(req.body, await readJson(files.leistungsbereiche, {})));
    await syncProjectDerivedData(files);
    okOrRedirect(req, res, "/einstellungen#leistungsbereiche-admin");
  } catch (error) {
    fail(req, res, "/einstellungen#leistungsbereiche-admin", error);
  }
});

// The editor changes one area at a time; global template originals outside that area remain intact.
let areaEditQueue=Promise.resolve();
function serializeAreaSettings(work){const current=areaEditQueue.catch(()=>{}).then(work);areaEditQueue=current;return current;}
app.post('/einstellungen/leistungsbereich-editor',requireSystemAdmin,async(req,res)=>{
 const operation=serializeAreaSettings(async()=>{
  const files=await currentFiles(req),owner=res.locals.projectOwnerId||req.user.id,project=res.locals.currentProjectId;
  projectStore.assertProjectRevision(ROOT_DIR,owner,project,req.get('X-Project-Revision'));
  const target=path.join(CONFIG_DIR,'formularTemplates.json');await require('./services/pathService').assertSafePath(ROOT_DIR,target,{allowMissing:true,type:'file'});
  const areas=await readJson(files.leistungsbereiche,{}),rawTemplates=await readJson(target,{}),editor=require('./services/areaSettingsService');
  if(req.body.editorRevision!==editor.revisionFor(areas,rawTemplates))throw Object.assign(new Error('Bereiche oder Formulartexte wurden inzwischen geändert. Bitte den aktuellen Stand neu laden.'),{status:409});
  const [matrix,lists,systems]=await Promise.all([readJson(files.dokumentenmatrix,[]),readJson(files.geraetelisten,[]),readJson(files.projektSysteme,[])]);
  const rows=value=>Array.isArray(value)?value:[], names=value=>Array.isArray(value)?value:typeof value==='string'?[value]:[];
  const references=[...rows(lists).flatMap(row=>[row.leistungsbereich,...names(row.leistungsbereiche)]),...rows(matrix).flatMap(row=>[row.leistungsbereich,...names(row.leistungsbereiche)]),...rows(systems).flatMap(row=>[row.leistungsbereich,row.name,...names(row.leistungsbereiche)])].filter(Boolean);
  const plan=editor.applyAreaEdit({areas,rawTemplates,input:{operation:req.body.operation,originalName:req.body.originalName,name:req.body.name,active:req.body.active,changes:req.body.changes},defaults:DEFAULT_LEISTUNGSBEREICHE,referencedAreas:references});
  const projectChanged=JSON.stringify(plan.areas)!==JSON.stringify(areas);let oldBytes,rollbackFile,publishedBytes,retainRollback=false;
  function restoreTemplates(){
   if(!publishedBytes)return;
   try{if(!fs.readFileSync(target).equals(publishedBytes)){retainRollback=true;console.error('Formularstand wurde parallel verändert; automatische Rücksetzung unterlassen, Sicherung erhalten.');return;}if(oldBytes===undefined)fs.unlinkSync(target);else fs.renameSync(rollbackFile,target);publishedBytes=null;}
   catch{retainRollback=true;console.error('Formular-Rücksetzung konnte nicht sicher abgeschlossen werden; vorhandene Dateien erhalten.');}
  }
  try{
   if(plan.templatesChanged){
    try{oldBytes=await fsp.readFile(target);}catch(error){if(error.code!=='ENOENT')throw error;}
    if(oldBytes!==undefined){rollbackFile=path.join(CONFIG_DIR,'.area-rollback.'+crypto.randomUUID()+'.tmp');await fsp.writeFile(rollbackFile,oldBytes,{flag:'wx',mode:0o600});}
    await writeJson(target,plan.templates);publishedBytes=await fsp.readFile(target);
    projectStore.onProjectDataCommit(()=>{if(!fs.readFileSync(target).equals(publishedBytes))throw Object.assign(new Error('Formulartexte wurden gleichzeitig verändert. Bitte neu laden.'),{status:409});});
   }
   if(projectChanged)await writeJson(files.leistungsbereiche,plan.areas);
   if(projectChanged||plan.templatesChanged){projectStore.writeProjectMetadata(ROOT_DIR,owner,project,{updatedAt:new Date().toISOString()});await syncProjectDerivedData(files);}
   const state=require('./services/areaSettingsPresentation').areaEditorView({areas:plan.areas,rawTemplates:plan.templates,projectName:res.locals.currentProjectName,hasProject:true});
   res.json({ok:true,message:plan.message,editor:state});
   // Project commit runs synchronously in res.json; roll back the file if the SQL commit was refused.
   if(publishedBytes && !projectStore.projectDataCommitSucceeded())restoreTemplates();
  }catch(error){restoreTemplates();throw error;}
  finally{if(rollbackFile && !retainRollback)await fsp.unlink(rollbackFile).catch(()=>{});}
 });
 try{await operation;}catch(error){fail(req,res,'/einstellungen#leistungsbereiche',error);}
});

app.post("/einstellungen/leistungsbereiche-formulare", requireAuth, async (req, res) => {
  try {
   await serializeAreaSettings(async()=>{
    const files = await currentFiles(req);
    await writeJson(files.leistungsbereiche, normalizePostedLeistungsbereiche(req.body, await readJson(files.leistungsbereiche, {})));
    await writeJson(path.join(CONFIG_DIR, "formularTemplates.json"), normalizePostedFormTemplates(req.body));
    await syncProjectDerivedData(files);
    okOrRedirect(req, res, "/einstellungen#leistungsbereiche-admin", "Leistungsbereiche und Formulare wurden gespeichert.");
   });
  } catch (error) {
    fail(req, res, "/einstellungen#leistungsbereiche-admin", error);
  }
});

app.post("/einstellungen/leistungsbereiche/defaults", requireAuth, async (req, res) => {
  const files = await currentFiles(req);
  await writeJson(files.leistungsbereiche, { optionen: DEFAULT_LEISTUNGSBEREICHE, aktiv: [], systemAuswahl: {} });
  await syncProjectDerivedData(files);
  redirectWithFlash(res, "/einstellungen#leistungsbereiche-admin", "success", "Leistungsbereiche-Defaults wurden wiederhergestellt.");
});

app.post("/einstellungen/systemdefaults", requireAuth, async (req, res) => {
  try {
    await writeJson(path.join(DATA_DIR, "systeme.json"), normalizePostedSystemConfig(req.body.systemDefaults));
    const files = await currentFiles(req);
    await syncProjectDerivedData(files);
    okOrRedirect(req, res, "/einstellungen#systemdefaults");
  } catch (error) {
    fail(req, res, "/einstellungen#systemdefaults", error);
  }
});

app.post("/einstellungen/formulare", requireAuth, async (req, res) => {
  try {
   await serializeAreaSettings(async()=>{
    await writeJson(path.join(CONFIG_DIR, "formularTemplates.json"), normalizePostedFormTemplates(req.body));
    okOrRedirect(req, res, "/einstellungen#formulare");
   });
  } catch (error) {
    fail(req, res, "/einstellungen#formulare", error);
  }
});

// * INFO: Projektarchiv: Projektpakete exportieren, prüfen und wieder importieren.
app.get("/projektarchiv", requireAuth, async (req, res, next) => {
  try {
    res.render("projektarchiv", {
      active: "projektarchiv",
      currentProjectId: res.locals.currentProjectId,
      exports: res.locals.currentProjectId ? await listExports(ROOT_DIR, req.user.id, res.locals.currentProjectId) : [],
      importOrdner: req.query.importOrdner || "projekt_export",
      validation: null
    });
  } catch (error) {
    next(error);
  }
});

app.post("/projektarchiv/exportieren", requireAuth, async (req, res) => {
  try {
    const result = await exportProject(ROOT_DIR, req.body.projectId || res.locals.currentProjectId, req.user.id, Object.fromEntries(["includeUploads","includeGenerated","includeFinal","createZip"].map(key => [key, req.body[key] === "on"])));
    redirectWithFlash(res, "/projektarchiv", result.complete ? "success" : "warning", result.complete ? "Projektpaket wurde geprüft und exportiert." : "Projektpaket mit Hinweisen erstellt. Nicht enthaltene Bereiche, bereits fehlende Quelldateien und separat erhaltene Alt-Ausgaben stehen im Manifest.");
  } catch (error) {
    fail(req, res, "/projektarchiv", error);
  }
});

app.post("/projektarchiv/validieren", requireAuth, async (req, res) => {
  const { validateProjectArchive, storagePaths } = require("./services/projectArchiveService");
  const importOrdner = req.body.importOrdner || "projekt_export";
  try {
    const validation = await validateProjectArchive(await resolveImportDirectory(ROOT_DIR, req.user.id, importOrdner));
    res.render("projektarchiv", {
      active: "projektarchiv",
      currentProjectId: res.locals.currentProjectId,
      exports: res.locals.currentProjectId ? await listExports(ROOT_DIR, req.user.id, res.locals.currentProjectId) : [],
      importOrdner,
      validation
    });
  } catch (error) {
    fail(req, res, "/projektarchiv", error);
  }
});

app.post("/projektarchiv/importieren", requireAuth, async (req, res) => {
  try {
    const imported = await importProject(ROOT_DIR, req.body.importOrdner || "projekt_export", req.user.id);
    res.locals.auditIdentity = { targetId: imported.projectId };
    redirectWithFlash(res, "/projekte", "success", "Projekt wurde importiert.");
  } catch (error) {
    fail(req, res, "/projektarchiv", error);
  }
});

app.get("/projektarchiv/download", requireAuth, async (req, res, next) => {
  try {
    const filePath = await resolveArchiveDownload(ROOT_DIR, req.user.id, req.query.pfad || "");
    res.download(filePath);
  } catch (error) {
    next(error);
  }
});

// * INFO: Anhänge: importierte PDFs und Bilder verwalten, kategorisieren und zuordnen.
app.get("/anhaenge", requireAuth, async (req, res, next) => {
  try {
    const data = await loadCurrent(req);
    const attachmentCategories = [
      "Brandschutz",
      ...DOCUMENT_ATTACHMENT_CATEGORIES.map((entry) => entry.category),
      ...PHOTO_CATEGORIES,
      "Pläne",
      "Nachweise",
      "Allgemein"
    ];
    const selectedKategorie = attachmentCategories.includes(req.query.kategorie) ? req.query.kategorie : attachmentCategories[0];
    const categoryDefaults = defaultDocumentMetaForCategory(selectedKategorie);
    const attachmentView = await buildAttachmentViewModel(data.anhaenge, data.brandschutz, data.matrix, data.projekt, data.geraetelisten, data.leistungsbereiche, data.files);
    const attachmentRows = attachmentView.rows
      .filter((entry) => entry.displayCategory === selectedKategorie)
      .sort((a, b) => {
        const sortA = a.tocEntry && Number.isFinite(a.tocEntry.sortierung) ? a.tocEntry.sortierung : 999999;
        const sortB = b.tocEntry && Number.isFinite(b.tocEntry.sortierung) ? b.tocEntry.sortierung : 999999;
        if (sortA !== sortB) return sortA - sortB;
        return String(a.title || a.originalName || "").localeCompare(String(b.title || b.originalName || ""), "de", {
          numeric: true,
          sensitivity: "base"
        });
      });
    res.render("anhaenge", {
      active: "anhaenge",
      anhaenge: attachmentRows,
      attachmentStats: attachmentView.stats,
      attachmentCounts: attachmentView.countsByCategory,
      attachmentCategories,
      documentAttachmentCategories: DOCUMENT_ATTACHMENT_CATEGORIES,
      categoryDefaults,
      selectedKategorie,
      protocolTargets:protocolTargets(data.matrix),
      stockwerke: mergeStockwerkOptions(
        data.projekt.stockwerke,
        data.anhaenge.map((entry) => entry.stockwerk)
      ),
      brandschutz: data.brandschutz
    });
  } catch (error) {
    next(error);
  }
});

app.post("/anhaenge/upload", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    const upload = await parseMultipartUpload(req);
    const allowedCategories = [
      "Brandschutz",
      ...DOCUMENT_ATTACHMENT_CATEGORIES.map((entry) => entry.category),
      ...PHOTO_CATEGORIES,
      "Pläne",
      "Nachweise",
      "Allgemein"
    ];
    upload.fields.category = allowedCategories.includes(req.query.kategorie) ? req.query.kategorie : "Brandschutz";
    const categoryDefaults = defaultDocumentMetaForCategory(upload.fields.category);
    if (!upload.fields.kapitel) upload.fields.kapitel = categoryDefaults.kapitel || "";
    upload.fields.matrixDocumentId=resolveProtocolTarget(await readJson(files.dokumentenmatrix,[]),upload.fields);
    let nextAttachments = await readJson(files.anhaenge, []);
    const uploadFiles = upload.files && upload.files.length ? upload.files : [upload.file].filter(Boolean);
    for(const file of uploadFiles)assertProtocolPdf(upload.fields.category,require('./services/attachmentService').detectAttachmentMime(file.buffer));
    for (const file of uploadFiles) {
      nextAttachments = await saveAttachment(ROOT_DIR, files, nextAttachments, { ...upload, file });
    }
    await writeJson(files.anhaenge, nextAttachments);
    const target = `/anhaenge?kategorie=${encodeURIComponent(upload.fields.category)}`;
    redirectWithFlash(res, target, "success", `${uploadFiles.length} Datei(en) wurden hochgeladen.`);
  } catch (error) {
    fail(req, res, "/anhaenge", error);
  }
});

app.post("/anhaenge/:id/aktualisieren", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    // * INFO: Metadatenänderungen können den logischen Dateinamen verändern.
    // * INFO: Brandschutz-Verweise müssen deshalb nach dem Umbenennen mitgezogen werden.
    const attachments = await readJson(files.anhaenge, []);
    const current = normalizeAttachments(attachments).find(entry => entry.id === req.params.id);
    if (!current) throw new Error("Anhang wurde nicht gefunden.");
    const currentBrandschutz = await readJson(files.brandschutz, []);
    if (req.body.category !== current.category || current.mimeType.startsWith("image/")) validatePhotoCategory(current, req.body.category, currentBrandschutz);
    if (req.body.brandschutzSlot && attachmentDisplayCategory({ ...current, category: req.body.category }, currentBrandschutz) !== "Brandschottungsfotos") {
      throw new Error("Bitte das Bild zuerst als Brandschottungsfoto einordnen.");
    }
    assertProtocolPdf(req.body.category,current.mimeType);
    const matrixDocumentId=protocolKind({category:req.body.category})?resolveProtocolTarget(await readJson(files.dokumentenmatrix,[]),{...current,...req.body}):current.matrixDocumentId||'';
    const nextAttachments = updateAttachmentDocumentMeta(attachments, req.params.id, {
      matrixDocumentId,
      title: req.body.title,
      category: req.body.category,
      kapitel: req.body.kapitel,
      stockwerk: req.body.stockwerk,
      anlage: req.body.anlage,
      verteiler: req.body.verteiler,
      plannummer: req.body.plannummer,
      revision: req.body.revision,
      bereich: req.body.bereich,
      messart: req.body.messart,
      normgrundlage: req.body.normgrundlage,
      datum: req.body.datum,
      sortierung: req.body.sortierung,
      export: Object.prototype.hasOwnProperty.call(req.body, "export") ? req.body.export === "on" : undefined
    });
    const synced = await syncAttachmentFileName(ROOT_DIR, files, nextAttachments, req.params.id);
    await writeJson(files.anhaenge, synced.attachments);
    const updatedTarget = normalizeAttachments(synced.attachments).find((entry) => entry.id === req.params.id);
    const [selectedBrandschutzId, selectedBrandschutzSlot] = String(req.body.brandschutzSlot || "").split("|");
    const shouldAssignBrandschutzImage =
      updatedTarget &&
      updatedTarget.mimeType.startsWith("image/") &&
      selectedBrandschutzId &&
      selectedBrandschutzSlot &&
      currentBrandschutz.find(entry => entry.id === selectedBrandschutzId)?.[selectedBrandschutzSlot] !== current.relativePath;

    // * INFO: Bildzuordnungen werden bewusst hier gespeichert, damit das Popup
    // * INFO: nur einen Speichern-Button braucht und keine separate Zuordnen-Aktion.
    const hasRenamedFirestopReferences = synced.renamed && currentBrandschutz.some(entry => [entry.foto_vorher, entry.foto_nachher].includes(synced.renamed.oldRelativePath));
    if (hasRenamedFirestopReferences || shouldAssignBrandschutzImage) {
      let brandschutz = currentBrandschutz;
      if (synced.renamed) {
        brandschutz = brandschutz.map((entry) => ({
          ...entry,
          foto_vorher: entry.foto_vorher === synced.renamed.oldRelativePath ? synced.renamed.newRelativePath : entry.foto_vorher,
          foto_nachher: entry.foto_nachher === synced.renamed.oldRelativePath ? synced.renamed.newRelativePath : entry.foto_nachher
        }));
      }
      if (shouldAssignBrandschutzImage) {
        brandschutz = clearAttachmentReferencesFromBrandschutz(brandschutz, updatedTarget.relativePath);
        brandschutz = assignAttachmentToBrandschutz(
          brandschutz,
          updatedTarget.relativePath,
          selectedBrandschutzId || "",
          selectedBrandschutzSlot || ""
        );
      }
      await writeJson(files.brandschutz, brandschutz);
    }
    const returnCategory = PHOTO_CATEGORIES.includes(req.body.returnKategorie) ? updatedTarget.category : req.body.returnKategorie;
    const target = returnCategory ? `/anhaenge?kategorie=${encodeURIComponent(returnCategory)}` : "/anhaenge";
    okOrRedirect(req, res, target, "Anhang wurde aktualisiert.");
  } catch (error) {
    fail(req, res, "/anhaenge", error);
  }
});

app.post("/anhaenge/:id/loeschen", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    const attachments = normalizeAttachments(await readJson(files.anhaenge, []));
    const target = attachments.find((entry) => entry.id === req.params.id);
    const brandschutz = target ? normalizeBrandschutz(await readJson(files.brandschutz, [])) : null;
    const nextAttachments = attachments.filter((entry) => entry.id !== req.params.id);
    let attachmentIndexWritten = false;
    let firestopIndexWritten = false;
    try {
      // Erst die Indizes aktualisieren; bei einem Dateifehler werden sie wiederhergestellt.
      await writeJson(files.anhaenge, nextAttachments);
      attachmentIndexWritten = true;
      if (target) {
        await writeJson(files.brandschutz, clearAttachmentReferencesFromBrandschutz(brandschutz, target.relativePath));
        firestopIndexWritten = true;
        await deleteAttachment(ROOT_DIR, [target], target.id, files);
      }
    } catch (error) {
      if (firestopIndexWritten) await writeJson(files.brandschutz, brandschutz).catch(() => {});
      if (attachmentIndexWritten) await writeJson(files.anhaenge, attachments).catch(() => {});
      throw error;
    }

    const targetCategory = target?.category || "Brandschutz";
    redirectWithFlash(res, `/anhaenge?kategorie=${encodeURIComponent(targetCategory)}`, "success", "Anhang wurde geloescht.");
  } catch (error) {
    fail(req, res, "/anhaenge", error);
  }
});

app.post("/anhaenge/:id/zuordnen", requireAuth, async (req, res) => {
  try {
    const files = await currentFiles(req);
    const attachments = normalizeAttachments(await readJson(files.anhaenge, []));
    const target = attachments.find((entry) => entry.id === req.params.id);
    if (!target || !target.mimeType.startsWith("image/")) {
      throw new Error("Bildanhang wurde nicht gefunden.");
    }

    const brandschutz = normalizeBrandschutz(await readJson(files.brandschutz, []));
    if (attachmentDisplayCategory(target, brandschutz) !== "Brandschottungsfotos") throw new Error("Bitte das Bild zuerst als Brandschottungsfoto einordnen.");
    const nextBrandschutz = assignAttachmentToBrandschutz(
      brandschutz,
      target.relativePath,
      req.body.brandschutzId || "",
      req.body.slot || ""
    );
    await writeJson(files.brandschutz, nextBrandschutz);
    redirectWithFlash(res, "/anhaenge", "success", "Bild wurde der Brandschottung zugeordnet.");
  } catch (error) {
    fail(req, res, "/anhaenge", error);
  }
});

app.get("/anhaenge/download", requireAuth, async (req, res, next) => {
  try {
    const files = await currentFiles(req);
    const attachments = normalizeAttachments(await readJson(files.anhaenge, []));
    const target = attachments.find((entry) => entry.id === req.query.id);
    if (!target) {
      res.status(404).render("placeholder", {
        active: "anhaenge",
        title: "Anhang nicht gefunden",
        heading: "Anhang nicht gefunden",
        text: "Der angeforderte Anhang gehoert nicht zum aktuellen Projekt."
      });
      return;
    }

    const filePath = await resolveAttachmentFile(ROOT_DIR, files, target.relativePath);
    res.download(filePath, target.fileName || target.originalName);
  } catch (error) {
    next(error);
  }
});

app.get("/anhaenge/preview", requireAuth, async (req, res, next) => {
  try {
    const files = await currentFiles(req);
    const attachments = normalizeAttachments(await readJson(files.anhaenge, []));
    const target = attachments.find((entry) => entry.id === req.query.id);
    if (!target) {
      res.status(404).send("Anhang nicht gefunden.");
      return;
    }

    // ! WICHTIG: Die Vorschau liefert nur Dateien aus der aktuellen Projektablage.
    // * INFO: safeJoin verhindert freie Serverpfade aus Benutzerinput.
    const filePath = await resolveAttachmentFile(ROOT_DIR, files, target.relativePath);
    const previewName = target.fileName || target.originalName || "anhang";
    res.type(await attachmentPreviewMime(filePath));
    res.setHeader("Content-Disposition", `inline; filename="${previewName.replace(/"/g, "")}"`);
    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => {
  res.status(404).render("placeholder", {
    active: "",
    title: "Nicht gefunden",
    heading: "Seite nicht gefunden",
    text: "Diese Route ist im edoku nicht vorhanden."
  });
});

app.use((error, req, res, _next) => {
  if (req.apiRequestId) return apiError(error, req, res, _next);
  // Parserfehler können einen vollständigen Anfragekörper einschließlich Passwörtern
  // enthalten. Nur begrenzte technische Metadaten protokollieren.
  console.error("Anfrage fehlgeschlagen:", { status: error.status || 500, code: String(error.code || error.type || "REQUEST_FAILED").slice(0, 64) });
  if (res.headersSent) return _next(error);
  const status = error.status || 500;
  const message = error.type?.startsWith("entity.") ? "Die Anfrage ist ungültig oder überschreitet die zulässige Größe."
    : error.code && !["WRITE_FAILED","READ_FAILED"].includes(error.code) ? "Die Datei konnte nicht verarbeitet werden. Bitte die Eingabe und Zugriffsrechte prüfen." : error.message || "Ein unerwarteter Fehler ist aufgetreten.";
  if ((req.headers.accept || "").includes("application/json")) return res.status(status).json({ ok: false, error: message });
  res.status(status).render("placeholder", {
    active: "",
    title: "Fehler",
    heading: "Fehler",
    text: message
  });
});

const server = app.listen(PORT, () => {
  console.log(`edoku läuft auf http://localhost:${PORT}`);
});
exportJobs.start();
systemUpdates.start().catch(()=>console.error('Automatische Update-Prüfung derzeit nicht verfügbar.'));

process.once("SIGTERM", () => server.close(async () => { await systemUpdates.stop(); await exportJobs.stop(); await audit.flush(); process.exit(0); }));
process.once("SIGINT", () => server.close(async () => { await systemUpdates.stop(); await exportJobs.stop(); await audit.flush(); process.exit(0); }));
