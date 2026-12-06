import { describe, expect, it } from 'vitest';
import { at } from '../test/fixtures';
import {
  addDays,
  compareISODate,
  dayOfWeek,
  diffDays,
  isAfter,
  isBefore,
  isInWeek,
  isValidISODate,
  minuteOfDay,
  parseWeekParam,
  toISODate,
  weekDays,
  weekStart,
} from './dates';

describe('date helpers', () => {
  it('runs in a DST time zone (precondition for the DST tests)', () => {
    expect(new Date(2026, 0, 15).getTimezoneOffset()).not.toBe(
      new Date(2026, 6, 15).getTimezoneOffset(),
    );
  });

  it('TIME-03: validates ISO dates', () => {
    expect(isValidISODate('2026-10-19')).toBe(true);
    expect(isValidISODate('2028-02-29')).toBe(true);
    expect(isValidISODate('2026-02-29')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('2026-1-01')).toBe(false);
    expect(isValidISODate('')).toBe(false);
  });

  it('TIME-03: addDays crosses month and year boundaries', () => {
    expect(addDays('2026-10-31', 1)).toBe('2026-11-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('TIME-03: addDays is stable across the spring DST change', () => {
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(addDays('2026-03-23', 7)).toBe('2026-03-30');
    expect(addDays('2026-03-30', -7)).toBe('2026-03-23');
  });

  it('TIME-03: addDays is stable across the autumn DST change', () => {
    expect(addDays('2026-10-24', 1)).toBe('2026-10-25');
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
    expect(addDays('2026-10-19', 7)).toBe('2026-10-26');
    expect(addDays('2026-10-26', -7)).toBe('2026-10-19');
  });

  it('TIME-03: diffDays counts whole days, including DST weeks', () => {
    expect(diffDays('2026-03-30', '2026-03-23')).toBe(7);
    expect(diffDays('2026-10-26', '2026-10-19')).toBe(7);
    expect(diffDays('2026-10-19', '2026-10-26')).toBe(-7);
  });

  it('TIME-03: compare helpers', () => {
    expect(isBefore('2026-10-19', '2026-10-20')).toBe(true);
    expect(isBefore('2026-10-20', '2026-10-20')).toBe(false);
    expect(isAfter('2026-11-01', '2026-10-31')).toBe(true);
    expect(compareISODate('2026-10-19', '2026-10-19')).toBe(0);
  });

  it('TIME-04: weeks start on Monday', () => {
    expect(dayOfWeek('2026-10-19')).toBe(1);
    expect(weekStart('2026-10-19')).toBe('2026-10-19');
    expect(weekStart('2026-10-25')).toBe('2026-10-19');
    expect(weekStart('2026-10-22')).toBe('2026-10-19');
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
  });

  it('TIME-04: DST weeks have 7 consecutive days', () => {
    expect(weekStart('2026-03-29')).toBe('2026-03-23');
    expect(weekDays('2026-03-23')).toEqual([
      '2026-03-23',
      '2026-03-24',
      '2026-03-25',
      '2026-03-26',
      '2026-03-27',
      '2026-03-28',
      '2026-03-29',
    ]);
    expect(weekDays('2026-10-19').at(-1)).toBe('2026-10-25');
    expect(isInWeek('2026-10-25', '2026-10-19')).toBe(true);
    expect(isInWeek('2026-10-26', '2026-10-19')).toBe(false);
    expect(isInWeek('2026-10-18', '2026-10-19')).toBe(false);
  });

  it('TIME-05: toISODate uses the local calendar date', () => {
    expect(toISODate(at('2026-10-19', '00:00'))).toBe('2026-10-19');
    expect(toISODate(at('2026-10-19', '23:59'))).toBe('2026-10-19');
    // Just after midnight on the DST-change days.
    expect(toISODate(at('2026-03-29', '00:30'))).toBe('2026-03-29');
    expect(toISODate(at('2026-10-25', '00:30'))).toBe('2026-10-25');
    expect(toISODate(at('2026-10-25', '23:30'))).toBe('2026-10-25');
  });

  it('TIME-03: minuteOfDay reads the local wall clock on DST days', () => {
    expect(minuteOfDay(at('2026-03-29', '03:30'))).toBe(210);
    expect(minuteOfDay(at('2026-10-25', '23:45'))).toBe(1425);
    // 24 hours after Saturday noon is Sunday 11:00 local after the autumn change.
    const sundayAfter = new Date(at('2026-10-24', '12:00').getTime() + 24 * 3600_000);
    expect(toISODate(sundayAfter)).toBe('2026-10-25');
    expect(minuteOfDay(sundayAfter)).toBe(660);
  });

  it('DATA-14: week param falls back to the current week', () => {
    const now = at('2026-10-22', '12:00');
    expect(parseWeekParam('2026-10-26', now)).toBe('2026-10-26');
    expect(parseWeekParam('2026-10-28', now)).toBe('2026-10-26');
    expect(parseWeekParam('nope', now)).toBe('2026-10-19');
    expect(parseWeekParam(null, now)).toBe('2026-10-19');
  });
});
