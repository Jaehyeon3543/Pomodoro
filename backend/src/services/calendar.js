export const DAY = 86400000;
export const KST_OFFSET = 9 * 3600000;
export const kstDate = time => new Date(time + KST_OFFSET).toISOString().slice(0, 10);
export const kstMidnight = date => Date.parse(date + 'T00:00:00+09:00');
export const addDays = (date, days) => kstDate(kstMidnight(date) + days * DAY);
export function weekStart(time) {
  const date = kstDate(time);
  const weekday = new Date(kstMidnight(date) + KST_OFFSET).getUTCDay();
  return addDays(date, -(weekday + 6) % 7);
}
export function validDate(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(kstMidnight(date)) && kstDate(kstMidnight(date)) === date;
}
