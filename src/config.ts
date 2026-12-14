// CONFIG-01: all tunable constants. Changing weekStartsOn is not supported in v1.
export const config = {
  weekStartsOn: 1,
  timeFormat: '24h',
  /** I18N-05: the English locale; Turkish uses tr-TR. */
  locale: 'en-GB',
  /** SHOW-07: the live address for absolute link-preview URLs (also `%SITE_URL%` in index.html). */
  siteUrl: 'https://onur-ortac.github.io/blockweek/',
  defaultBlockMinutes: 60,
  minBlockMinutes: 15,
  snapMinutes: 15,
  initialScrollHour: 7,
  backupReminderDays: 7,
  backupSnoozeDays: 3,
  toastDurationMs: 6000,
  undoLimit: 20,
  /** RESP-05: below 7 × this width the calendar's day area scrolls sideways. */
  calMinDayWidth: 96,
  /** RESP-03: top bar widths (px) below which it gives way, step by step. */
  topBarIconsBelow: 1280,
  topBarShortDateBelow: 820,
  topBarMenuBelow: 720,
  /** RESP-03: below this the app name hides; the logo stays. */
  topBarCompactBelow: 480,
  /** RESIZE-03: the gap kept between a resized window and the window edge (px). */
  resizeMargin: 16,
  /** RESIZE-06: keyboard resize steps (px). */
  resizeStep: 16,
  resizeStepLarge: 64,
  /** RESIZE-07 / RESP-07: below this window width resizing is off. */
  resizeMinViewport: 640,
  /** MOB-01: below this window width the phone layout applies (same limit as RESIZE-07). */
  phoneMaxWidth: 640,
  /** MOB-03: a phone day column is at least this wide, so a 360–390 px phone shows one day. */
  phoneMinDayWidth: 180,
  /** MOB-03: at most this many days side by side on a phone. */
  phoneMaxDays: 3,
  /** MOB-05: a touch drag starts after a long press that stays within the tolerance. */
  touchDragDelayMs: 300,
  touchDragTolerancePx: 8,
  /** RESIZE-03: default (and minimum) size of each resizable window, px. */
  windowDefaults: {
    details: { width: 320, height: 480 },
    blockPopover: { width: 288, height: 240 },
    categories: { width: 448, height: 360 },
    archive: { width: 448, height: 0 },
    shortcuts: { width: 448, height: 420 },
  },
} as const;

/** SHOW-03: the source code. */
export const GITHUB_URL = 'https://github.com/onur-ortac/blockweek';

/** RESP-05 */
export const CAL_MIN_DAY_WIDTH = config.calMinDayWidth;

export type Config = typeof config;
