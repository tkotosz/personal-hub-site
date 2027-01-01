import type { Kit, KitListed, Line, Sum, Weight } from './answers.ts';
import { counted } from './words.ts';

/** How weights are written: the server (the plain list) and the app both go by this. Never a sum that looks complete and is not. */

/** `770 g`, `3.45 kg`, `12.4 kg` */
export function grams(n: number): string {
  if (n < 1000) return `${Math.round(n)} g`;
  return `${n >= 9950 ? Math.round(n / 100) / 10 : Math.round(n / 10) / 100} kg`;
}

/** `about 770 g`: what the maker says. */
export const weightShown = ({ grams: n, from }: Weight, quantity = 1): string => `${from === 'MAKER' ? 'about ' : ''}${grams(n * quantity)}`;

const NOTHING: Sum = { variant: null, carriedGrams: 0, wornGrams: 0, carriedNotWeighed: 0, wornNotWeighed: 0 };
export const sumOf = (sums: Sum[], variant: string | null): Sum => sums.find((s) => s.variant === variant) ?? sums[0] ?? NOTHING;
export const notWeighed = (sum: Sum): number => sum.carriedNotWeighed + sum.wornNotWeighed;

/** Without what is worn, or fixed to the bike. */
export const carriedOf = (sum: Sum): Sum => ({ ...sum, wornGrams: 0, wornNotWeighed: 0 });

/** `3.45 kg +`: there is more that is not weighed. Empty when nothing is. */
export const atLeast = (n: number, open: number): string => (n === 0 ? '' : `${grams(n)}${open > 0 ? ' +' : ''}`);
export const shortSum = (sum: Sum): string => atLeast(sum.carriedGrams + sum.wornGrams, notWeighed(sum));

/** `9.4 kg +, 6 not weighed yet`; `1.2 kg carried, 340 g + worn, 2 not weighed yet`. `where`: a word after the weight. */
export function sumShown(sum: Sum, where = ''): string {
  const open = notWeighed(sum);
  const isMixed = sum.carriedGrams > 0 && sum.wornGrams > 0;
  const weight = isMixed ? `${atLeast(sum.carriedGrams, sum.carriedNotWeighed)} carried, ${atLeast(sum.wornGrams, sum.wornNotWeighed)} worn` : shortSum(sum);
  return [weight && weight + where, open > 0 && `${open} not weighed yet`].filter(Boolean).join(', ');
}

/** What a list is shown with first. */
export const firstVariant = (kit: { variants: string[] }): string | null => kit.variants[0] ?? null;
export const isFor = (line: Line, variant: string | null): boolean => line.variant === null || line.variant === variant;

/** Brand and model, without what the name says already. */
export const makeOf = ({ name, brand, model }: { name: string; brand: string | null; model: string | null }): string =>
  [brand, model].filter((x) => x !== null && !name.toLowerCase().includes(x.toLowerCase())).join(' ');

/** What is said of a thing below its name, after who made it: `poles, 2 pieces`. */
export const detailsOf = (line: Line): string[] => [...(line.part === null ? [] : [line.part]), ...(line.quantity > 1 ? [counted(line.quantity, 'piece', 'pieces')] : [])];

/** A kit in one line: what a bike weighs, or what is carried of a list. */
export const kitWeight = (kit: KitListed | Kit): string => {
  if (kit.describes !== null) return kit.describes.weight === null ? '' : weightShown(kit.describes.weight);
  return sumShown(carriedOf(sumOf(kit.sums, firstVariant(kit))));
};
