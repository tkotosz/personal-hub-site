import type { Kit } from '../../shared/answers.ts';
import { atLeast, grams, isFor, sumOf, sumShown } from '../../shared/gear.ts';
import { counted } from '../../shared/words.ts';
import { Link } from '../router.tsx';

/**
 * What is carried adds up to, and which kind of things has how much of it. Nothing while most of it is not weighed: so large a
 * number would be far from the real one. `partId`: where a group is on the page.
 */
export function Total({ kit, variant, path, partId }: { kit: Kit; variant: string | null; path: string; partId: (group: number) => string }) {
  const sum = sumOf(kit.sums, variant);
  const parts = kit.groups
    .map((g, i) => ({ name: g.name, href: `${path}#${partId(i)}`, ...sumOf(g.sums, variant) }))
    .filter((p) => p.carriedGrams > 0)
    .sort((a, b) => b.carriedGrams - a.carriedGrams);
  const open = sum.carriedNotWeighed;
  const weighed = kit.groups.flatMap((g) => g.lines).filter((l) => !l.isWorn && isFor(l, variant) && l.weight !== null).length;
  if (sum.carriedGrams === 0 || open > weighed) return null;
  const [number, unit] = grams(sum.carriedGrams).split(' ');
  const worn = atLeast(sum.wornGrams, sum.wornNotWeighed);
  const hasPlus = [worn, ...kit.groups.map((g) => sumShown(sumOf(g.sums, variant)))].some((shown) => shown.includes('+'));
  return (
    <section className="total" aria-label="What it weighs">
      <div>
        <b className="total-number num">{number}<small>{unit}{open > 0 && ' so far'}</small></b>
        <p>
          That is what I carry{open > 0 && ', as far as I know what it weighs'}.
          {worn !== '' && ` What I wear, or what is fixed on, comes to another ${worn}.`}
          {open > 0 && ` ${counted(open, 'thing is', 'things are')} not weighed yet and not in it.`}
          {hasPlus && ' A + shows where something is missing.'}
        </p>
      </div>
      {parts.length > 1 && (
        <ul className="parts num">
          {parts.map((p) => (
            <li key={p.href}>
              <Link href={p.href}>
                <span>{p.name}</span>
                <i style={{ width: `${(p.carriedGrams / parts[0].carriedGrams) * 100}%` }} />
                <small>{atLeast(p.carriedGrams, p.carriedNotWeighed)}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
