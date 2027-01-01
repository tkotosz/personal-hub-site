import { TripView } from '@tkotosz/adventure-kit/trip';
import { useMemo, type ReactNode } from 'react';
import type { Trip } from '../../shared/answers.ts';
import { PICTURES, tripShown } from './shown.ts';
import './styles.ts';

/** A trip as the hub shows it, with the site's menu over it and its foot below. */
export default function TripPage({ trip, menu, foot }: { trip: Trip; menu: ReactNode; foot: ReactNode }) {
  const shown = useMemo(() => tripShown(trip), [trip]);
  return <TripView trip={shown} pictures={PICTURES} bar={<div className="trip-bar">{menu}</div>} tools={null} foot={foot} />;
}
