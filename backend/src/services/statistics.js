import { DAY, kstDate, kstMidnight, addDays, weekStart } from './calendar.js';
export function statistics(db, uid, from, to, time) {
  return db.transaction(() => {
    const counts = db.prepare(`SELECT date(ended_at/1000,'unixepoch','+9 hours') AS date, count(*) AS count, sum(focus_duration_seconds)/60 AS minutes
      FROM focus_sessions WHERE user_id=? AND status='COMPLETED' AND ended_at>=? AND ended_at<?
      GROUP BY date ORDER BY date`).all(uid, kstMidnight(from), kstMidnight(to) + DAY);
    const lookup = new Map(counts.map(r => [r.date, r]));
    const days = [];
    for (let date = from; date <= to; date = addDays(date, 1)) {
      const row = lookup.get(date), count = row?.count || 0;
      days.push({ date, completedSessionCount: count, focusMinutes: row?.minutes || 0 });
    }
    const start = weekStart(time), end = addDays(start, 6);
    const week = db.prepare(`SELECT count(*) AS count, COALESCE(sum(focus_duration_seconds),0)/60 AS minutes, count(DISTINCT date(ended_at/1000,'unixepoch','+9 hours')) AS activeDays
      FROM focus_sessions WHERE user_id=? AND status='COMPLETED' AND ended_at>=? AND ended_at<?`)
      .get(uid, kstMidnight(start), kstMidnight(end) + DAY);
    const completed = days.reduce((sum, d) => sum + d.completedSessionCount, 0);
    return { timezone: 'Asia/Seoul', today: kstDate(time), from, to, days,
      period: { completedSessionCount: completed, focusMinutes: days.reduce((sum,d) => sum+d.focusMinutes,0), activeDays: counts.length },
      currentWeek: { from: start, to: end, completedSessionCount: week.count, focusMinutes: week.minutes, activeDays: week.activeDays } };
  }).deferred();
}
