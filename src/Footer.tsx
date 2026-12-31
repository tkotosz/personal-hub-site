import { SITE } from '../content/site.ts';
import { Link } from './router.tsx';

/** On every page: the licenses of the data ask to be named wherever it is shown. */
export function Footer() {
  return (
    <footer className="site-footer">
      Places © OpenStreetMap contributors, weather by Open-Meteo. <Link href="/sources">All sources</Link> · <a href={SITE.github}>GitHub</a>
    </footer>
  );
}
