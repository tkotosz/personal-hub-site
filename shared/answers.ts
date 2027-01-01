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
  trail: TrailProgress | null;
};

export type Numbers = { countryCount: number; townCount: number; summitCount: number };
export type Area = { name: string; strength: number; shape: string[] };
export type Peak = { name: string; isPass: boolean; elevationMeters: number | null } & Position;

export type Address = { slug: string; kind: AdventureKind };

export type Photo = { id: string; isVideo: boolean; caption: string | null; position: Position | null; picture: Picture };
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
export type TripActivity = { sport: string; name: string; distanceMeters: number; durationSeconds: number; route: string[]; heights: number[] };
export type TripDay = {
  number: number;
  day: string;
  title: string | null;
  note: string | null;
  sport: string | null;
  distanceMeters: number;
  durationSeconds: number;
  elevationGainMeters: number;
  activities: TripActivity[];
  weather: Weather | null;
  towns: Town[];
  summits: Summit[];
  photos: Photo[];
};
export type Trip = {
  slug: string;
  state: AdventureState;
  name: string;
  text: string | null;
  from: string;
  to: string | null;
  cover: Photo | null;
  distanceMeters: number;
  durationSeconds: number;
  elevationGainMeters: number;
  newTownCount: number;
  newSummitCount: number;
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

type HeadCover = { picture: Picture } | null;
export type Head = {
  publicAddress: Address | null;
  publicTrip: { name: string; text: string | null; from: string; to: string | null; distanceMeters: number; cover: HeadCover } | null;
  publicTrail: { name: string; text: string | null; distanceMeters: number; doneMeters: number; cover: HeadCover } | null;
};

/** The answer of each saved query, by the name of its file. */
export type Answers = {
  adventures: { publicAdventures: Adventure[] };
  numbers: { publicPlaces: Numbers | null };
  countries: { publicPlaces: { countries: Area[] } | null };
  places: { publicPlaces: { regions: Area[]; towns: Area[]; summits: Peak[] } | null };
  routes: { publicRoutes: { lines: string[] } | null };
  address: { publicAddress: Address | null };
  head: Head;
  trip: { publicTrip: Trip | null };
  trail: { publicTrail: Trail | null };
};
export type OperationName = keyof Answers;
