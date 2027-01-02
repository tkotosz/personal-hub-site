import type { LakeShown } from '@tkotosz/adventure-kit/lakes';
import type { PhotoShown, Pictures } from '@tkotosz/adventure-kit/ui';
import type { TrailShown } from '@tkotosz/adventure-kit/trail';
import type { TripShown } from '@tkotosz/adventure-kit/trip';
import type { LakePage, Photo, Picture, Trail, Trip, Weather } from '../../shared/answers.ts';

/** What the public API gives, as the kit's views draw it. */
type Shown = PhotoShown & { picture: Picture };

/** The addresses of the pictures are in the answers, so there is nothing to load for them. The clip of a video is beside its picture. */
export const PICTURES: Pictures<Shown> = { small: ({ picture }) => picture.small, large: ({ picture }) => picture.large, clip: ({ picture }) => picture.small.replace(/small$/, 'clip') };

const photoShown = (photo: Photo): Shown => ({ ...photo, width: photo.picture.width, height: photo.picture.height });

const weatherShown = ({ windMetersPerSecond, gustsMetersPerSecond, windDirectionDegrees, ...weather }: Weather) =>
  ({ ...weather, wind: { metersPerSecond: windMetersPerSecond, gustsMetersPerSecond, directionDegrees: windDirectionDegrees } });

export const tripShown = (trip: Trip) =>
  ({
    ...trip,
    cover: trip.cover && photoShown(trip.cover),
    days: trip.days.map((d) => ({ ...d, weather: d.weather && weatherShown(d.weather), photos: d.photos.map(photoShown) })),
  }) satisfies TripShown;

export const trailShown = (trail: Trail) =>
  ({
    ...trail,
    kind: trail.kind === 'TRAIL_BY_BIKE' ? 'BY_BIKE' : 'ON_FOOT',
    stamps: trail.stamps.map(({ passedOn, ...stamp }) => ({ ...stamp, stampedOn: passedOn })),
    outings: trail.outings.map((outing) => ({ ...outing, activity: outing, photos: outing.photos.map((p) => ({ ...p, photo: photoShown(p.photo) })) })),
  }) satisfies TrailShown;

export const lakeShown = (lake: LakePage) => ({ ...lake, laps: lake.laps.map((lap) => ({ ...lap, photos: lap.photos.map(photoShown) })) }) satisfies LakeShown;
