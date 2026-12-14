// MOTION-07: an area whose content grows or shrinks (the All-Day area) eases to
// its new height instead of jumping. The outer element's height is animated from
// the old to the new value; the content inside lays out at its final size at once.
import { useCallback, useEffect, useRef } from 'react';
import { durationMs, easing, prefersReducedMotion } from '../../motion';

export function useAutoHeight<T extends HTMLElement>() {
  const outer = useRef<HTMLDivElement>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const height = useRef<number | null>(null);

  useEffect(() => () => observer.current?.disconnect(), []);

  const inner = useCallback((el: T | null) => {
    observer.current?.disconnect();
    if (!el) return;
    // ResizeObserver runs after layout and before paint, so the old height never flashes.
    observer.current = new ResizeObserver(([entry]) => {
      const next = entry?.borderBoxSize[0]?.blockSize ?? el.offsetHeight;
      const prev = height.current;
      height.current = next;
      const box = outer.current;
      if (prev === null || !box || Math.abs(next - prev) < 1 || prefersReducedMotion()) return;
      // Start from where an interrupted animation currently is.
      const from = box.getAnimations().length > 0 ? box.getBoundingClientRect().height : prev;
      for (const a of box.getAnimations()) a.cancel();
      box.animate([{ height: `${from}px` }, { height: `${next}px` }], {
        duration: durationMs('slow'),
        easing: easing('glide'),
      });
    });
    observer.current.observe(el);
  }, []);

  return [outer, inner] as const;
}
