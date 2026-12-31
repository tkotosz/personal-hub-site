/** How days and numbers are written, on the server and in the app: pure, so unit-tested. Days are `YYYY-MM-DD` texts. */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** `12 450`, with a narrow space that never breaks. */
export const count = (n: number): string => Math.round(n).toLocaleString('en-US').replace(/,/g, '\u202f');

export const counted = (n: number, one: string, more: string): string => `${count(n)} ${n === 1 ? one : more}`;

/** 48 612 m → `48.6 km`; from 100 km without a decimal. */
export function kilometers(meters: number): string {
  const value = meters / 1000;
  return `${value >= 99.95 ? count(value) : value.toFixed(1).replace(/\.0$/, '')} km`;
}

/** 8040 s → `2h 14m`; under an hour `45m`. */
export function hoursMinutes(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  return h === 0 ? `${m}m` : `${count(h)}h ${String(m).padStart(2, '0')}m`;
}

/** `1 May 2026` */
export function dayText(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
}

/** `1 to 9 May 2026`, `28 April to 3 May 2026`, `30 December 2026 to 2 January 2027`; one day alone as `1 May 2026`. */
export function spanOf(from: string, to: string): string {
  if (from === to) return dayText(to);
  const [[year, month, date], [lastYear, lastMonth]] = [from.split('-').map(Number), to.split('-').map(Number)];
  if (year !== lastYear) return `${dayText(from)} to ${dayText(to)}`;
  return month === lastMonth ? `${date} to ${dayText(to)}` : `${date} ${MONTHS[month - 1]} to ${dayText(to)}`;
}

/** What was done, in percent: 100 only for all of it, and at least 1 once something was. */
export function percentDone(doneMeters: number, allMeters: number): number {
  if (doneMeters <= 0 || allMeters <= 0) return 0;
  return Math.min(100, Math.max(1, Math.floor((doneMeters / allMeters) * 100)));
}

/** `trail_running` → `Trail running`; Garmin numbers some (`…_v2`), which says nothing. */
export function sportName(sport: string): string {
  const words = sport.replace(/_v\d+$/, '').replaceAll('_', ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
