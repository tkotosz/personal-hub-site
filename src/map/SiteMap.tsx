import { lazy, Suspense } from 'react';
import { ErrorBoundary } from '../ErrorBoundary.tsx';
import { loadMap } from '../kit.ts';
import LinesMap from './LinesMap.tsx';
import type { MapProps } from './types.ts';

function hasWebGl(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

const Engine = loadMap !== null && hasWebGl() ? lazy(loadMap) : null;

/** The site's map: the real one where it can be drawn, else, and until it has loaded, the plain lines. */
export function SiteMap(props: MapProps) {
  const plain = <LinesMap {...props} />;
  if (Engine === null) return plain;
  return (
    <ErrorBoundary instead={plain}>
      <Suspense fallback={plain}>
        <Engine {...props} />
      </Suspense>
    </ErrorBoundary>
  );
}
