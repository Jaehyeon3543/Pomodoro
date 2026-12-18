import { Router } from 'express';
import { fields, id } from '../services/errors.js';
import { requireAuth, csrfProtection } from '../middleware/security.js';
import { pendingFeedback, acknowledgeFeedback } from '../services/return-feedback.js';
export function returnFeedbackRoutes({ db, auth, now, config }) {
  const router = Router();
  router.get('/return-feedback', requireAuth(auth, now), (req, res) => res.json({ data: pendingFeedback(db, req.user.id) }));
  router.post('/return-feedback/:sessionId/acknowledge', requireAuth(auth, now), csrfProtection(config.origins), (req, res) => {
    fields(req.body ?? {}, [], []);
    res.json({ data: acknowledgeFeedback(db, req.user.id, id(req.params.sessionId), now()) });
  });
  return router;
}
