const express = require('express');
const sessions = require('../../services/sessionOverviewService');
const { requireAuth, endSession, sessionCookieName } = require('../../services/authService');

module.exports = function sessionOverviewRouter() {
  const router = express.Router();
  router.use('/konto/anmeldungen', requireAuth, (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.get('/konto/anmeldungen', (req, res, next) => {
    try {
      const state = sessions.overview(req.user.id, req.cookies[sessionCookieName], { ...req.query, request: req });
      res.render('session-overview', { active: 'einstellungen', state, isSystemAdmin: state.isSystemAdmin,
        flash: { success: req.query.done === 'one' ? 'Anmeldung beendet.' : req.query.done === 'others' ? 'Deine anderen Anmeldungen wurden beendet.' : '' } });
    } catch (error) { next(error); }
  });
  router.post('/konto/anmeldungen/andere-beenden', (req, res, next) => {
    try {
      sessions.revokeOthers(req.user.id, req.cookies[sessionCookieName]);
      res.redirect('/konto/anmeldungen?done=others');
    } catch (error) { next(error); }
  });
  router.post('/konto/anmeldungen/:sessionId/beenden', (req, res, next) => {
    try {
      const result = sessions.revoke(req.user.id, req.params.sessionId, req.cookies[sessionCookieName]);
      if (result.current) { endSession(req, res); return res.redirect('/login'); }
      const scope = req.body.scope === 'all' && req.user.role === 'systemadmin' ? 'all' : 'mine';
      res.redirect('/konto/anmeldungen?scope=' + scope + '&done=one');
    } catch (error) { next(error); }
  });
  return router;
};
