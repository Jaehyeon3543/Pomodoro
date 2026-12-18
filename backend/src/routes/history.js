import { Router } from 'express';
import { fields, id, fail } from '../services/errors.js';
import { requireAuth } from '../middleware/security.js';
import { historyPage } from '../services/history.js';
export function historyRoutes({ db, auth, now }) {
  const router = Router();
  router.get('/history', requireAuth(auth, now), (req, res) => {
    fields(req.query, ['goalId', 'status', 'sort', 'page'], []);
    const { status, sort = 'newest' } = req.query;
    if ((status !== undefined && !['IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED'].includes(status)) || !['newest', 'oldest'].includes(sort)) fail(400, 'VALIDATION_ERROR', '상태 또는 정렬을 확인해 주세요.');
    res.json({ data: historyPage(db, req.user.id, {
      goalId: req.query.goalId === undefined ? null : id(req.query.goalId), status: status ?? null,
      sort, page: req.query.page === undefined ? 1 : id(req.query.page),
    }, now()) });
  });
  return router;
}
