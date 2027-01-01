import type { Parts } from '../../shared/pages.ts';
import { useAsked } from '../api.ts';
import { Footer } from '../Footer.tsx';
import { Entry } from '../gear/Entry.tsx';
import { GearTitle } from '../gear/GearTitle.tsx';
import { Menu } from '../Menu.tsx';
import { Problem } from '../Problem.tsx';
import { useTitle } from '../router.tsx';
import { NotFound } from './plain.tsx';

/** All kits on the site: what is taken along, then the bikes. */
export function GearPage({ parts, path }: { parts: Parts; path: string }) {
  const asked = useAsked('kits');
  const kits = asked.data?.publicKits ?? [];
  useTitle('Gear');
  if (asked.state === 'here' && kits.length === 0) return <NotFound parts={parts} path={path} />;
  const [lists, bikes] = [kits.filter((k) => k.describes === null), kits.filter((k) => k.describes !== null)];
  return (
    <>
      <Menu parts={parts} path={path} />
      <GearTitle kits={kits} />
      <main className="gear" id="content">
        {asked.state === 'failed' && <Problem text="My gear can't be loaded right now." retry={asked.retry} />}
        {lists.map((k, i) => <Entry key={k.slug} kit={k} isFirst={i === 0} />)}
        {bikes.length > 0 && <div id="bikes">{bikes.map((k, i) => <Entry key={k.slug} kit={k} isFirst={lists.length === 0 && i === 0} />)}</div>}
      </main>
      <Footer />
    </>
  );
}
