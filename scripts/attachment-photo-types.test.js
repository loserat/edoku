const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path');
const { fixture, mcpClient } = require('./helpers/integrationFixture');
const { writeJson } = require('../services/jsonService');
const { dataFilesForProject } = require('../services/projectArchiveService');
const { attachmentDisplayCategory, resolveAttachmentFile } = require('../services/attachmentService');

test('Fotoarten: Bestandsbezüge lesend trennen, GUI umordnen und API/MCP-Bezüge erhalten', async () => {
  let originalRows, originalFire;
  const f = await fixture({ setup: async ({ root }) => {
    const files = dataFilesForProject(root, 'alice', 'same');
    const folder = path.join(path.dirname(files.dataDir), 'anhaenge');
    await fs.mkdir(folder, { recursive: true });
    const image = await fs.readFile(path.join(__dirname, '../public/img/icons/edoku-icon-192.png'));
    originalRows = ['normal', 'linked', 'fire'].map(id => ({
      id, title: 'Testbild ' + id, category: id === 'fire' ? 'Brandschottungsfotos' : 'Fotos',
      mimeType: 'image/png', relativePath: 'anhaenge/' + id + '.png', fileName: id + '.png', originalName: id + '.png', size: image.length,
      export: true
    }));
    for (const row of originalRows) await fs.writeFile(path.join(folder, row.fileName), image);
    originalFire = [
      { id: 'schott', aktiv: true, raum: 'Nur Test', foto_vorher: originalRows[1].relativePath, foto_nachher: '', custom: { keep: true } },
      { id: 'schott2', aktiv: false, foto_vorher: originalRows[1].relativePath, foto_nachher: '' }
    ];
    await writeJson(files.anhaenge, originalRows); await writeJson(files.brandschutz, originalFire);
  }});
  const stored = name => JSON.parse(f.db.prepare('SELECT payload FROM project_documents WHERE user_id=? AND project_id=? AND name=?').get('alice', 'same', name + '.json').payload);
  const cookies = new Map(); let csrf, revision;
  async function gui(url, options = {}) {
    const response = await fetch(f.base + url, { redirect: 'manual', ...options, headers: { Cookie: [...cookies].map(([k,v]) => k + '=' + v).join('; '), ...options.headers } });
    for (const line of response.headers.getSetCookie()) { const [k, ...rest] = line.split(';')[0].split('='); cookies.set(k, rest.join('=')); }
    return response;
  }
  async function page(url) {
    const response = await gui(url); assert.equal(response.status, 200); const html = await response.text();
    csrf = html.match(/name="csrf-token" content="([a-f0-9]+)"/)?.[1] || csrf;
    revision = html.match(/name="edoku-project-revision" content="([^"]*)"/)?.[1] || '';
    return html;
  }
  async function post(url, fields) {
    return gui(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ _csrf: csrf, _projectRevision: revision, ...fields }) });
  }
  try {
    await page('/login'); assert.equal((await post('/login', { email: 'alice', password: f.password })).status, 302);
    const normal = await page('/anhaenge?kategorie=Fotos');
    const fire = await page('/anhaenge?kategorie=Brandschottungsfotos');
    assert.match(normal, /data-attachment-modal="normal"/); assert.doesNotMatch(normal, /data-attachment-modal="linked"/);
    assert.match(normal, /data-attachment-firestop-assignment hidden/);
    assert.match(fire, /data-attachment-modal="linked"/); assert.match(fire, /data-attachment-modal="fire"/);
    assert.doesNotMatch(fire, /data-attachment-modal="normal"/);
    assert.deepEqual(stored('anhaenge'), originalRows); assert.deepEqual(stored('brandschutz'), originalFire);
    assert.equal(attachmentDisplayCategory({ ...originalRows[0], category: 'Brandschutz' }), 'Brandschottungsfotos');

    const login = await f.request('/projects/same');
    const denied = await f.request('/projects/same/attachments/linked', { method: 'PATCH', headers: { 'If-Match': login.etag }, body: { category: 'Fotos' } });
    assert.equal(denied.status, 409); assert.deepEqual(stored('anhaenge'), originalRows); assert.deepEqual(stored('brandschutz'), originalFire);

    await page('/anhaenge?kategorie=Fotos');
    const moved = await post('/anhaenge/normal/aktualisieren', { category: 'Brandschottungsfotos', returnKategorie: 'Fotos', title: 'Normales Testbild umsortiert' });
    assert.equal(moved.status, 302); assert.match(moved.headers.get('location'), /kategorie=Brandschottungsfotos/);
    assert.equal(stored('anhaenge').find(e => e.id === 'normal').category, 'Brandschottungsfotos');
    assert.deepEqual(stored('brandschutz'), originalFire);

    // Ein unverändert gewählter Altbezug darf weitere historische Bezüge nicht entfernen.
    await page('/anhaenge?kategorie=Brandschottungsfotos');
    assert.equal((await post('/anhaenge/linked/aktualisieren', {
      category: 'Brandschottungsfotos', title: 'Schottbild bearbeitet', returnKategorie: 'Brandschottungsfotos', brandschutzSlot: 'schott|foto_vorher'
    })).status, 302);
    const guiLinked = stored('anhaenge').find(e => e.id === 'linked');
    assert.ok(stored('brandschutz').every(e => e.foto_vorher === guiLinked.relativePath));
    assert.deepEqual(stored('brandschutz')[0].custom, { keep: true });

    // Wirklicher MCP-Aufruf: neue Kategorie ist im Schema verfügbar, bestehender Fotobezug folgt dem neuen Pfad.
    const client = mcpClient(f.base, f.key.token, true);
    try {
      await client.initialize();
      const current = await f.request('/projects/same');
      const result = await client.rpc('tools/call', { name: 'edoku_patch_attachment', arguments: { projectId: 'same', attachmentId: 'linked', etag: current.etag, changes: { category: 'Brandschottungsfotos', title: 'Schottfoto korrigiert' } } });
      assert.ok(!result.error && !result.result?.isError, JSON.stringify(result));
    } finally { await client.close(); }
    const linked = stored('anhaenge').find(e => e.id === 'linked');
    assert.equal(linked.category, 'Brandschottungsfotos'); assert.equal(stored('brandschutz')[0].foto_vorher, linked.relativePath);
    assert.ok(stored('brandschutz').every(e => e.foto_vorher === linked.relativePath));
    assert.deepEqual(stored('brandschutz')[0].custom, { keep: true });
    assert.equal(stored('brandschutz')[0].raum, 'Nur Test'); assert.equal(linked.export, true);
    assert.ok((await fs.stat(await resolveAttachmentFile(f.root, dataFilesForProject(f.root, 'alice', 'same'), linked.relativePath))).isFile());
  } finally { await f.cleanup(); }
});
