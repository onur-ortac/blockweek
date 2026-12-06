import { describe, expect, it } from 'vitest';
import { at, idSequence, makeData, makeEntry, makeTask } from '../test/fixtures';
import { copyEntryToNextWeek, copyWeekToNext, isDuplicateSlot, moveEntryToNextWeek } from './week';

const now = at('2026-10-21', '12:00');
const stamp = now.toISOString();
const week = '2026-10-19';

describe('copy week to next week', () => {
  const data = makeData({
    tasks: [
      makeTask({ id: 'planned' }),
      makeTask({ id: 'done' }),
      makeTask({ id: 'archived', archivedAt: stamp }),
      makeTask({ id: 'deferred', deferredAt: stamp }),
      makeTask({ id: 'overdue' }),
    ],
    scheduleEntries: [
      makeEntry({
        id: 'p1',
        taskId: 'planned',
        date: '2026-10-23',
        startMinute: 600,
        duration: 90,
      }),
      makeEntry({ id: 'p2', taskId: 'planned', date: '2026-10-24', startMinute: null }),
      makeEntry({ id: 'pOtherWeek', taskId: 'planned', date: '2026-10-28' }),
      makeEntry({ id: 'd1', taskId: 'done', date: '2026-10-20', completedAt: stamp }),
      makeEntry({ id: 'a1', taskId: 'archived', date: '2026-10-23' }),
      makeEntry({ id: 'f1', taskId: 'deferred', date: '2026-10-23' }),
      makeEntry({
        id: 'o1',
        taskId: 'overdue',
        date: '2026-10-19',
        completedAt: null,
        startedAt: null,
      }),
      makeEntry({
        id: 'o2',
        taskId: 'overdue',
        date: '2026-10-20',
        completedAt: stamp,
        actualMinutes: 60,
      }),
    ],
  });

  it('WEEK-02: copies entries of active tasks to +7 days as fresh blocks', () => {
    const r = copyWeekToNext(data, week, now, idSequence('n'));
    const added = r.data.scheduleEntries.slice(data.scheduleEntries.length);
    expect(added.map((e) => [e.taskId, e.date, e.startMinute, e.duration])).toEqual([
      ['planned', '2026-10-30', 600, 90],
      ['planned', '2026-10-31', null, 60],
      ['overdue', '2026-10-26', 600, 60],
      ['overdue', '2026-10-27', 600, 60],
    ]);
    for (const e of added) {
      expect(e).toMatchObject({
        completedAt: null,
        startedAt: null,
        actualMinutes: null,
        createdAt: stamp,
      });
    }
    expect(r).toMatchObject({ copied: 4, skipped: 0 });
  });

  it('WEEK-03: skips copies whose target slot already has the same task', () => {
    const withExisting = {
      ...data,
      scheduleEntries: [
        ...data.scheduleEntries,
        makeEntry({
          id: 'x1',
          taskId: 'planned',
          date: '2026-10-30',
          startMinute: 600,
          duration: 30,
        }),
        makeEntry({ id: 'x2', taskId: 'planned', date: '2026-10-31', startMinute: null }),
      ],
    };
    const r = copyWeekToNext(withExisting, week, now, idSequence('n'));
    expect(r).toMatchObject({ copied: 2, skipped: 2 });
  });

  it('WEEK-03: running twice only skips', () => {
    const once = copyWeekToNext(data, week, now, idSequence('n'));
    const twice = copyWeekToNext(once.data, week, now, idSequence('m'));
    expect(twice).toMatchObject({ copied: 0, skipped: 4 });
    expect(twice.data).toBe(once.data);
  });

  it('WEEK-03: same slot = both All-Day or same startMinute, same task and date', () => {
    const a = { taskId: 't', date: '2026-10-19', startMinute: null };
    expect(isDuplicateSlot(a, { ...a })).toBe(true);
    expect(isDuplicateSlot(a, { ...a, startMinute: 0 })).toBe(false);
    expect(isDuplicateSlot({ ...a, startMinute: 60 }, { ...a, startMinute: 60 })).toBe(true);
    expect(isDuplicateSlot(a, { ...a, taskId: 'u' })).toBe(false);
  });
});

describe('single block', () => {
  const data = makeData({
    tasks: [makeTask()],
    scheduleEntries: [makeEntry({ completedAt: stamp, startedAt: stamp, actualMinutes: 60 })],
  });

  it('WEEK-04: copy to next week creates a fresh block at +7 days', () => {
    const r = copyEntryToNextWeek(data, 'e1', now, () => 'copy');
    expect(r).toMatchObject({ copied: 1, skipped: 0 });
    expect(r.data.scheduleEntries[1]).toMatchObject({
      id: 'copy',
      date: '2026-10-26',
      startMinute: 600,
      completedAt: null,
      startedAt: null,
      actualMinutes: null,
    });
  });

  it('WEEK-04: copy to next week applies the duplicate check', () => {
    const once = copyEntryToNextWeek(data, 'e1', now, () => 'copy');
    expect(copyEntryToNextWeek(once.data, 'e1', now, () => 'again')).toMatchObject({
      copied: 0,
      skipped: 1,
    });
  });

  it('WEEK-05: move to next week changes only the date', () => {
    const d = moveEntryToNextWeek(data, 'e1');
    expect(d.scheduleEntries[0]).toEqual({ ...data.scheduleEntries[0], date: '2026-10-26' });
  });
});
