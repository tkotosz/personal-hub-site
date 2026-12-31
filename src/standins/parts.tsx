import type { Photo, Summit, Town } from '../../shared/answers.ts';
import { count, counted } from '../kit.ts';
import type { MapProps, Room } from '../map/types.ts';
import type { Pictures } from './pictures.ts';
import './standins.css';

export function Facts({ facts }: { facts: [text: string, number: string][] }) {
  return (
    <dl className="facts num">
      {facts.map(([text, number]) => <div key={text}><dt>{text}</dt><dd>{number}</dd></div>)}
    </dl>
  );
}

export function Photos({ photos, pictures }: { photos: Photo[]; pictures: Pictures }) {
  if (photos.length === 0) return null;
  return (
    <ul className="photos">
      {photos.map((photo) => {
        const large = pictures.large(photo);
        const picture = <img src={pictures.small(photo)} width={photo.picture.width ?? undefined} height={photo.picture.height ?? undefined} alt={photo.caption ?? 'Photo'} loading="lazy" />;
        return (
          <li key={photo.id}>
            {typeof large === 'string' ? <a href={large}>{picture}</a> : picture}
            {photo.caption !== null && <p>{photo.caption}</p>}
          </li>
        );
      })}
    </ul>
  );
}

/** The new towns and summits of a day or an outing. */
export function Firsts({ towns, summits }: { towns: Town[]; summits: Summit[] }) {
  const [newTowns, newSummits] = [towns.filter((t) => t.isFirst), summits.filter((s) => s.isFirst)];
  return (
    <>
      {newSummits.map((s) => <p key={s.name}>First time {s.isPass ? 'over' : 'on'} {s.name}{s.elevationMeters !== null && `, ${count(s.elevationMeters)} m`}</p>)}
      {newTowns.length > 0 && <p>{counted(newTowns.length, 'new town', 'new towns')}: {newTowns.map((t) => t.name).join(', ')}</p>}
    </>
  );
}

const room = (): Room => ({ top: 24, right: 24, bottom: 30, left: 24 });
/** The props of a map with nothing to open on it. */
export const still: Pick<MapProps, 'lit' | 'onLight' | 'hrefOf' | 'onOpen' | 'room'> = { lit: null, onLight: () => {}, hrefOf: () => '', onOpen: () => {}, room };
