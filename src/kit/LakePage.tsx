import { LakeView } from '@tkotosz/adventure-kit/lakes';
import { useMemo, type ReactNode } from 'react';
import type { LakePage as Lake } from '../../shared/answers.ts';
import { LAKES } from '../../shared/colors.ts';
import { lakeShown, PICTURES } from './shown.ts';
import './styles.ts';

/** A lake with its laps as the hub shows it, in the color it has on the site's map. */
export default function LakePage({ lake, menu, foot }: { lake: Lake; menu: ReactNode; foot: ReactNode }) {
  const shown = useMemo(() => lakeShown(lake), [lake]);
  return <LakeView lake={shown} title={lake.name} pictures={PICTURES} bar={<div className="trip-bar">{menu}</div>} tools={null} color={LAKES} foot={foot} />;
}
