import { describe, expect, it } from 'vitest';
import { at, makeCategory, makeData, makeEntry, makeTask } from '../test/fixtures';
import * as ev from './events';
import {
  applyView,
  completedGroups,
  scopeProgress,
  buildRows,
  describeToggle,
  describeUndefer,
  groupByCategory,
  isHiddenByFilters,
  isReorderEnabled,
  matchesSearch,
  otherWeeksOf,
  reorderTargetIndex,
  type ViewOptions,
} from './listModel';
import { sortByOrder } from './order';
import { emptyFilters } from './schema';

const now = at('2026-10-21', '12:00'); // Wednesday; displayed week below
const week = '2026-10-19';
const view = (over: Partial<ViewOptions> = {}): ViewOptions => ({
  query: '',
  filters: emptyFilters(),
  sortBy: 'manual',
  ...over,
});
const ids = (rows: { task: { id: string } }[]) => rows.map((r) => r.task.id);

describe('LIST-07: sub-rows', () => {
  it('SUB-01 / SUB-02: displayed-week and unscheduled entries, in subtask order, numbered', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ id: 'late', date: '2026-10-20', startMinute: 900, order: 'a3' }),
        makeEntry({ id: 'backlog', date: null, startMinute: null, order: 'a1' }),
        makeEntry({ id: 'next-week', date: '2026-10-26', order: 'a2' }),
        makeEntry({ id: 'monday', date: '2026-10-19', startMinute: 1200, order: 'a4' }),
        makeEntry({ id: 'sunday', date: '2026-10-25', startMinute: 0, order: 'a0' }),
      ],
    });
    const [row] = buildRows(data, week, now);
    expect(row!.subRows.map((s) => [s.entry.id, s.number])).toEqual([
      ['sunday', '1.1'],
      ['backlog', '1.2'],
      ['late', '1.4'],
      ['monday', '1.5'],
    ]);
    // Unscheduled entries show whatever week is displayed.
    const [far] = buildRows(data, '2027-03-01', now);
    expect(far!.subRows.map((s) => s.entry.id)).toEqual(['backlog']);
    expect(far!.otherWeeks.count).toBe(2);
  });

  it('LIST-04: progress counts all weeks', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ id: 'a', completedAt: '2026-10-19T09:00:00.000Z' }),
        makeEntry({ id: 'b', date: '2026-11-02' }),
      ],
    });
    expect(buildRows(data, week, now)[0]!.progress).toEqual({ done: 1, total: 2 });
  });

  it('SYNC-06: archived tasks are not rows (unless asked for)', () => {
    const data = makeData({
      tasks: [makeTask(), makeTask({ id: 't2', archivedAt: '2026-10-01T00:00:00.000Z' })],
    });
    expect(ids(buildRows(data, week, now))).toEqual(['t1']);
    expect(ids(buildRows(data, week, now, true))).toEqual(['t2']);
  });
});

describe('LIST-06: other weeks', () => {
  const task = makeTask();
  it('counts distinct other weeks, ignores the displayed one', () => {
    const entries = [
      makeEntry({ id: 'a', date: '2026-10-20' }),
      makeEntry({ id: 'b', date: '2026-10-27' }),
      makeEntry({ id: 'c', date: '2026-10-28' }),
      makeEntry({ id: 'd', date: '2026-11-10' }),
    ];
    const r = otherWeeksOf(task, entries, week, now);
    expect(r.count).toBe(2);
    expect(r.hasOverdue).toBe(false);
    expect(r.targetWeek).toBe('2026-10-26');
  });

  it('is red and targets the nearest week with an Overdue block', () => {
    const entries = [
      makeEntry({ id: 'past', date: '2026-10-05' }), // overdue
      makeEntry({ id: 'next', date: '2026-10-27' }),
    ];
    const r = otherWeeksOf(task, entries, week, now);
    expect(r.hasOverdue).toBe(true);
    expect(r.targetWeek).toBe('2026-10-05');
  });

  it('a done block in the past is not overdue', () => {
    const entries = [makeEntry({ date: '2026-10-05', completedAt: '2026-10-05T10:00:00.000Z' })];
    expect(otherWeeksOf(task, entries, week, now).hasOverdue).toBe(false);
  });

  it('no other weeks', () => {
    expect(otherWeeksOf(task, [makeEntry({ date: '2026-10-20' })], week, now)).toEqual({
      count: 0,
      hasOverdue: false,
      targetWeek: null,
    });
  });
});

describe('LIST-12: search and filters', () => {
  it('search matches title, notes and tags, case-insensitive', () => {
    const t = makeTask({ title: 'Write Report', notes: 'for Q3', tags: ['Finance'] });
    expect(matchesSearch(t, 'report')).toBe(true);
    expect(matchesSearch(t, 'q3')).toBe(true);
    expect(matchesSearch(t, 'FINANCE')).toBe(true);
    expect(matchesSearch(t, 'nope')).toBe(false);
    expect(matchesSearch(t, '  ')).toBe(true);
  });

  const data = makeData({
    categories: [makeCategory()],
    tasks: [
      makeTask({ id: 'a', categoryId: 'c1', priority: 'high', tags: ['x'], order: 'a1' }),
      makeTask({ id: 'b', categoryId: null, priority: 'low', tags: ['y'], order: 'a2' }),
      makeTask({
        id: 'c',
        categoryId: 'c1',
        deferredAt: '2026-10-01T00:00:00.000Z',
        order: 'a3',
      }),
    ],
  });
  const rows = buildRows(data, week, now);

  it('category filter, including Uncategorized (null)', () => {
    const f = (categoryIds: (string | null)[]) =>
      ids(applyView(rows, view({ filters: { ...emptyFilters(), categoryIds } }), now));
    expect(f(['c1'])).toEqual(['a', 'c']);
    expect(f([null])).toEqual(['b']);
    expect(f(['c1', null])).toEqual(['a', 'b', 'c']);
  });

  it('dimensions combine with AND', () => {
    const filters = { ...emptyFilters(), categoryIds: ['c1'], priorities: ['high' as const] };
    expect(ids(applyView(rows, view({ filters }), now))).toEqual(['a']);
  });

  it('status, tag and Hide deferred', () => {
    const run = (patch: Partial<ReturnType<typeof emptyFilters>>) =>
      ids(applyView(rows, view({ filters: { ...emptyFilters(), ...patch } }), now));
    expect(run({ statuses: ['deferred'] })).toEqual(['c']);
    expect(run({ tags: ['y'] })).toEqual(['b']);
    expect(run({ hideDeferred: true })).toEqual(['a', 'b']);
  });
});

describe('PRIO-05: a new task and the active view', () => {
  const data = ev.addTask(
    makeData({ tasks: [makeTask({ id: 'old', priority: 'low', order: 'a1' })] }),
    { title: 'New one', priority: 'very-high' },
    now,
    'new',
  );
  const rows = buildRows(data, week, now);
  const created = rows.find((r) => r.task.id === 'new')!;

  it('is first in the manual order and keeps its priority', () => {
    expect(created.task.priority).toBe('very-high');
    expect(ids(applyView(rows, view(), now))).toEqual(['new', 'old']);
  });

  it('takes its sorted place under Sort by Priority', () => {
    const lowFirst = ev.addTask(data, { title: 'Low', priority: 'low' }, now, 'low');
    expect(
      ids(applyView(buildRows(lowFirst, week, now), view({ sortBy: 'priority' }), now)),
    ).toEqual(['new', 'low', 'old']);
  });

  it('is hidden by a priority filter or search that does not match it', () => {
    const only = (priorities: ('low' | 'high' | 'very-high')[]) => ({
      ...emptyFilters(),
      priorities,
    });
    expect(isHiddenByFilters(created, emptyFilters(), '')).toBe(false);
    expect(isHiddenByFilters(created, only(['very-high']), '')).toBe(false);
    expect(isHiddenByFilters(created, only(['low']), '')).toBe(true);
    expect(isHiddenByFilters(created, emptyFilters(), 'nothing like it')).toBe(true);
  });
});

describe('LIST-09: sort', () => {
  const data = makeData({
    tasks: [
      makeTask({
        id: 'a',
        order: 'a1',
        priority: 'low',
        dueDate: '2026-11-02',
        createdAt: '2026-01-01T00:00:00.000Z',
      }),
      makeTask({
        id: 'b',
        order: 'a2',
        priority: null,
        dueDate: null,
        createdAt: '2026-03-01T00:00:00.000Z',
      }),
      makeTask({
        id: 'c',
        order: 'a3',
        priority: 'very-high',
        dueDate: '2026-10-30',
        createdAt: '2026-02-01T00:00:00.000Z',
      }),
      makeTask({
        id: 'd',
        order: 'a4',
        priority: 'low',
        dueDate: '2026-10-30',
        createdAt: '2026-02-01T00:00:00.000Z',
      }),
    ],
  });
  const rows = buildRows(data, week, now);
  const sorted = (sortBy: ViewOptions['sortBy']) => ids(applyView(rows, view({ sortBy }), now));

  it('manual = global order', () => expect(sorted('manual')).toEqual(['a', 'b', 'c', 'd']));
  it('priority: very high first, none last, ties by order', () =>
    expect(sorted('priority')).toEqual(['c', 'a', 'd', 'b']));
  it('due date: earliest first, none last, ties by order', () =>
    expect(sorted('dueDate')).toEqual(['c', 'd', 'a', 'b']));
  it('created: newest first', () => expect(sorted('created')).toEqual(['b', 'c', 'd', 'a']));
});

describe('ORDER-03 / ORDER-07 / ORDER-08: done tasks and the Completed tab', () => {
  // `week` is 19–25 Oct 2026.
  const data = makeData({
    tasks: [
      makeTask({ id: 'open', order: 'a1' }),
      makeTask({ id: 'old', order: 'a2', completedAt: '2026-10-01T10:00:00.000Z' }),
      makeTask({ id: 'new', order: 'a3', completedAt: '2026-10-10T10:00:00.000Z' }),
      makeTask({ id: 'blocks', order: 'a4' }),
      makeTask({ id: 'last', order: 'a5' }),
    ],
    scheduleEntries: [
      makeEntry({ id: 'e1', taskId: 'blocks', completedAt: '2026-10-20T10:00:00.000Z' }),
    ],
  });
  const rows = buildRows(data, week, now);

  it('a task done this week stays in place; older done tasks leave the main list', () => {
    expect(ids(applyView(rows, view(), now))).toEqual(['open', 'blocks', 'last']);
  });

  it('numbers count main-list tasks only and do not shift on completion', () => {
    const numbers = Object.fromEntries(rows.map((r) => [r.task.id, r.number]));
    expect(numbers).toEqual({ open: 1, old: null, new: null, blocks: 2, last: 3 });
  });

  it('going back to the completion week brings the task back with a number', () => {
    const earlier = buildRows(data, '2026-10-05', now);
    expect(ids(applyView(earlier, view(), now))).toEqual(['open', 'new', 'blocks', 'last']);
  });

  it('Completed lists every done task, newest first, grouped by week', () => {
    const groups = completedGroups(rows, '');
    expect(groups.map((g) => g.label)).toEqual([
      '19–25 Oct 2026',
      '5–11 Oct 2026',
      '28 Sep – 4 Oct 2026',
    ]);
    expect(groups.map((g) => ids(g.rows))).toEqual([['blocks'], ['new'], ['old']]);
    expect(ids(completedGroups(rows, 'nothing').flatMap((g) => g.rows))).toEqual([]);
  });

  it('ORDER-05: progress counts main-list tasks in scope', () => {
    expect(scopeProgress(rows, 'all', now)).toEqual({ done: 1, total: 3 });
  });
});

describe('LIST-11: grouping', () => {
  it('categories in their order, Uncategorized last, empty groups omitted', () => {
    const categories = [
      makeCategory({ id: 'b', order: 'a2' }),
      makeCategory({ id: 'a', order: 'a1' }),
      makeCategory({ id: 'empty', order: 'a3' }),
    ];
    const data = makeData({
      categories,
      tasks: [
        makeTask({ id: '1', categoryId: null, order: 'a1' }),
        makeTask({ id: '2', categoryId: 'b', order: 'a2' }),
        makeTask({ id: '3', categoryId: 'a', order: 'a3' }),
        makeTask({ id: '4', categoryId: 'b', order: 'a4' }),
      ],
    });
    const groups = groupByCategory(buildRows(data, week, now), categories);
    expect(groups.map((g) => [g.categoryId, ids(g.rows)])).toEqual([
      ['a', ['3']],
      ['b', ['2', '4']],
      [null, ['1']],
    ]);
  });
});

describe('LIST-10: reordering', () => {
  const filters = emptyFilters();
  it('only in manual sort, flat view, with no search and no filter', () => {
    expect(isReorderEnabled('flat', view())).toBe(true);
    expect(isReorderEnabled('grouped', view())).toBe(false);
    expect(isReorderEnabled('flat', view({ sortBy: 'priority' }))).toBe(false);
    expect(isReorderEnabled('flat', view({ query: 'x' }))).toBe(false);
    expect(isReorderEnabled('flat', view({ filters: { ...filters, hideDeferred: true } }))).toBe(
      false,
    );
  });

  it('LIST-08: target index lives in the global order, including hidden tasks', () => {
    let d = makeData();
    for (const id of ['e', 'd', 'c', 'b', 'a']) d = ev.addTask(d, { title: id }, now, id);
    // a (done) and c (archived) are hidden, but still in the global order.
    const order = (data: typeof d) => sortByOrder(data.tasks).map((t) => t.id);
    expect(order(d)).toEqual(['a', 'b', 'c', 'd', 'e']);

    // drag b down onto d → b lands after d
    let i = reorderTargetIndex(d.tasks, 'b', 'd')!;
    expect(order(ev.reorderTask(d, 'b', i))).toEqual(['a', 'c', 'd', 'b', 'e']);
    // drag e up onto b → e lands before b
    i = reorderTargetIndex(d.tasks, 'e', 'b')!;
    expect(order(ev.reorderTask(d, 'e', i))).toEqual(['a', 'e', 'b', 'c', 'd']);
    // same item → nothing
    expect(reorderTargetIndex(d.tasks, 'b', 'b')).toBeNull();
  });
});

describe('toast texts', () => {
  it('EVT-07 / EVT-08', () => {
    expect(describeToggle({ kind: 'completed-blocks', completed: 5, inFutureWeeks: 3 })).toBe(
      'Completed 5 blocks (3 in future weeks)',
    );
    expect(describeToggle({ kind: 'completed-blocks', completed: 1, inFutureWeeks: 0 })).toBe(
      'Completed 1 block',
    );
    expect(describeToggle({ kind: 'reopened-blocks', reopened: 5 })).toBe('Reopened 5 blocks');
  });
  it('EVT-10', () => {
    expect(describeUndefer(3)).toBe('3 past blocks are now overdue');
    expect(describeUndefer(1)).toBe('1 past block is now overdue');
    expect(describeUndefer(0)).toBeNull();
  });
});

describe('LIST-22: batch operations are one step', () => {
  it('archiveTasks and deleteTasks', () => {
    const d0 = makeData({
      tasks: [makeTask({ id: 'a' }), makeTask({ id: 'b' }), makeTask({ id: 'c' })],
      scheduleEntries: [makeEntry({ id: 'e1', taskId: 'a' }), makeEntry({ id: 'e2', taskId: 'c' })],
    });
    const archived = ev.archiveTasks(d0, ['a', 'b'], now);
    expect(archived.tasks.map((t) => t.archivedAt !== null)).toEqual([true, true, false]);
    const deleted = ev.deleteTasks(d0, ['a', 'b']);
    expect(deleted.tasks.map((t) => t.id)).toEqual(['c']);
    expect(deleted.scheduleEntries.map((e) => e.id)).toEqual(['e2']);
  });
});
