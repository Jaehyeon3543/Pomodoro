export const DEFAULT_FOCUS_SECONDS = 25 * 60;
export const DEFAULT_BREAK_SECONDS = 5 * 60;
export const COMPLETION_GRACE_MS = 30 * 60000;
export const focusMilliseconds = s => (s.focus_duration_seconds ?? DEFAULT_FOCUS_SECONDS) * 1000;
export const expiresAt = s => s.started_at + focusMilliseconds(s) + COMPLETION_GRACE_MS;
export const isExpired = (s, time) => s.status === 'IN_PROGRESS' && time >= expiresAt(s);
export const iso = time => time == null ? null : new Date(time).toISOString();
