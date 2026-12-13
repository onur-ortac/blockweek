// RESP-02: an element's own width, for layouts that need it in script (RESP-03).
import { useCallback, useRef, useState } from 'react';

export function useElementWidth<T extends HTMLElement>(initial: number) {
  const [width, setWidth] = useState(initial);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    observer.current = new ResizeObserver(([entry]) => {
      const next = entry?.borderBoxSize[0]?.inlineSize ?? el.getBoundingClientRect().width;
      setWidth((prev) => (Math.abs(prev - next) < 0.5 ? prev : next));
    });
    observer.current.observe(el);
  }, []);
  return [ref, width] as const;
}
