const store = require('./projectDataStoreService');
const tenants = require('./tenantService');
const { getUserById } = require('./dbService');

const failure = (message, status) => Object.assign(new Error(message), { status });
const transitions = { archivieren: { from:'aktiv', to:'archiviert' }, reaktivieren: { from:'archiviert', to:'aktiv' } };

// Reuse the validated request snapshots already read for the project list.
// The owner and tenant are explicit: project IDs alone are not globally unique.
function withStatusControls(root, projects) {
  const counts = new Map();
  for (const project of projects) if(project.status !== 'geloescht') counts.set(project.id, (counts.get(project.id) || 0) + 1);
  return projects.map(project => ({ ...project,
    statusRevision: counts.get(project.id) === 1 && ['aktiv','archiviert'].includes(project.status)
      ? store.projectDataRevision(root, project.userId, project.id) : ''
  }));
}

async function changeStatus(root, actorId, projectId, operation, input) {
  const actor = getUserById(actorId);
  if (!actor || actor.status !== 'active' || actor.role === 'viewer') throw failure('Dieses Konto darf keine Projekte archivieren oder aktivieren.', 403);
  const transition = transitions[operation];
  if (!transition) throw failure('Ungültige Projektaktion.', 400);
  let project;
  try { project = tenants.resolveProject(actorId, projectId); }
  catch(error) { if(error.status === 404) throw failure('Kein Zugriff auf dieses Projekt.',403); throw error; }
  if (input?._projectOwnerId !== project.userId || input?._projectTenantId !== project.tenantId) throw failure('Die Projektzuordnung wurde geändert. Bitte die Projektliste neu laden.',409);
  if (typeof input?._targetRevision !== 'string' || !input._targetRevision) throw failure('Der Projektstand fehlt. Bitte die Projektliste neu laden.',428);
  return store.withProjectDataTransaction(() => {
    store.assertProjectRevision(root, project.userId, project.id, input._targetRevision);
    const revision = store.projectDataRevision(root, project.userId, project.id);
    if (!revision) throw failure('Statusänderungen benötigen den aktivierten Projektspeicher.',409);
    if (revision !== input._targetRevision || project.status !== transition.from) throw failure('Der Projektstand oder Archivstatus wurde inzwischen geändert. Bitte die Projektliste neu laden.',409);
    if (!store.writeProjectMetadata(root, project.userId, project.id, { status:transition.to, updatedAt:new Date().toISOString() })) throw failure('Der Projektstatus konnte nicht sicher gespeichert werden.',409);
    store.onProjectDataCommit(() => {
      const currentActor = getUserById(actorId), current = tenants.resolveProject(actorId, project.id);
      if (!currentActor || currentActor.status !== 'active' || currentActor.role === 'viewer' || current.userId !== project.userId || current.tenantId !== project.tenantId) throw failure('Die Projektberechtigung wurde geändert. Bitte die Projektliste neu laden.',403);
    });
    return { projectId:project.id, status:transition.to };
  });
}
module.exports = { withStatusControls, changeStatus };
