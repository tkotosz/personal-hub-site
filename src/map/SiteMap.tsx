import { useEffect, useState, type ComponentType } from 'react';
import { loadMap } from '../kit.ts';
import LinesMap from './LinesMap.tsx';
import type { LiveProps } from './types.ts';
import { hasWebGl } from './webgl.ts';

type Live = ComponentType<LiveProps & { onReady: () => void; onFailed: () => void }>;
/** How long the one fades into the other (map.css). */
const FADE_MS = 700;

/**
 * The site's map: the kit's, and the plain lines until it is there or where it can't be shown. The lines wait a moment before
 * they show themselves, so that on most visits only the one map is seen.
 */
export function SiteMap(props: LiveProps) {
  const [state, setState] = useState<'waiting' | 'ready' | 'there' | 'failed'>('waiting');
  const [Live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    if (!hasWebGl()) {
      setState('failed');
      return;
    }
    let isGone = false;
    loadMap().then(
      (loaded) => { if (!isGone) setLive(() => loaded.default); },
      () => { if (!isGone) setState('failed'); },
    );
    return () => { isGone = true; };
  }, []);
  useEffect(() => {
    if (state !== 'ready') return;
    const timer = setTimeout(() => setState('there'), FADE_MS);
    return () => clearTimeout(timer);
  }, [state]);

  // the plain one is there all the time
  const { onDrawn } = props;
  useEffect(() => { if (state === 'failed') onDrawn?.(); }, [state, onDrawn]);

  const isShown = state === 'ready' || state === 'there';
  return (
    <div className={`site-map is-${state}`}>
      {state !== 'there' && <div className="lines" inert={isShown}><LinesMap {...props} /></div>}
      {Live !== null && state !== 'failed' && <div className="live-map" inert={!isShown}><Live {...props} onReady={() => setState('ready')} onFailed={() => setState('failed')} /></div>}
    </div>
  );
}
