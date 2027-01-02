import { Fragment, useRef, useState } from 'react';
import { SITE } from '../../content/site.ts';
import type { Adventure } from '../../shared/answers.ts';
import { colorsOf, LAKES } from '../../shared/colors.ts';
import { listIn } from '../../shared/lakes.ts';
import { adventurePath, LAKES_PATH, numbersShown, partsOf } from '../../shared/pages.ts';
import { saidIn } from '../../shared/said.ts';
import { clausesOf } from '../../shared/words.ts';
import { useAsked } from '../api.ts';
import { Footer } from '../Footer.tsx';
import { isFirstFlight, rememberFlight } from '../home/flight.ts';
import { LakeCard } from '../home/LakeCard.tsx';
import { LakeRow } from '../home/LakeRow.tsx';
import { Plans } from '../home/Plans.tsx';
import { TrailCard } from '../home/TrailCard.tsx';
import type { CardLight } from '../home/light.ts';
import { useLightUp } from '../home/lightUp.ts';
import { roomAround } from '../home/room.ts';
import { Cover, UnderWay } from '../home/TripCards.tsx';
import { SiteMap } from '../map/SiteMap.tsx';
import { Menu } from '../Menu.tsx';
import { pageData } from '../pageData.ts';
import { Problem } from '../Problem.tsx';
import { Link, navigate, useTitle } from '../router.tsx';
import { useMapData } from '../useMapData.ts';

/** Of a lake the map has the address, of an adventure its slug. */
const pathOf = (id: string): string => (id.startsWith('/') ? id : adventurePath(id));

/** A part is here only when it has something in it. The menu and the intro are the same as the server's (server/html.ts). */
export function Home() {
  useTitle(null);
  const { texts } = pageData;
  const asked = useAsked('adventures');
  const adventures = asked.data?.publicAdventures;
  const numbers = useAsked('numbers').data?.publicPlaces;
  const kits = useAsked('kits').data?.publicKits;
  // without an answer the page is just without them
  const plans = useAsked('plans').data?.publicPlans ?? [];
  const lakes = useAsked('lakes').data;
  const list = listIn(lakes);
  const parts = partsOf(adventures, numbers, kits, texts);
  const shown = numbersShown(numbers);
  const map = useMapData(adventures, numbers, lakes);
  const [isFlight] = useState(isFirstFlight);
  /** The adventure, or the lakes, the mouse or the focus is on, on the map or in its card: both light up. */
  const [lit, setLit] = useState<string | null>(null);

  const intro = useRef<HTMLDivElement>(null);
  const room = (width: number, height: number) => {
    const { offsetTop: top, offsetLeft, offsetWidth } = intro.current ?? { offsetTop: height, offsetLeft: 0, offsetWidth: 0 };
    return roomAround({ top, right: offsetLeft + offsetWidth }, width, height);
  };
  const hero = useRef<HTMLElement>(null);
  const { unlit, onDrawn, end } = useLightUp(map.adventures, hero, isFlight);
  const light = (id: string | null) => {
    if (id !== null) end();
    setLit(id);
  };

  const colors = colorsOf(adventures ?? []);
  const going = (adventures ?? []).filter((a) => a.state !== 'FINISHED');
  const finished = (adventures ?? []).filter((a) => a.state === 'FINISHED');
  /** All strips have one scale, so that a high trail looks higher. */
  const top = Math.max(...going.flatMap((a) => a.trail?.heights ?? []), 0);
  const lightWith = (id: string, color: string): CardLight => ({ color, isLit: lit === id, onLight: (isOn) => light(isOn ? id : null) });
  const lightOf = ({ slug }: Adventure) => lightWith(slug, colors.get(slug)!);

  return (
    <>
      <header ref={hero} className={parts.map ? 'hero' : 'hero is-bare'} onPointerDownCapture={end}>
        {parts.map && (
          <SiteMap label="Map of everywhere I have been, with my adventures" {...map} room={room} isFixed fliesIn={isFlight} onArrived={rememberFlight}
            lit={lit} unlit={unlit} onDrawn={onDrawn} onLight={light} hrefOf={pathOf} onOpen={(id) => navigate(pathOf(id))} />
        )}
        <Menu parts={parts} path="/" />
        <div ref={intro} className="intro" id="content">
          <h1>{SITE.name}</h1>
          {texts.intro !== null && <p>{clausesOf(texts.intro).map((c, i) => <Fragment key={i}>{i > 0 && ' '}<span>{c}</span></Fragment>)}</p>}
          {shown.length > 0 && (
            <div className="numbers">
              {shown.map(({ href, number, text }) => <Link key={text} href={href}><b className="num">{number}</b>{text}</Link>)}
            </div>
          )}
        </div>
      </header>
      <main className="home">
        {asked.state === 'failed' && <section><Problem text="My adventures can't be loaded right now." retry={asked.retry} /></section>}
        {parts.adventures && (
          <div id="adventures">
            {going.length > 0 && (
              <section>
                <h2 className="unseen">Under way</h2>
                {going.map((a, i) => (a.trail === null
                  ? <UnderWay key={a.slug} adventure={a} isFirst={i === 0} {...lightOf(a)} />
                  : <TrailCard key={a.slug} adventure={a} trail={a.trail} top={top} {...lightOf(a)} />))}
              </section>
            )}
            {finished.length > 0 && (
              <section>
                <h2>Finished</h2>
                <ul className="covers">{finished.map((a) => <Cover key={a.slug} adventure={a} {...lightOf(a)} />)}</ul>
              </section>
            )}
          </div>
        )}
        {(lakes?.publicLakePages ?? []).map((p) => <LakeCard key={p.slug} lake={p} {...lightWith(list === null ? adventurePath(p.slug) : LAKES_PATH, LAKES)} />)}
        {list !== null && <LakeRow list={list} {...lightWith(LAKES_PATH, LAKES)} />}
        {plans.length > 0 && <Plans plans={plans} />}
        {parts.projects && (
          <section id="projects">
            <h2>Projects</h2>
            <ul className="projects">
              {texts.projects.map(({ name, text, href }) => <li key={href}><h3><a className="whole" href={href}>{name}</a></h3><p>{text}</p></li>)}
            </ul>
          </section>
        )}
        {parts.about && (
          <section id="about">
            <h2>About</h2>
            {texts.about.map((paragraph) => (
              <p key={paragraph}>
                {saidIn(paragraph, { parts, adventures, kits, lakes }).map(({ text, href }, i) => (
                  <Fragment key={i}>{href === null ? text : href.startsWith('/') ? <Link href={href}>{text}</Link> : <a href={href}>{text}</a>}</Fragment>
                ))}
              </p>
            ))}
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
