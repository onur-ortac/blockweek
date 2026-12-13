// THEME-04 / THEME-05: which theme is shown, and what one click switches to.
import type { ThemePreference } from './schema';

export type Theme = 'light' | 'dark';

/** The theme on screen: the stored choice, else the system setting. */
export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  return preference ?? (systemPrefersDark ? 'dark' : 'light');
}

/** One click shows the other theme and stores it as an explicit choice. */
export function toggledTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  return resolveTheme(preference, systemPrefersDark) === 'dark' ? 'light' : 'dark';
}

/**
 * THEME-05: reads the stored choice from the persisted UI state before React
 * starts, so the first paint already has the right theme. Anything unreadable
 * counts as "follow the system".
 */
export function storedThemePreference(raw: string | null): ThemePreference {
  if (!raw) return null;
  try {
    const theme = (JSON.parse(raw) as { state?: { theme?: unknown } })?.state?.theme;
    return theme === 'light' || theme === 'dark' ? theme : null;
  } catch {
    return null;
  }
}
