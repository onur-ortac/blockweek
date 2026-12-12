import { describe, expect, it } from 'vitest';
import { at, idSequence, makeData, makeEntry, makeTask } from '../test/fixtures';
import * as ev from './events';
import { applyView, buildRows, matchesSearch, scopeProgress } from './listModel';
import { sortByOrder } from './order';
import { emptyFilters, type ScheduleEntry } from './schema';
import { blockStatus, entriesByTask, taskStatus } from './status';
import {
  effectiveWeights,
  formatSubtaskNumber,
  nextUpTaskId,
  normalizeLabel,
  parseWeight,
  taskNumbers,
  todayBlocks,
  totalDuration,
  weightedProgress,
} from './subtasks';
import { copyEntryToNextWeek, copyWeekToNext, moveEntryToNextWeek } from './week';

const now = at('2026-10-21', '12:00'); // Wednesday
const week = '2026-10-19';
const DONE = '2026-10-20T10:00:00.000Z';

const w = (id: string, weight: number | null, done = false): ScheduleEntry =>
  makeEntry({ id, weight, completedAt: done ? DONE : null });

describe('DATA-18: labels', () => {
  it('trims, caps at 80 characters and turns empty into null', () => {
    expect(normalizeLabel('  HW1  ')).toBe('HW1');
    expect(normalizeLabel('   ')).toBeNull();
    expect(normalizeLabel(null)).toBeNull();
    expect(normalizeLabel('x'.repeat(100))).toHaveLength(80);
  });

  it('setEntryLabel never touches the task title', () => {
    const data = makeData({
      tasks: [makeTask({ title: 'AutoCAD HW' })],
      scheduleEntries: [makeEntry()],
    });
    const next = ev.setEntryLabel(data, 'e1', ' HW1 ');
    expect(next.scheduleEntries[0]!.label).toBe('HW1');
    expect(next.tasks[0]!.title).toBe('AutoCAD HW');
    expect(ev.setEntryLabel(next, 'e1', '').scheduleEntries[0]!.label).toBeNull();
    // No change → the same entry record, so the store records no undo step.
    expect(ev.setEntryLabel(next, 'e1', 'HW1').scheduleEntries[0]).toBe(next.scheduleEntries[0]);
  });

  it('CAL-18: a block dropped from the list starts without a label', () => {
    const data = makeData({ tasks: [makeTask()] });
    const next = ev.createEntry(data, { taskId: 't1', date: week, startMinute: 600 }, now, 'n');
    expect(next.scheduleEntries[0]!.label).toBeNull();
  });

  it('LIST-24: the Schedule… dialog can set a label', () => {
    const data = makeData({ tasks: [makeTask()] });
    const next = ev.createEntry(
      data,
      { taskId: 't1', date: week, startMinute: null, label: 'HW2' },
      now,
      'n',
    );
    expect(next.scheduleEntries[0]!.label).toBe('HW2');
  });

  it('CAL-18 / SUB-06: duplicate, Alt-copy, copy to next week and copy week keep label and weight', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [makeEntry({ label: 'HW1', weight: 25, order: 'a0' })],
    });
    const dup = ev.copyEntry(data, 'e1', now, undefined, 'dup');
    const alt = ev.copyEntry(data, 'e1', now, { date: '2026-10-22', startMinute: 60 }, 'alt');
    const next = copyEntryToNextWeek(data, 'e1', now, () => 'nw').data;
    const weekCopy = copyWeekToNext(data, week, now, () => 'wk').data;
    for (const [d, id] of [
      [dup, 'dup'],
      [alt, 'alt'],
      [next, 'nw'],
      [weekCopy, 'wk'],
    ] as const) {
      const copy = d.scheduleEntries.find((e) => e.id === id)!;
      expect(copy).toMatchObject({ label: 'HW1', weight: 25, completedAt: null });
      // SUB-01: copies go to the end of the task's subtasks.
      expect(copy.order > 'a0').toBe(true);
    }
  });

  it('LIST-24: search matches entry labels', () => {
    const task = makeTask({ title: 'AutoCAD' });
    expect(matchesSearch(task, 'hw2', [{ label: 'HW1' }, { label: 'HW2' }])).toBe(true);
    expect(matchesSearch(task, 'hw3', [{ label: 'HW1' }, { label: null }])).toBe(false);
  });
});

describe('SUB-01: subtask order', () => {
  it('new entries go to the end of their task', () => {
    let data = makeData({ tasks: [makeTask(), makeTask({ id: 't2', order: 'a1' })] });
    data = ev.createEntry(data, { taskId: 't1', date: week, startMinute: 60 }, now, 'a');
    data = ev.createEntry(data, { taskId: 't2', date: week, startMinute: 60 }, now, 'x');
    data = ev.addSubtask(data, 't1', now, 'b');
    data = ev.createEntry(data, { taskId: 't1', date: '2026-10-19', startMinute: 0 }, now, 'c');
    const ids = sortByOrder(data.scheduleEntries.filter((e) => e.taskId === 't1')).map((e) => e.id);
    expect(ids).toEqual(['a', 'b', 'c']);
  });

  it('reorderEntry moves a subtask inside its task', () => {
    let data = makeData({ tasks: [makeTask()] });
    for (const id of ['a', 'b', 'c']) data = ev.addSubtask(data, 't1', now, id);
    data = ev.reorderEntry(data, 'c', 0);
    expect(sortByOrder(data.scheduleEntries).map((e) => e.id)).toEqual(['c', 'a', 'b']);
    data = ev.reorderEntry(data, 'c', 2);
    expect(sortByOrder(data.scheduleEntries).map((e) => e.id)).toEqual(['a', 'b', 'c']);
  });

  it('numbers follow the task number', () => {
    expect(formatSubtaskNumber(2, 3)).toBe('2.3');
    expect(formatSubtaskNumber(undefined, 1)).toBeNull();
  });
});

describe('ORDER-01 … ORDER-06: order numbers, Next, progress, scope', () => {
  const data = makeData({
    tasks: [
      makeTask({ id: 'a', order: 'a1' }),
      makeTask({ id: 'b', order: 'a2', deferredAt: '2026-10-01T00:00:00.000Z' }),
      makeTask({ id: 'c', order: 'a3' }),
      makeTask({ id: 'arch', order: 'a4', archivedAt: '2026-10-01T00:00:00.000Z' }),
      makeTask({ id: 'd', order: 'a5', priority: 'high' }),
    ],
    scheduleEntries: [
      makeEntry({ id: 'a1', taskId: 'a', date: '2026-10-21', completedAt: DONE }),
      makeEntry({ id: 'c1', taskId: 'c', date: '2026-10-21' }),
      makeEntry({ id: 'c2', taskId: 'c', date: '2026-10-21', completedAt: DONE, startMinute: 60 }),
      makeEntry({ id: 'arch1', taskId: 'arch', date: '2026-10-21' }),
    ],
  });
  const byTask = entriesByTask(data.scheduleEntries);

  it('every non-archived task gets its position in the manual order', () => {
    expect(Object.fromEntries(taskNumbers(data.tasks, byTask, week, now))).toEqual({
      a: 1,
      b: 2,
      c: 3,
      d: 4,
    });
  });

  it('ORDER-02: numbers are the same whatever the sort, search, filter or scope', () => {
    const rows = buildRows(data, week, now);
    const view = applyView(
      rows,
      { query: '', filters: emptyFilters(), sortBy: 'priority', scope: 'today' },
      now,
    );
    expect(view.map((r) => [r.task.id, r.number])).toEqual([
      ['a', 1],
      ['c', 3],
    ]);
  });

  it('ORDER-03: completing a task does not shift numbers', () => {
    const done = ev.completeTask(data, 'c', now).data;
    const numbers = taskNumbers(done.tasks, entriesByTask(done.scheduleEntries), week, now);
    expect(numbers.get('d')).toBe(4);
  });

  it('ORDER-04: Next is the first task not Done and not deferred', () => {
    const numbers = taskNumbers(data.tasks, byTask, week, now);
    expect(nextUpTaskId(data.tasks, byTask, numbers, now)).toBe('c');
    const rows = buildRows(data, week, now);
    expect(rows.filter((r) => r.isNext).map((r) => r.task.id)).toEqual(['c']);
  });

  it('ORDER-05 / ORDER-06: completed counts per scope and Today blocks', () => {
    const rows = buildRows(data, week, now);
    expect(scopeProgress(rows, 'all', now)).toEqual({ done: 1, total: 4 });
    expect(scopeProgress(rows, 'today', now)).toEqual({ done: 1, total: 2 });
    const live = new Set(data.tasks.filter((t) => t.archivedAt === null).map((t) => t.id));
    expect(todayBlocks(data.scheduleEntries, live, '2026-10-21')).toEqual({ done: 2, total: 3 });
  });
});

describe('SUB-02 / SUB-03: unscheduled subtasks', () => {
  const task = makeTask();
  const unscheduled = makeEntry({ date: null, startMinute: null });

  it('addSubtask creates an unscheduled entry with the default duration', () => {
    const data = makeData({ tasks: [makeTask({ estimatedMinutes: 90 })] });
    const e = ev.addSubtask(data, 't1', now, 'n').scheduleEntries[0]!;
    expect(e).toMatchObject({ date: null, startMinute: null, duration: 90, label: null });
  });

  it('status: Backlog, Done, Deferred, In progress when started', () => {
    expect(blockStatus(unscheduled, task, now)).toBe('backlog');
    expect(blockStatus({ ...unscheduled, completedAt: DONE }, task, now)).toBe('done');
    expect(blockStatus(unscheduled, { ...task, deferredAt: DONE }, now)).toBe('deferred');
    expect(blockStatus({ ...unscheduled, startedAt: DONE }, task, now)).toBe('in-progress');
    // Never overdue, whatever the clock says.
    expect(blockStatus(unscheduled, task, at('2030-01-01'))).toBe('backlog');
  });

  it('STATUS-12: a task whose not-done entries are all unscheduled is Backlog', () => {
    expect(taskStatus(task, [unscheduled], now)).toBe('backlog');
    expect(taskStatus(task, [unscheduled, makeEntry({ id: 'x', date: '2026-10-30' })], now)).toBe(
      'planned',
    );
    // Partial progress still counts as In progress.
    expect(taskStatus(task, [unscheduled, makeEntry({ id: 'x', completedAt: DONE })], now)).toBe(
      'in-progress',
    );
    expect(taskStatus(task, [{ ...unscheduled, completedAt: DONE }], now)).toBe('done');
  });

  it('EVT-03: Start is allowed on an unscheduled subtask', () => {
    expect(ev.canStartEntry(unscheduled, task, now)).toBe(true);
    const data = makeData({ tasks: [task], scheduleEntries: [unscheduled] });
    expect(ev.startEntry(data, 'e1', now).scheduleEntries[0]!.startedAt).not.toBeNull();
  });

  it('EVT-06: ticking the task completes unscheduled subtasks without actual time', () => {
    const data = makeData({ tasks: [task], scheduleEntries: [unscheduled] });
    const { data: next, result } = ev.completeTask(data, 't1', now);
    expect(next.scheduleEntries[0]).toMatchObject({ actualMinutes: null });
    expect(next.scheduleEntries[0]!.completedAt).not.toBeNull();
    expect(result).toEqual({ kind: 'completed-blocks', completed: 1, inFutureWeeks: 0 });
  });

  it('DROP-05: dragging one to the calendar schedules it', () => {
    const data = makeData({ tasks: [task], scheduleEntries: [unscheduled] });
    const next = ev.moveEntry(data, 'e1', { date: '2026-10-22', startMinute: 540 });
    expect(next.scheduleEntries[0]).toMatchObject({ date: '2026-10-22', startMinute: 540 });
    expect(blockStatus(next.scheduleEntries[0]!, task, now)).toBe('planned');
  });

  it('createEntry ignores a start time for an unscheduled entry', () => {
    const data = makeData({ tasks: [task] });
    const next = ev.createEntry(data, { taskId: 't1', date: null, startMinute: 600 }, now, 'n');
    expect(next.scheduleEntries[0]!.startMinute).toBeNull();
  });

  it('week copy and move skip unscheduled subtasks', () => {
    const data = makeData({
      tasks: [task],
      scheduleEntries: [unscheduled, makeEntry({ id: 'sched', order: 'a1' })],
    });
    const copied = copyWeekToNext(data, week, now, idSequence('c'));
    expect(copied.copied).toBe(1);
    expect(copied.data.scheduleEntries.filter((e) => e.date === null)).toHaveLength(1);
    expect(copyEntryToNextWeek(data, 'e1', now).copied).toBe(0);
    expect(moveEntryToNextWeek(data, 'e1')).toEqual(data);
  });

  it('never shows on the calendar', async () => {
    const { buildWeekModel } = await import('./calendarModel');
    const data = makeData({ tasks: [task], scheduleEntries: [unscheduled] });
    expect(buildWeekModel(data, week).every((d) => d.chips.length === 0)).toBe(true);
  });
});

describe('SUB-04: Σ estimate', () => {
  it('sums all entry durations; null without entries', () => {
    expect(totalDuration([])).toBeNull();
    expect(
      totalDuration([
        makeEntry({ duration: 60 }),
        makeEntry({ id: 'b', duration: 120, date: null }),
      ]),
    ).toBe(180);
  });
});

describe('SUB-06 … SUB-10: weights', () => {
  it('parses free input', () => {
    expect(parseWeight('40')).toEqual({ ok: true, weight: 40 });
    expect(parseWeight(' 40 % ')).toEqual({ ok: true, weight: 40 });
    expect(parseWeight('')).toEqual({ ok: true, weight: null });
    for (const bad of ['0', '101', '12.5', 'abc', '-5'])
      expect(parseWeight(bad)).toEqual({ ok: false });
  });

  it('setEntryWeight validates and clears', () => {
    const data = makeData({ tasks: [makeTask()], scheduleEntries: [makeEntry()] });
    const set = ev.setEntryWeight(data, 'e1', 25);
    expect(set.scheduleEntries[0]!.weight).toBe(25);
    expect(ev.setEntryWeight(set, 'e1', null).scheduleEntries[0]!.weight).toBeNull();
    expect(ev.setEntryWeight(data, 'e1', 0)).toBe(data);
    expect(ev.setEntryWeight(data, 'e1', 150)).toBe(data);
  });

  it('none set: the feature is off', () => {
    expect(effectiveWeights([w('a', null), w('b', null)])).toBeNull();
    expect(weightedProgress([w('a', null, true), w('b', null)])).toBeNull();
  });

  it('some set: the others share the remainder equally', () => {
    const entries = [w('a', 25, true), w('b', null), w('c', null)];
    expect(Object.fromEntries(effectiveWeights(entries)!)).toEqual({ a: 25, b: 37.5, c: 37.5 });
    expect(weightedProgress(entries)).toEqual({ percent: 25, total: 100, mismatch: false });
    const thirds = [w('a', 1), w('b', null, true), w('c', null), w('d', null)];
    expect(weightedProgress(thirds)!.mismatch).toBe(false);
    expect(weightedProgress(thirds)!.percent).toBeCloseTo(33);
  });

  it('over 100: unweighted count as 0 and the bar is normalised', () => {
    const entries = [w('a', 80, true), w('b', 40), w('c', null, true)];
    expect(Object.fromEntries(effectiveWeights(entries)!)).toEqual({ a: 80, b: 40, c: 0 });
    const p = weightedProgress(entries)!;
    expect(p.total).toBe(120);
    expect(p.mismatch).toBe(true);
    expect(p.percent).toBeCloseTo((80 / 120) * 100);
  });

  it('under 100 with nothing to take the rest: mismatch, still reaches 100 %', () => {
    const entries = [w('a', 30, true), w('b', 30, true)];
    expect(weightedProgress(entries)).toEqual({ percent: 100, total: 60, mismatch: true });
  });

  it('exactly 100 with unweighted subtasks: they count as 0', () => {
    const entries = [w('a', 60), w('b', 40, true), w('c', null)];
    expect(weightedProgress(entries)).toEqual({ percent: 40, total: 100, mismatch: false });
  });

  it('SUB-10: weights never change the task status', () => {
    const task = makeTask();
    const entries = [w('a', 100, true), { ...w('b', null), date: '2026-10-30' }];
    expect(weightedProgress(entries)!.percent).toBe(100);
    expect(taskStatus(task, entries, now)).toBe('in-progress');
  });
});
