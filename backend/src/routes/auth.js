import { Router } from 'express';
import { promisify } from 'node:util';
import { fields } from '../services/errors.js';
import { issueCsrf, csrfProtection, requireAuth } from '../middleware/security.js';
import { IDLE_TTL } from '../middleware/session-store.js';

export function authRoutes({ auth, now, config }) {
  const router = Router();
  const csrf = csrfProtection(config.origins);
  const authenticated = requireAuth(auth, now);

  // A 401 still supplies a pre-login CSRF token. JSON contract remains unchanged.
  router.get('/me', (req, res, next) => { issueCsrf(req, res); next(); }, authenticated,
    (req, res) => res.json({ data: req.user }));

  router.post('/register', csrf, async (req, res) => {
    const user = await auth.register(req.body);
    res.status(201).json({ data: user });
  });

  router.post('/login', csrf, async (req, res) => {
    const user = await auth.login(req.body);
    await promisify(req.session.regenerate.bind(req.session))();
    req.session.userId = user.id;
    req.session.loginAt = now();
    req.session.cookie.maxAge = IDLE_TTL;
    issueCsrf(req, res);
    // A persistence error must not produce a successful login response.
    try {
      await promisify(req.session.save.bind(req.session))();
    } catch (error) {
      const failedSession = req.session;
      req.session = null;
      res.removeHeader('X-CSRF-Token');
      await promisify(failedSession.destroy.bind(failedSession))().catch(() => {});
      throw error;
    }
    res.json({ data: { user } });
  });

  router.post('/logout', authenticated, csrf, async (req, res) => {
    fields(req.body ?? {}, [], []);
    await promisify(req.session.destroy.bind(req.session))();
    res.clearCookie(config.cookieName, { path: '/', httpOnly: true, sameSite: 'lax', secure: config.production });
    res.status(204).end();
  });
  return router;
}
