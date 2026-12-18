import { fail } from './errors.js';
export function profile(db, uid) {
  const user = db.prepare('SELECT id,username,created_at FROM users WHERE id=?').get(uid);
  if (!user) fail(401, 'UNAUTHENTICATED', '로그인이 필요합니다.');
  const summary = db.prepare("SELECT count(*) AS count,COALESCE(sum(focus_duration_seconds),0) AS seconds,MAX(ended_at) AS last FROM focus_sessions WHERE user_id=? AND status='COMPLETED'").get(uid);
  return { id:user.id,username:user.username,createdAt:new Date(user.created_at).toISOString(),
    completedSessionCount:summary.count,focusMinutes:summary.seconds/60,lastCompletedAt:summary.last==null?null:new Date(summary.last).toISOString() };
}
