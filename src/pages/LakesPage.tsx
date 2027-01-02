import { listIn } from '../../shared/lakes.ts';
import type { Parts } from '../../shared/pages.ts';
import { useAsked } from '../api.ts';
import { FootLinks } from '../Footer.tsx';
import { LakesPage as LakesView } from '../kit.ts';
import { Menu } from '../Menu.tsx';
import { useTitle } from '../router.tsx';
import { Failed, Opened, Waiting } from './opening.tsx';
import { NotFound } from './plain.tsx';

/** The lakes worth riding around: how the list looks, the kit says. */
export function LakesPage({ parts, path }: { parts: Parts; path: string }) {
  const asked = useAsked('lakes');
  const list = asked.data && listIn(asked.data);
  useTitle(list === null ? 'Not found' : list?.title);

  if (asked.state === 'failed') return <Failed parts={parts} path={path} what="The list of lakes" retry={asked.retry} />;
  if (list === undefined) return <Waiting parts={parts} path={path} opening={undefined} />;
  if (list === null) return <NotFound parts={parts} path={path} />;
  return (
    <Opened parts={parts} path={path} what="The list of lakes" opening={{ name: list.title, text: list.text }}>
      <LakesView list={list} menu={<Menu parts={parts} path={path} />} foot={<FootLinks />} />
    </Opened>
  );
}
