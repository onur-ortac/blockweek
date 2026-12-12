import { describe, expect, it } from 'vitest';
import { makeData, makeEntry, makeTask } from '../test/fixtures';
import { calendarTarget, planDrop, type DropZone } from './dnd';
import { resizeByPixels } from './placement';

const PX = 1; // 1 px per minute
const MON = '2026-10-19';
const TUE = '2026-10-20';

const grid = (date: string): DropZone => ({ type: 'calendar', zone: 'grid', date });
const allDay = (date: string): DropZone => ({ type: 'calendar', zone: 'all-day', date });
const day = (date: string): DropZone => ({ type: 'calendar', zone: 'day', date });

const data = makeData({
  tasks: [makeTask({ id: 't1' }), makeTask({ id: 't2', estimatedMinutes: 100, order: 'a1' })],
  scheduleEntries: [
    makeEntry({ id: 'timed', date: MON, startMinute: 600, duration: 90 }),
    makeEntry({ id: 'allday', date: MON, startMinute: null, duration: 120 }),
  ],
});

describe('calendarTarget', () => {
  it('DROP-02: the grid uses the snapped minute under the pointer', () => {
    expect(calendarTarget({ type: 'calendar', zone: 'grid', date: MON }, 611, PX)).toEqual({
      kind: 'grid',
      date: MON,
      minute: 600,
    });
  });

  it('DROP-02: All-Day cells and grid-off columns ignore y', () => {
    expect(calendarTarget({ type: 'calendar', zone: 'all-day', date: MON }, 611, PX)).toEqual({
      kind: 'all-day',
      date: MON,
    });
    expect(calendarTarget({ type: 'calendar', zone: 'day', date: MON }, 611, PX)).toEqual({
      kind: 'day',
      date: MON,
    });
  });
});

describe('planDrop: list task → calendar', () => {
  const task = { type: 'task', taskId: 't1' } as const;

  it('DROP-04: grid on, hour → timed at the snapped minute with the default duration', () => {
    expect(planDrop(data, task, grid(TUE), 545, PX)).toEqual({
      kind: 'create',
      taskId: 't1',
      placement: { date: TUE, startMinute: 540 },
      duration: 60,
    });
  });

  it('DROP-04 / DATA-09: the duration comes from the estimate', () => {
    expect(planDrop(data, { type: 'task', taskId: 't2' }, grid(TUE), 60, PX)).toMatchObject({
      placement: { date: TUE, startMinute: 60 },
      duration: 105,
    });
  });

  it('DROP-04: grid on, All-Day cell → All-Day', () => {
    expect(planDrop(data, task, allDay(TUE), 545, PX)).toMatchObject({
      kind: 'create',
      placement: { date: TUE, startMinute: null },
    });
  });

  it('DROP-04: grid off, day → All-Day', () => {
    expect(planDrop(data, task, day(TUE), 0, PX)).toMatchObject({
      kind: 'create',
      placement: { date: TUE, startMinute: null },
    });
  });

  it('DROP-09: a drop that would end after 24:00 is pulled back', () => {
    expect(planDrop(data, task, grid(TUE), 1430, PX)).toMatchObject({
      placement: { date: TUE, startMinute: 1380 },
    });
  });

  it('SYNC-01: the same task can be dropped again', () => {
    const withBlock = makeData({
      ...data,
      scheduleEntries: [makeEntry({ taskId: 't1', date: TUE, startMinute: 540 })],
    });
    expect(planDrop(withBlock, task, grid(TUE), 545, PX)?.kind).toBe('create');
  });

  it('returns null for an unknown task', () => {
    expect(planDrop(data, { type: 'task', taskId: 'nope' }, grid(TUE), 0, PX)).toBeNull();
  });
});

describe('planDrop: block or sub-row → calendar', () => {
  const timed = { type: 'entry', entryId: 'timed' } as const;
  const whole = { type: 'entry', entryId: 'allday' } as const;

  it('DROP-06: a timed block moves to any time on any day', () => {
    expect(planDrop(data, timed, grid(TUE), 780, PX)).toEqual({
      kind: 'move',
      entryId: 'timed',
      placement: { date: TUE, startMinute: 780 },
      duration: 90,
    });
  });

  it('DROP-06 / DATA-07: an All-Day block becomes timed with its kept duration', () => {
    expect(planDrop(data, whole, grid(MON), 1400, PX)).toEqual({
      kind: 'move',
      entryId: 'allday',
      placement: { date: MON, startMinute: 1320 },
      duration: 120,
    });
  });

  it('DROP-06: a timed block dropped in an All-Day cell becomes All-Day', () => {
    expect(planDrop(data, timed, allDay(MON), 0, PX)).toMatchObject({
      placement: { date: MON, startMinute: null },
      duration: 90,
    });
  });

  it('DROP-07: grid off, same day keeps the time; another day becomes All-Day', () => {
    expect(planDrop(data, timed, day(MON), 0, PX)).toBeNull();
    expect(planDrop(data, timed, day(TUE), 0, PX)).toMatchObject({
      placement: { date: TUE, startMinute: null },
    });
  });

  it('returns null when the block would land where it is (no undo step)', () => {
    expect(planDrop(data, timed, grid(MON), 610, PX)).toBeNull();
    expect(planDrop(data, whole, allDay(MON), 0, PX)).toBeNull();
  });

  it('returns null for an unknown entry', () => {
    expect(planDrop(data, { type: 'entry', entryId: 'nope' }, grid(MON), 0, PX)).toBeNull();
  });
});

describe('planDrop: Alt copy (DROP-08)', () => {
  const block = { type: 'entry', entryId: 'timed' } as const;

  it('DROP-08: Alt on a block plans a copy at the snapped slot, duration kept', () => {
    expect(planDrop(data, block, grid(TUE), 545, PX, true)).toEqual({
      kind: 'copy',
      entryId: 'timed',
      placement: { date: TUE, startMinute: 540 },
      duration: 90,
    });
  });

  it('DROP-08: Alt-dropping in place still copies', () => {
    expect(planDrop(data, block, grid(MON), 600, PX, true)).toMatchObject({ kind: 'copy' });
  });

  it('DROP-08: without Alt it moves; Alt does not affect list tasks', () => {
    expect(planDrop(data, block, grid(TUE), 545, PX, false)).toMatchObject({ kind: 'move' });
    expect(planDrop(data, { type: 'task', taskId: 't1' }, grid(TUE), 545, PX, true)).toMatchObject({
      kind: 'create',
    });
  });
});

describe('planDrop: list', () => {
  it('LIST-10: a task over another task reorders', () => {
    expect(
      planDrop(data, { type: 'task', taskId: 't1' }, { type: 'task', taskId: 't2' }, 0, PX),
    ).toEqual({ kind: 'reorder', taskId: 't1', overTaskId: 't2' });
  });

  it('a task over itself does nothing', () => {
    expect(
      planDrop(data, { type: 'task', taskId: 't1' }, { type: 'task', taskId: 't1' }, 0, PX),
    ).toBeNull();
  });

  it('DROP-10: a block dropped on the list does nothing', () => {
    expect(
      planDrop(data, { type: 'entry', entryId: 'timed' }, { type: 'task', taskId: 't1' }, 0, PX),
    ).toBeNull();
  });

  it('no target, no action', () => {
    expect(planDrop(data, { type: 'task', taskId: 't1' }, null, 0, PX)).toBeNull();
  });
});

describe('resizeByPixels', () => {
  it('CAL-13: snaps to 15 minutes', () => {
    expect(resizeByPixels(600, 60, 20, PX)).toBe(75);
    expect(resizeByPixels(600, 60, 7, PX)).toBe(60);
    expect(resizeByPixels(600, 60, 8, PX)).toBe(75);
    expect(resizeByPixels(600, 60, 32, 64 / 60)).toBe(90);
  });

  it('CAL-13: never shorter than 15 minutes', () => {
    expect(resizeByPixels(600, 60, -500, PX)).toBe(15);
  });

  it('CAL-13 / DROP-09: stops at 24:00', () => {
    expect(resizeByPixels(1380, 30, 500, PX)).toBe(60);
  });
});

describe('planDrop: list rules from section 20', () => {
  const sub = makeData({
    tasks: [makeTask({ id: 't1' }), makeTask({ id: 't2', order: 'a1' })],
    scheduleEntries: [
      makeEntry({ id: 'a', taskId: 't1', order: 'a0' }),
      makeEntry({ id: 'b', taskId: 't1', order: 'a1', date: null, startMinute: null }),
      makeEntry({ id: 'other', taskId: 't2' }),
    ],
  });
  const entry = (entryId: string) => ({ type: 'entry' as const, entryId });
  const zone = (entryId: string): DropZone => ({ type: 'entry', entryId });

  it('SUB-01: a sub-row dropped on another sub-row of its task reorders', () => {
    expect(planDrop(sub, entry('b'), zone('a'), 0, PX)).toEqual({
      kind: 'reorder-entry',
      entryId: 'b',
      overEntryId: 'a',
    });
    expect(planDrop(sub, entry('a'), zone('a'), 0, PX)).toBeNull();
    expect(planDrop(sub, entry('a'), zone('other'), 0, PX)).toBeNull();
    expect(planDrop(sub, { type: 'task', taskId: 't1' }, zone('a'), 0, PX)).toBeNull();
  });

  it('SUB-02 / DROP-05: an unscheduled subtask dropped on the calendar is scheduled', () => {
    expect(planDrop(sub, entry('b'), grid(TUE), 540, PX)).toMatchObject({
      kind: 'move',
      entryId: 'b',
      placement: { date: TUE, startMinute: 540 },
    });
  });

  it('ORDER-03 / DROP-12: a Done task cannot be dragged to the calendar', () => {
    const done = makeData({ tasks: [makeTask({ completedAt: '2026-10-19T10:00:00.000Z' })] });
    expect(planDrop(done, { type: 'task', taskId: 't1' }, grid(TUE), 0, PX)).toBeNull();
    const allDone = makeData({
      tasks: [makeTask()],
      scheduleEntries: [makeEntry({ completedAt: '2026-10-19T10:00:00.000Z' })],
    });
    expect(planDrop(allDone, { type: 'task', taskId: 't1' }, grid(TUE), 0, PX)).toBeNull();
  });
});
