import type { Answers, Lake, Lakes } from './answers.ts';
import { count } from './words.ts';

/** The list of lakes, or null when it is not on the site or has nothing in it. */
export const listIn = (answer: Answers['lakes'] | undefined): Lakes | null => ((answer?.publicLakes?.lakes ?? []).length > 0 ? answer!.publicLakes : null);

export const isRidden = ({ sums }: Pick<Lake, 'sums'>): boolean => sums.count > 0;
/** `4 of 10`: how many were ridden around. */
export const riddenOf = ({ lakes }: Lakes): string => `${lakes.filter(isRidden).length} of ${lakes.length}`;
/** `11 times`, or `once` */
export const times = (laps: number): string => (laps === 1 ? 'once' : `${count(laps)} times`);
