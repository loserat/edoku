// Bounded operational metadata only: no URL, query, user, headers or document content.
function createRequestTiming({ thresholdMs = process.env.EDOKU_SLOW_REQUEST_MS ?? 1000,
  now = () => performance.now(), log = entry => console.warn('Langsame Anfrage:', entry) } = {}) {
  const threshold = Number(thresholdMs);
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 3600000) throw Error('EDOKU_SLOW_REQUEST_MS muss zwischen 0 und 3600000 liegen.');
  if (!threshold) return (_req, _res, next) => next();
  return (req, res, next) => {
    const started = now();
    res.once('finish', () => {
      const durationMs = Math.max(0, now() - started);
      if (durationMs < threshold || !req.route?.path || req.route.path === '/ready') return;
      const route = Array.isArray(req.route.path) ? req.route.path.join(' | ') : req.route.path;
      if (typeof route !== 'string' || route.length > 200) return;
      try { log({ method: ['GET','HEAD','POST','PATCH','PUT','DELETE','OPTIONS'].includes(req.method) ? req.method : 'OTHER',
        route, status: res.statusCode, durationMs: Math.round(durationMs) }); } catch { /* Diagnostics cannot fail a request. */ }
    });
    next();
  };
}
module.exports = { createRequestTiming };
