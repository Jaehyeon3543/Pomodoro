import { fail, ApiError } from './errors.js';
import { recordReturnFeedback } from './return-feedback.js';
export const FOCUS = 1500000, EXPIRY = 3300000;
const iso = n => n == null ? null : new Date(n).toISOString();
const goalJson = g => ({ id:g.id, title:g.title, status:g.status });
export function domain(db, now) {
  const getGoal = (uid,gid) => db.prepare('SELECT * FROM goals WHERE id=? AND user_id=?').get(gid,uid) || fail(404,'NOT_FOUND','목표를 찾을 수 없습니다.');
  const getSession = (uid,sid) => db.prepare('SELECT * FROM focus_sessions WHERE id=? AND user_id=?').get(sid,uid) || fail(404,'NOT_FOUND','세션을 찾을 수 없습니다.');
  const latest = gid => db.prepare("SELECT * FROM focus_sessions WHERE goal_id=? AND status='COMPLETED' ORDER BY ended_at DESC,id DESC LIMIT 1").get(gid);
  const note = sid => db.prepare('SELECT content FROM notes WHERE session_id=?').get(sid) || null;
  const active = g => { if(g.status !== 'ACTIVE') fail(409,'STATE_CONFLICT','보관한 목표는 재활성화 후 사용할 수 있습니다.'); };
  const expire = (uid,t) => db.prepare("UPDATE focus_sessions SET status='EXPIRED', ended_at=started_at+? WHERE user_id=? AND status='IN_PROGRESS' AND started_at+?<=?").run(EXPIRY,uid,EXPIRY,t);
  const sessionJson = (s,t=now()) => {
    const expired = s.status==='IN_PROGRESS' && t>=s.started_at+EXPIRY;
    return { id:s.id, goalId:s.goal_id, status:expired?'EXPIRED':s.status, startedAt:iso(s.started_at), focusDurationSeconds:1500,
      completionOpensAt:iso(s.started_at+FOCUS), expiresAt:iso(s.started_at+EXPIRY), endedAt:iso(expired?s.started_at+EXPIRY:s.ended_at) };
  };
  const tx = fn => db.transaction(fn).immediate();
  return {
    goals(uid,status) { return db.prepare('SELECT * FROM goals WHERE user_id=? AND (? IS NULL OR status=?) ORDER BY id DESC').all(uid,status??null,status??null).map(goalJson); },
    goal(uid,gid) { return goalJson(getGoal(uid,gid)); },
    createGoal(uid,title) { const t=now(); const r=db.prepare("INSERT INTO goals(user_id,title,created_at,updated_at) VALUES (?,?,?,?)").run(uid,title,t,t); return this.goal(uid,r.lastInsertRowid); },
    updateGoal(uid,gid,title) { return tx(() => { active(getGoal(uid,gid)); db.prepare('UPDATE goals SET title=?,updated_at=? WHERE id=?').run(title,now(),gid); return this.goal(uid,gid); }); },
    changeGoal(uid,gid,action) {
      return tx(() => {
        const g=getGoal(uid,gid), t=now();
        if(action==='reactivate') {
          if(g.status!=='ARCHIVED') fail(409,'STATE_CONFLICT','이미 활성화된 목표입니다.');
          db.prepare("UPDATE goals SET status='ACTIVE',updated_at=? WHERE id=?").run(t,gid);
          return {id:gid,status:'ACTIVE'};
        }
        active(g);
        expire(uid,t);
        if(db.prepare("SELECT 1 FROM focus_sessions WHERE goal_id=? AND status='IN_PROGRESS'").get(gid)) fail(409,'STATE_CONFLICT','진행 중인 집중을 완료하거나 취소해 주세요.');
        if(action==='delete' && !db.prepare('SELECT 1 FROM focus_sessions WHERE goal_id=?').get(gid)) {
          db.prepare('DELETE FROM goals WHERE id=?').run(gid); return {result:'DELETED'};
        }
        db.prepare("UPDATE goals SET status='ARCHIVED',updated_at=? WHERE id=?").run(t,gid);
        const result={id:gid,status:'ARCHIVED'};
        return action==='delete'?{result:'ARCHIVED',goal:result}:result;
      });
    },
    start(uid,gid) { return tx(() => {
      active(getGoal(uid,gid)); const t=now(); expire(uid,t);
      if(db.prepare("SELECT 1 FROM focus_sessions WHERE user_id=? AND status='IN_PROGRESS'").get(uid)) fail(409,'ACTIVE_SESSION_EXISTS','이미 진행 중인 집중 세션이 있습니다.');
      const r=db.prepare("INSERT INTO focus_sessions(user_id,goal_id,status,started_at) VALUES (?,?,'IN_PROGRESS',?)").run(uid,gid,t);
      return sessionJson(getSession(uid,r.lastInsertRowid),t);
    }); },
    current(uid) { const t=now(); const s=db.prepare("SELECT * FROM focus_sessions WHERE user_id=? AND status='IN_PROGRESS' AND started_at+?>?").get(uid,EXPIRY,t); return {session:s?sessionJson(s,t):null}; },
    sessions(uid,gid,limit) { if(gid) getGoal(uid,gid); const t=now(); return db.prepare('SELECT * FROM focus_sessions WHERE user_id=? AND (? IS NULL OR goal_id=?) ORDER BY id DESC LIMIT ?').all(uid,gid??null,gid??null,limit).map(s=>sessionJson(s,t)); },
    session(uid,sid) { return sessionJson(getSession(uid,sid)); },
    finish(uid,sid,action) {
      // Return a business error from the transaction so an EXPIRED transition commits.
      const result=tx(() => {
        const s=getSession(uid,sid), t=now();
        if(s.status==='EXPIRED') return new ApiError(409,'SESSION_EXPIRED','집중 세션의 완료 기한이 지났습니다.');
        if(s.status!=='IN_PROGRESS') fail(409,'STATE_CONFLICT','이미 종료된 집중 세션입니다.');
        if(t>=s.started_at+EXPIRY) { expire(uid,t); return new ApiError(409,'SESSION_EXPIRED','집중 세션의 완료 기한이 지났습니다.'); }
        if(action==='complete' && t<s.started_at+FOCUS) fail(409,'TOO_EARLY','25분이 지난 뒤 완료할 수 있습니다.');
        db.prepare("UPDATE focus_sessions SET status=?,ended_at=? WHERE id=? AND status='IN_PROGRESS'").run(action==='complete'?'COMPLETED':'CANCELLED',t,sid);
        if(action==='complete') recordReturnFeedback(db,uid,sid,t);
        return sessionJson(getSession(uid,sid),t);
      });
      if(result instanceof ApiError) throw result;
      return result;
    },
    getNote(uid,sid) { getSession(uid,sid); return {note:note(sid)}; },
    putNote(uid,sid,content) { return tx(() => {
      const s=getSession(uid,sid); active(getGoal(uid,s.goal_id));
      if(s.status!=='COMPLETED' || latest(s.goal_id)?.id!==sid) fail(409,'STATE_CONFLICT','목표의 가장 최근 완료 세션에서만 메모를 변경할 수 있습니다.');
      if(!content) db.prepare('DELETE FROM notes WHERE session_id=?').run(sid);
      else { const t=now(); db.prepare('INSERT INTO notes(session_id,content,created_at,updated_at) VALUES (?,?,?,?) ON CONFLICT(session_id) DO UPDATE SET content=excluded.content,updated_at=excluded.updated_at').run(sid,content,t,t); }
      return {note:note(sid)};
    }); },
    summary(uid) { const r=db.prepare("SELECT COUNT(*) AS count, MAX(ended_at) AS last FROM focus_sessions WHERE user_id=? AND status='COMPLETED'").get(uid); return {completedSessionCount:r.count,lastCompletedAt:iso(r.last),lastCompletedDateKst:r.last==null?null:new Date(r.last+9*3600000).toISOString().slice(0,10)}; },
    context(uid,gid) { const g=getGoal(uid,gid), s=latest(gid); return {goal:goalJson(g),latestCompletedSession:s?{id:s.id,completedAt:iso(s.ended_at),note:note(s.id)}:null}; }
  };
}
