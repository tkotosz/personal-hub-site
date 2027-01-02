import { LakesView } from '@tkotosz/adventure-kit/lakes';
import type { ReactNode } from 'react';
import type { Lake, Lakes } from '../../shared/answers.ts';
import { LAKES } from '../../shared/colors.ts';
import { adventurePath } from '../../shared/pages.ts';
import { navigate } from '../router.tsx';
import './styles.ts';

const pageOf = ({ pageSlug }: Lake) => pageSlug && adventurePath(pageSlug);

/** How far the menu reaches down over the map, with what it has above it. */
const MENU = 64;

/** The list of lakes as the hub shows it, in the color they have on the site's map. */
export default function LakesPage({ list, menu, foot }: { list: Lakes; menu: ReactNode; foot: ReactNode }) {
  return <LakesView list={list} bar={<div className="trip-bar">{menu}</div>} barHeight={MENU} tools={null} color={LAKES} hrefOf={pageOf} onGo={navigate} foot={foot} />;
}
