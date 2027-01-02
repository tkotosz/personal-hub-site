import { Suspense, type ReactNode } from 'react';
import type { Opening, Parts } from '../../shared/pages.ts';
import { ErrorBoundary } from '../ErrorBoundary.tsx';
import { Footer } from '../Footer.tsx';
import { Menu } from '../Menu.tsx';
import { Problem } from '../Problem.tsx';
import { useTitle } from '../router.tsx';

/** What a page has whose view is the kit's: before the view is there, and when it does not come. */
type Props = { parts: Parts; path: string };

/** Until it is there. The same markup as the server's (`firstOfPage` in server/html.ts), so nothing goes away or moves; a test compares them. */
export function Waiting({ parts, path, opening }: Props & { opening: Opening | undefined }) {
  useTitle(opening?.name);
  return (
    <div className="opening">
      <Menu parts={parts} path={path} />
      {opening !== undefined && <main className="text-page" id="content"><h1>{opening.name}</h1>{opening.text !== null && <p>{opening.text}</p>}</main>}
    </div>
  );
}

/** `what`: this adventure. */
export function Failed({ parts, path, what, retry }: Props & { what: string; retry: () => void }) {
  return (
    <>
      <Menu parts={parts} path={path} />
      <main className="text-page" id="content">
        <h1>Not now</h1>
        <Problem text={`${what} can't be loaded right now.`} retry={retry} />
      </main>
      <Footer />
    </>
  );
}

/** The view, whose file may still be on its way or gone. */
export const Opened = ({ parts, path, what, opening, children }: Props & { what: string; opening: Opening; children: ReactNode }) => (
  <ErrorBoundary instead={<Failed parts={parts} path={path} what={what} retry={() => location.reload()} />}>
    <Suspense fallback={<Waiting parts={parts} path={path} opening={opening} />}>{children}</Suspense>
  </ErrorBoundary>
);
