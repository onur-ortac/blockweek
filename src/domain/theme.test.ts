import { describe, expect, it } from 'vitest';
import { resolveTheme, storedThemePreference, toggledTheme } from './theme';

describe('THEME-04: resolveTheme', () => {
  it('follows the system while nothing is chosen', () => {
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
  });
  it('an explicit choice wins over the system', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('THEME-04: toggledTheme', () => {
  it('flips what is on screen', () => {
    expect(toggledTheme(null, true)).toBe('light');
    expect(toggledTheme(null, false)).toBe('dark');
    expect(toggledTheme('light', false)).toBe('dark');
    expect(toggledTheme('dark', true)).toBe('light');
  });
});

describe('THEME-05: storedThemePreference', () => {
  it('reads the persisted UI state', () => {
    expect(storedThemePreference(JSON.stringify({ state: { theme: 'light' }, version: 1 }))).toBe(
      'light',
    );
    expect(storedThemePreference(JSON.stringify({ state: { theme: 'dark' } }))).toBe('dark');
  });
  it('treats missing, unknown or broken values as "follow the system"', () => {
    expect(storedThemePreference(null)).toBeNull();
    expect(storedThemePreference('{oops')).toBeNull();
    expect(storedThemePreference(JSON.stringify({ state: { theme: 'sepia' } }))).toBeNull();
    expect(storedThemePreference(JSON.stringify({ state: {} }))).toBeNull();
  });
});
