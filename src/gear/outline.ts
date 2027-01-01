/** The middle of an outline, where its dot is: of the box around its points. A path has only absolute ones (`M376 342C369 342 359 349 354 354Z`). */
export function middleOf(path: string): [x: number, y: number] {
  const numbers = (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const middle = (all: number[]) => (all.length === 0 ? 0 : (Math.min(...all) + Math.max(...all)) / 2);
  return [middle(numbers.filter((_, i) => i % 2 === 0)), middle(numbers.filter((_, i) => i % 2 === 1))];
}
