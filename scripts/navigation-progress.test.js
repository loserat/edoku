const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { fixture } = require('./helpers/integrationFixture');
const { setCurrentProject } = require('../services/projectArchiveService');

test('Navigationsfortschritt entspricht dem Dashboard, bleibt projektbezogen und übernimmt keine Dateien', async () => {
  const f = await fixture();
  try {
    assert.equal((await fetch(f.base + '/dashboard?view=progress', { redirect: 'manual' })).status, 302);
    const cookies = new Map();
    const browser = async (url, options = {}) => {
      const response = await fetch(f.base + url, { redirect: 'manual', ...options, headers: { Cookie: [...cookies].map(([k,v]) => k+'='+v).join('; '), ...options.headers } });
      for (const line of response.headers.getSetCookie()) { const pair=line.split(';')[0], i=pair.indexOf('='); cookies.set(pair.slice(0,i),pair.slice(i+1)); }
      return response;
    };
    const login = await (await browser('/login')).text(), csrf = login.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
    assert.equal((await browser('/login', { method:'POST', body:new URLSearchParams({ email:'alice', password:f.password, _csrf:csrf }) })).status, 302);
    const html = await (await browser('/dashboard')).text();
    const dashboard = Number(html.match(/class="completion-bar"[^>]*aria-valuenow="([0-9]+)"/)[1]);
    const link = html.match(/<a class="[^"]*nav-progress-link[\s\S]*?<\/a>/)[0];
    assert.match(link, new RegExp('aria-valuenow="'+dashboard+'"'));
    assert.ok(!link.replace(/<[^>]*>/g,'').includes('%'), 'keine sichtbare Prozentzahl im Button');
    const before = (await f.request('/projects/same')).data.data;
    const response = await browser('/dashboard?view=progress', { headers: { Accept:'application/json' } });
    assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { projectId:'same', percent:dashboard, projectDataRevision:html.match(/name="edoku-project-revision" content="([^"]+)"/)[1] });
    assert.deepEqual((await f.request('/projects/same')).data.data, before);
    const otherPage = await (await browser('/geraetelisten')).text();
    assert.match(otherPage, /data-nav-progress data-project-id="same"/);
    const project = await f.request('/projects/same');
    const changed = await f.request('/projects/same', { method:'PATCH', headers:{'If-Match':project.etag}, body:{ projektnummer:'SYNTHETIC', auftraggeber:'Fiktiv', liegenschaft:'Synthetisch', baumassnahme:'Test' } });
    assert.equal(changed.status,200);
    const updated = await (await browser('/dashboard?view=progress')).json();
    assert.ok(updated.percent > dashboard, 'Projektänderung umgeht den kurzen Zwischenspeicher sofort');
    await setCurrentProject(f.root, path.join(f.root,'data'), 'alice', 'second');
    const switched = await (await browser('/dashboard?view=progress')).json();
    assert.equal(switched.projectId, 'second');
    for (const table of ['document_proposals','document_review_views']) {
      if (f.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)) assert.equal(f.db.prepare('SELECT count(*) n FROM '+table).get().n, 0);
    }
  } finally { await f.cleanup(); }
});
