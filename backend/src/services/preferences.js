import { DEFAULT_PREFERENCES, validatePreferences } from './preferences-validation.js';
export function preferences(db, uid) {
  const row = db.prepare('SELECT * FROM user_preferences WHERE user_id=?').get(uid);
  return row ? { focusMinutes: row.focus_minutes, breakMinutes: row.break_minutes,
    alarmEnabled: !!row.alarm_enabled, alarmVolume: row.alarm_volume } : { ...DEFAULT_PREFERENCES };
}
export function savePreferences(db, uid, body, time) {
  const p = validatePreferences(body);
  db.prepare(`INSERT INTO user_preferences(user_id,focus_minutes,break_minutes,alarm_enabled,alarm_volume,updated_at)
    VALUES (?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET focus_minutes=excluded.focus_minutes,
    break_minutes=excluded.break_minutes,alarm_enabled=excluded.alarm_enabled,alarm_volume=excluded.alarm_volume,updated_at=excluded.updated_at`)
    .run(uid,p.focusMinutes,p.breakMinutes,Number(p.alarmEnabled),p.alarmVolume,time);
  return preferences(db, uid);
}
