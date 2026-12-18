import { fail } from './errors.js';
import { preferences } from './preferences.js';
export function expireFocus(db,uid,time) {
  return db.prepare(`UPDATE focus_sessions SET status='EXPIRED',ended_at=started_at+(focus_duration_seconds+1800)*1000
    WHERE user_id=? AND status='IN_PROGRESS' AND started_at+(focus_duration_seconds+1800)*1000<=?`).run(uid,time);
}
// Caller owns an immediate write transaction; duration is snapshotted here.
export function createFocus(db,uid,gid,time) {
  const goal=db.prepare('SELECT * FROM goals WHERE id=? AND user_id=?').get(gid,uid);
  if(!goal) fail(404,'NOT_FOUND','목표를 찾을 수 없습니다.');
  if(goal.status!=='ACTIVE') fail(409,'STATE_CONFLICT','보관한 목표는 재활성화 후 사용할 수 있습니다.');
  expireFocus(db,uid,time);
  if(db.prepare("SELECT 1 FROM focus_sessions WHERE user_id=? AND status='IN_PROGRESS'").get(uid)) fail(409,'ACTIVE_SESSION_EXISTS','이미 진행 중인 집중 세션이 있습니다.');
  if(db.prepare("SELECT 1 FROM break_sessions WHERE user_id=? AND status='RUNNING'").get(uid)) fail(409,'STATE_CONFLICT','진행 중인 휴식을 종료하거나 다음 집중을 선택해 주세요.');
  const duration=preferences(db,uid).focusMinutes*60;
  const result=db.prepare("INSERT INTO focus_sessions(user_id,goal_id,status,started_at,focus_duration_seconds) VALUES (?,?,'IN_PROGRESS',?,?)").run(uid,gid,time,duration);
  return db.prepare('SELECT * FROM focus_sessions WHERE id=?').get(result.lastInsertRowid);
}
