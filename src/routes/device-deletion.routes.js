const crypto = require('node:crypto');
const { connection } = require('../../services/dbService');
const { createIntegrationService, parse, fault } = require('../../services/integrationService');
const { createItemDeletionService } = require('../../services/itemDeletionService');
const { createIdempotencyService } = require('../../services/idempotencyService');
const { target, deletionInput, confirmation } = require('../api/deletionSchemas');
const { id } = require('../api/schemas');
const { commitProjectData } = require('../../services/projectDataStoreService');
const wrap = handler => (req, res, next) => Promise.resolve().then(() => handler(req, res)).catch(next);

function registerDeviceDeletion(app, { root, requireAuth, exportJobs, checkStorage }) {
  const integration = createIntegrationService(root), db = connection();
  const trash = createItemDeletionService(root, { checkStorage }), operations = createIdempotencyService(db);
  function context(req, res) {
    const actor = req.user, projectId = res.locals.currentProjectId;
    const owner = require('../../services/tenantService').resolveProject(actor.id, projectId);
    if (!owner || owner.status === 'geloescht') throw fault('Bitte zuerst ein Projekt öffnen.', 409, 'ACTIVE_PROJECT_REQUIRED');
    return { projectId, auth: { actorUser: actor, user: { ...actor, id: owner.userId }, token: { projectIds: null } } };
  }
  const selected = input => parse(target, { kind: 'device', listId: input.listId, position: Number(input.position) });
  const back = target => '/geraetelisten?' + new URLSearchParams({ ansicht: 'seiten', liste: target.listId });
  app.get('/geraetelisten/position/loeschen', requireAuth, wrap(async (req, res) => {
    const { auth, projectId } = context(req, res), chosen = selected(req.query);
    const preview = await trash.preview(auth, projectId, chosen);
    res.render('deviceDeletion', { active: 'geraetelisten', preview, back: back(chosen), requestId: crypto.randomUUID(), editable: req.user.role !== 'viewer' });
  }));
  app.post('/geraetelisten/position/loeschen', requireAuth, wrap(async (req, res) => {
    const { auth, projectId } = context(req, res), chosen = selected(req.body);
    if (req.user.role === 'viewer') throw fault('Nur Lesezugriff.', 403, 'FORBIDDEN');
    const input = parse(deletionInput, { confirm: req.body.confirm === 'yes', previewCheckpoint: req.body.previewCheckpoint,
      reason: req.body.reason, evidence: { sourceLabel: 'Manuelle Bestätigung in der Geräteliste', sourceQuote: 'Geräteposition ' + chosen.listId + ' / ' + chosen.position + ' löschen.' } });
    await exportJobs.withProjectPaused(auth.user.id, projectId, () => operations.run({ userId: req.user.id, key: req.body.requestId,
      operation: 'item.delete', request: { projectId, target: chosen, input } }, async (operationId, complete) => {
      const result = await trash.remove(auth, projectId, chosen, '"' + res.locals.projectDataRevision + '"', input, 'del_' + operationId.slice(3), complete);
      // Commit the row, trash event and idempotent receipt together, before the GUI response.
      commitProjectData(); return result;
    }));
    res.redirect(back(chosen) + '&success=' + encodeURIComponent('Position in den Papierkorb verschoben. Dateien und bisherige Freigaben bleiben erhalten.'));
  }));
  app.get('/geraetelisten/papierkorb', requireAuth, wrap(async (req, res) => {
    const { auth, projectId } = context(req, res), offset = Number(req.query.offset || 0);
    if (!Number.isSafeInteger(offset) || offset < 0) throw fault('Ungültige Seite.', 400, 'INVALID_PAGE');
    const page = trash.list(auth, projectId, { limit: 20, offset });
    res.render('deviceTrash', { active: 'geraetelisten', page, requestId: () => crypto.randomUUID(), editable: req.user.role !== 'viewer' });
  }));
  app.post('/geraetelisten/papierkorb/:deletionId/wiederherstellen', requireAuth, wrap(async (req, res) => {
    const { auth, projectId } = context(req, res), deletionId = parse(id, req.params.deletionId);
    if (req.user.role === 'viewer') throw fault('Nur Lesezugriff.', 403, 'FORBIDDEN');
    const entry = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='project_item_deletions'").get()
      && db.prepare("SELECT id FROM project_item_deletions WHERE id=? AND user_id=? AND project_id=? AND kind='device'").get(deletionId, auth.user.id, projectId);
    if (!entry) throw fault('Geräteposition nicht im Papierkorb gefunden.', 404, 'NOT_FOUND');
    const input = parse(confirmation, { confirm: req.body.confirm === 'yes', reason: 'Geräteposition über den Papierkorb wiederherstellen.',
      evidence: { sourceLabel: 'Manuelle Bestätigung im Projektpapierkorb', sourceQuote: 'Geräteposition aus dem Papierkorb wiederherstellen: ' + deletionId } });
    await exportJobs.withProjectPaused(auth.user.id, projectId, () => operations.run({ userId: req.user.id, key: req.body.requestId,
      operation: 'item.restore', request: { projectId, deletionId, input } }, async (_operationId, complete) => {
      const result = await trash.restore(auth, projectId, deletionId, '"' + res.locals.projectDataRevision + '"', input, complete);
      commitProjectData(); return result;
    }));
    res.redirect('/geraetelisten/papierkorb?success=' + encodeURIComponent('Geräteposition wiederhergestellt.'));
  }));
}
module.exports = { registerDeviceDeletion };
