// IO-08: backup reminder. Pure; `now` is a parameter (TIME-02).
import { t } from '../i18n/core';
import { config } from '../config';
import type { DataContent } from './schema';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface BackupReminderInput {
  data: Pick<DataContent, 'tasks'>;
  lastExportAt: string | null;
  firstRunAt: string | null;
  backupReminderSnoozedUntil: string | null;
  now: Date;
}

/** Whole days since the last backup when the reminder is due, otherwise null. */
export function backupReminderDays(input: BackupReminderInput): number | null {
  if (!input.data.tasks.some((t) => !t.isSample)) return null;
  const since = input.lastExportAt ?? input.firstRunAt;
  if (since === null) return null;
  const nowMs = input.now.getTime();
  if (input.backupReminderSnoozedUntil !== null) {
    if (nowMs < Date.parse(input.backupReminderSnoozedUntil)) return null;
  }
  const days = Math.floor((nowMs - Date.parse(since)) / DAY_MS);
  return days >= config.backupReminderDays ? days : null;
}

/** IO-08: "Remind me later" snoozes for `backupSnoozeDays`. */
export function snoozeUntil(now: Date): string {
  return new Date(now.getTime() + config.backupSnoozeDays * DAY_MS).toISOString();
}

export function formatBackupAge(days: number): string {
  return t('backup.age', { count: days });
}
