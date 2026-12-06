// Section 6: the derived view of the task list (DATA-03, DATA-04). Pure.
import { diffDays, isInWeek, weekStart, type ISODate } from './dates';
import type { TaskToggleResult } from './events';
import { compareOrder, sortByOrder } from './order';
import type {
  Category,
  DataContent,
  Filters,
  ListView,
  Priority,
  ScheduleEntry,
  SortBy,
  Status,
  Task,
} from './schema';
import {
  blockStatus,
  entriesByTask,
  taskActualMinutes,
  taskCompletedAt,
  taskProgress,
  taskStatus,
} from './status';

export interface SubRow {
  entry: ScheduleEntry;
  status: Status;
}

/** LIST-06 */
export interface OtherWeeks {
  count: number;
  hasOverdue: boolean;
  /** Week to jump to: nearest with an Overdue block, otherwise nearest other week. */
  targetWeek: ISODate | null;
}

export interface TaskRow {
  task: Task;
  status: Status;
  progress: { done: number; total: number };
  actualMinutes: number | null;
  /** LIST-07: entries of the displayed week only. */
  subRows: SubRow[];
  otherWeeks: OtherWeeks;
}

/** LIST-07: by date, then All-Day first, then start time. */
export function compareEntries(a: ScheduleEntry, b: ScheduleEntry): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const am = a.startMinute ?? -1;
  const bm = b.startMinute ?? -1;
  return am - bm;
}

export function otherWeeksOf(
  task: Task,
  entries: readonly ScheduleEntry[],
  displayedWeek: ISODate,
  now: Date,
): OtherWeeks {
  const weeks = new Map<ISODate, boolean>(); // week → has overdue
  for (const e of entries) {
    const w = weekStart(e.date);
    if (w === displayedWeek) continue;
    const overdue = blockStatus(e, task, now) === 'overdue';
    weeks.set(w, (weeks.get(w) ?? false) || overdue);
  }
  const nearest = (candidates: ISODate[]): ISODate | null => {
    let best: ISODate | null = null;
    for (const w of candidates) {
      if (best === null) best = w;
      else {
        const dw = Math.abs(diffDays(w, displayedWeek));
        const db = Math.abs(diffDays(best, displayedWeek));
        if (dw < db || (dw === db && w < best)) best = w;
      }
    }
    return best;
  };
  const all = [...weeks.keys()];
  const overdueWeeks = all.filter((w) => weeks.get(w));
  return {
    count: all.length,
    hasOverdue: overdueWeeks.length > 0,
    targetWeek: nearest(overdueWeeks.length > 0 ? overdueWeeks : all),
  };
}

/** Builds a row per task; `archived` picks the archived tasks instead of the live ones. */
export function buildRows(
  data: DataContent,
  displayedWeek: ISODate,
  now: Date,
  archived = false,
): TaskRow[] {
  const byTask = entriesByTask(data.scheduleEntries);
  return sortByOrder(data.tasks)
    .filter((t) => (t.archivedAt !== null) === archived)
    .map((task) => {
      const entries = byTask.get(task.id) ?? [];
      return {
        task,
        status: taskStatus(task, entries, now),
        progress: taskProgress(entries),
        actualMinutes: taskActualMinutes(entries),
        subRows: entries
          .filter((e) => isInWeek(e.date, displayedWeek))
          .sort(compareEntries)
          .map((entry) => ({ entry, status: blockStatus(entry, task, now) })),
        otherWeeks: otherWeeksOf(task, entries, displayedWeek, now),
      };
    });
}

// ------------------------------------------------------------ search, filter

/** LIST-12: title, notes and tags, case-insensitive. */
export function matchesSearch(task: Task, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === '') return true;
  return (
    task.title.toLowerCase().includes(q) ||
    task.notes.toLowerCase().includes(q) ||
    task.tags.some((t) => t.toLowerCase().includes(q))
  );
}

export function isFilterActive(filters: Filters): boolean {
  return (
    filters.categoryIds.length > 0 ||
    filters.statuses.length > 0 ||
    filters.priorities.length > 0 ||
    filters.tags.length > 0 ||
    filters.hideDeferred
  );
}

/** LIST-12: OR inside a dimension, AND across dimensions. */
export function matchesFilters(row: TaskRow, filters: Filters): boolean {
  const { task, status } = row;
  if (filters.categoryIds.length > 0 && !filters.categoryIds.includes(task.categoryId)) {
    return false;
  }
  if (filters.statuses.length > 0 && !filters.statuses.includes(status)) return false;
  if (filters.priorities.length > 0) {
    if (task.priority === null || !filters.priorities.includes(task.priority)) return false;
  }
  if (filters.tags.length > 0 && !task.tags.some((t) => filters.tags.includes(t))) return false;
  if (filters.hideDeferred && status === 'deferred') return false;
  return true;
}

// ---------------------------------------------------------------------- sort

const PRIORITY_RANK: Record<Priority, number> = { 'very-high': 0, high: 1, medium: 2, low: 3 };

/** LIST-09. Manual is the global order; the others fall back to it for ties. */
export function sortRows(rows: readonly TaskRow[], sortBy: SortBy): TaskRow[] {
  const byOrder = (a: TaskRow, b: TaskRow) => compareOrder(a.task.order, b.task.order);
  const rank = (r: TaskRow) => (r.task.priority === null ? 4 : PRIORITY_RANK[r.task.priority]);
  const compare = (a: TaskRow, b: TaskRow): number => {
    switch (sortBy) {
      case 'manual':
        return 0;
      case 'priority':
        return rank(a) - rank(b);
      case 'dueDate': {
        const ad = a.task.dueDate;
        const bd = b.task.dueDate;
        if (ad === bd) return 0;
        if (ad === null) return 1;
        if (bd === null) return -1;
        return ad < bd ? -1 : 1;
      }
      case 'created':
        // Newest first.
        return Date.parse(b.task.createdAt) - Date.parse(a.task.createdAt);
    }
  };
  return [...rows].sort((a, b) => compare(a, b) || byOrder(a, b));
}

export interface ViewOptions {
  query: string;
  filters: Filters;
  sortBy: SortBy;
}

export interface ListSections {
  active: TaskRow[];
  /** LIST-21: Done tasks, most recently completed first. */
  completed: TaskRow[];
}

/** Applies search, filters and sort, then splits off the Completed section. */
export function applyView(
  rows: readonly TaskRow[],
  options: ViewOptions,
  entries: readonly ScheduleEntry[],
): ListSections {
  const visible = rows.filter(
    (r) => matchesSearch(r.task, options.query) && matchesFilters(r, options.filters),
  );
  const done = visible.filter((r) => r.status === 'done');
  const byTask = entriesByTask(entries);
  const doneAt = (r: TaskRow) =>
    Date.parse(taskCompletedAt(r.task, byTask.get(r.task.id) ?? []) ?? r.task.createdAt);
  return {
    active: sortRows(
      visible.filter((r) => r.status !== 'done'),
      options.sortBy,
    ),
    completed: [...done].sort((a, b) => doneAt(b) - doneAt(a)),
  };
}

// ------------------------------------------------------------------- grouping

export interface RowGroup {
  /** `null` = Uncategorized. */
  categoryId: string | null;
  category: Category | null;
  rows: TaskRow[];
}

/** LIST-11: by category order, Uncategorized last; empty groups are omitted. */
export function groupByCategory(
  rows: readonly TaskRow[],
  categories: readonly Category[],
): RowGroup[] {
  const groups: RowGroup[] = sortByOrder(categories).map((category) => ({
    categoryId: category.id,
    category,
    rows: rows.filter((r) => r.task.categoryId === category.id),
  }));
  groups.push({
    categoryId: null,
    category: null,
    rows: rows.filter(
      (r) => r.task.categoryId === null || !categories.some((c) => c.id === r.task.categoryId),
    ),
  });
  return groups.filter((g) => g.rows.length > 0);
}

// ------------------------------------------------------------------- reorder

/** LIST-10 */
export function isReorderEnabled(
  view: ListView,
  options: ViewOptions,
  filterActive = isFilterActive(options.filters),
): boolean {
  return (
    options.sortBy === 'manual' && options.query.trim() === '' && !filterActive && view === 'flat'
  );
}

/**
 * LIST-08: the global index to pass to `reorderTask` when `activeId` is dropped
 * on `overId`. Hidden tasks (completed, archived) also take part in the global
 * order, so the index is computed there and not in the visible list.
 */
export function reorderTargetIndex(
  tasks: readonly Pick<Task, 'id' | 'order'>[],
  activeId: string,
  overId: string,
): number | null {
  const sorted = sortByOrder(tasks);
  const from = sorted.findIndex((t) => t.id === activeId);
  const over = sorted.findIndex((t) => t.id === overId);
  if (from < 0 || over < 0 || from === over) return null;
  // `reorderTask` places the task at this index of the list without itself.
  return over;
}

/** Task ids in the order dnd-kit should show them after a drop (for optimistic UI). */
export function moveInArray<T>(list: readonly T[], from: number, to: number): T[] {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  if (item !== undefined) copy.splice(to, 0, item);
  return copy;
}

export function allTags(tasks: readonly Task[]): string[] {
  return [...new Set(tasks.flatMap((t) => t.tags))].sort((a, b) => a.localeCompare(b, 'en-GB'));
}

// ------------------------------------------------------------------- messages

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** EVT-07 / EVT-08 toast text. */
export function describeToggle(result: TaskToggleResult): string {
  switch (result.kind) {
    case 'completed-task':
      return 'Task completed';
    case 'reopened-task':
      return 'Task reopened';
    case 'completed-blocks': {
      const future = result.inFutureWeeks > 0 ? ` (${result.inFutureWeeks} in future weeks)` : '';
      return `Completed ${plural(result.completed, 'block')}${future}`;
    }
    case 'reopened-blocks':
      return `Reopened ${plural(result.reopened, 'block')}`;
  }
}

/** EVT-10 toast text; null when nothing became overdue. */
export function describeUndefer(newlyOverdue: number): string | null {
  if (newlyOverdue <= 0) return null;
  return `${plural(newlyOverdue, 'past block')} ${newlyOverdue === 1 ? 'is' : 'are'} now overdue`;
}
