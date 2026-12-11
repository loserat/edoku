const crypto = require('node:crypto');
const { requireAuth } = require('../../services/authService');
const { readJson, writeJson } = require('../../services/jsonService');
const store = require('../../services/projectDataStoreService');
const bk = require('../../services/betriebskarteiService');
const { renderBetriebskartei } = require('../../services/betriebskarteiPdfService');
const { buildDocumentationPlan } = require('../../services/documentationPlanService');
const { createDocumentAssistantService } = require('../../services/documentAssistantService');
const { createStorageBudget } = require('../../services/storageBudgetService');
const pending = new Map();
const wrap = work => (req, res, next) => Promise.resolve().then(() => work(req, res)).catch(next);

function registerBetriebskarteienRoutes(app, { ROOT_DIR, currentFiles, loadCurrent }) {
  function context(workspace, kind) {
    if (!['bk01', 'bk02'].includes(kind)) throw Object.assign(new Error('Bitte BK01 oder BK02 auswählen.'), { status: 400 });
    const plan = buildDocumentationPlan(workspace.matrix, workspace.geraetelisten, workspace.anhaenge, workspace.leistungsbereiche, workspace.projekt);
    const options = bk.targets(workspace.matrix, plan).filter(entry => entry.kind === kind);
    if (options.length !== 1) throw Object.assign(new Error('BK01/BK02 ist nicht eindeutig aktiv. Bitte die Dokumentenmatrix prüfen.'), { status: 409 });
    const data = bk.dataForProject(workspace.projekt), target = options[0], description = bk.descriptionReference(plan, workspace.matrix);
    return { data, target, description, version: bk.contentVersion(data, kind, target, description, workspace.projekt) };
  }
  app.get('/projekt/betriebskarteien', requireAuth, wrap(async (req, res) => {
    const workspace = await loadCurrent(req);
    const plan = buildDocumentationPlan(workspace.matrix, workspace.geraetelisten, workspace.anhaenge, workspace.leistungsbereiche, workspace.projekt);
    res.render('betriebskarteien', { active: 'projekt', projekt: workspace.projekt, bkData: bk.dataForProject(workspace.projekt), commonFields: bk.COMMON_FIELDS, assetFields: bk.ASSET_FIELDS, taskFields: bk.TASK_FIELDS, bkTargets: bk.targets(workspace.matrix, plan), bkDescription: bk.descriptionReference(plan, workspace.matrix) });
  }));
  app.post('/projekt/betriebskarteien', requireAuth, wrap(async (req, res) => {
    const files = await currentFiles(req), project = await readJson(files.projekt, {});
    let payload;
    try { payload = typeof req.body.data === 'string' ? JSON.parse(req.body.data) : req.body.data; }
    catch { throw Object.assign(new Error('Die Betriebskarteien konnten nicht gelesen werden.'), { status: 400 }); }
    const data = bk.parseBetriebskarteien(payload);
    await writeJson(files.projekt, { ...project, betriebskarteien: data });
    res.json({ ok: true, message: 'Betriebskarteien gespeichert.' });
  }));
  app.post('/projekt/betriebskarteien/einrichten', requireAuth, wrap(async (req, res) => {
    const files = await currentFiles(req), matrix = await readJson(files.dokumentenmatrix, []);
    await writeJson(files.dokumentenmatrix, bk.configureTargets(matrix));
    res.json({ ok: true, message: 'BK01 und BK02 sind eingerichtet. Bestehende Kapitel und Originale bleiben erhalten.' });
  }));
  app.get('/projekt/betriebskarteien/vorschau', requireAuth, wrap(async (req, res) => {
    const workspace = await loadCurrent(req), kind = req.query.art;
    const { data, target, description } = context(workspace, kind);
    const bytes = await renderBetriebskartei({ data, kind, project: workspace.projekt, chapter: target.chapter, description });
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${kind.toUpperCase()}.pdf"`, 'Cache-Control': 'no-store' }).send(bytes);
  }));
  app.post('/projekt/betriebskarteien/vorschlagen', requireAuth, wrap(async (req, res) => {
    const workspace = await loadCurrent(req), kind = req.body.art;
    const { data, target, description, version } = context(workspace, kind);
    bk.assertPrintable(data);
    const files = workspace.files, owner = files.userId, projectId = files.projectId;
    const key = `${ROOT_DIR}:${owner}:${projectId}:${target.id}:${version}`;
    const work = async () => {
      const service = createDocumentAssistantService(ROOT_DIR, { checkStorage: createStorageBudget(ROOT_DIR) });
      const existing = workspace.anhaenge.find(entry => entry.matrixDocumentId === target.id && entry.export !== false && entry.assistantProvenance?.documentRevision === version);
      if (existing) return { ok: true, message: 'Diese Fassung ist bereits übernommen. Es wurde kein neuer Vorschlag angelegt.' };
      const jobId = 'job_bk_' + crypto.createHash('sha256').update(`${owner}:${projectId}`).digest('hex').slice(0, 24);
      const instruction = 'BK01 und BK02 einzeln prüfen. Anlagenzuordnung und Angaben anhand der gespeicherten Betriebskarteien kontrollieren.';
      const jobs = service.list(owner, projectId);
      let job = jobs.find(entry => entry.status !== 'closed' && (entry.id === jobId || entry.instruction === instruction));
      // Closed jobs stay closed. A new explicit generation gets a separate review job.
      if (!job) job = service.create(owner, projectId, { instruction }, jobs.some(entry=>entry.id===jobId) ? {} : { jobId });
      const same = service.get(owner, job.id).documents.find(entry => entry.state === 'pending' && entry.documentRevision === version && entry.matrixDocumentId === target.id);
      if (same) return { ok: true, message: 'Diese Fassung wartet bereits unter Dateien prüfen auf deine Einzelprüfung.' };
      const revision = store.projectDataRevision(ROOT_DIR, owner, projectId);
      const bytes = await renderBetriebskartei({ data, kind, project: workspace.projekt, chapter: target.chapter, description });
      store.assertProjectRevision(ROOT_DIR, owner, projectId, revision);
      await service.propose(owner, job.id, { title: kind === 'bk01' ? 'BK01 – Bestandsliste betriebstechnischer Anlagen' : 'BK02 – Anlagenbeschreibung', category: bk.CATEGORY, matrixDocumentId: target.id, documentRevision: version, sourceLabel: 'Gespeicherte projektbezogene Betriebskarteien', reason: 'Aus gemeinsamen Eingaben erstellt. Angaben und Anlagenzuordnung einzeln prüfen; keine Bestätigung durchgeführter Prüfungen.' }, { originalName: `${kind.toUpperCase()}_${version.slice(0, 8)}.pdf`, buffer: bytes });
      return { ok: true, message: `${kind.toUpperCase()} liegt als fertige PDF unter Dateien prüfen. Bestehende Originale bleiben bis zur neuen Einzelentscheidung erhalten.` };
    };
    if (!pending.has(key)) pending.set(key, work().finally(() => pending.delete(key)));
    res.json({ ...await pending.get(key), reviewUrl: '/assistent?ansicht=dateien' });
  }));
}
module.exports = { registerBetriebskarteienRoutes };
