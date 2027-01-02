import { useMemo, type CSSProperties } from 'react';
import type { Lake, Lakes } from '../../shared/answers.ts';
import { isRidden, riddenOf, times } from '../../shared/lakes.ts';
import { LAKES_PATH } from '../../shared/pages.ts';
import { kilometers } from '../../shared/words.ts';
import { drawnLake, LakeDrawing } from '../kit.ts';
import { Link } from '../router.tsx';
import { lightProps, type CardLight } from './light.ts';

/** The lakes worth riding around, all at one scale: the two with the longest loops set it, the rest stand beside them. */
export function LakeRow({ list, color, isLit, onLight }: { list: Lakes } & CardLight) {
  const { large, rest, scale } = useMemo(() => {
    const [large, others] = [list.lakes.slice(0, 2), list.lakes.slice(2)];
    const [sizes, small] = [large.map(drawnLake), others.map(drawnLake)];
    const widest = (all: { width: number }[]) => Math.max(...all.map((l) => l.width), 0);
    const narrower = large.length < 2 ? undefined : large[sizes[0].width < sizes[1].width ? 0 : 1];
    return {
      large, rest: [...others.filter(isRidden), ...others.filter((l) => !isRidden(l))],
      scale: {
        '--row': sizes.reduce((sum, l) => sum + l.width, 0) || 1, '--wider': widest(sizes) || 1, '--name': narrower?.name.length ?? 0,
        '--beside': widest(small) || 0.001, '--high': Math.max(...[...sizes, ...small].map((l) => l.height)) || 1,
      },
    };
  }, [list]);
  const one = (lake: Lake, i: number, isLarge: boolean) => {
    const { name, loopMeters, sums } = lake;
    return (
      <li key={i} className={isRidden(lake) ? undefined : 'is-open'}>
        <LakeDrawing lake={lake} color={color} perKilometer="var(--km)" />
        <b>{name}</b>
        <small>{sums.count < 2 ? kilometers(loopMeters) : isLarge ? `${times(sums.count)} around, about ${kilometers(loopMeters)} each` : times(sums.count)}</small>
      </li>
    );
  };
  const hasOpen = list.lakes.some((l) => !isRidden(l));
  return (
    <section>
      <article className={isLit ? 'loops is-lit' : 'loops'} style={{ '--c': color, ...scale } as CSSProperties} {...lightProps({ onLight })}>
        <h2><Link className="whole" href={LAKES_PATH}>{list.title}</Link></h2>
        {list.text !== null && <p>{list.text}</p>}
        <p className="loops-done num">{riddenOf(list)} ridden around so far{hasOpen && ', the dashed ones are still to ride'}. All at the same scale.</p>
        <div className="loops-row num">
          <ul className="loops-large">{large.map((l, i) => one(l, i, true))}</ul>
          {rest.length > 0 && <ul>{rest.map((l, i) => one(l, i, false))}</ul>}
        </div>
      </article>
    </section>
  );
}
