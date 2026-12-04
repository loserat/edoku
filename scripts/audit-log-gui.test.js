const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const ejs = require('ejs');

const file = path.join(__dirname, '../views/audit.ejs');
async function render(events, auditError = '', locals = {}) {
  return ejs.render(await fs.readFile(file, 'utf8'), { events, auditError, user: { role: 'systemadmin' }, ...locals }, { filename: file, includer: () => ({ template: ' ' }) });
}

test('Log zeigt alle Ereignisse unverändert, behandelt unbekannte Zustände und escaped Inhalte in Liste und Detaildaten', async () => {
  const event = { time:'2026-12-03T13:14:15.000Z', event:'settings.change', label:'Einstellung <script>alert("test")</script>', actorName:'Künstlicher <Admin>', projectId:'synthetic_project_id', requestId:'synthetic_request_id', outcome:'success', resultLabel:'Erfolgreich', status:200 };
  const events = [event, {...event,outcome:'interrupted',label:'Unterbrochener Versuch'}, {...event,time:'keine Zeit',outcome:'unexpected',resultLabel:''}];
  const before = JSON.stringify(events), html = await render(events);
  assert.equal((html.match(/data-log-row /g) || []).length,3);
  assert.equal(JSON.stringify(events),before);
  assert.match(html,/&lt;script&gt;alert\(&#34;test&#34;\)&lt;\/script&gt;/);
  assert.doesNotMatch(html,/<script>alert/);
  assert.match(html,/Künstlicher &lt;Admin&gt;/);
  assert.match(html,/data-log-outcome="interrupted"/);assert.match(html,/data-log-outcome="unknown"/);
  assert.match(html,/Zeitangabe fehlt/);assert.match(html,/>Unbekannt<\/span>/);
  const visible = html.split('<tbody>')[1].split('</tbody>')[0].replace(/<[^>]*>/g,'');
  assert.doesNotMatch(visible,/synthetic_project_id|synthetic_request_id/);
  assert.match(html,/data-log-project="synthetic_project_id"/);assert.match(html,/data-log-request="synthetic_request_id"/);
  assert.doesNotMatch(html,/<details|<summary/);
  for (const form of html.match(/<form\b[^>]*>/g) || []) assert.match(form,/method=[\"']get[\"']/i,'Logformulare dürfen nur lesende GET-Filter sein');
  assert.doesNotMatch(html,/<(?:button|input)[^>]*(?:formaction|name)=[\"'][^\"']*(?:delete|remove|reset|clear)/i);
  assert.match(html,/data-log-dialog aria-labelledby="log-detail-title"/);
});

test('Leeres und nicht lesbares Log sind getrennt erkennbar, ohne Ereignisse zu erfinden', async () => {
  const empty = await render([]), failed = await render([],'Künstlicher Lesefehler');
  assert.match(empty,/Noch keine Einträge/);assert.doesNotMatch(empty,/data-log-row /);
  assert.match(failed,/role="alert">Künstlicher Lesefehler/);
  assert.match(failed,/Log derzeit nicht verfügbar/);assert.match(failed,/Protokolldaten bleiben erhalten/);
  assert.doesNotMatch(failed,/data-log-row /);
});


test('Serverfilter bleiben lesend, Auswahl und Seitenverweise werden unverändert und escaped dargestellt', async () => {
  const html = await render([], '', {
    logFilters: { q: '<synthetic> & needle', outcome: 'warning', group: 'projects', actor: 'alice', period: '7d', before: 'a'.repeat(64), after: '' },
    logGroups: [['all', 'Alle Bereiche'], ['projects', 'Projekte']],
    logOutcomes: [['all', 'Alle'], ['warning', 'Hinweise']],
    logActors: [{ id: 'alice', name: 'Alice <synthetic>' }],
    logPage: { total: 250, start: 51, end: 100, newestUrl: '/einstellungen/log?q=synthetic&actor=alice', olderUrl: '/einstellungen/log?q=synthetic&before=' + 'a'.repeat(64), newerUrl: '/einstellungen/log?q=synthetic&after=' + 'b'.repeat(64) }
  });
  const forms = html.match(/<form\b[^>]*>/g) || [];
  assert.equal(forms.length, 1);
  assert.match(forms[0], /method=["']get["']/i);
  for (const name of ['q', 'group', 'actor', 'period']) assert.match(html, new RegExp('name="' + name + '"'));
  assert.match(html, /&lt;synthetic&gt; &amp; needle/);
  assert.match(html, /Alice &lt;synthetic&gt;/);
  assert.match(html, /before=aaaaaaaa/); assert.match(html, /after=bbbbbbbb/);
  assert.doesNotMatch(html, /<form[^>]*method=["']post/i);
  assert.doesNotMatch(html, /<details|<summary/);
});
