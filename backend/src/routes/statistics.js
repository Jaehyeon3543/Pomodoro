import { Router } from 'express';
import { fields, fail } from '../services/errors.js';
import { requireAuth } from '../middleware/security.js';
import { statistics } from '../services/statistics.js';
import { DAY, kstDate, kstMidnight, addDays, validDate } from '../services/calendar.js';
export function statisticsRoutes({ db, auth, now }) {
  const router = Router();
  router.get('/statistics', requireAuth(auth, now), (req, res) => {
    fields(req.query, ['from', 'to'], []);
    const time = now(), today = kstDate(time);
    const from = req.query.from ?? addDays(today, -27), to = req.query.to ?? today;
    if (!validDate(from) || !validDate(to) || from > to || kstMidnight(to) - kstMidnight(from) >= 366 * DAY) fail(400, 'VALIDATION_ERROR', '날짜 범위는 최대 366일로 선택해 주세요.');
    res.json({ data: statistics(db, req.user.id, from, to, time) });
  });
  return router;
}
