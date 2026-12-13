import { describe, expect, it } from 'vitest';
import { CAL_MIN_DAY_WIDTH, config } from './config';

describe('config', () => {
  it('CONFIG-01: exposes the v1 constants', () => {
    expect(config).toEqual({
      weekStartsOn: 1,
      timeFormat: '24h',
      locale: 'en-GB',
      siteUrl: 'https://onur-ortac.github.io/blockweek/',
      defaultBlockMinutes: 60,
      minBlockMinutes: 15,
      snapMinutes: 15,
      initialScrollHour: 7,
      backupReminderDays: 7,
      backupSnoozeDays: 3,
      toastDurationMs: 6000,
      undoLimit: 20,
      calMinDayWidth: 96,
      topBarIconsBelow: 1280,
      topBarShortDateBelow: 820,
      topBarMenuBelow: 720,
      topBarCompactBelow: 480,
      resizeMargin: 16,
      resizeStep: 16,
      resizeStepLarge: 64,
      resizeMinViewport: 640,
      phoneMaxWidth: 640,
      phoneMinDayWidth: 180,
      phoneMaxDays: 3,
      touchDragDelayMs: 300,
      touchDragTolerancePx: 8,
      windowDefaults: {
        details: { width: 320, height: 480 },
        blockPopover: { width: 288, height: 240 },
        categories: { width: 448, height: 360 },
        archive: { width: 448, height: 0 },
        shortcuts: { width: 448, height: 420 },
      },
    });
  });

  it('RESP-05: CAL_MIN_DAY_WIDTH is about 96 px', () => {
    expect(CAL_MIN_DAY_WIDTH).toBe(96);
  });
});
