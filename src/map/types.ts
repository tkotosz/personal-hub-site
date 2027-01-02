/** What the site's map draws, whichever of the two maps it is: the kit's with MapLibre, or the plain lines. */
export type Coordinate = [longitude: number, latitude: number];
/** A country, region or town: its outlines, and how much the owner was there, 1 to 5. */
export type Shape = { name: string; strength: number; rings: Coordinate[][] };
export type Point = { name: string; at: Coordinate; elevationMeters: number | null };
export type MapAdventure = { id: string; name: string; /** A word or two behind the name. */ note: string; /** The day it began, null before that: in this order they light up. */ from: string | null; color: string; done: Coordinate[][]; ahead: Coordinate[][]; /** Under the others, and its name takes only a place they leave. */ isUnder?: boolean };
/** What the map goes to. It moves only when the key is another one; without points it stays where it is. */
export type Focus = { key: string; name: string; points: Coordinate[] };
export type Room = { top: number; right: number; bottom: number; left: number };
export type PlaceKind = 'countries' | 'regions' | 'towns' | 'summits';

/** Keep the lists (useMemo): a layer is drawn again when it is another one. */
export type MapProps = {
  /** What the map is, for whoever can't see it. */
  label: string;
  adventures: MapAdventure[];
  /** The adventure that stands out; the others step back. */
  lit: string | null;
  /** Those that are not lit yet: dim, and they come up softly once they are not in it. It counts only while none is `lit`. */
  unlit?: string[];
  onLight: (id: string | null) => void;
  hrefOf: (id: string) => string;
  onOpen: (id: string) => void;
  /** From far away; where there are regions and towns, they take their place closer in. */
  countries?: Shape[];
  regions?: Shape[];
  towns?: Shape[];
  summits?: Point[];
  /** Everywhere the owner went, faint. */
  routes?: Coordinate[][];
  /** What it is about: the rest holds back. */
  about?: 'adventures' | 'places' | 'summits';
  focus?: Focus | null;
  /** What lies over the map: this much of each side is kept free. */
  room: (width: number, height: number) => Room;
};

/** What only the map that needs WebGL can do. */
export type LiveProps = MapProps & {
  /** The top of a page to scroll past: only the adventures on it can be tapped. */
  isFixed?: boolean;
  /** It comes in from the globe, and then calls `onArrived`. */
  fliesIn?: boolean;
  onArrived?: () => void;
  /** The adventures are drawn, on the map that stays. */
  onDrawn?: () => void;
  /** How close it is, after each move. */
  onZoom?: (zoom: number) => void;
  /** A place was tapped: its place in the list of its kind. */
  onPlace?: (kind: PlaceKind, index: number) => void;
};
