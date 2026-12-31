import { useEffect, useRef, useState } from 'react';

/** True once enough of the element was in the window: from then on for good. */
export function useSeen<T extends Element>() {
  const element = useRef<T>(null);
  const [isSeen, setIsSeen] = useState(false);
  useEffect(() => {
    if (element.current === null) return;
    const watching = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watching.disconnect();
      setIsSeen(true);
    }, { threshold: 0.35 });
    watching.observe(element.current);
    return () => watching.disconnect();
  }, []);
  return [element, isSeen] as const;
}
