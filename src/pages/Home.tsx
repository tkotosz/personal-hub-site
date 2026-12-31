import { useState } from 'react';
import { ABOUT, PROJECTS, SITE } from '../../content/site.ts';
import { adventurePath, numbersShown, partsOf } from '../../shared/pages.ts';
import { useAsked } from '../api.ts';
import { Footer } from '../Footer.tsx';
import { TrailCard } from '../home/TrailCard.tsx';
import { Cover, UnderWay } from '../home/TripCards.tsx';
import { colorsOf } from '../map/adventures.ts';
import { SiteMap } from '../map/SiteMap.tsx';
import type { Room } from '../map/types.ts';
import { Menu } from '../Menu.tsx';
import { Problem } from '../Problem.tsx';
import { Link, navigate, useTitle } from '../router.tsx';
import { useMapData } from '../useMapData.ts';

/** The name and the intro lie over the map: beside them on wide screens, above them on a phone. */
const room = (width: number, height: number): Room =>
  width >= 820
    ? { top: 100, right: Math.max(60, (width - 1180) / 2), bottom: 120, left: Math.min(width * 0.4, 620) }
    : { top: 90, right: 26, bottom: Math.min(300, height * 0.5), left: 26 };

/** A part is here only when it has something in it. The menu and the intro are the same as the server's (server/html.ts). */
export function Home() {
  useTitle(null);
  const asked = useAsked('adventures');
  const adventures = asked.data?.publicAdventures;
  const numbers = useAsked('numbers').data?.publicPlaces;
  const parts = partsOf(adventures, numbers);
  const shown = numbersShown(numbers);
  const map = useMapData(adventures, numbers);
  const [lit, setLit] = useState<string | null>(null);

  const colors = colorsOf(adventures ?? []);
  const going = (adventures ?? []).filter((a) => a.state !== 'FINISHED');
  const finished = (adventures ?? []).filter((a) => a.state === 'FINISHED');
  /** All strips have one scale, so that a high trail looks higher. */
  const top = Math.max(...going.flatMap((a) => a.trail?.heights ?? []), 0);

  return (
    <>
      <header className={parts.map ? 'hero' : 'hero is-bare'}>
        {parts.map && (
          <SiteMap label="Map of everywhere I have been, with my adventures" {...map} room={room} lit={lit} onLight={setLit} hrefOf={adventurePath} onOpen={(slug) => navigate(adventurePath(slug))} />
        )}
        <Menu parts={parts} path="/" />
        <div className="intro" id="content">
          <h1>{SITE.name}</h1>
          <p>{SITE.intro}</p>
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
                <h2>Under way</h2>
                {going.map((a) => (a.trail === null
                  ? <UnderWay key={a.slug} adventure={a} color={colors.get(a.slug)!} />
                  : <TrailCard key={a.slug} adventure={a} trail={a.trail} color={colors.get(a.slug)!} top={top} />))}
              </section>
            )}
            {finished.length > 0 && (
              <section>
                <h2>Finished</h2>
                <ul className="covers">{finished.map((a) => <Cover key={a.slug} adventure={a} color={colors.get(a.slug)!} />)}</ul>
              </section>
            )}
          </div>
        )}
        <section id="projects">
          <h2>Projects</h2>
          <ul className="projects">
            {PROJECTS.map(({ name, text, href }) => <li key={href}><h3><a className="whole" href={href}>{name}</a></h3><p>{text}</p></li>)}
          </ul>
        </section>
        <section id="about">
          <h2>About</h2>
          {ABOUT.map((text) => <p key={text}>{text}</p>)}
        </section>
      </main>
      <Footer />
    </>
  );
}
