// Section 6: the derived view of the task list (DATA-03, DATA-04). Pure.
import { diffDays, isInWeek, toISODate, weekStart, type ISODate } from './dates';
import { formatWeekRange } from './format';
import type { TaskToggleResult } from './events';
import { compareOrder, sortByOrder } from './order';
import type {
  Category,
  DataContent,
  Filters,
  ListScope,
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
import {
  formatSubtaskNumber,
  hasEntryOn,
  isInMainList,
  nextUpTaskId,
  subtaskIndexes,
  taskNumbers,
  totalDuration,
  weightedProgress,
  type WeightedProgress,
} from './subtasks';

export interface SubRow {
  entry: ScheduleEntry;
  status: Status;
  /** SUB-01: `1.2`, null when the task has no number. */
  number: string | null;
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
  /** LIST-07 / SUB-02: displayed-week and unscheduled entries, in subtask order. */
  subRows: SubRow[];
  otherWeeks: OtherWeeks;
  /** All of the task's entries, all weeks. */
  entries: ScheduleEntry[];
  /** ORDER-01: null when the task is not in the main list (ORDER-07) or archived. */
  number: number | null;
  /** ORDER-07 */
  inMainList: boolean;
  /** ORDER-04 */
  isNext: boolean;
  /** SUB-04: Σ of entry durations, null without entries. */
  totalMinutes: number | null;
  /** SUB-08: null when weights are off for the task. */
  weighted: WeightedProgress | null;
  /** STATUS-13: derived completion time, null unless Done. */
  completedAt: string | null;
}

/** By date (unscheduled last), then All-Day first, then start time. */
export function compareEntries(a: ScheduleEntry, b: ScheduleEntry): number {
  if (a.date !== b.date) {
    if (a.date === null) return 1;
    if (b.date === null) return -1;
    return a.date < b.date ? -1 : 1;
  }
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
    if (e.date === null) continue; // SUB-02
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
  const numbers = taskNumbers(data.tasks, byTask, displayedWeek);
  const nextId = nextUpTaskId(data.tasks, byTask, numbers, now);
  const indexes = subtaskIndexes(data.scheduleEntries);
  return sortByOrder(data.tasks)
    .filter((t) => (t.archivedAt !== null) === archived)
    .map((task) => {
      const entries = byTask.get(task.id) ?? [];
      const number = numbers.get(task.id);
      return {
        task,
        status: taskStatus(task, entries, now),
        progress: taskProgress(entries),
        actualMinutes: taskActualMinutes(entries),
        subRows: sortByOrder(
          entries.filter((e) => e.date === null || isInWeek(e.date, displayedWeek)),
        ).map((entry) => ({
          entry,
          status: blockStatus(entry, task, now),
          number: formatSubtaskNumber(number, indexes.get(entry.id)),
        })),
        otherWeeks: otherWeeksOf(task, entries, displayedWeek, now),
        entries,
        number: number ?? null,
        inMainList: isInMainList(task, entries, displayedWeek),
        isNext: task.id === nextId,
        totalMinutes: totalDuration(entries),
        weighted: weightedProgress(entries),
        completedAt: taskCompletedAt(task, entries),
      };
    });
}

// ------------------------------------------------------------ search, filter

/** LIST-12 / LIST-24: title, notes, tags and entry labels, case-insensitive. */
export function matchesSearch(
  task: Task,
  query: string,
  entries: readonly Pick<ScheduleEntry, 'label'>[] = [],
): boolean {
  const q = query.trim().toLowerCase();
  if (q === '') return true;
  return (
    task.title.toLowerCase().includes(q) ||
    task.notes.toLowerCase().includes(q) ||
    task.tags.some((t) => t.toLowerCase().includes(q)) ||
    entries.some((e) => e.label !== null && e.label.toLowerCase().includes(q))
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
  /** ORDER-06 */
  scope?: ListScope;
}

/** ORDER-06: the scope filter of the Tasks tab. */
export function inScope(row: TaskRow, scope: ListScope, today: ISODate): boolean {
  return scope === 'all' || hasEntryOn(row.entries, today);
}

/**
 * Tasks tab (ORDER-03 / ORDER-07): main-list rows in scope, then search,
 * filters and sort. Done rows stay in place.
 */
export function applyView(rows: readonly TaskRow[], options: ViewOptions, now: Date): TaskRow[] {
  const today = toISODate(now);
  const visible = rows.filter(
    (r) =>
      r.inMainList &&
      inScope(r, options.scope ?? 'all', today) &&
      matchesSearch(r.task, options.query, r.entries) &&
      matchesFilters(r, options.filters),
  );
  return sortRows(visible, options.sortBy);
}

/** PRIO-05: a task just created that the search or the active filters would hide. */
export function isHiddenByFilters(row: TaskRow, filters: Filters, query: string): boolean {
  return !matchesSearch(row.task, query, row.entries) || !matchesFilters(row, filters);
}

/** ORDER-05: `2/8 completed` over main-list rows in scope (search and filters do not count). */
export function scopeProgress(
  rows: readonly TaskRow[],
  scope: ListScope,
  now: Date,
): { done: number; total: number } {
  const today = toISODate(now);
  const counted = rows.filter((r) => r.inMainList && inScope(r, scope, today));
  return { done: counted.filter((r) => r.status === 'done').length, total: counted.length };
}

export interface CompletedGroup {
  /** Monday of the completion week. */
  week: ISODate;
  /** `7–13 Dec 2026` */
  label: string;
  rows: TaskRow[];
}

/** ORDER-08: every Done row matching the search, newest first, grouped by completion week. */
export function completedGroups(rows: readonly TaskRow[], query: string): CompletedGroup[] {
  const doneAt = (r: TaskRow) => Date.parse(r.completedAt ?? r.task.createdAt);
  const done = rows
    .filter((r) => r.status === 'done' && matchesSearch(r.task, query, r.entries))
    .sort((a, b) => doneAt(b) - doneAt(a));
  const groups: CompletedGroup[] = [];
  for (const row of done) {
    const week = weekStart(toISODate(new Date(doneAt(row))));
    const last = groups[groups.length - 1];
    if (last && last.week === week) last.rows.push(row);
    else groups.push({ week, label: formatWeekRange(week), rows: [row] });
  }
  return groups;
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
