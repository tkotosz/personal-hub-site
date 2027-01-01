/** A card and its line on the map light up together, whichever of the two the mouse or the focus is on. */
export type CardLight = { color: string; isLit: boolean; onLight: (isOn: boolean) => void };

export const lightProps = ({ onLight }: Pick<CardLight, 'onLight'>) => ({
  onPointerEnter: () => onLight(true), onPointerLeave: () => onLight(false), onFocus: () => onLight(true), onBlur: () => onLight(false),
});
