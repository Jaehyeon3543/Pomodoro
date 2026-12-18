import { fail } from './errors.js';
export const BREAK_SELECT = `SELECT b.*,s.goal_id,g.title AS goal_title FROM break_sessions b
  JOIN focus_sessions s ON s.id=b.source_session_id JOIN goals g ON g.id=s.goal_id`;
export function ownedBreak(db,uid,bid) {
  return db.prepare(BREAK_SELECT+' WHERE b.id=? AND b.user_id=?').get(bid,uid) || fail(404,'NOT_FOUND','휴식 기록을 찾을 수 없습니다.');
}
