/** What the site's map draws, whichever of the two maps it is: MapLibre's from the kit, or the plain lines. */
export type Coordinate = [longitude: number, latitude: number];
/** A country, region or town: its outlines, and how much the owner was there, 1 to 5. */
export type Shape = { name: string; strength: number; rings: Coordinate[][] };
export type Point = { name: string; at: Coordinate };
export type MapAdventure = { id: string; /** Empty: only its line is drawn, with nothing to open. */ name: string; /** A word or two behind the name. */ note: string; color: string; done: Coordinate[][]; ahead: Coordinate[][] };
/** What the map goes to. It moves only when the key is another one. */
export type Focus = { key: string; name: string; points: Coordinate[] };
export type Room = { top: number; right: number; bottom: number; left: number };

export type MapProps = {
  /** What the map is, for whoever can't see it. */
  label: string;
  adventures: MapAdventure[];
  /** The adventure that stands out; the others step back. */
  lit: string | null;
  onLight: (id: string | null) => void;
  hrefOf: (id: string) => string;
  onOpen: (id: string) => void;
  countries?: Shape[];
  regions?: Shape[];
  towns?: Shape[];
  summits?: Point[];
  /** Everywhere the owner went, faint. */
  routes?: Coordinate[][];
  focus?: Focus | null;
  /** What lies over the map: this much of each side is kept free. */
  room: (width: number, height: number) => Room;
};
