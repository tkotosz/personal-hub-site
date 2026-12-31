import type { Photo } from '../../shared/answers.ts';

/** How a view gets the pictures of its photos, as the kit asks for it. */
export type Pictures = { small: (photo: Photo) => string | undefined; large: (photo: Photo) => string | Promise<string> | null };
