import type { LakeShown } from '@tkotosz/adventure-kit/lakes';
import type { PhotoShown, Pictures } from '@tkotosz/adventure-kit/ui';
import type { TrailShown } from '@tkotosz/adventure-kit/trail';
import type { TripShown } from '@tkotosz/adventure-kit/trip';
import type { LakePage, Photo, Picture, Trail, Trip, TripPhoto, Weather } from '../../shared/answers.ts';

/** What the public API gives, as the kit's views draw it. */
type Shown = PhotoShown & { picture: Picture };

/** The addresses of the pictures are in the answers, so there is nothing to load for them. The clip of a video is beside its picture. */
export const PICTURES: Pictures<Shown> = { small: ({ picture }) => picture.small, large: ({ picture }) => picture.large, clip: ({ picture }) => picture.small.replace(/small$/, 'clip') };

const photoShown = (photo: Photo): Shown => ({ ...photo, width: photo.picture.width, height: photo.picture.height });

const tripPhotoShown = ({ takenAt, ...photo }: TripPhoto) => ({ ...photoShown(photo), alongMeters: photo.alongMeters, takenAt: takenAt ?? undefined });

const weatherShown = ({ windMetersPerSecond, gustsMetersPerSecond, windDirectionDegrees, ...weather }: Weather) =>
  ({ ...weather, wind: { metersPerSecond: windMetersPerSecond, gustsMetersPerSecond, directionDegrees: windDirectionDegrees } });

/** Only a trip of one day says its times and how far down it went. */
export const tripShown = (trip: Trip) =>
  ({
    ...trip,
    timeZone: trip.timeZone ?? undefined,
    cover: trip.cover && tripPhotoShown(trip.cover),
    days: trip.days.map((d) => ({
      ...d,
      elevationLossMeters: trip.from === trip.to ? d.elevationLossMeters : null,
      weather: d.weather && weatherShown(d.weather),
      photos: d.photos.map(tripPhotoShown),
      activities: d.activities.map((a) => ({ ...a, startedAt: a.startedAt ?? undefined })),
    })),
  }) satisfies TripShown;

export const trailShown = (trail: Trail) =>
  ({
    ...trail,
    kind: trail.kind === 'TRAIL_BY_BIKE' ? 'BY_BIKE' : 'ON_FOOT',
    stamps: trail.stamps.map(({ passedOn, ...stamp }) => ({ ...stamp, stampedOn: passedOn })),
    outings: trail.outings.map((outing) => ({ ...outing, activity: outing, photos: outing.photos.map((p) => ({ ...p, photo: photoShown(p.photo) })) })),
  }) satisfies TrailShown;

export const lakeShown = (lake: LakePage) => ({ ...lake, laps: lake.laps.map((lap) => ({ ...lap, photos: lap.photos.map(photoShown) })) }) satisfies LakeShown;
