import { fail } from './errors.js';
import { EXPIRY } from './domain.js';
export function historyPage(db, uid, { goalId = null, status = null, sort = 'newest', page = 1 }, time) {
  if (goalId && !db.prepare('SELECT 1 FROM goals WHERE id=? AND user_id=?').get(goalId, uid)) fail(404, 'NOT_FOUND', '목표를 찾을 수 없습니다.');
  return db.transaction(() => {
    const source = `WITH effective AS (
      SELECT s.*, CASE WHEN s.status='IN_PROGRESS' AND s.started_at+@expiry<=@time THEN 'EXPIRED' ELSE s.status END AS effective_status
      FROM focus_sessions s WHERE s.user_id=@uid AND (@goalId IS NULL OR s.goal_id=@goalId)
    )`;
    const filter = ' WHERE (@status IS NULL OR effective_status=@status)';
    const params = { uid, goalId, status, time, expiry: EXPIRY };
    const total = db.prepare(source + ' SELECT count(*) AS n FROM effective' + filter).get(params).n;
    const totalPages = Math.max(1, Math.ceil(total / 10));
    const currentPage = Math.min(page, totalPages);
    const direction = sort === 'oldest' ? 'ASC' : 'DESC';
    const rows = db.prepare(source + ` SELECT e.*, n.content AS note_content FROM effective e
      LEFT JOIN notes n ON n.session_id=e.id` + filter + ` ORDER BY e.started_at ${direction},e.id ${direction} LIMIT 10 OFFSET @offset`)
      .all({ ...params, offset: (currentPage - 1) * 10 });
    const iso = t => t == null ? null : new Date(t).toISOString();
    return { items: rows.map(s => ({ id: s.id, goalId: s.goal_id, status: s.effective_status,
      startedAt: iso(s.started_at), endedAt: iso(s.effective_status === 'EXPIRED' ? s.started_at + EXPIRY : s.ended_at),
      note: s.note_content == null ? null : { content: s.note_content } })), page: currentPage, pageSize: 10, total, totalPages };
  }).deferred();
}
