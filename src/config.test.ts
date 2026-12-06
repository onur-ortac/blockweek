import { describe, expect, it } from 'vitest';
import { config } from './config';

describe('config', () => {
  it('CONFIG-01: exposes the v1 constants', () => {
    expect(config).toEqual({
      weekStartsOn: 1,
      timeFormat: '24h',
      locale: 'en-GB',
      defaultBlockMinutes: 60,
      minBlockMinutes: 15,
      snapMinutes: 15,
      initialScrollHour: 7,
      backupReminderDays: 7,
      backupSnoozeDays: 3,
      toastDurationMs: 6000,
      undoLimit: 20,
    });
  });
});
