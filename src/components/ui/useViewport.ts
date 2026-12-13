// RESIZE-03 / RESIZE-07: the window size, kept current.
import { useSyncExternalStore } from 'react';
import type { Viewport } from '../../domain/responsive';

let cached: Viewport = { width: 0, height: 0 };

function read(): Viewport {
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (cached.width !== width || cached.height !== height) cached = { width, height };
  return cached;
}

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

export function useViewport(): Viewport {
  return useSyncExternalStore(subscribe, read, read);
}
