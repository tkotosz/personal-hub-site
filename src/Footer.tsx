import { SITE } from '../content/site.ts';
import { Link } from './router.tsx';

/** Below an adventure, where the kit has already named whose data it is. */
export const FootLinks = () => <p className="foot-links"><Link href="/sources">All sources</Link> · <a href={SITE.github}>GitHub</a></p>;

/** On every other page: the licenses of the data ask to be named wherever it is shown. */
export function Footer() {
  return (
    <footer className="site-footer">
      Places © OpenStreetMap contributors, weather by Open-Meteo. <Link href="/sources">All sources</Link> · <a href={SITE.github}>GitHub</a>
    </footer>
  );
}
