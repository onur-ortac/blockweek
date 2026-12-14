import { describe, expect, it } from 'vitest';
import {
  isPhoneWidth,
  nextFreeHour,
  scrollTargetDay,
  showDesktopHint,
  showSampleBanner,
  visibleDayCount,
} from './mobile';

describe('phone layout', () => {
  it('MOB-01: the phone layout applies below 640 px', () => {
    expect(isPhoneWidth(360)).toBe(true);
    expect(isPhoneWidth(639)).toBe(true);
    expect(isPhoneWidth(640)).toBe(false);
    expect(isPhoneWidth(0)).toBe(false);
  });

  it('MOB-03: one day on a 360–390 px phone, up to three in landscape', () => {
    // Day area = window width minus the 48 px time column.
    expect(visibleDayCount(360 - 48)).toBe(1);
    expect(visibleDayCount(390 - 48)).toBe(1);
    expect(visibleDayCount(430 - 48)).toBe(2);
    expect(visibleDayCount(844 - 48)).toBe(3);
    expect(visibleDayCount(0)).toBe(1);
  });

  it('MOB-03: opens on today inside the displayed week, else on Monday', () => {
    expect(scrollTargetDay('2026-12-07', '2026-12-10')).toBe(3);
    expect(scrollTargetDay('2026-12-07', '2026-12-13')).toBe(6);
    expect(scrollTargetDay('2026-12-14', '2026-12-10')).toBe(0);
  });
});

describe('MOB-04: Schedule… default slot', () => {
  const at = (startMinute: number, duration = 60, date = '2026-12-10') => ({
    date,
    startMinute,
    duration,
  });

  it('starts at the next full hour today', () => {
    expect(nextFreeHour([], '2026-12-10', 60, '2026-12-10', 9 * 60 + 20)).toBe(10 * 60);
    expect(nextFreeHour([], '2026-12-10', 60, '2026-12-10', 9 * 60)).toBe(10 * 60);
  });

  it('starts at the initial scroll hour on another day', () => {
    expect(nextFreeHour([], '2026-12-11', 60, '2026-12-10', 15 * 60)).toBe(7 * 60);
  });

  it('skips hours taken by timed blocks of that day only', () => {
    const entries = [
      at(10 * 60),
      at(11 * 60, 30),
      at(12 * 60, 60, '2026-12-11'),
      { date: '2026-12-10', startMinute: null, duration: 60 },
    ];
    expect(nextFreeHour(entries, '2026-12-10', 60, '2026-12-10', 9 * 60 + 5)).toBe(12 * 60);
    expect(nextFreeHour(entries, '2026-12-10', 90, '2026-12-10', 9 * 60 + 5)).toBe(12 * 60);
  });

  it('returns null when nothing fits before midnight', () => {
    expect(nextFreeHour([], '2026-12-10', 60, '2026-12-10', 23 * 60 + 10)).toBeNull();
    expect(nextFreeHour([at(23 * 60)], '2026-12-10', 60, '2026-12-10', 22 * 60 + 30)).toBeNull();
  });
});

describe('MOB-15: best-on-desktop hint', () => {
  const hint = { phone: true, dismissed: false, tourOpen: false };
  it('shows on a phone until dismissed, never from 640 px up', () => {
    expect(showDesktopHint(hint)).toBe(true);
    expect(showDesktopHint({ ...hint, dismissed: true })).toBe(false);
    expect(showDesktopHint({ ...hint, phone: false })).toBe(false);
  });
  it('waits while the tour is open', () => {
    expect(showDesktopHint({ ...hint, tourOpen: true })).toBe(false);
  });
  it('holds the sample banner back while it is shown (one banner at a time)', () => {
    const sample = { hasSample: true, dismissed: false, desktopHint: false };
    expect(showSampleBanner(sample)).toBe(true);
    expect(showSampleBanner({ ...sample, desktopHint: true })).toBe(false);
    expect(showSampleBanner({ ...sample, dismissed: true })).toBe(false);
    expect(showSampleBanner({ ...sample, hasSample: false })).toBe(false);
  });
});
