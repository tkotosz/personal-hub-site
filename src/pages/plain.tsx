import { SOURCES } from '../../content/sources.ts';
import type { Parts } from '../../shared/pages.ts';
import { Footer } from '../Footer.tsx';
import { Menu } from '../Menu.tsx';
import { Link, useTitle } from '../router.tsx';

type Props = { parts: Parts; path: string };

export function Sources({ parts, path }: Props) {
  useTitle('Sources');
  return (
    <>
      <Menu parts={parts} path={path} />
      <main className="text-page" id="content">
        <h1>Sources</h1>
        <dl className="sources">
          {SOURCES.map(({ name, href, text, license }) => (
            <div key={name}>
              <dt>{href.startsWith('/') ? (parts.adventures ? <Link href={href}>{name}</Link> : name) : <a href={href}>{name}</a>}</dt>
              <dd>{text}{license && <> License: <a href={license.href}>{license.name}</a>.</>}</dd>
            </div>
          ))}
        </dl>
      </main>
      <Footer />
    </>
  );
}

export function NotFound({ parts, path }: Props) {
  useTitle('Not found');
  return (
    <>
      <Menu parts={parts} path={path} />
      <main className="text-page" id="content">
        <h1>Not found</h1>
        <p>There is nothing at this address.</p>
        <p><Link href="/">Go to the first page</Link></p>
      </main>
      <Footer />
    </>
  );
}
