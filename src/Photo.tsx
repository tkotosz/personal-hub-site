import type { Picture } from '../shared/answers.ts';

/** A picture in the size it is shown at: the browser takes the small or the large file. `sizes`: how wide it is on the page. `isFirst`: one sees it at once. */
export function Photo({ picture, sizes, alt = '', isFirst = false }: { picture: Picture; sizes: string; alt?: string; isFirst?: boolean }) {
  const { small, large, width, height } = picture;
  // the longer side is 400 or 1600 pixels, and the browser wants to know the width
  const share = width === null || height === null ? 1 : width / Math.max(width, height);
  return (
    <img src={small} srcSet={large === null ? undefined : `${small} ${Math.round(400 * share)}w, ${large} ${Math.round(1600 * share)}w`} sizes={large === null ? undefined : sizes}
      width={width ?? undefined} height={height ?? undefined} alt={alt} loading={isFirst ? 'eager' : 'lazy'} decoding="async" />
  );
}
