let known: boolean | undefined;

/** Whether this browser can draw the map that needs WebGL. */
export function hasWebGl(): boolean {
  if (known === undefined) {
    try {
      known = document.createElement('canvas').getContext('webgl2') !== null;
    } catch {
      known = false;
    }
  }
  return known;
}
