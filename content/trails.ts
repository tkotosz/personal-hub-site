/**
 * Who made a trail: its page names them and sends whoever wants the file or the rules of the trail there. By the last part of
 * the trail's address, so change it here when the owner gives a trail another address. Without an entry the page says only that
 * the trail comes from those who made it, and the server logs a warning.
 */
export type TrailSource = { name: string; href: string };

// TODO(owner): an entry for each trail that is put on the site. The first one is the invented trail of the mock.
export const TRAIL_SOURCES: Record<string, TrailSource> = {
  'lantern-way': { name: 'Friends of the Lantern Way', href: 'https://lanterns.example.com/' },
};
