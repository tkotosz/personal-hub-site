import type { CSSProperties } from 'react';
import type { Picture } from '../shared/answers.ts';

type Props = { picture: Picture; alt?: string; isThumbnail?: boolean; isWhole?: boolean; isFirst?: boolean };

/**
 * A picture. Its small file has 400 pixels on the longer side, enough only for a thumbnail: anywhere else the large one is shown,
 * with the small one behind it until it is there. `isWhole`: nothing of it is cut off. `isFirst`: one sees it at once.
 */
export function Photo({ picture: { small, large, width, height }, alt = '', isThumbnail = false, isWhole = false, isFirst = false }: Props) {
  const isLarge = large !== null && !isThumbnail;
  const behind: CSSProperties = { backgroundImage: `url("${small}")`, backgroundPosition: 'center', backgroundSize: isWhole ? 'contain' : 'cover', backgroundRepeat: 'no-repeat' };
  return (
    <img src={isLarge ? large : small} style={isLarge ? behind : undefined} width={width ?? undefined} height={height ?? undefined} alt={alt}
      loading={isFirst ? 'eager' : 'lazy'} decoding="async" />
  );
}
