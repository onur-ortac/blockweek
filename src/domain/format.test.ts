import { describe, expect, it } from 'vitest';
import { parseEstimate } from './estimate';
import {
  formatDayHeader,
  formatDayLabel,
  formatDuration,
  formatEntryLabel,
  formatMinute,
  formatTimeRange,
  formatWeekRange,
  formatWeekRangeShort,
} from './format';

describe('FMT-02', () => {
  it('day label', () => {
    expect(formatDayLabel('2026-10-19')).toBe('Mon 19 Oct');
    expect(formatDayLabel('2026-03-29')).toBe('Sun 29 Mar'); // DST change day
    expect(formatDayHeader('2026-10-19')).toEqual({ weekday: 'Mon', day: '19' });
  });

  it('time and time range, 24-hour', () => {
    expect(formatMinute(0)).toBe('00:00');
    expect(formatMinute(845)).toBe('14:05');
    expect(formatTimeRange(840, 60)).toBe('14:00–15:00');
    expect(formatTimeRange(1380, 60)).toBe('23:00–24:00');
  });

  it('durations', () => {
    expect(formatDuration(15)).toBe('15m');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(90)).toBe('1h 30m');
    expect(formatDuration(1440)).toBe('24h');
  });

  it('week range, within a month and across months and years', () => {
    expect(formatWeekRange('2026-10-19')).toBe('19–25 Oct 2026');
    expect(formatWeekRange('2026-09-28')).toBe('28 Sep – 4 Oct 2026');
    expect(formatWeekRange('2026-12-28')).toBe('28 Dec 2026 – 3 Jan 2027');
  });

  it('LIST-07: sub-row label', () => {
    expect(formatEntryLabel({ date: '2026-10-19', startMinute: 840, duration: 60 })).toBe(
      'Mon 19 Oct · 14:00–15:00',
    );
    expect(formatEntryLabel({ date: '2026-10-19', startMinute: null, duration: 60 })).toBe(
      'Mon 19 Oct · All day',
    );
  });
});

describe('LIST-16: parseEstimate', () => {
  it.each([
    ['90', 90],
    ['45m', 45],
    ['2h', 120],
    ['1.5h', 90],
    ['1,5h', 90],
    ['1h30', 90],
    ['1h 30m', 90],
    [' 15 ', 15],
  ])('%s → %d', (input, minutes) => {
    expect(parseEstimate(input)).toBe(minutes);
  });

  it.each(['', 'abc', '0', '0h', '-5', '1h30x', 'h'])('rejects %j', (input) => {
    expect(parseEstimate(input)).toBeNull();
  });

  it('RESP-03: short week range without the year', () => {
    expect(formatWeekRangeShort('2026-12-07')).toBe('7–13 Dec');
    expect(formatWeekRangeShort('2026-11-30')).toBe('30 Nov – 6 Dec');
    expect(formatWeekRangeShort('2026-12-28')).toBe('28 Dec – 3 Jan');
  });
});
