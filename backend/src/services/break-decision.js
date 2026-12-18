import { ownedBreak } from './break-repository.js';
import { breakJson } from './break-json.js';
import { createFocus } from './focus-lifecycle.js';
import { sessionJson } from './session-json.js';
import { fail } from './errors.js';
export function decideBreak(db,uid,bid,action,time) {
  return db.transaction(()=>{
    const row=ownedBreak(db,uid,bid);
    if(action==='stop') {
      if(row.status==='CONTINUED') fail(409,'STATE_CONFLICT','이미 다음 집중을 시작한 휴식입니다.');
      db.prepare("UPDATE break_sessions SET status='DISMISSED' WHERE id=?").run(bid);
      return { break:breakJson(ownedBreak(db,uid,bid),time),session:null };
    }
    if(row.status==='CONTINUED') {
      const next=db.prepare('SELECT * FROM focus_sessions WHERE id=?').get(row.next_session_id);
      return { break:breakJson(row,time),session:sessionJson(next,time) };
    }
    if(row.status!=='RUNNING') fail(409,'STATE_CONFLICT','종료한 휴식은 다시 이어갈 수 없습니다.');
    if(time<row.started_at+row.duration_seconds*1000) fail(409,'TOO_EARLY','휴식 시간이 끝난 뒤 다음 집중을 시작할 수 있습니다.');
    // Release the pending slot before starting focus. Failure rolls both changes back.
    db.prepare("UPDATE break_sessions SET status='DISMISSED' WHERE id=?").run(bid);
    const next=createFocus(db,uid,row.goal_id,time);
    db.prepare("UPDATE break_sessions SET status='CONTINUED',next_session_id=? WHERE id=?").run(next.id,bid);
    return { break:breakJson(ownedBreak(db,uid,bid),time),session:sessionJson(next,time) };
  }).immediate();
}
