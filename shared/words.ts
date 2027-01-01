/**
 * How the site's own pages and the server write days and numbers: as the kit does on the page of an adventure (a test holds the
 * two together), which the image has not. Days are `YYYY-MM-DD` texts.
 */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** `12 450`, with a narrow space that never breaks. */
export const count = (n: number): string => Math.round(n).toLocaleString('en-US').replace(/,/g, '\u202f');

export const counted = (n: number, one: string, more: string): string => `${count(n)} ${n === 1 ? one : more}`;

export const kilometers = (meters: number): string => `${count(meters / 1000)} km`;

/** `1 to 9 May 2026`, `28 April to 3 May 2026`, `30 December 2026 to 2 January 2027`; one day alone as `1 May 2026`, and one that goes on as `Since 1 May 2026`. */
export function spanOf(from: string, to: string | null): string {
  const [year, month, date] = from.split('-').map(Number);
  const first = `${date} ${MONTHS[month - 1]} ${year}`;
  if (to === null) return `Since ${first}`;
  if (from === to) return first;
  const [lastYear, lastMonth, lastDate] = to.split('-').map(Number);
  const last = `${lastDate} ${MONTHS[lastMonth - 1]} ${lastYear}`;
  if (year !== lastYear) return `${first} to ${last}`;
  return month === lastMonth ? `${date} to ${last}` : `${date} ${MONTHS[month - 1]} to ${last}`;
}

/** `June 2027`, of 2027-06. */
export function monthOf(yearAndMonth: string): string {
  const [year, month] = yearAndMonth.split('-').map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

/** 0% only when nothing was done, 100% only when everything was. */
export function percent(done: number, all: number): string {
  if (done <= 0 || all <= 0) return '0%';
  return done >= all ? '100%' : `${Math.min(99, Math.max(1, Math.round((100 * done) / all)))}%`;
}

/** A sentence cut after its commas: each piece stays on one line where there is room for it (`.intro p span`). */
export const clausesOf = (sentence: string): string[] => sentence.split(/(?<=,) /);
