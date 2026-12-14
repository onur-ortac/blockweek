import { afterEach, describe, expect, it } from 'vitest';
import { parseEstimate } from '../domain/estimate';
import {
  formatDayLabel,
  formatDuration,
  formatEntryLabel,
  formatWeekRange,
} from '../domain/format';
import {
  formatPercent,
  interpolate,
  pluralForm,
  resolveLanguage,
  setActiveLanguage,
  t,
  translate,
  upper,
} from './core';
import { en } from './en';
import { tr } from './tr';

afterEach(() => setActiveLanguage('en'));

describe('I18N-03: language resolution', () => {
  it('the stored choice wins', () => {
    expect(resolveLanguage('en', ['tr-TR'])).toBe('en');
    expect(resolveLanguage('tr', ['en-US'])).toBe('tr');
  });
  it('else the first browser language that is tr or en', () => {
    expect(resolveLanguage(null, ['tr-TR', 'en-GB'])).toBe('tr');
    expect(resolveLanguage(null, ['de-DE', 'TR', 'en'])).toBe('tr');
    expect(resolveLanguage(null, ['fr', 'en-US', 'tr'])).toBe('en');
  });
  it('else English', () => {
    expect(resolveLanguage(null, ['de-DE', 'fr'])).toBe('en');
    expect(resolveLanguage(null, [])).toBe('en');
    expect(resolveLanguage(null, undefined)).toBe('en');
  });
});

describe('I18N-02: messages', () => {
  it('tr has exactly the keys of en, with the same kind of entry', () => {
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(typeof tr[key], key).toBe(typeof en[key]);
    }
  });
  it('no entry is empty and placeholders match between languages', () => {
    const names = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      const a = en[key] as string | { one: string; other: string };
      const b = tr[key] as string | { one: string; other: string };
      const flat = (v: typeof a) => (typeof v === 'string' ? v : v.other);
      expect(flat(b).trim(), key).not.toBe('');
      expect(names(flat(b)), key).toEqual(names(flat(a)));
    }
  });
  it('interpolates named params and leaves unknown ones', () => {
    expect(interpolate('Hello {name}, {n}', { name: 'Onur', n: 3 })).toBe('Hello Onur, 3');
    expect(interpolate('Hi {missing}', {})).toBe('Hi {missing}');
  });
  it('plurals use Intl.PluralRules one / other', () => {
    expect(pluralForm('en', 1)).toBe('one');
    expect(pluralForm('en', 2)).toBe('other');
    expect(pluralForm('en', 0)).toBe('other');
    expect(translate('en', 'count.tasks', { count: 1 })).toBe('1 task');
    expect(translate('en', 'count.tasks', { count: 5 })).toBe('5 tasks');
    expect(translate('tr', 'count.tasks', { count: 5 })).toBe('5 görev');
  });
  it('t() follows the active language', () => {
    expect(t('top.today')).toBe('Today');
    setActiveLanguage('tr');
    expect(t('top.today')).toBe('Bugün');
  });
});

describe('I18N-05: dates, durations and percentages', () => {
  it('Turkish dates keep the FMT-02 shapes', () => {
    setActiveLanguage('tr');
    expect(formatDayLabel('2026-10-19')).toBe('Pzt 19 Eki');
    expect(formatWeekRange('2026-10-19')).toBe('19–25 Eki 2026');
    expect(formatEntryLabel({ date: '2026-10-19', startMinute: null, duration: 60 })).toBe(
      'Pzt 19 Eki · Tüm gün',
    );
  });
  it('English dates are unchanged', () => {
    expect(formatDayLabel('2026-10-19')).toBe('Mon 19 Oct');
    expect(formatWeekRange('2026-10-19')).toBe('19–25 Oct 2026');
  });
  it('durations', () => {
    expect([15, 60, 90].map((m) => formatDuration(m, 'tr'))).toEqual([
      '15 dk',
      '1 sa',
      '1 sa 30 dk',
    ]);
    expect([15, 60, 90].map((m) => formatDuration(m, 'en'))).toEqual(['15m', '1h', '1h 30m']);
  });
  it('a Turkish duration can be typed back (LIST-16)', () => {
    expect(parseEstimate('1 sa 30 dk')).toBe(90);
    expect(parseEstimate('2 sa')).toBe(120);
    expect(parseEstimate('45 dk')).toBe(45);
  });
  it('percentages', () => {
    expect(formatPercent(65, 'tr')).toBe('%65');
    expect(formatPercent(65, 'en')).toBe('65 %');
  });
  it('Turkish upper case keeps the dotted İ', () => {
    expect(upper('istanbul', 'tr')).toBe('İSTANBUL');
    expect(upper('istanbul', 'en')).toBe('ISTANBUL');
  });
});
