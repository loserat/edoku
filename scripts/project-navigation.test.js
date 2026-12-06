const test = require('node:test'), assert = require('node:assert/strict');
const { fixture } = require('./helpers/integrationFixture');
const { dataFilesForProject } = require('../services/projectArchiveService');
const { writeJson } = require('../services/jsonService');

const area = 'Elektroinstallation / DIN VDE 0100';
class Browser {
  constructor(base) { this.base = base; this.cookies = new Map(); this.csrf = ''; }
  async request(route, fields, extraHeaders = {}) {
    const response = await fetch(this.base + route, { redirect: 'manual', method: fields ? 'POST' : 'GET', headers: {
      Cookie: [...this.cookies].map(([key, value]) => key + '=' + value).join('; '),
      ...(fields ? { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } : {}), ...extraHeaders
    }, body: fields ? new URLSearchParams({ _csrf: this.csrf, ...fields }) : undefined });
    for (const raw of response.headers.getSetCookie()) {
      const pair = raw.split(';')[0], index = pair.indexOf('=');
      this.cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }
    const html = await response.text(), token = html.match(/name="csrf-token" content="([a-f0-9]+)"/);
    if (token) this.csrf = token[1];
    return { status: response.status, location: response.headers.get('location'), html };
  }
  async login(user, password) {
    await this.request('/login');
    assert.equal((await this.request('/login', { email: user, password })).status, 302);
  }
}
const revision = html => html.match(/name="edoku-project-revision" content="([^"]+)"/)?.[1];
const forms = html => html.match(/<form\b[\s\S]*?<\/form>/g) || [];
const projectSnapshot = f => ({
  projects: f.db.prepare('SELECT * FROM projects ORDER BY user_id,id').all(),
  documents: f.db.prepare('SELECT * FROM project_documents ORDER BY user_id,project_id,name').all(),
  revisions: f.db.prepare('SELECT * FROM project_data_revisions ORDER BY user_id,project_id').all()
});

test('Projektverwaltung vereint Stammdaten und Leistungsbereiche und schützt Projektwechsel', async t => {
  const f = await fixture({ setup: async ({ root }) => {
    for (const project of ['same', 'second']) await writeJson(dataFilesForProject(root, 'alice', project).leistungsbereiche, { optionen: [area], aktiv: [] });
  } });
  try {
    const b = new Browser(f.base); await b.login('alice', f.password);
    await t.test('Gemeinsame Bearbeitung und schlanke Projektauswahl; alte Direktlinks bleiben nutzbar', async () => {
      for (const route of ['/projekte?ansicht=projekt', '/projekt', '/leistungsbereiche']) {
        const page = await b.request(route); assert.equal(page.status, 200, route);
        const sidebar = page.html.match(/<nav class="section-tabs project-selection-tabs"[\s\S]*?<\/nav>/)?.[0];
        assert.ok(sidebar, route + ': Projektauswahl fehlt');
        assert.equal(forms(sidebar).length, 2);
        for (const id of ['same', 'second']) assert.match(sidebar, new RegExp('action="/projekte/' + id + '/oeffnen"'));
        assert.match(sidebar, /href="\/projekte\?neu=1"/);
        assert.match(sidebar, /href="\/projekte\?ansicht=projekt#projekt-archiv"/);
        assert.match(sidebar, /href="\/projektarchiv"/);
        assert.doesNotMatch(sidebar, /href="\/(?:projekt|leistungsbereiche|systemauswahl)"/);
        const token = revision(page.html); assert.match(token, /^same:\d+$/);
        for (const form of forms(page.html).filter(form => /method="post"/.test(form))) {
          assert.match(form, new RegExp('name="_csrf" value="' + b.csrf + '"'));
          if (/data-project-lifecycle[ >]/.test(form)) {
            const target = form.match(/action="\/projekte\/([^/]+)\/(?:archivieren|reaktivieren)"/)[1];
            const version = f.db.prepare("SELECT version FROM project_data_revisions WHERE user_id='alice' AND project_id=?").get(target).version;
            assert.match(form, new RegExp('name="_targetRevision" value="' + target + ':' + version + '"'));
            assert.match(form, /name="_projectOwnerId" value="alice"/);
            assert.match(form, /name="_projectTenantId" value="tenant_[a-f0-9]+"/);
          } else {
            assert.match(form, new RegExp('name="_projectRevision" value="' + token + '"'));
          }
        }
        if (route === '/projekte?ansicht=projekt') {
          const master = forms(page.html).find(form => /action="\/projekt"/.test(form));
          const areas = forms(page.html).find(form => /action="\/leistungsbereiche"/.test(form));
          assert.match(master, /data-autosave/); assert.match(master, /name="projektname" value="alice same"/);
          assert.match(master, /name="auftraggeber"/); assert.match(master, /name="stockwerkePreset"/);
          assert.match(areas, /data-autosave/); assert.match(areas, /name="leistungsbereiche"/);
          assert.match(areas, /Elektroinstallation \/ DIN VDE 0100/);
        }
      }
    });
    await t.test('Neuanlage über GET zeigt nur das Namensformular und erhält den Bestand', async () => {
      const before = projectSnapshot(f);
      for (let i = 0; i < 2; i++) {
        const page = await b.request('/projekte?neu=1'); assert.equal(page.status, 200);
        assert.match(page.html, /Neues Projekt anlegen/); assert.match(page.html, /<form action="\/projekte" method="post"/);
        assert.match(page.html, /name="projektname" required/); assert.doesNotMatch(page.html, /name="projektname"[^>]*value="alice same"/);
      }
      assert.deepEqual(projectSnapshot(f), before);
      assert.equal(f.db.prepare("SELECT current_project_id FROM users WHERE id='alice'").get().current_project_id, 'same');
    });
    await t.test('Beide Formulare speichern nacheinander; fehlender Schutz und alte Projektversionen werden abgewiesen', async () => {
      let page = await b.request('/projekte'), currentRevision = revision(page.html);
      const before = projectSnapshot(f);
      for (const route of ['/projekt', '/leistungsbereiche']) {
        assert.equal((await b.request(route, { _csrf: '', _projectRevision: currentRevision })).status, 403, route);
        assert.equal((await b.request(route, {})).status, 409, route);
      }
      assert.deepEqual(projectSnapshot(f), before);
      const otherBefore = f.db.prepare("SELECT * FROM project_documents WHERE user_id='alice' AND project_id='second' ORDER BY name").all();
      let saved = await b.request('/projekt', { _projectRevision: currentRevision, projektname: 'Synthetische GUI-Prüfung', auftraggeber: 'Fiktiver Auftraggeber' });
      assert.equal(saved.status, 200); assert.equal(JSON.parse(saved.html).ok, true);
      currentRevision = JSON.parse(saved.html).projectDataRevision; assert.notEqual(currentRevision, revision(page.html));
      saved = await b.request('/leistungsbereiche', { _projectRevision: currentRevision, leistungsbereiche: area });
      assert.equal(saved.status, 200); assert.equal(JSON.parse(saved.html).ok, true);
      assert.deepEqual(f.db.prepare("SELECT * FROM project_documents WHERE user_id='alice' AND project_id='second' ORDER BY name").all(), otherBefore);
      const own = name => JSON.parse(f.db.prepare("SELECT payload FROM project_documents WHERE user_id='alice' AND project_id='same' AND name=?").get(name).payload);
      assert.equal(own('projekt.json').auftraggeber, 'Fiktiver Auftraggeber'); assert.deepEqual(own('leistungsbereiche.json').aktiv, [area]);
      page = await b.request('/projekte'); const oldRevision = revision(page.html);
      const switchResult = await b.request('/projekte/second/oeffnen', { _projectRevision: oldRevision });
      assert.equal(switchResult.status, 302); assert.ok(!switchResult.location.includes('error='));
      const switched = await b.request('/projekte?ansicht=projekt'); assert.match(revision(switched.html), /^second:\d+$/);
      assert.match(switched.html, /name="projektname" value="alice second"/);
      const switchedBefore = projectSnapshot(f);
      assert.equal((await b.request('/projekt', { _projectRevision: oldRevision, projektname: 'DARF NICHT GESPEICHERT WERDEN' })).status, 409);
      assert.equal((await b.request('/leistungsbereiche', { _projectRevision: oldRevision, leistungsbereiche: area })).status, 409);
      assert.deepEqual(projectSnapshot(f), switchedBefore);
    });
    await t.test('Werkseinstellungen sind ausschließlich ein Admin-Link zur Vorschau; GET setzt nichts zurück', async () => {
      const before = projectSnapshot(f), page = await b.request('/einstellungen'); assert.equal(page.status, 200);
      const entry = page.html.match(/<div class="system-reset-entry">[\s\S]*?<\/a><\/div>/)?.[0];
      assert.ok(entry); assert.match(entry, /<a class="system-reset-button" href="\/einstellungen\/werkseinstellungen"/);
      assert.doesNotMatch(entry, /<form|<button|method="post"/);
      const preview = await b.request('/einstellungen/werkseinstellungen'); assert.equal(preview.status, 200);
      assert.deepEqual(projectSnapshot(f), before);
      const viewer = new Browser(f.base); await viewer.login('viewer', f.password);
      const viewerPage = await viewer.request('/einstellungen'); assert.equal(viewerPage.status, 200);
      assert.doesNotMatch(viewerPage.html, /class="system-reset-(?:entry|button)"/);
      assert.equal((await viewer.request('/einstellungen/werkseinstellungen')).status, 403);
      assert.deepEqual(projectSnapshot(f), before);
    });
  } finally { await f.cleanup(); }
});
