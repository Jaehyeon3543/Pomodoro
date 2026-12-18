import { DAY, kstDate, kstMidnight } from './calendar.js';
import { fail } from './errors.js';
export function recordReturnFeedback(db, uid, sid, time) {
  const previous = db.prepare("SELECT ended_at FROM focus_sessions WHERE user_id=? AND status='COMPLETED' AND id<>? ORDER BY ended_at DESC,id DESC LIMIT 1").get(uid, sid);
  if (!previous) return;
  const gap = Math.round((kstMidnight(kstDate(time)) - kstMidnight(kstDate(previous.ended_at))) / DAY);
  if (gap >= 3) db.prepare('INSERT INTO return_feedback(session_id,user_id,gap_days,created_at) VALUES (?,?,?,?)').run(sid, uid, gap, time);
}
export function pendingFeedback(db, uid) {
  const row = db.prepare(`SELECT f.session_id, f.gap_days, f.created_at, g.title FROM return_feedback f
    JOIN focus_sessions s ON s.id=f.session_id JOIN goals g ON g.id=s.goal_id
    WHERE f.user_id=? AND f.acknowledged_at IS NULL ORDER BY f.session_id DESC LIMIT 1`).get(uid);
  return { feedback: row ? { sessionId: row.session_id, gapDays: row.gap_days, goalTitle: row.title,
    completedAt: new Date(row.created_at).toISOString(), message: '다시 이어온 25분, 잘 마쳤어요. 나의 속도로 학습을 이어가세요.' } : null };
}
export function acknowledgeFeedback(db, uid, sid, time) {
  if (!db.prepare('SELECT 1 FROM return_feedback WHERE session_id=? AND user_id=?').get(sid, uid)) fail(404, 'NOT_FOUND', '안내를 찾을 수 없습니다.');
  db.prepare('UPDATE return_feedback SET acknowledged_at=COALESCE(acknowledged_at,?) WHERE session_id=? AND user_id=?').run(time, sid, uid);
  return { acknowledged: true };
}
