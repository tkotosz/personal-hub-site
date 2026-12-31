/** Where the names of the adventures stand on the plain map: beside their lines and never over each other. */
export type Spot = [x: number, y: number];
type Label = { id: string; text: string; spots: Spot[] };
type Area = { left: number; top: number; right: number; bottom: number };

const HEIGHT = 30;
const GAP = 14;
/** Wide enough for the font of the labels, so nothing has to be measured. */
export const widthOf = (text: string): number => text.length * 7.6 + 46;

/** The left top corner of each label; one without a free place is left out (the adventure is in the list too). */
export function placed(labels: Label[], area: Area): Map<string, Spot> {
  const taken: Area[] = [];
  const places = new Map<string, Spot>();
  for (const { id, text, spots } of labels) {
    const width = widthOf(text);
    const corners = spots.flatMap(([x, y]): Spot[] => [[x - width / 2, y - GAP - HEIGHT], [x - width / 2, y + GAP], [x + GAP, y - HEIGHT / 2], [x - GAP - width, y - HEIGHT / 2]]);
    const free = corners.find(([left, top]) => {
      const [right, bottom] = [left + width, top + HEIGHT];
      return left >= area.left && top >= area.top && right <= area.right && bottom <= area.bottom && taken.every((t) => right < t.left || left > t.right || bottom < t.top || top > t.bottom);
    });
    if (free === undefined) continue;
    places.set(id, free);
    taken.push({ left: free[0], top: free[1], right: free[0] + width, bottom: free[1] + HEIGHT });
  }
  return places;
}
