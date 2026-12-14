// I18N-02 / I18N-03: hooks for components.
import { useSyncExternalStore } from 'react';
import { useUiStore } from '../store/uiStore';
import { resolveLanguage, setActiveLanguage, t, type Lang } from './core';

export * from './core';

function subscribeBrowser(onChange: () => void) {
  window.addEventListener('languagechange', onChange);
  return () => window.removeEventListener('languagechange', onChange);
}
const browserLanguagesKey = () => navigator.languages.join(',');

/** The active language; follows the browser live while nothing is chosen. */
export function useLanguage(): Lang {
  const stored = useUiStore((s) => s.language);
  const browser = useSyncExternalStore(subscribeBrowser, browserLanguagesKey, () => 'en');
  const lang = resolveLanguage(stored, browser.split(','));
  setActiveLanguage(lang);
  return lang;
}

/** `t()` for components; re-renders when the language changes. */
export function useT() {
  useLanguage();
  return t;
}
