import { describe, expect, it } from 'vitest';
import { makeTask } from '../test/fixtures';
import { backupReminderDays, formatBackupAge, snoozeUntil } from './backup';

const day = (n: number) => new Date(Date.UTC(2026, 9, 1 + n, 12)).toISOString();
const base = {
  data: { tasks: [makeTask()] },
  lastExportAt: null,
  firstRunAt: day(0),
  backupReminderSnoozedUntil: null,
  now: new Date(day(7)),
};

describe('backup reminder', () => {
  it('IO-08: due 7 days after the first run when never exported', () => {
    expect(backupReminderDays(base)).toBe(7);
    expect(backupReminderDays({ ...base, now: new Date(Date.parse(day(7)) - 1) })).toBeNull();
  });

  it('IO-08: counts from the last export when there is one', () => {
    expect(backupReminderDays({ ...base, lastExportAt: day(3) })).toBeNull();
    expect(backupReminderDays({ ...base, lastExportAt: day(3), now: new Date(day(12)) })).toBe(9);
  });

  it('IO-08: needs at least one non-sample task', () => {
    expect(backupReminderDays({ ...base, data: { tasks: [] } })).toBeNull();
    expect(backupReminderDays({ ...base, data: { tasks: [makeTask({ isSample: true })] } })).toBe(
      null,
    );
    expect(
      backupReminderDays({
        ...base,
        data: { tasks: [makeTask({ isSample: true }), makeTask({ id: 't2' })] },
      }),
    ).toBe(7);
  });

  it('IO-08: hidden while snoozed, back after the snooze ends', () => {
    const snoozed = { ...base, backupReminderSnoozedUntil: snoozeUntil(new Date(day(7))) };
    expect(backupReminderDays(snoozed)).toBeNull();
    expect(backupReminderDays({ ...snoozed, now: new Date(day(9)) })).toBeNull();
    expect(backupReminderDays({ ...snoozed, now: new Date(day(10)) })).toBe(10);
  });

  it('IO-08: snooze is 3 days', () => {
    expect(snoozeUntil(new Date(day(0)))).toBe(day(3));
  });

  it('IO-08: no reference date means no reminder', () => {
    expect(backupReminderDays({ ...base, firstRunAt: null })).toBeNull();
  });

  it('IO-08: banner text', () => {
    expect(formatBackupAge(8)).toBe('Last backup was 8 days ago');
  });
});
