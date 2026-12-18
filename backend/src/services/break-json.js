import { iso } from './timer-policy.js';
export function breakJson(row,time) {
  return { id:row.id,sourceSessionId:row.source_session_id,goalId:row.goal_id,goalTitle:row.goal_title,
    status:row.status==='RUNNING' && time>=row.started_at+row.duration_seconds*1000?'READY':row.status,
    startedAt:iso(row.started_at),durationSeconds:row.duration_seconds,
    endsAt:iso(row.started_at+row.duration_seconds*1000),nextSessionId:row.next_session_id };
}
