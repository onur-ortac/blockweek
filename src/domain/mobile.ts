// MOB-01, MOB-03, MOB-04: phone layout decisions. Pure.
import { config } from '../config';
import { weekDays, type ISODate } from './dates';
import { MINUTES_PER_DAY } from './placement';
import type { ScheduleEntry } from './schema';

/** MOB-01: the phone layout applies below `phoneMaxWidth`. */
export function isPhoneWidth(width: number): boolean {
  return width > 0 && width < config.phoneMaxWidth;
}

/** MOB-03: how many day columns a phone shows side by side (1–3). */
export function visibleDayCount(dayAreaWidth: number): number {
  const fit = Math.floor(dayAreaWidth / config.phoneMinDayWidth);
  return Math.min(Math.max(fit, 1), config.phoneMaxDays);
}

/** MOB-03: the day the phone calendar opens on: today if it is in the week, else Monday. */
export function scrollTargetDay(week: ISODate, today: ISODate): number {
  return Math.max(0, weekDays(week).indexOf(today));
}

/**
 * MOB-04: the default start for Schedule… on a phone: the next full hour that
 * is free for `duration` minutes on `date`. Today starts after the current
 * hour; other days start at `initialScrollHour`. `null` = no free hour left
 * (the dialog then falls back to All day).
 */
export function nextFreeHour(
  entries: readonly Pick<ScheduleEntry, 'date' | 'startMinute' | 'duration'>[],
  date: ISODate,
  duration: number,
  today: ISODate,
  nowMinute: number,
): number | null {
  const busy = entries.filter((e) => e.date === date && e.startMinute !== null);
  const first =
    date === today ? Math.floor(nowMinute / 60) * 60 + 60 : config.initialScrollHour * 60;
  for (let start = first; start + duration <= MINUTES_PER_DAY; start += 60) {
    const end = start + duration;
    const clash = busy.some((e) => e.startMinute! < end && e.startMinute! + e.duration > start);
    if (!clash) return start;
  }
  return null;
}

/**
 * MOB-15: on a phone, one info banner at a time. The "best on desktop" hint
 * waits for the tour to close and goes before the sample banner.
 */
export function showDesktopHint(s: {
  phone: boolean;
  dismissed: boolean;
  tourOpen: boolean;
}): boolean {
  return s.phone && !s.dismissed && !s.tourOpen;
}

/** MOB-15 / IO-10: the sample banner waits while the desktop hint is shown. */
export function showSampleBanner(s: {
  hasSample: boolean;
  dismissed: boolean;
  desktopHint: boolean;
}): boolean {
  return s.hasSample && !s.dismissed && !s.desktopHint;
}
