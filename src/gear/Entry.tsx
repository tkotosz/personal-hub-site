import type { Kit, KitListed } from '../../shared/answers.ts';
import { carriedOf, firstVariant, kitWeight, makeOf, shortSum, sumOf } from '../../shared/gear.ts';
import { kitPath } from '../../shared/pages.ts';
import { Photo } from '../Photo.tsx';
import { Link } from '../router.tsx';

/** A kit at a glance: in the list of them, and the bike a kit is about on its own page (`isOwnPage`). Without a photo its weight stands there. */
export function Entry({ kit, isOwnPage = false, isFirst }: { kit: KitListed | Kit; isOwnPage?: boolean; isFirst: boolean }) {
  const it = kit.describes;
  const own = it?.picture ?? null;
  const picture = own ?? kit.photos[0]?.picture ?? null;
  const alt = own === null && kit.photos[0]?.title ? `${kit.name}. ${kit.photos[0].title}` : kit.name;
  const weight = kitWeight(kit);
  const number = it === null ? shortSum(carriedOf(sumOf(kit.sums, firstVariant(kit)))) : weight;
  const facts = [...(it !== null && weight !== '' ? [{ name: 'Weight', value: weight }] : []), ...kit.facts];
  const made = it === null ? '' : makeOf({ ...it, name: kit.name });
  return (
    <article className={picture === null && number === '' ? 'kit-entry is-bare' : 'kit-entry'}>
      {picture !== null
        ? <Photo picture={picture} alt={alt} sizes="(max-width: 819px) 92vw, 680px" isFirst={isFirst} />
        : number !== '' && <p className="kit-number num" aria-hidden="true">{number}</p>}
      <div>
        {made !== '' && <p className="kit-made">{made}</p>}
        <h2>{isOwnPage ? kit.name : <Link href={kitPath(kit.slug)}>{kit.name}</Link>}</h2>
        {it === null && weight !== '' && <p className="sum num">{weight}</p>}
        {[kit.text, it?.about ?? null].map((text, i) => text !== null && <p key={i} className="kit-text">{text}</p>)}
        {facts.length > 0 && <dl className="num">{facts.map(({ name, value }, i) => <div key={i}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
        <p className="kit-links">
          {!isOwnPage && it === null && <Link href={kitPath(kit.slug)}>See what is in it<span className="unseen">: {kit.name}</span></Link>}
          {it?.packedIn.map(({ slug, name }) => <Link key={slug} href={kitPath(slug)}>Packed for: {name}</Link>)}
          {it !== null && it.officialLink !== null && <a href={it.officialLink}>Official page</a>}
        </p>
      </div>
    </article>
  );
}
