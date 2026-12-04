const path = require('node:path');
const { readJson } = require('../../services/jsonService');
const { mergeSystemSettings, DEFAULT_SYSTEM_SETTINGS } = require('../../services/settingsService');
const { ensureCurrentProject, listProjects, getCurrentDataFiles } = require('../../services/projectArchiveService');
const projectStore = require('../../services/projectDataStoreService');
const { bindProjectScope, legacyOutputStatus } = require('../../services/projectService');

// Shared GUI context stays independent from route registration and preserves all guards.
function createGuiContext({ root: ROOT_DIR, configDir: CONFIG_DIR, dataDir: DATA_DIR, flashFromQuery }) {
  return async (req, res, next) => {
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
  };
}
module.exports = { createGuiContext };
