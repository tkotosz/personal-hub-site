import type { Group, Line, Picture } from '../../shared/answers.ts';
import { detailsOf, isFor, makeOf, sumOf, sumShown, weightShown } from '../../shared/gear.ts';
import { kitPath } from '../../shared/pages.ts';
import { Photo } from '../Photo.tsx';
import { Link } from '../router.tsx';

/** One thing. Who made it leads to its official page. `more`: what only this list has to say of it. */
export function Row({ line, more = [] }: { line: Line; more?: string[] }) {
  const made = makeOf(line);
  const details = [...detailsOf(line), ...more];
  const link = line.officialLink === null ? made : <a href={line.officialLink}>{made || 'Official page'}</a>;
  return (
    <li className="row">
      <div>
        <b>{line.kitSlug === null ? line.name : <Link href={kitPath(line.kitSlug)}>{line.name}</Link>}</b>
        {(link !== '' || details.length > 0) && <small>{link}{link !== '' && details.length > 0 && ', '}{details.join(', ')}</small>}
        {line.about !== null && <p>{line.about}</p>}
      </div>
      {line.weight !== null && <span className="row-weight num">{weightShown(line.weight, line.quantity)}</span>}
    </li>
  );
}

const pictureOf = (lines: Line[]): { picture: Picture; name: string } | undefined => lines.flatMap(({ picture, name }) => (picture === null ? [] : [{ picture, name }]))[0];

/** Everything of one kind. `hasSum`: a bike weighs what it weighs, its parts are not added up. `hasBags`: where a thing is packed, when no photo says it. */
export function Kind({ group, id, variant, hasSum, hasBags }: { group: Group; id: string; variant: string | null; hasSum: boolean; hasBags: boolean }) {
  const lines = group.lines.filter((l) => isFor(l, variant));
  if (lines.length === 0) return null;
  const sum = hasSum ? sumShown(sumOf(group.sums, variant)) : '';
  const shown = pictureOf(lines);
  /** Said only where it tells one thing from another. */
  const isMixed = hasSum && lines.some((l) => l.isWorn) && lines.some((l) => !l.isWorn);
  return (
    <section className="kind" id={id}>
      <div>
        <h2>{group.name}</h2>
        {sum !== '' && <p className="sum num">{sum}</p>}
        {shown !== undefined && <Photo picture={shown.picture} alt={shown.name} sizes="(max-width: 819px) 92vw, 375px" />}
      </div>
      <ul>{lines.map((line, i) => <Row key={i} line={line} more={[...(isMixed && line.isWorn ? ['worn'] : []), ...(hasBags && line.bag !== null ? [line.bag] : [])]} />)}</ul>
    </section>
  );
}
