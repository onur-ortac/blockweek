// CONFIG-01: all tunable constants. Changing weekStartsOn is not supported in v1.
export const config = {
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
} as const;

export type Config = typeof config;
