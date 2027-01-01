import type { KitListed } from '../../shared/answers.ts';
import { tabsOf } from '../../shared/pages.ts';
import { Link } from '../router.tsx';

/** The title and the tabs of every page about gear. The same markup as the server's (`gearTitle` in server/html.ts); a test compares them. `kit`: the one the page is about. */
export function GearTitle({ kits, kit = null }: { kits: KitListed[]; kit?: { slug: string; name: string } | null }) {
  const tabs = tabsOf(kits, kit?.slug ?? null);
  return (
    <header className="gear-title">
      <h1>Gear{kit !== null && <span className="unseen">{`: ${kit.name}`}</span>}</h1>
      {tabs.length > 0 && (
        <nav className="kit-tabs" aria-label="Kits">
          {tabs.map(({ href, text, current }) => <Link key={href} href={href} aria-current={current}>{text}</Link>)}
        </nav>
      )}
    </header>
  );
}
