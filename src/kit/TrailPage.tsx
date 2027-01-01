import { TrailView } from '@tkotosz/adventure-kit/trail';
import { useMemo, type ReactNode } from 'react';
import type { Trail } from '../../shared/answers.ts';
import { PICTURES, trailShown } from './shown.ts';
import './styles.ts';

/** A trail as the hub shows it, in the color it has on the site's maps. */
export default function TrailPage({ trail, color, menu, foot }: { trail: Trail; color: string | undefined; menu: ReactNode; foot: ReactNode }) {
  const shown = useMemo(() => trailShown(trail), [trail]);
  return <TrailView trail={shown} pictures={PICTURES} bar={<div className="trip-bar">{menu}</div>} tools={null} color={color} foot={foot} />;
}
