import { preferences } from './preferences.js';
import { expireFocus } from './focus-lifecycle.js';
import { BREAK_SELECT, ownedBreak } from './break-repository.js';
import { breakJson } from './break-json.js';
import { fail } from './errors.js';
export function startBreak(db,uid,sid,time) {
  return db.transaction(()=>{
    const source=db.prepare('SELECT * FROM focus_sessions WHERE id=? AND user_id=?').get(sid,uid);
    if(!source) fail(404,'NOT_FOUND','완료 기록을 찾을 수 없습니다.');
    const existing=db.prepare('SELECT id FROM break_sessions WHERE source_session_id=?').get(sid);
    if(existing) return breakJson(ownedBreak(db,uid,existing.id),time);
    if(source.status!=='COMPLETED') fail(409,'STATE_CONFLICT','완료한 집중 뒤에만 휴식을 시작할 수 있습니다.');
    const latest=db.prepare("SELECT id FROM focus_sessions WHERE user_id=? AND status='COMPLETED' ORDER BY ended_at DESC,id DESC LIMIT 1").get(uid);
    if(latest?.id!==sid) fail(409,'STATE_CONFLICT','가장 최근에 완료한 집중 뒤에서만 휴식을 시작할 수 있습니다.');
    expireFocus(db,uid,time);
    if(db.prepare("SELECT 1 FROM focus_sessions WHERE user_id=? AND status='IN_PROGRESS'").get(uid) || db.prepare("SELECT 1 FROM break_sessions WHERE user_id=? AND status='RUNNING'").get(uid)) fail(409,'STATE_CONFLICT','이미 진행 중인 집중 또는 휴식이 있습니다.');
    const duration=preferences(db,uid).breakMinutes*60;
    const result=db.prepare("INSERT INTO break_sessions(user_id,source_session_id,status,started_at,duration_seconds) VALUES (?,?,'RUNNING',?,?)").run(uid,sid,time,duration);
    return breakJson(ownedBreak(db,uid,result.lastInsertRowid),time);
  }).immediate();
}
export function currentBreak(db,uid,time) {
  const row=db.prepare(BREAK_SELECT+" WHERE b.user_id=? AND b.status='RUNNING'").get(uid);
  return { break:row?breakJson(row,time):null };
}
