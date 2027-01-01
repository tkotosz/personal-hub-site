import { menuOf, type Parts } from '../shared/pages.ts';
import { Link } from './router.tsx';

/** The same markup as the server's (server/html.ts): it is there before this code runs, and must not move then. A test compares them. */
export function Menu({ parts, path }: { parts: Parts; path: string }) {
  const items = menuOf(parts, path);
  if (items.length === 0) return null;
  return (
    <nav className="menu" aria-label="Menu">
      {items.map(({ href, text, current }) => <Link key={href} href={href} aria-current={current}>{text}</Link>)}
    </nav>
  );
}
