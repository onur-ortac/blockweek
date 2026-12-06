import { describe, expect, it } from 'vitest';
import { at, makeEntry, makeTask } from '../test/fixtures';
import {
  blockStatus,
  entriesByTask,
  isActivelyDeferred,
  taskActualMinutes,
  taskCompletedAt,
  taskProgress,
  taskStatus,
} from './status';

const task = makeTask();
const deferred = makeTask({ deferredAt: '2026-10-01T09:00:00.000Z' });
// Mon 19 Oct 2026, 10:00–11:00
const timed = makeEntry({ date: '2026-10-19', startMinute: 600, duration: 60 });
const allDay = makeEntry({ id: 'e2', date: '2026-10-19', startMinute: null, duration: 60 });

describe('isActivelyDeferred', () => {
  it('STATUS-14: deferred without an end date', () => {
    expect(isActivelyDeferred(deferred, at('2030-01-01'))).toBe(true);
    expect(isActivelyDeferred(task, at('2026-10-19'))).toBe(false);
  });

  it('STATUS-14: deferral ends at 00:00 of deferredUntil', () => {
    const t = makeTask({ deferredAt: T(), deferredUntil: '2026-11-05' });
    expect(isActivelyDeferred(t, at('2026-11-04', '23:59'))).toBe(true);
    expect(isActivelyDeferred(t, at('2026-11-05', '00:00'))).toBe(false);
  });
});

function T() {
  return '2026-10-01T09:00:00.000Z';
}

describe('blockStatus', () => {
  it('STATUS-04: completed block is Done, even when deferred', () => {
    const e = { ...timed, completedAt: T() };
    expect(blockStatus(e, deferred, at('2026-10-30'))).toBe('done');
  });

  it('STATUS-05: deferred task suppresses In progress and Overdue', () => {
    expect(blockStatus(timed, deferred, at('2026-10-19', '10:30'))).toBe('deferred');
    expect(blockStatus(timed, deferred, at('2026-10-20'))).toBe('deferred');
    expect(blockStatus({ ...timed, startedAt: T() }, deferred, at('2026-10-19'))).toBe('deferred');
  });

  it('STATUS-06: manually started block is In progress, even after its window', () => {
    const e = { ...timed, startedAt: T() };
    expect(blockStatus(e, task, at('2026-10-25'))).toBe('in-progress');
  });

  it('STATUS-07: timed block is In progress inside its window', () => {
    expect(blockStatus(timed, task, at('2026-10-19', '10:00'))).toBe('in-progress');
    expect(blockStatus(timed, task, at('2026-10-19', '10:59', 59))).toBe('in-progress');
  });

  it('STATUS-07: All-Day block is never automatically In progress', () => {
    expect(blockStatus(allDay, task, at('2026-10-19', '12:00'))).toBe('planned');
  });

  it('STATUS-08: timed block is Overdue once its window ends', () => {
    expect(blockStatus(timed, task, at('2026-10-19', '11:00'))).toBe('overdue');
    expect(blockStatus(timed, task, at('2026-10-20', '09:00'))).toBe('overdue');
  });

  it('STATUS-08: all-day block is overdue at next day 00:00', () => {
    expect(blockStatus(allDay, task, at('2026-10-19', '23:59'))).toBe('planned');
    expect(blockStatus(allDay, task, at('2026-10-20', '00:00'))).toBe('overdue');
  });

  it('STATUS-09: future block is Planned', () => {
    expect(blockStatus(timed, task, at('2026-10-19', '09:59'))).toBe('planned');
    expect(blockStatus(timed, task, at('2026-10-18', '23:00'))).toBe('planned');
  });

  it('STATUS-14: expired deferral no longer suppresses Overdue', () => {
    const t = makeTask({ deferredAt: T(), deferredUntil: '2026-10-20' });
    expect(blockStatus(timed, t, at('2026-10-19', '12:00'))).toBe('deferred');
    expect(blockStatus(timed, t, at('2026-10-20', '00:00'))).toBe('overdue');
  });

  it('TIME-06: block window on a DST-change day uses wall-clock minutes', () => {
    const e = makeEntry({ date: '2026-03-29', startMinute: 60, duration: 90 }); // 01:00–02:30
    expect(blockStatus(e, task, at('2026-03-29', '02:15'))).toBe('in-progress');
    expect(blockStatus(e, task, at('2026-03-29', '02:30'))).toBe('overdue');
    const f = makeEntry({ date: '2026-10-25', startMinute: 1380, duration: 60 }); // 23:00–24:00
    expect(blockStatus(f, task, at('2026-10-25', '23:30'))).toBe('in-progress');
    expect(blockStatus(f, task, at('2026-10-26', '00:00'))).toBe('overdue');
  });
});

describe('taskStatus', () => {
  const now = at('2026-10-21', '12:00');
  const done = (o = {}) => makeEntry({ completedAt: T(), ...o });

  it('STATUS-11: task without entries is Backlog, Deferred or Done', () => {
    expect(taskStatus(task, [], now)).toBe('backlog');
    expect(taskStatus(deferred, [], now)).toBe('deferred');
    expect(taskStatus(makeTask({ completedAt: T(), deferredAt: T() }), [], now)).toBe('done');
  });

  it('STATUS-12: all blocks Done → Done (beats Deferred)', () => {
    expect(taskStatus(deferred, [done(), done({ id: 'e2' })], now)).toBe('done');
  });

  it('STATUS-13: task.completedAt is ignored when the task has entries', () => {
    const t = makeTask({ completedAt: T() });
    const future = makeEntry({ date: '2026-10-30' });
    expect(taskStatus(t, [future], now)).toBe('planned');
  });

  it('STATUS-12: actively deferred beats Overdue', () => {
    const past = makeEntry({ date: '2026-10-19' });
    expect(taskStatus(deferred, [past], now)).toBe('deferred');
  });

  it('STATUS-12: any Overdue block → Overdue (beats In progress)', () => {
    const past = makeEntry({ date: '2026-10-19' });
    const running = makeEntry({ id: 'e2', date: '2026-10-21', startMinute: 690, duration: 60 });
    expect(taskStatus(task, [past, running], now)).toBe('overdue');
  });

  it('STATUS-12: any In progress block → In progress', () => {
    const running = makeEntry({ date: '2026-10-21', startMinute: 690, duration: 60 });
    const future = makeEntry({ id: 'e2', date: '2026-10-30' });
    expect(taskStatus(task, [running, future], now)).toBe('in-progress');
  });

  it('STATUS-12: partial progress (some Done, rest Planned) → In progress', () => {
    const future = makeEntry({ id: 'e2', date: '2026-10-30' });
    expect(taskStatus(task, [done({ date: '2026-10-19' }), future], now)).toBe('in-progress');
  });

  it('STATUS-12: only future blocks → Planned', () => {
    expect(taskStatus(task, [makeEntry({ date: '2026-10-30' })], now)).toBe('planned');
  });

  it('STATUS-03: due date does not affect status', () => {
    const t = makeTask({ dueDate: '2026-01-01' });
    expect(taskStatus(t, [], now)).toBe('backlog');
    expect(taskStatus(t, [makeEntry({ date: '2026-10-30' })], now)).toBe('planned');
  });
});

describe('derived task values', () => {
  it('LIST-04: progress counts entries in all weeks', () => {
    const entries = [
      makeEntry({ completedAt: T() }),
      makeEntry({ id: 'e2', date: '2026-11-30' }),
      makeEntry({ id: 'e3', date: '2026-01-05', completedAt: T() }),
    ];
    expect(taskProgress(entries)).toEqual({ done: 2, total: 3 });
  });

  it('DATA-05: actual time is the sum of non-null actualMinutes', () => {
    expect(taskActualMinutes([])).toBeNull();
    expect(taskActualMinutes([makeEntry()])).toBeNull();
    expect(
      taskActualMinutes([
        makeEntry({ actualMinutes: 30 }),
        makeEntry({ id: 'e2' }),
        makeEntry({ id: 'e3', actualMinutes: 45 }),
      ]),
    ).toBe(75);
  });

  it('STATUS-13: completed-at is the latest entry completedAt when all are done', () => {
    const a = makeEntry({ completedAt: '2026-10-19T10:00:00.000Z' });
    const b = makeEntry({ id: 'e2', completedAt: '2026-10-20T08:00:00.000Z' });
    expect(taskCompletedAt(task, [a, b])).toBe('2026-10-20T08:00:00.000Z');
    expect(taskCompletedAt(task, [a, makeEntry({ id: 'e3' })])).toBeNull();
    expect(taskCompletedAt(makeTask({ completedAt: T() }), [])).toBe(T());
  });

  it('DATA-04: entries are grouped by task', () => {
    const map = entriesByTask([makeEntry(), makeEntry({ id: 'e2', taskId: 't2' })]);
    expect(map.get('t1')?.map((e) => e.id)).toEqual(['e1']);
    expect(map.get('t2')?.map((e) => e.id)).toEqual(['e2']);
  });
});
