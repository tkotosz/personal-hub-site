import { menuOf, type Parts } from '../shared/pages.ts';
import { Link } from './router.tsx';

/** The same markup as the server's (server/html.ts): it is there before this code runs, and must not move then. A test compares them. */
export function Menu({ parts, path }: { parts: Parts; path: string }) {
  return (
    <nav className="menu" aria-label="Menu">
      {menuOf(parts, path).map(({ href, text, current }) => <Link key={href} href={href} aria-current={current}>{text}</Link>)}
    </nav>
  );
}
