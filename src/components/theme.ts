// THEME-04 / THEME-05 / MOTION-15: applies the theme to <html> and switches it.
import { useEffect, useSyncExternalStore } from 'react';
import { resolveTheme, type Theme } from '../domain/theme';
import { prefersReducedMotion } from '../motion';
import { useUiStore } from '../store/uiStore';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribeSystem(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
const systemPrefersDark = () => window.matchMedia(DARK_QUERY).matches;

/** The theme on screen; follows the system live while nothing is chosen. */
export function useResolvedTheme(): Theme {
  const preference = useUiStore((s) => s.theme);
  const systemDark = useSyncExternalStore(subscribeSystem, systemPrefersDark, () => true);
  return resolveTheme(preference, systemDark);
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (root.dataset.theme === theme) return;
  // The whole page changes at once: colour transitions on single controls would lag behind.
  root.classList.add('theme-switching');
  root.dataset.theme = theme;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => root.classList.remove('theme-switching')),
  );
}

/** Keeps `data-theme` on <html> in step with the store and the system. */
export function useApplyTheme(): Theme {
  const theme = useResolvedTheme();
  useEffect(() => applyTheme(theme), [theme]);
  return theme;
}

/** MOTION-15: one click switches the theme with a short cross-fade of the whole page. */
export function toggleTheme() {
  const flip = () => {
    useUiStore.getState().toggleTheme(systemPrefersDark());
    applyTheme(resolveTheme(useUiStore.getState().theme, systemPrefersDark()));
  };
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !prefersReducedMotion()) doc.startViewTransition(flip);
  else flip();
}
