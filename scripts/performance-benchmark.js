// Manual performance probe using only temporary, synthetic projects and accounts.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { PDFDocument, decodePDFRawStream } = require('pdf-lib');
const { fixture, mcpClient } = require('./helpers/integrationFixture');
const { readJson, writeJson } = require('../services/jsonService');
const { dataFilesForProject } = require('../services/projectArchiveService');
const { createDocumentAssistantService } = require('../services/documentAssistantService');

const samples = 8;
const percentile = (values, fraction) => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.ceil(values.length * fraction) - 1)];

async function syntheticProject(positions) {
  let jobId;
  const instance = await fixture({
    env: process.env.EDOKU_BENCH_PRELOAD ? { NODE_OPTIONS: '--require=' + path.resolve(process.env.EDOKU_BENCH_PRELOAD) } : {},
    setup: async ({ root, db }) => {
      const files = dataFilesForProject(root, 'alice', 'same');
      const area = 'Elektroinstallation / DIN VDE 0100';
      await writeJson(files.projekt, { projektname: 'Synthetischer Leistungstest', projektnummer: 'PERF-SYNTHETIC',
        auftraggeber: 'Künstliche Auftraggeber GmbH', liegenschaft: 'Testgebäude', baumassnahme: 'Keine reale Anlage', custom: { keep: true } });
      await writeJson(files.leistungsbereiche, { optionen: [area], aktiv: [area] });
      await writeJson(files.geraetelisten, [{ id: 'devices', titel: 'Synthetische Geräteliste', leistungsbereich: area,
        aktiv: true, export: true, kapitel: '6.1', positionen: Array.from({ length: positions }, (_, index) => ({
          pos: index + 1, hersteller: 'Künstlicher Hersteller', typ: 'SYNTHETIC-' + index,
          beschreibung: 'Nur künstlicher Testartikel ' + index, menge: index + 1, einheit: 'Stk',
          abmessung: '100 mm', farbe: 'grau', custom: { keep: index }
        })) }]);
      await writeJson(files.dokumentenmatrix, [{ id: 'devices', kapitel: '6.1', titel: 'Synthetische Geräteliste',
        dokumenttyp: 'Geräteliste', leistungsbereich: area, aktiv: true, export: true, pflicht: false }]);
      const assistant = createDocumentAssistantService(root, { db });
      const pdf = await PDFDocument.create();
      pdf.addPage().drawText('SYNTHETIC PERFORMANCE TEST ONLY');
      const bytes = Buffer.from(await pdf.save());
      for (let index = 0; index < 3; index++) {
        const job = assistant.create('alice', 'same', {
          instruction: 'Synthetischer Leistungstest; Dateien ausschließlich manuell einzeln freigeben.',
          requirements: Array.from({ length: Math.min(positions, 20) }, (_, row) => ({ id: 'r' + row,
            title: 'Künstliches Datenblatt ' + row, category: 'Datenblätter', device: { listId: 'devices',
              position: row + 1, manufacturer: 'Künstlicher Hersteller', model: 'SYNTHETIC-' + row } }))
        });
        jobId ||= job.id;
        await assistant.propose('alice', job.id, { title: 'Künstlicher Prüfbeleg ' + index, category: 'Nachweise',
          sourceLabel: 'Synthetische lokale Quelle', reason: 'Isolierter Leistungstest mit manueller Einzelprüfung.' },
        { buffer: bytes, originalName: 'synthetic-' + index + '.pdf' });
      }
    }
  });
  return Object.assign(instance, { benchmarkJobId: jobId });
}

async function session(instance) {
  const cookies = new Map();
  let csrf = '';
  async function request(route, options = {}) {
    const started = performance.now();
    const response = await fetch(instance.base + route, { redirect: 'manual', ...options, headers: {
      Cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; '), ...(options.headers || {})
    } });
    for (const line of response.headers.getSetCookie()) {
      const pair = line.split(';')[0], separator = pair.indexOf('=');
      cookies.set(pair.slice(0, separator), pair.slice(separator + 1));
    }
    const body = await response.text();
    csrf = body.match(/name="csrf-token" content="([a-f0-9]+)"/)?.[1] || csrf;
    const diagnostic = response.headers.get('x-edoku-synthetic-measurement');
    return { status: response.status, body, bytes: Buffer.byteLength(body), wallMs: performance.now() - started,
      server: diagnostic ? JSON.parse(diagnostic) : null };
  }
  await request('/login');
  const loggedIn = await request('/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ _csrf: csrf, email: 'alice', password: instance.password }) });
  assert.equal(loggedIn.status, 302);
  return { request, csrf: () => csrf };
}

async function measureRoute(request, route, options) {
  for (let index = 0; index < 2; index++) assert.equal((await request(route, options)).status, 200, route);
  const measurements = [];
  for (let index = 0; index < samples; index++) {
    const value = await request(route, options);
    assert.equal(value.status, 200, route);
    measurements.push(value);
  }
  return { route, medianMs: percentile(measurements.map(row => row.wallMs), .5),
    p95Ms: percentile(measurements.map(row => row.wallMs), .95),
    medianBytes: percentile(measurements.map(row => row.bytes), .5), server: measurements.map(row => row.server) };
}

async function measureMcp(instance, token) {
  const client = mcpClient(instance.base, token);
  try {
    await client.initialize();
    const measurements = [];
    let payloadBytes;
    for (let index = 0; index < samples + 2; index++) {
      const started = performance.now();
      const response = await client.rpc('tools/call', { name: 'edoku_next_action',
        arguments: { projectId: 'same', jobId: instance.benchmarkJobId, view: 'compact' } });
      assert.ok(!response.error && !response.result?.isError, 'Synthetic MCP call failed');
      if (index >= 2) measurements.push(performance.now() - started);
      payloadBytes = Buffer.byteLength(JSON.stringify(response));
    }
    return { tool: 'edoku_next_action', samples, medianMs: percentile(measurements, .5),
      p95Ms: percentile(measurements, .95), payloadBytes };
  } finally { await client.close(); }
}

async function measurePdf(instance, ui) {
  const html = await ui.request('/export');
  assert.equal(html.status, 200);
  const started = performance.now();
  const exporting = ui.request('/export/geraetelisten', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ _csrf: ui.csrf(), _projectRevision: html.body.match(/name="_projectRevision" value="([^"]+)"/)?.[1] || '' }) });
  const heartbeats = [];
  for (let index = 0; index < samples; index++) {
    await new Promise(resolve => setTimeout(resolve, 15));
    heartbeats.push((await ui.request('/ready')).wallMs);
  }
  const generated = await exporting;
  assert.equal(generated.status, 302);
  const result = { status: generated.status, ms: performance.now() - started, server: generated.server,
    concurrentReadyP95Ms: percentile(heartbeats, .95), pages: [] };
  const folder = path.join(instance.root, 'storage/users/alice/projects/same/output/04_Generiert/Geraetelisten');
  for (const name of (await fs.readdir(folder)).filter(name => name.endsWith('.pdf'))) {
    const pdf = await PDFDocument.load(await fs.readFile(path.join(folder, name)));
    result.pages.push({ name, pages: pdf.getPages().map(page => {
      const contents = page.node.Contents();
      const streams = contents.asArray ? contents.asArray() : [contents];
      return { size: page.getSize(), streams: streams.map(stream => crypto.createHash('sha256')
        .update(decodePDFRawStream(pdf.context.lookup(stream)).decode()).digest('hex')) };
    }) });
  }
  return result;
}

async function runCase(positions) {
  const instance = await syntheticProject(positions);
  try {
    const ui = await session(instance);
    const token = instance.makeToken('alice', { scopes: require('../src/api/schemas').scopes });
    const deviceFile = dataFilesForProject(instance.root, 'alice', 'same').geraetelisten;
    const before = await readJson(deviceFile, []);
    const result = { positions, routes: [] };
    for (const route of ['/dashboard', '/dashboard?view=progress', '/geraetelisten', '/assistent?ansicht=uebersicht',
      '/assistent/auftraege/' + instance.benchmarkJobId + '?ansicht=uebersicht', '/einstellungen',
      '/api/v1/projects/same/next-action?view=compact&jobId=' + instance.benchmarkJobId]) {
      const measurement = await measureRoute(ui.request, route, route.startsWith('/api/') ? { headers: { Authorization: 'Bearer ' + token.token } } : {});
      measurement.route = measurement.route.replace(instance.benchmarkJobId, 'JOB');
      result.routes.push(measurement);
    }
    result.mcp = await measureMcp(instance, token.token);
    result.pdfExport = await measurePdf(instance, ui);
    assert.deepEqual(await readJson(deviceFile, []), before);
    assert.deepEqual(instance.db.prepare('SELECT DISTINCT state FROM document_proposals').all(), [{ state: 'pending' }]);
    result.dataAndFileDecisionsPreserved = true;
    return result;
  } finally { await instance.cleanup(); }
}

async function main() {
  const sizes = (process.env.EDOKU_BENCH_SIZES || '10,100,1000').split(',').map(Number);
  assert.ok(sizes.length <= 3 && sizes.every(size => Number.isSafeInteger(size) && size >= 1 && size <= 2000));
  const output = path.resolve(process.argv[2] || 'test-results/performance');
  await fs.mkdir(output, { recursive: true });
  const result = { syntheticOnly: true, productionDataMounted: false, nodeVersion: process.version,
    appVersion: require('../package.json').version, samples, cases: [] };
  for (const size of sizes) {
    result.cases.push(await runCase(size));
    await fs.writeFile(path.join(output, 'measurements.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify({ positions: size, completed: true }));
  }
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { percentile, runCase };
