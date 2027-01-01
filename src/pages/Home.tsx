import { Fragment, useRef, useState } from 'react';
import { SITE } from '../../content/site.ts';
import type { Adventure } from '../../shared/answers.ts';
import { colorsOf } from '../../shared/colors.ts';
import { adventurePath, numbersShown, partsOf } from '../../shared/pages.ts';
import { saidIn } from '../../shared/said.ts';
import { clausesOf } from '../../shared/words.ts';
import { useAsked } from '../api.ts';
import { Footer } from '../Footer.tsx';
import { isFirstFlight, rememberFlight } from '../home/flight.ts';
import { Plans } from '../home/Plans.tsx';
import { TrailCard } from '../home/TrailCard.tsx';
import type { CardLight } from '../home/light.ts';
import { useLightUp } from '../home/lightUp.ts';
import { Cover, UnderWay } from '../home/TripCards.tsx';
import { SiteMap } from '../map/SiteMap.tsx';
import type { Room } from '../map/types.ts';
import { Menu } from '../Menu.tsx';
import { pageData } from '../pageData.ts';
import { Problem } from '../Problem.tsx';
import { Link, navigate, useTitle } from '../router.tsx';
import { useMapData } from '../useMapData.ts';

/** The name and the intro lie over the map: beside them on wide screens, above them on a phone. A low window has less room to give. */
const room = (width: number, height: number): Room =>
  width >= 820
    ? { top: Math.min(120, height * 0.3), right: Math.max(60, (width - 1180) / 2), bottom: Math.min(230, height * 0.3), left: Math.min(width * 0.4, 620) }
    : { top: Math.min(114, height * 0.3), right: 26, bottom: Math.min(300, height * 0.5), left: 26 };

const NONE: Adventure[] = [];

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
  const parts = partsOf(adventures, numbers, kits, texts);
  const shown = numbersShown(numbers);
  const map = useMapData(adventures, numbers);
  const [isFlight] = useState(isFirstFlight);
  /** The adventure the mouse or the focus is on, on the map or in its card: both light up. */
  const [lit, setLit] = useState<string | null>(null);

  const hero = useRef<HTMLElement>(null);
  const { unlit, onDrawn, end } = useLightUp(adventures ?? NONE, hero, isFlight);
  const light = (slug: string | null) => {
    if (slug !== null) end();
    setLit(slug);
  };

  const colors = colorsOf(adventures ?? []);
  const going = (adventures ?? []).filter((a) => a.state !== 'FINISHED');
  const finished = (adventures ?? []).filter((a) => a.state === 'FINISHED');
  /** All strips have one scale, so that a high trail looks higher. */
  const top = Math.max(...going.flatMap((a) => a.trail?.heights ?? []), 0);
  const lightOf = ({ slug }: Adventure): CardLight => ({ color: colors.get(slug)!, isLit: lit === slug, onLight: (isOn) => light(isOn ? slug : null) });

  return (
    <>
      <header ref={hero} className={parts.map ? 'hero' : 'hero is-bare'} onPointerDownCapture={end}>
        {parts.map && (
          <SiteMap label="Map of everywhere I have been, with my adventures" {...map} room={room} isFixed fliesIn={isFlight} onArrived={rememberFlight}
            lit={lit} unlit={unlit} onDrawn={onDrawn} onLight={light} hrefOf={adventurePath} onOpen={(slug) => navigate(adventurePath(slug))} />
        )}
        <Menu parts={parts} path="/" />
        <div className="intro" id="content">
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
                {saidIn(paragraph, { parts, adventures, kits }).map(({ text, href }, i) => (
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
