/** What the saved queries (operations/) answer, as schema/public.graphql has it. */

export type AdventureKind = 'TRIP' | 'TRAIL_ON_FOOT' | 'TRAIL_BY_BIKE';
export type AdventureState = 'PLANNED' | 'ONGOING' | 'FINISHED';
export type Picture = { small: string; large: string | null; width: number | null; height: number | null };
type Position = { latitude: number; longitude: number };

export type StageShare = { number: number; distanceMeters: number; isDone: boolean; doneShares: number[] };
export type TrailProgress = {
  officialMeters: number | null;
  doneStageCount: number;
  stampCount: number;
  passedStampCount: number;
  stages: StageShare[];
  heights: number[];
  next: { number: number; name: string; distanceMeters: number; climbMeters: number } | null;
  lastOuting: { name: string; day: string; picture: Picture | null } | null;
};
export type Adventure = {
  slug: string;
  kind: AdventureKind;
  state: AdventureState;
  name: string;
  text: string | null;
  from: string | null;
  to: string | null;
  dayCount: number;
  distanceMeters: number;
  doneMeters: number;
  elevationGainMeters: number;
  cover: Picture | null;
  done: string[];
  ahead: string[];
  /** Of a trip of one day, along its whole way. Null for all others, and where they are not known. */
  heights: number[] | null;
  trail: TrailProgress | null;
};

/** A trip still to come. `month`: such as 2027-06; `distanceMeters`: to ten kilometers, 0 while it is not known. */
export type Plan = { name: string; summary: string | null; month: string; distanceMeters: number };

export type Numbers = { countryCount: number; townCount: number; summitCount: number };
export type Area = { name: string; strength: number; shape: string[] };
export type Peak = { name: string; isPass: boolean; elevationMeters: number | null } & Position;

/** A lake is never among the adventures: it has a page, and that is a question of its own. */
export type Address = { slug: string; kind: AdventureKind | 'LAKE' };

export type Photo = { id: string; isVideo: boolean; hasClip: boolean; caption: string | null; position: Position | null; picture: Picture };
export type Town = { name: string; isFirst: boolean };
export type Summit = Peak & { isFirst: boolean };
export type Sky =
  | 'CLEAR' | 'MOSTLY_CLEAR' | 'PARTLY_CLOUDY' | 'OVERCAST' | 'FOG' | 'DRIZZLE' | 'RAIN' | 'HEAVY_RAIN' | 'SHOWERS' | 'FREEZING_RAIN' | 'SNOW' | 'HEAVY_SNOW'
  | 'THUNDERSTORM' | 'UNKNOWN';
export type Weather = {
  temperatureCelsius: number;
  lowestCelsius: number;
  highestCelsius: number;
  sky: Sky;
  daylight: boolean;
  windMetersPerSecond: number;
  gustsMetersPerSecond: number;
  windDirectionDegrees: number;
};
/** `takenAt`, to the minute, and `alongMeters`, from where the day began: only of the photos of a trip of one day, and null where nobody knows. */
export type TripPhoto = Photo & { takenAt: string | null; alongMeters: number | null };
export type TripActivity = {
  sport: string;
  name: string;
  /** Both only on a trip of one day, to the minute. Null where it is not known. */
  startedAt: string | null;
  endedAt: string | null;
  distanceMeters: number;
  /** Without its pauses. */
  durationSeconds: number;
  route: string[];
  heights: number[];
};
export type TripDay = {
  number: number;
  day: string;
  title: string | null;
  note: string | null;
  sport: string | null;
  distanceMeters: number;
  durationSeconds: number;
  elevationGainMeters: number;
  /** Null where it is not known. */
  elevationLossMeters: number | null;
  activities: TripActivity[];
  weather: Weather | null;
  /** All of the day, known before or not. */
  towns: { name: string }[];
  summits: Omit<Peak, 'isPass'>[];
  photos: TripPhoto[];
  /** The large one of the day, by its `id`. Null: the owner chose none. */
  mainPhotoId: string | null;
};
export type Trip = {
  slug: string;
  state: AdventureState;
  name: string;
  text: string | null;
  from: string;
  to: string | null;
  /** The one its times are in, such as Europe/London: only of a trip of one day. */
  timeZone: string | null;
  cover: TripPhoto | null;
  distanceMeters: number;
  durationSeconds: number;
  elevationGainMeters: number;
  days: TripDay[];
};

export type TrailStage = {
  number: number;
  name: string;
  distanceMeters: number;
  climbMeters: number;
  isDone: boolean;
  doneParts: { from: number; to: number }[];
  route: string;
  heights: number[];
};
/** `alongMeters`: from the trail's start. */
export type Stamp = { name: string; stage: number; alongMeters: number; passedOn: string | null } & Position;
export type Outing = {
  number: number;
  day: string;
  name: string;
  sport: string;
  distanceMeters: number;
  durationSeconds: number;
  elevationGainMeters: number | null;
  note: string | null;
  stages: number[];
  onTrailMeters: number;
  towns: Town[];
  summits: Summit[];
  photos: { photo: Photo; stage: number | null; alongMeters: number | null }[];
  /** The large one of the outing, by its `id`. Null: the owner chose none. */
  mainPhotoId: string | null;
};
export type TrailSource = { name: string; url: string };
export type Trail = {
  slug: string;
  kind: AdventureKind;
  state: AdventureState;
  name: string;
  text: string | null;
  source: TrailSource;
  distanceMeters: number;
  officialMeters: number | null;
  doneMeters: number;
  cover: Photo | null;
  stages: TrailStage[];
  stamps: Stamp[];
  outings: Outing[];
};

/** Of all laps around a lake. `count` is 0 while it is still to ride. */
export type LapSums = {
  count: number;
  distanceMeters: number;
  durationSeconds: number;
  /** Null when none was ridden in one day as a ride of its own. */
  fastestSeconds: number | null;
  /** Of the fastest one, else of the last one. Null when that is not known. */
  elevationGainMeters: number | null;
  /** The days of the first one. */
  firstFrom: string | null;
  firstTo: string | null;
  /** The last day of the last one. */
  lastTo: string | null;
  /** How long the last ride was, when every lap was a part of a longer one. */
  rideMeters: number | null;
};
/** `outline`: closed lines, from OpenStreetMap, which has to be named beside them. `way`: a lap once there is one, else one suggested. */
type Water = { loopMeters: number; outline: string[]; way: string[]; sums: LapSums };
/** A lake on the list. `pageSlug`: of its own page, null when it has none. */
export type Lake = { name: string; pageSlug: string | null } & Water;
export type Lakes = { title: string; text: string | null; lakes: Lake[] };
/** `rideMeters`: how long the whole ride was, when the lap was a part of it. Its time is then only about. */
export type Lap = {
  name: string;
  from: string;
  to: string;
  dayCount: number;
  distanceMeters: number;
  durationSeconds: number;
  elevationGainMeters: number | null;
  rideMeters: number | null;
  isFastest: boolean;
  /** Why it does not count as the fastest. */
  notFastestBecause: string | null;
  route: string[];
  photos: Photo[];
};
/** A lake with its laps. Its name is that of the page, such as Around Mirror Lake. */
export type LakePage = { slug: string; name: string; text: string | null; cover: Photo | null; laps: Lap[] } & Water;
/** The same for a card. */
export type LakePageListed = Omit<LakePage, 'laps' | 'cover' | 'loopMeters'> & { preview: string | null };

/** `SCALE`: weighed by the owner; `MAKER`: what the maker says. */
export type Weight = { grams: number; from: 'SCALE' | 'MAKER' };
/** What things weigh together, in one of the kit's variants. `…NotWeighed`: how many are not in the sum. */
export type Sum = { variant: string | null; carriedGrams: number; wornGrams: number; carriedNotWeighed: number; wornNotWeighed: number };
/** What a kit is about: a bike. */
export type Subject = {
  name: string;
  brand: string | null;
  model: string | null;
  weight: Weight | null;
  about: string | null;
  officialLink: string | null;
  picture: Picture | null;
  packedIn: { slug: string; name: string }[];
};
/** `isWorn`: or fixed to the bike. `kitSlug`: the kit that is about this. */
export type Line = {
  name: string;
  brand: string | null;
  model: string | null;
  part: string | null;
  about: string | null;
  quantity: number;
  weight: Weight | null;
  bag: string | null;
  variant: string | null;
  isWorn: boolean;
  officialLink: string | null;
  picture: Picture | null;
  kitSlug: string | null;
};
export type Group = { name: string; sums: Sum[]; lines: Line[] };
export type Bag = { name: string; liters: number | null; sums: Sum[] };
/** `path`: in the measure of the photo's `width` and `height`. */
export type Outline = { bag: string; path: string };
export type KitPhoto = { title: string | null; width: number; height: number; picture: Picture; outlines: Outline[] };
/** A kit in the list of them. */
export type KitListed = {
  slug: string;
  name: string;
  text: string | null;
  describes: Subject | null;
  facts: { name: string; value: string }[];
  variants: string[];
  sums: Sum[];
  photos: { title: string | null; picture: Picture }[];
};
export type Kit = Omit<KitListed, 'photos'> & { groups: Group[]; bags: Bag[]; photos: KitPhoto[] };

export type Head = {
  publicAddress: Address | null;
  publicTrip: { name: string; text: string | null; from: string; to: string | null; distanceMeters: number; preview: string | null } | null;
  publicTrail: { name: string; text: string | null; distanceMeters: number; doneMeters: number; preview: string | null } | null;
  publicLakePage: { name: string; text: string | null; sums: { count: number; distanceMeters: number }; preview: string | null } | null;
};

/** The answer of each saved query, by the name of its file. */
export type Answers = {
  adventures: { publicAdventures: Adventure[] };
  plans: { publicPlans: Plan[] };
  numbers: { publicPlaces: Numbers | null };
  countries: { publicPlaces: { countries: Area[] } | null };
  places: { publicPlaces: { regions: Area[]; towns: Area[]; summits: Peak[] } | null };
  routes: { publicRoutes: { lines: string[] } | null };
  address: { publicAddress: Address | null };
  head: Head;
  trip: { publicTrip: Trip | null };
  trail: { publicTrail: Trail | null };
  lakes: { publicLakes: Lakes | null; publicLakePages: LakePageListed[] };
  lake: { publicLakePage: LakePage | null };
  kits: { publicKits: KitListed[] };
  kit: { publicKit: Kit | null };
};
export type OperationName = keyof Answers;
