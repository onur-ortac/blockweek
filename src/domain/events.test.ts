import { describe, expect, it } from 'vitest';
import { at, makeCategory, makeData, makeEntry, makeTask } from '../test/fixtures';
import * as ev from './events';
import { sortByOrder } from './order';
import { blockStatus, taskStatus } from './status';

const now = at('2026-10-21', '12:07'); // Wednesday
const stamp = now.toISOString();
const byId = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id)!;

describe('categories', () => {
  it('LAYOUT-05: add appends at the end, reorder moves, update renames', () => {
    let d = ev.addCategory(makeData(), { name: 'A', color: 'sky' }, 'a');
    d = ev.addCategory(d, { name: 'B', color: 'teal' }, 'b');
    expect(sortByOrder(d.categories).map((c) => c.id)).toEqual(['a', 'b']);
    d = ev.reorderCategory(d, 'b', 0);
    expect(sortByOrder(d.categories).map((c) => c.id)).toEqual(['b', 'a']);
    d = ev.updateCategory(d, 'a', { name: 'A2', color: 'pink' });
    expect(byId(d.categories, 'a')).toMatchObject({ name: 'A2', color: 'pink' });
  });

  it('DATA-10: deleting a category makes its tasks Uncategorized', () => {
    const d = ev.deleteCategory(
      makeData({
        categories: [makeCategory()],
        tasks: [makeTask({ categoryId: 'c1' }), makeTask({ id: 't2', categoryId: null })],
      }),
      'c1',
    );
    expect(d.categories).toEqual([]);
    expect(d.tasks.map((t) => t.categoryId)).toEqual([null, null]);
  });
});

describe('tasks', () => {
  it('LIST-13: a new task takes the first position', () => {
    let d = ev.addTask(makeData(), { title: 'one' }, now, 'a');
    d = ev.addTask(d, { title: 'two', categoryId: null }, now, 'b');
    expect(sortByOrder(d.tasks).map((t) => t.id)).toEqual(['b', 'a']);
    expect(byId(d.tasks, 'a')).toMatchObject({
      title: 'one',
      createdAt: stamp,
      completedAt: null,
      priority: null,
      tags: [],
      notes: '',
    });
  });

  it('LIST-08: reorder changes only the moved task', () => {
    let d = makeData();
    for (const id of ['c', 'b', 'a']) d = ev.addTask(d, { title: id }, now, id);
    const before = d.tasks;
    d = ev.reorderTask(d, 'a', 2);
    expect(sortByOrder(d.tasks).map((t) => t.id)).toEqual(['b', 'c', 'a']);
    expect(d.tasks.filter((t, i) => t !== before[i]).map((t) => t.id)).toEqual(['a']);
  });

  it('DATA-09: changing estimatedMinutes never changes existing blocks', () => {
    const d0 = makeData({ tasks: [makeTask()], scheduleEntries: [makeEntry({ duration: 60 })] });
    const d = ev.updateTask(d0, 't1', { estimatedMinutes: 120 });
    expect(d.tasks[0]!.estimatedMinutes).toBe(120);
    expect(d.scheduleEntries[0]!.duration).toBe(60);
  });

  it('LIST-19: duplicate copies fields only, right after the original', () => {
    let d = makeData();
    for (const id of ['c', 'b', 'a']) d = ev.addTask(d, { title: id, tags: ['x'] }, now, id);
    d = ev.deferTask(d, 'a', now);
    d = ev.createEntry(d, { taskId: 'a', date: '2026-10-21', startMinute: 600 }, now, 'e');
    d = ev.duplicateTask(d, 'a', now, 'a2');
    expect(sortByOrder(d.tasks).map((t) => t.id)).toEqual(['a', 'a2', 'b', 'c']);
    expect(byId(d.tasks, 'a2')).toMatchObject({
      title: 'a (copy)',
      tags: ['x'],
      deferredAt: null,
      completedAt: null,
      archivedAt: null,
    });
    expect(d.scheduleEntries.filter((e) => e.taskId === 'a2')).toEqual([]);
  });

  it('DATA-11 / SYNC-05: deleting a task deletes its entries', () => {
    const d = ev.deleteTask(
      makeData({
        tasks: [makeTask(), makeTask({ id: 't2' })],
        scheduleEntries: [makeEntry(), makeEntry({ id: 'e2', taskId: 't2' })],
      }),
      't1',
    );
    expect(d.tasks.map((t) => t.id)).toEqual(['t2']);
    expect(d.scheduleEntries.map((e) => e.id)).toEqual(['e2']);
  });

  it('SYNC-06 / SYNC-07: archive keeps the blocks in the data; unarchive restores', () => {
    const d0 = makeData({ tasks: [makeTask()], scheduleEntries: [makeEntry()] });
    const d = ev.archiveTask(d0, 't1', now);
    expect(d.tasks[0]!.archivedAt).toBe(stamp);
    expect(d.scheduleEntries).toHaveLength(1);
    expect(ev.unarchiveTask(d, 't1').tasks[0]!.archivedAt).toBeNull();
  });
});

describe('defer', () => {
  it('EVT-09: defer sets deferredAt and optional deferredUntil, entries unchanged', () => {
    const d0 = makeData({ tasks: [makeTask()], scheduleEntries: [makeEntry()] });
    const d = ev.deferTask(d0, 't1', now, '2026-11-05');
    expect(d.tasks[0]).toMatchObject({ deferredAt: stamp, deferredUntil: '2026-11-05' });
    expect(d.scheduleEntries).toBe(d0.scheduleEntries);
  });

  it('EVT-10: undefer clears fields and reports past blocks that became overdue', () => {
    const d0 = makeData({
      tasks: [makeTask({ deferredAt: stamp })],
      scheduleEntries: [
        makeEntry({ id: 'past1', date: '2026-10-19' }),
        makeEntry({ id: 'past2', date: '2026-10-20', startMinute: null }),
        makeEntry({ id: 'pastDone', date: '2026-10-19', completedAt: stamp }),
        makeEntry({ id: 'future', date: '2026-10-22' }),
      ],
    });
    const { data, newlyOverdue } = ev.undeferTask(d0, 't1', now);
    expect(data.tasks[0]).toMatchObject({ deferredAt: null, deferredUntil: null });
    expect(newlyOverdue).toBe(2);
    expect(blockStatus(byId(data.scheduleEntries, 'past1'), data.tasks[0]!, now)).toBe('overdue');
  });

  it('EVT-10: an already-expired deferral reports no newly overdue blocks', () => {
    const d0 = makeData({
      tasks: [makeTask({ deferredAt: stamp, deferredUntil: '2026-10-20' })],
      scheduleEntries: [makeEntry({ date: '2026-10-19' })],
    });
    expect(ev.undeferTask(d0, 't1', now).newlyOverdue).toBe(0);
  });

  it('EVT-11: deferred blocks can be ticked; all ticked → Done', () => {
    let d = makeData({
      tasks: [makeTask({ deferredAt: stamp })],
      scheduleEntries: [makeEntry()],
    });
    d = ev.tickEntry(d, 'e1', now);
    expect(taskStatus(d.tasks[0]!, d.scheduleEntries, now)).toBe('done');
  });
});

describe('ticking blocks', () => {
  const data = makeData({
    tasks: [makeTask()],
    scheduleEntries: [
      makeEntry({ id: 'timed', duration: 90, startedAt: stamp }),
      makeEntry({ id: 'allday', startMinute: null, duration: 60 }),
    ],
  });

  it('EVT-01: tick sets completedAt, clears startedAt, actual = duration for timed blocks', () => {
    const e = byId(ev.tickEntry(data, 'timed', now).scheduleEntries, 'timed');
    expect(e).toMatchObject({ completedAt: stamp, startedAt: null, actualMinutes: 90 });
  });

  it('EVT-01: tick leaves actualMinutes null for All-Day blocks', () => {
    const e = byId(ev.tickEntry(data, 'allday', now).scheduleEntries, 'allday');
    expect(e).toMatchObject({ completedAt: stamp, actualMinutes: null });
  });

  it('EVT-02: untick clears completedAt and actualMinutes', () => {
    const d = ev.untickEntry(ev.tickEntry(data, 'timed', now), 'timed');
    expect(byId(d.scheduleEntries, 'timed')).toMatchObject({
      completedAt: null,
      actualMinutes: null,
    });
  });

  it('SYNC-02: ticking is a write to the single entry record', () => {
    const d = ev.tickEntry(data, 'timed', now);
    expect(d.scheduleEntries).toHaveLength(2);
    expect(byId(d.scheduleEntries, 'allday')).toBe(byId(data.scheduleEntries, 'allday'));
  });

  it('CAL-11: actual minutes are editable only on Done blocks', () => {
    const done = ev.tickEntry(data, 'timed', now);
    expect(
      byId(ev.setEntryActualMinutes(done, 'timed', 25).scheduleEntries, 'timed').actualMinutes,
    ).toBe(25);
    expect(
      byId(ev.setEntryActualMinutes(data, 'allday', 25).scheduleEntries, 'allday').actualMinutes,
    ).toBeNull();
  });
});

describe('start / stop', () => {
  const t = makeTask();

  it('EVT-03: Start is allowed for today and past dates only', () => {
    expect(ev.canStartEntry(makeEntry({ date: '2026-10-21', startMinute: 900 }), t, now)).toBe(
      true,
    );
    expect(ev.canStartEntry(makeEntry({ date: '2026-10-19' }), t, now)).toBe(true);
    expect(ev.canStartEntry(makeEntry({ date: '2026-10-22' }), t, now)).toBe(false);
  });

  it('EVT-03: Start is not offered for done, deferred or automatically running blocks', () => {
    expect(ev.canStartEntry(makeEntry({ date: '2026-10-19', completedAt: stamp }), t, now)).toBe(
      false,
    );
    expect(
      ev.canStartEntry(makeEntry({ date: '2026-10-19' }), makeTask({ deferredAt: stamp }), now),
    ).toBe(false);
    const running = makeEntry({ date: '2026-10-21', startMinute: 720, duration: 60 });
    expect(ev.canStartEntry(running, t, now)).toBe(false);
    expect(ev.canStartEntry(makeEntry({ startedAt: stamp, date: '2026-10-19' }), t, now)).toBe(
      false,
    );
  });

  it('EVT-03: Start sets startedAt; refused when not allowed', () => {
    const d0 = makeData({ tasks: [t], scheduleEntries: [makeEntry({ date: '2026-10-19' })] });
    expect(ev.startEntry(d0, 'e1', now).scheduleEntries[0]!.startedAt).toBe(stamp);
    const future = makeData({ tasks: [t], scheduleEntries: [makeEntry({ date: '2026-10-30' })] });
    expect(ev.startEntry(future, 'e1', now)).toBe(future);
  });

  it('EVT-04: Stop clears startedAt, only for manually started blocks', () => {
    const started = makeEntry({ startedAt: stamp });
    expect(ev.canStopEntry(started)).toBe(true);
    expect(ev.canStopEntry(makeEntry())).toBe(false);
    const d = ev.stopEntry(makeData({ tasks: [t], scheduleEntries: [started] }), 'e1');
    expect(d.scheduleEntries[0]!.startedAt).toBeNull();
  });

  it('EVT-04: a manual start never expires on its own', () => {
    const e = makeEntry({ date: '2026-10-01', startedAt: stamp });
    expect(blockStatus(e, t, at('2027-01-01'))).toBe('in-progress');
  });
});

describe('ticking tasks', () => {
  it('EVT-06: tick / untick a task without entries', () => {
    const d0 = makeData({ tasks: [makeTask()] });
    const done = ev.toggleTaskDone(d0, 't1', now)!;
    expect(done.result).toEqual({ kind: 'completed-task' });
    expect(done.data.tasks[0]!.completedAt).toBe(stamp);
    const open = ev.toggleTaskDone(done.data, 't1', now)!;
    expect(open.result).toEqual({ kind: 'reopened-task' });
    expect(open.data.tasks[0]!.completedAt).toBeNull();
  });

  it('EVT-07: tick a task completes all not-done entries in all weeks', () => {
    const d0 = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ id: 'past', date: '2026-10-19', duration: 45, startedAt: stamp }),
        makeEntry({ id: 'today', date: '2026-10-21', startMinute: null }),
        makeEntry({ id: 'laterThisWeek', date: '2026-10-24' }),
        makeEntry({ id: 'nextWeek', date: '2026-10-27' }),
        makeEntry({ id: 'farFuture', date: '2026-12-01' }),
        makeEntry({
          id: 'alreadyDone',
          date: '2026-10-19',
          completedAt: '2026-10-19T09:00:00.000Z',
          actualMinutes: 10,
        }),
      ],
    });
    const { data, result } = ev.completeTask(d0, 't1', now);
    expect(result).toEqual({ kind: 'completed-blocks', completed: 5, inFutureWeeks: 2 });
    const e = (id: string) => byId(data.scheduleEntries, id);
    expect(e('past')).toMatchObject({ completedAt: stamp, startedAt: null, actualMinutes: 45 });
    expect(e('today')).toMatchObject({ completedAt: stamp, actualMinutes: null });
    expect(e('laterThisWeek')).toMatchObject({ completedAt: stamp, actualMinutes: null });
    expect(e('nextWeek')).toMatchObject({ completedAt: stamp, actualMinutes: null });
    expect(e('alreadyDone')).toBe(byId(d0.scheduleEntries, 'alreadyDone'));
    expect(taskStatus(data.tasks[0]!, data.scheduleEntries, now)).toBe('done');
  });

  it('EVT-08: untick a task with entries reopens all of them', () => {
    const d0 = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ completedAt: stamp, actualMinutes: 60 }),
        makeEntry({ id: 'e2', completedAt: stamp, actualMinutes: 30 }),
      ],
    });
    const r = ev.toggleTaskDone(d0, 't1', now)!;
    expect(r.result).toEqual({ kind: 'reopened-blocks', reopened: 2 });
    expect(
      r.data.scheduleEntries.every((e) => e.completedAt === null && e.actualMinutes === null),
    ).toBe(true);
  });

  it('EVT-07: a partially done task is ticked, not reopened', () => {
    const d0 = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ completedAt: stamp }),
        makeEntry({ id: 'e2', date: '2026-10-30' }),
      ],
    });
    expect(ev.toggleTaskDone(d0, 't1', now)!.result).toMatchObject({
      kind: 'completed-blocks',
      completed: 1,
    });
  });
});

describe('entries', () => {
  it('SYNC-01 / DATA-09: a new entry uses the estimate rounded up to 15, else 60', () => {
    const d0 = makeData({ tasks: [makeTask({ estimatedMinutes: 50 }), makeTask({ id: 't2' })] });
    let d = ev.createEntry(d0, { taskId: 't1', date: '2026-10-21', startMinute: 600 }, now, 'a');
    d = ev.createEntry(d, { taskId: 't2', date: '2026-10-21', startMinute: null }, now, 'b');
    d = ev.createEntry(d, { taskId: 't1', date: '2026-10-22', startMinute: 600 }, now, 'c');
    expect(byId(d.scheduleEntries, 'a')).toMatchObject({
      duration: 60,
      completedAt: null,
      startedAt: null,
      actualMinutes: null,
      createdAt: stamp,
      seriesId: null,
    });
    expect(byId(d.scheduleEntries, 'b').duration).toBe(60);
    expect(d.tasks).toHaveLength(2);
    expect(d.scheduleEntries.filter((e) => e.taskId === 't1')).toHaveLength(2);
    const est = ev.createEntry(
      makeData({ tasks: [makeTask({ estimatedMinutes: 100 })] }),
      { taskId: 't1', date: '2026-10-21', startMinute: 0 },
      now,
      'x',
    );
    expect(est.scheduleEntries[0]!.duration).toBe(105);
  });

  it('STATUS-13: first entry clears task.completedAt', () => {
    const d0 = makeData({ tasks: [makeTask({ completedAt: stamp })] });
    const d = ev.createEntry(d0, { taskId: 't1', date: '2026-10-30', startMinute: 600 }, now, 'a');
    expect(d.tasks[0]!.completedAt).toBeNull();
  });

  it('STATUS-13 / CAL-16: deleting the last entry clears completedAt and returns the task to Backlog', () => {
    const d0 = makeData({
      tasks: [makeTask({ completedAt: stamp })],
      scheduleEntries: [makeEntry({ completedAt: stamp })],
    });
    const d = ev.deleteEntry(d0, 'e1');
    expect(d.scheduleEntries).toEqual([]);
    expect(d.tasks[0]!.completedAt).toBeNull();
    expect(taskStatus(d.tasks[0]!, [], now)).toBe('backlog');
  });

  it('SYNC-04: deleting a block removes the single record', () => {
    const d0 = makeData({
      tasks: [makeTask()],
      scheduleEntries: [makeEntry(), makeEntry({ id: 'e2' })],
    });
    expect(ev.deleteEntry(d0, 'e1').scheduleEntries.map((e) => e.id)).toEqual(['e2']);
  });

  it('EVT-05: move keeps completedAt, startedAt and actualMinutes', () => {
    const e = makeEntry({ completedAt: stamp, startedAt: stamp, actualMinutes: 40 });
    const d = ev.moveEntry(makeData({ tasks: [makeTask()], scheduleEntries: [e] }), 'e1', {
      date: '2026-10-23',
      startMinute: null,
    });
    expect(d.scheduleEntries[0]).toEqual({ ...e, date: '2026-10-23', startMinute: null });
  });

  it('DATA-07: convert to all-day keeps the duration', () => {
    const d = ev.convertEntryToAllDay(
      makeData({ tasks: [makeTask()], scheduleEntries: [makeEntry({ duration: 90 })] }),
      'e1',
    );
    expect(d.scheduleEntries[0]).toMatchObject({ startMinute: null, duration: 90 });
  });

  it('CAL-13: set duration keeps the value on the 15-min grid', () => {
    const d = ev.setEntryDuration(
      makeData({ tasks: [makeTask()], scheduleEntries: [makeEntry()] }),
      'e1',
      45,
    );
    expect(d.scheduleEntries[0]!.duration).toBe(45);
  });

  it('DROP-08: copy creates a fresh, not-done copy at the target', () => {
    const e = makeEntry({ completedAt: stamp, startedAt: stamp, actualMinutes: 50 });
    const d = ev.copyEntry(
      makeData({ tasks: [makeTask()], scheduleEntries: [e] }),
      'e1',
      now,
      {
        date: '2026-10-24',
        startMinute: 480,
      },
      'copy',
    );
    expect(byId(d.scheduleEntries, 'copy')).toMatchObject({
      date: '2026-10-24',
      startMinute: 480,
      duration: 60,
      completedAt: null,
      startedAt: null,
      actualMinutes: null,
      createdAt: stamp,
    });
    expect(byId(d.scheduleEntries, 'e1')).toBe(e);
  });

  it('CAL-14 / DROP-12: duplicate on the same slot reopens a Done task', () => {
    const d0 = makeData({
      tasks: [makeTask()],
      scheduleEntries: [makeEntry({ completedAt: stamp })],
    });
    expect(taskStatus(d0.tasks[0]!, d0.scheduleEntries, now)).toBe('done');
    const d = ev.copyEntry(d0, 'e1', now, undefined, 'dup');
    expect(byId(d.scheduleEntries, 'dup')).toMatchObject({ date: '2026-10-19', startMinute: 600 });
    expect(taskStatus(d.tasks[0]!, d.scheduleEntries, now)).not.toBe('done');
  });
});

describe('move to today', () => {
  it('EVT-12: timed block → today at the next 15-min slot, duration kept', () => {
    expect(
      ev.moveToTodayPlacement({ startMinute: 600, duration: 60 }, at('2026-10-21', '12:07')),
    ).toEqual({
      date: '2026-10-21',
      startMinute: 735,
    });
    expect(
      ev.moveToTodayPlacement({ startMinute: 600, duration: 60 }, at('2026-10-21', '12:15', 30)),
    ).toEqual({
      date: '2026-10-21',
      startMinute: 735,
    });
  });

  it('EVT-12: timed block that would end after 24:00 becomes All-Day', () => {
    expect(
      ev.moveToTodayPlacement({ startMinute: 600, duration: 60 }, at('2026-10-21', '23:01')),
    ).toEqual({
      date: '2026-10-21',
      startMinute: null,
    });
    expect(
      ev.moveToTodayPlacement({ startMinute: 600, duration: 60 }, at('2026-10-21', '23:00')),
    ).toEqual({
      date: '2026-10-21',
      startMinute: 1380,
    });
  });

  it('EVT-12: All-Day block → All-Day on today', () => {
    expect(ev.moveToTodayPlacement({ startMinute: null, duration: 60 }, now)).toEqual({
      date: '2026-10-21',
      startMinute: null,
    });
  });

  it('EVT-12: only Overdue blocks move (incl. ones overdue earlier today)', () => {
    const d0 = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ id: 'old', date: '2026-10-19', duration: 30, completedAt: null }),
        makeEntry({ id: 'earlierToday', date: '2026-10-21', startMinute: 480 }),
        makeEntry({ id: 'future', date: '2026-10-25' }),
      ],
    });
    let d = ev.moveEntryToToday(d0, 'old', now);
    expect(byId(d.scheduleEntries, 'old')).toMatchObject({
      date: '2026-10-21',
      startMinute: 735,
      duration: 30,
    });
    d = ev.moveEntryToToday(d, 'earlierToday', now);
    expect(byId(d.scheduleEntries, 'earlierToday')).toMatchObject({ startMinute: 735 });
    expect(ev.moveEntryToToday(d, 'future', now)).toBe(d);
  });
});
