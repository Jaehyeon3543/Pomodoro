import { DEFAULT_FOCUS_SECONDS, focusMilliseconds, expiresAt, isExpired, iso } from './timer-policy.js';
export function sessionJson(s, time) {
  const expired = isExpired(s, time);
  return { id: s.id, goalId: s.goal_id, status: expired ? 'EXPIRED' : s.status,
    startedAt: iso(s.started_at), focusDurationSeconds: s.focus_duration_seconds ?? DEFAULT_FOCUS_SECONDS,
    completionOpensAt: iso(s.started_at + focusMilliseconds(s)), expiresAt: iso(expiresAt(s)),
    endedAt: iso(expired ? expiresAt(s) : s.ended_at) };
}
