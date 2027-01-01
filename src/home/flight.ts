import { hasWebGl } from '../map/webgl.ts';

/** The flight from the globe is for the first visit: seen once, it would only keep one waiting. */
const KEY = 'flown';

/** False too where the browser keeps nothing: better never than every time. And without WebGL, as there is no globe. */
export function isFirstFlight(): boolean {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return localStorage.getItem(KEY) === null && hasWebGl();
  } catch {
    return false;
  }
}

export function rememberFlight(): void {
  try {
    localStorage.setItem(KEY, 'yes');
  } catch {
    // a full or forbidden store: it flies again
  }
}
