const { pageView, validateEdit, rowToken, LARGE_LIST_THRESHOLD } = require('../../services/deviceListEditorService');
const { createIntegrationService } = require('../../services/integrationService');

function registerDeviceEditor(app, { root, requireAuth, currentFiles, readJson }) {
  const integration = createIntegrationService(root);
  const auth = req => ({ user: req.user, token: { projectIds: null } });
  app.post('/geraetelisten/position', requireAuth, async (req, res, next) => {
    try {
      const files = await currentFiles(req), lists = await readJson(files.geraetelisten, []);
      const edit = validateEdit(lists, req.body);
      const revision = res.locals.projectDataRevision;
      const row = Object.keys(edit.patch).length ? await integration.changePosition(auth(req), res.locals.currentProjectId, edit.listId, edit.position, '"' + revision + '"', edit.patch) : edit.original;
      if (req.get('Accept')?.includes('application/json')) return res.json({ ok: true, rowToken: rowToken(edit.listId, row), message: 'Position gespeichert.' });
      res.redirect(pageView(lists, { liste: edit.listId, q: req.body.q, seite: req.body.seite }).href());
    } catch (error) { next(error); }
  });
  app.post('/geraetelisten/position/neu', requireAuth, async (req, res, next) => {
    try {
      const files = await currentFiles(req), lists = await readJson(files.geraetelisten, []), list = lists.find(item => item.id === req.body.listId);
      if (!list) throw Object.assign(new Error('Geräteliste wurde nicht gefunden.'), { status: 404 });
      const row = await integration.changePosition(auth(req), res.locals.currentProjectId, list.id, null, '"' + res.locals.projectDataRevision + '"', { beschreibung: '' });
      const updated = await readJson(files.geraetelisten, []);
      res.redirect(pageView(updated, { liste: list.id, seite: Math.ceil(((list.positionen?.length || 0) + 1) / 50) }).href() + '#position-' + row.pos);
    } catch (error) { next(error); }
  });
}
module.exports = { registerDeviceEditor, pageView, LARGE_LIST_THRESHOLD };
