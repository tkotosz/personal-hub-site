/** Whose data the site shows. The licenses ask for these names, and OpenStreetMap's and Open-Meteo's also for what was changed
 * and for a link to the license. */
export const SOURCES: { name: string; href: string; text: string; license?: { name: string; href: string } }[] = [
  {
    name: 'OpenStreetMap',
    href: 'https://www.openstreetmap.org/copyright',
    text:
      'Regions, towns, summits, passes and the outlines of lakes are © OpenStreetMap contributors, under the Open Database License (ODbL). What was changed: the outlines of regions and towns are simplified '
      + '(to 500 and 100 meters) and very small parts left out, and only places I have been to are kept, found by comparing them with my own recordings and photos. '
      + 'The outlines of lakes are simplified (to 5 to 30 meters), and only the water a ride goes around is kept.',
    license: { name: 'Open Database License 1.0', href: 'https://opendatacommons.org/licenses/odbl/1-0/' },
  },
  { name: 'Natural Earth', href: 'https://www.naturalearthdata.com/', text: 'The outlines of countries, simplified to 1 kilometer. In the public domain.' },
  { name: 'OpenFreeMap and OpenMapTiles', href: 'https://openfreemap.org/', text: 'The background of the maps: tiles by OpenFreeMap, © OpenMapTiles, from OpenStreetMap data.' },
  {
    name: 'Open-Meteo',
    href: 'https://open-meteo.com/',
    text: 'The weather of each day, under CC BY 4.0. What was changed: it is rounded, to whole degrees, whole meters per second and eight directions of the wind.',
    license: { name: 'Creative Commons Attribution 4.0', href: 'https://creativecommons.org/licenses/by/4.0/' },
  },
  { name: 'Garmin', href: 'https://www.garmin.com/', text: 'My activities were recorded with a Garmin device: where they went, how far and how high.' },
  { name: 'The trails', href: '/#adventures', text: 'The line, stages and stamping points of a trail come from those who made it, as its page says. Its files are on their own website.' },
];
