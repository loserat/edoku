const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { z } = require('zod');
const { assertSafePath } = require('./pathService');

const RELEASE_API = 'https://api.github.com/repos/loserat/edoku/releases/latest';
const RELEASES_URL = 'https://github.com/loserat/edoku/releases';
const MAX_RESPONSE_BYTES = 256 * 1024;
const CACHE_MS = 60 * 1000;
const TIMEOUT_MS = 6000;
const STABLE = /^v?(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/;
const timestamp = z.string().datetime({ offset: true }).max(64);
const successfulCheck = z.object({ checkedAt: timestamp, latestVersion: z.string().max(40), releaseName: z.string().max(200), releaseUrl: z.string().max(240), publishedAt: z.union([timestamp, z.literal('')]), message: z.string().max(300).optional() });
const savedStatus = z.object({ version: z.literal(1), checkedAt: timestamp, lastSuccess: successfulCheck.nullable(), lastError: z.string().max(300).nullable() }).strict();
const releaseSchema = z.object({ tag_name: z.string().max(40).regex(STABLE), name: z.string().max(200).nullable().optional(), html_url: z.string().max(240), published_at: timestamp, draft: z.literal(false), prerelease: z.literal(false) });

function availableVersion(latest, current) {
  const target = STABLE.exec(latest);
  const installed = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(current);
  if (!target || !installed) return false;
  for (let i = 1; i <= 3; i++) {
    const a = BigInt(target[i]), b = BigInt(installed[i]);
    if (a !== b) return a > b;
  }
  return Boolean(installed[4]);
}
function releaseUrl(tag, candidate) {
  const expected = `${RELEASES_URL}/tag/${encodeURIComponent(tag)}`;
  if (candidate !== expected) throw new Error('Ungültiger Release-Verweis.');
  return expected;
}
function updateError(code, message) { return Object.assign(new Error(message), { code }); }

function createSystemUpdateService(rootDir, { appVersion, appName = 'edoku', readPolicy = async () => ({}), fetchImpl = global.fetch, now = Date.now, setTimeoutFn = setTimeout, clearTimeoutFn = clearTimeout } = {}) {
  if (typeof appVersion !== 'string' || !/^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(appVersion)) throw new Error('Ungültige aktuelle Softwareversion.');
  const file = path.join(rootDir, 'storage/system/update-status.json');
  let inFlight = null, controller = null, timer = null, running = false, stopped = false, epoch = 0, scheduleEpoch = 0, lastAttemptMs = null, cachedResult = null, volatileError = '';
  const isoNow = () => new Date(now()).toISOString();
  function cancelTimer() { scheduleEpoch++; if (timer !== null) clearTimeoutFn(timer); timer = null; }
  const dueIn = (saved, config) => {
    const interval = config.intervalHours * 3600000, latest = Math.max(saved ? Date.parse(saved.checkedAt) : -Infinity, lastAttemptMs ?? -Infinity);
    return Number.isFinite(latest) ? Math.min(interval, Math.max(0, latest + interval - now())) : 0;
  };
  async function policy() {
    const value = (await readPolicy())?.updates || {};
    if ((value.autoCheck !== undefined && typeof value.autoCheck !== 'boolean') || (value.intervalHours !== undefined && ![6, 24, 168].includes(value.intervalHours))) throw new Error('Ungültige Einstellung für die Update-Prüfung.');
    return { autoCheck: value.autoCheck === true, intervalHours: value.intervalHours || 24 };
  }
  async function load() {
    await assertSafePath(rootDir, file, { allowMissing: true, type: 'file' });
    let stat;
    try { stat = await fs.stat(file); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
    if (stat.size > 16384) throw new Error('Ungültiger gespeicherter Update-Status.');
    const value = savedStatus.parse(JSON.parse(await fs.readFile(file, 'utf8')));
    if (value.lastSuccess?.latestVersion) {
      if (!STABLE.test(value.lastSuccess.latestVersion)) throw new Error('Ungültiger gespeicherter Release-Stand.');
      const tag = new URL(value.lastSuccess.releaseUrl).pathname.split('/').at(-1);
      if (tag.replace(/^v/, '') !== value.lastSuccess.latestVersion) throw new Error('Ungültiger gespeicherter Release-Stand.');
      releaseUrl(tag, value.lastSuccess.releaseUrl);
    } else if (value.lastSuccess && value.lastSuccess.releaseUrl !== RELEASES_URL) throw new Error('Ungültiger gespeicherter Release-Verweis.');
    return value;
  }
  function present(saved, config, error = '') {
    const success = saved?.lastSuccess;
    const checkedAt = saved?.checkedAt || null;
    const message = error || saved?.lastError || success?.message;
    const failure = Boolean(error || saved?.lastError);
    const hasUpdate = success ? availableVersion(success.latestVersion, appVersion) : false;
    return { ok: failure ? false : saved ? true : null, currentVersion: appVersion,
      latestVersion: success?.latestVersion || '', hasUpdate, releaseName: success?.releaseName || '', releaseUrl: success?.releaseUrl || RELEASES_URL, publishedAt: success?.publishedAt || '',
      checkedAt, lastSuccessAt: success?.checkedAt || null, status: failure ? 'error' : !saved ? 'unchecked' : hasUpdate ? 'available' : 'current',
      ...(message ? { message } : {}), autoCheck: config.autoCheck, intervalHours: config.intervalHours, checking: Boolean(inFlight),
      nextCheckAt: config.autoCheck ? new Date(now() + dueIn(saved, config)).toISOString() : null };
  }
  async function readStatus() {
    let config = { autoCheck: false, intervalHours: 24 };
    try { config = await policy(); return present(await load(), config, volatileError); }
    catch { return present(null, config, 'Gespeicherter Update-Status oder Prüfeinstellung nicht lesbar. Vorhandene Daten bleiben erhalten.'); }
  }
  async function persist(value, token) {
    const directory = path.dirname(file), temporary = path.join(directory, `.update-status.${crypto.randomUUID()}.tmp`);
    await assertSafePath(rootDir, file, { allowMissing: true, type: 'file' });
    if (stopped || token !== epoch) return false;
    await fs.mkdir(directory, { recursive: true, mode: 0o700 });
    await assertSafePath(rootDir, file, { allowMissing: true, type: 'file' });
    try {
      const handle = await fs.open(temporary, 'wx', 0o600);
      try { await handle.writeFile(JSON.stringify(value) + '\n'); await handle.sync(); } finally { await handle.close(); }
      if (stopped || token !== epoch) return false;
      await assertSafePath(rootDir, file, { allowMissing: true, type: 'file' });
      await fs.rename(temporary, file);
      return true;
    } finally { await fs.unlink(temporary).catch(() => {}); }
  }
  async function metadata(signal) {
    const response = await fetchImpl(RELEASE_API, { method: 'GET', redirect: 'error', headers: { Accept: 'application/vnd.github+json', 'User-Agent': `${String(appName).replace(/[^A-Za-z0-9._-]/g, '').slice(0, 60) || 'edoku'}/${appVersion}` }, signal });
    if (response.redirected || (response.url && response.url !== RELEASE_API)) throw updateError('SOURCE', 'GitHub hat auf eine unerwartete Quelle verwiesen.');
    if (response.status === 404) { await response.body?.cancel?.().catch(() => {}); return { latestVersion: '', releaseName: 'Keine GitHub Releases gefunden', releaseUrl: RELEASES_URL, publishedAt: '', message: 'Noch kein GitHub Release veröffentlicht. Die lokalen Release Notes sind der aktuelle Stand.' }; }
    if (!response.ok) { await response.body?.cancel?.().catch(() => {}); throw updateError('HTTP', `GitHub antwortet mit Status ${Number(response.status) || 'unbekannt'}.`); }
    const length = response.headers.get('content-length');
    if (length && (!/^\d+$/.test(length) || Number(length) > MAX_RESPONSE_BYTES)) { await response.body?.cancel?.().catch(() => {}); throw updateError('SIZE', 'Die Release-Antwort ist zu groß.'); }
    const reader = response.body?.getReader?.();
    if (!reader) throw updateError('BODY', 'Die Release-Antwort konnte nicht gelesen werden.');
    const chunks = []; let size = 0;
    const abortReader = () => { reader.cancel().catch(() => {}); };
    signal.addEventListener('abort', abortReader, { once: true });
    try {
      while (true) {
        if (signal.aborted) throw updateError('CANCELLED', 'Update-Prüfung wurde beendet.');
        const { done, value } = await reader.read(); if (done) break;
        size += value.byteLength;
        if (size > MAX_RESPONSE_BYTES) throw updateError('SIZE', 'Die Release-Antwort ist zu groß.');
        chunks.push(Buffer.from(value));
      }
    } finally { signal.removeEventListener('abort', abortReader); await reader.cancel().catch(() => {}); reader.releaseLock(); }
    let release;
    try { release = releaseSchema.parse(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
    catch { throw updateError('RELEASE', 'GitHub liefert keine gültige stabile Release.'); }
    return { latestVersion: release.tag_name.replace(/^v/, ''), releaseName: release.name || release.tag_name, releaseUrl: releaseUrl(release.tag_name, release.html_url), publishedAt: release.published_at };
  }
  async function perform(token) {
    let config, saved;
    try { config = await policy(); saved = await load(); }
    catch { return readStatus(); }
    if (stopped || token !== epoch) return { ...present(saved, config), ok: false, message: 'Update-Prüfung wurde beendet.' };
    if (cachedResult && lastAttemptMs !== null && now() - lastAttemptMs >= 0 && now() - lastAttemptMs < CACHE_MS) return { ...cachedResult, autoCheck: config.autoCheck, intervalHours: config.intervalHours, nextCheckAt: present(saved, config).nextCheckAt };
    if (saved && now() - Date.parse(saved.checkedAt) >= 0 && now() - Date.parse(saved.checkedAt) < CACHE_MS) return present(saved, config);
    lastAttemptMs = now();
    controller = new AbortController();
    const currentController = controller;
    let timeout;
    const cancelled = new Promise((_, reject) => currentController.signal.addEventListener('abort', () => reject(updateError('CANCELLED', 'Update-Prüfung wurde beendet.')), { once: true }));
    const deadline = new Promise((_, reject) => { timeout = setTimeoutFn(() => { reject(updateError('TIMEOUT', 'Zeitüberschreitung bei der Update-Prüfung.')); currentController.abort(); }, TIMEOUT_MS); timeout?.unref?.(); });
    let next;
    try {
      const value = await Promise.race([metadata(currentController.signal), deadline, cancelled]);
      next = { version: 1, checkedAt: isoNow(), lastSuccess: { ...value, checkedAt: isoNow() }, lastError: null };
    } catch (error) {
      if (stopped || token !== epoch) return { ...present(saved, config), ok: false, message: 'Update-Prüfung wurde beendet.' };
      const message = ['TIMEOUT', 'SIZE', 'HTTP', 'RELEASE', 'BODY', 'SOURCE'].includes(error.code) ? error.message : 'GitHub konnte nicht sicher erreicht werden. Bitte später erneut prüfen.';
      next = { version: 1, checkedAt: isoNow(), lastSuccess: saved?.lastSuccess || null, lastError: message };
    } finally { clearTimeoutFn(timeout); if (controller === currentController) controller = null; }
    lastAttemptMs = now();
    try { if (!await persist(next, token)) return { ...present(saved, config), ok: false, message: 'Update-Prüfung wurde beendet.' }; }
    catch { volatileError = 'Update-Status konnte nicht gespeichert werden. Der vorherige Stand bleibt erhalten.'; cachedResult = present(saved, config, volatileError); return cachedResult; }
    volatileError = ''; cachedResult = present(next, config); return cachedResult;
  }
  async function schedule() {
    cancelTimer();
    if (!running || stopped) return;
    const token = epoch, scheduling = scheduleEpoch;
    const config = await policy();
    if (!running || stopped || token !== epoch || scheduling !== scheduleEpoch || !config.autoCheck) return;
    let saved;
    try { saved = await load(); } catch { return; }
    if (!running || stopped || token !== epoch || scheduling !== scheduleEpoch) return;
    const wait = dueIn(saved, config);
    timer = setTimeoutFn(() => { timer = null; check().catch(() => {}); }, wait);
    timer?.unref?.();
  }
  function check() {
    if (inFlight) return inFlight;
    const token = epoch;
    inFlight = perform(token).then(result => ({ ...result, checking: false })).finally(async () => { inFlight = null; if (running && !stopped) await schedule().catch(() => {}); });
    return inFlight;
  }
  async function start() { stopped = false; running = true; await schedule(); return readStatus(); }
  async function reschedule() { cancelTimer(); await schedule(); return readStatus(); }
  async function stop() { stopped = true; running = false; epoch++; cancelTimer(); controller?.abort(); if (inFlight) await inFlight.catch(() => {}); }
  return { readStatus, check, start, stop, reschedule };
}

module.exports = { createSystemUpdateService };
