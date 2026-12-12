// Section 20: execution order (ORDER-*) and subtasks (SUB-*, DATA-18). Pure;
// numbers, weights and progress are derived, never stored (DATA-03).
import { toISODate, weekStart, type ISODate } from './dates';
import { sortByOrder } from './order';
import { LABEL_MAX_LENGTH, type ScheduleEntry, type Task } from './schema';
import { isActivelyDeferred, taskCompletedAt, taskStatus } from './status';

// ------------------------------------------------------------------- labels

/** DATA-18: trimmed, at most 80 characters, empty → null. */
export function normalizeLabel(label: string | null): string | null {
  if (label === null) return null;
  const trimmed = label.trim().slice(0, LABEL_MAX_LENGTH).trim();
  return trimmed === '' ? null : trimmed;
}

/** SUB-06: a whole number 1–100, or null when the input is not one. */
export function normalizeWeight(weight: number): number | null {
  return Number.isInteger(weight) && weight >= 1 && weight <= 100 ? weight : null;
}

/** SUB-06: free input such as `40`, `40%` or `40 %`; empty → null (clear). */
export function parseWeight(input: string): { ok: true; weight: number | null } | { ok: false } {
  const text = input.trim().replace(/\s*%$/, '');
  if (text === '') return { ok: true, weight: null };
  if (!/^\d+$/.test(text)) return { ok: false };
  const weight = normalizeWeight(Number(text));
  return weight === null ? { ok: false } : { ok: true, weight };
}

/** SUB-06 quick picks. */
export const WEIGHT_PRESETS = [25, 50, 75] as const;

// ------------------------------------------------------------ order numbers

/**
 * ORDER-07: a Done task stays in the main list while its derived completion
 * date is in or after the displayed week.
 */
export function isInMainList(
  task: Task,
  entries: readonly ScheduleEntry[],
  displayedWeek: ISODate,
  now: Date,
): boolean {
  if (task.archivedAt !== null) return false;
  if (taskStatus(task, entries, now) !== 'done') return true;
  const completedAt = taskCompletedAt(task, entries);
  if (completedAt === null) return true;
  return weekStart(toISODate(new Date(completedAt))) >= displayedWeek;
}

/**
 * ORDER-01 / ORDER-02 / ORDER-03: 1-based position of each main-list task in
 * the global manual order. Sorting, search, filters and scope never change it.
 */
export function taskNumbers(
  tasks: readonly Task[],
  byTask: ReadonlyMap<string, readonly ScheduleEntry[]>,
  displayedWeek: ISODate,
  now: Date,
): Map<string, number> {
  const numbers = new Map<string, number>();
  for (const task of sortByOrder(tasks)) {
    if (isInMainList(task, byTask.get(task.id) ?? [], displayedWeek, now)) {
      numbers.set(task.id, numbers.size + 1);
    }
  }
  return numbers;
}

/** ORDER-04: the first main-list task in order that is not Done and not actively deferred. */
export function nextUpTaskId(
  tasks: readonly Task[],
  byTask: ReadonlyMap<string, readonly ScheduleEntry[]>,
  numbers: ReadonlyMap<string, number>,
  now: Date,
): string | null {
  for (const task of sortByOrder(tasks)) {
    if (!numbers.has(task.id) || isActivelyDeferred(task, now)) continue;
    if (taskStatus(task, byTask.get(task.id) ?? [], now) !== 'done') return task.id;
  }
  return null;
}

/** SUB-01: entry id → 1-based position inside its task, over all weeks. */
export function subtaskIndexes(entries: readonly ScheduleEntry[]): Map<string, number> {
  const byTask = new Map<string, ScheduleEntry[]>();
  for (const e of entries) {
    const list = byTask.get(e.taskId);
    if (list) list.push(e);
    else byTask.set(e.taskId, [e]);
  }
  const indexes = new Map<string, number>();
  for (const list of byTask.values()) {
    sortByOrder(list).forEach((e, i) => indexes.set(e.id, i + 1));
  }
  return indexes;
}

/** SUB-01: `1.2`; null when the task has no number (archived or handed off). */
export function formatSubtaskNumber(
  taskNumber: number | undefined,
  index: number | undefined,
): string | null {
  return taskNumber === undefined || index === undefined ? null : `${taskNumber}.${index}`;
}

// ------------------------------------------------------------------ progress

/** ORDER-05: done / total over the given rows. */
export function countCompleted(statuses: readonly string[]): { done: number; total: number } {
  return { done: statuses.filter((s) => s === 'done').length, total: statuses.length };
}

/** ORDER-06: tasks with at least one entry dated today. */
export function hasEntryOn(entries: readonly ScheduleEntry[], date: ISODate): boolean {
  return entries.some((e) => e.date === date);
}

/** ORDER-06: `Today 3/5`, today's blocks of non-archived tasks. */
export function todayBlocks(
  entries: readonly ScheduleEntry[],
  liveTaskIds: ReadonlySet<string>,
  today: ISODate,
): { done: number; total: number } {
  const blocks = entries.filter((e) => e.date === today && liveTaskIds.has(e.taskId));
  return { done: blocks.filter((e) => e.completedAt !== null).length, total: blocks.length };
}

/** SUB-04: Σ of the task's entry durations, null without entries. */
export function totalDuration(entries: readonly ScheduleEntry[]): number | null {
  if (entries.length === 0) return null;
  return entries.reduce((sum, e) => sum + e.duration, 0);
}

/**
 * SUB-07: effective weight per entry id, or null when no subtask has a weight
 * (the feature is off for the task).
 */
export function effectiveWeights(entries: readonly ScheduleEntry[]): Map<string, number> | null {
  const set = entries.filter((e) => e.weight !== null);
  if (set.length === 0) return null;
  const setSum = set.reduce((sum, e) => sum + (e.weight ?? 0), 0);
  const unweighted = entries.length - set.length;
  const share = unweighted > 0 ? Math.max(0, 100 - setSum) / unweighted : 0;
  return new Map(entries.map((e) => [e.id, e.weight ?? share]));
}

export interface WeightedProgress {
  /** SUB-08: done weight / total effective weight, 0–100. */
  percent: number;
  /** SUB-09: sum of effective weights. */
  total: number;
  /** SUB-09: the effective total is not 100. */
  mismatch: boolean;
}

/** SUB-08 … SUB-10: null when weights are off for the task. */
export function weightedProgress(entries: readonly ScheduleEntry[]): WeightedProgress | null {
  const weights = effectiveWeights(entries);
  if (weights === null) return null;
  let total = 0;
  let done = 0;
  for (const e of entries) {
    const w = weights.get(e.id) ?? 0;
    total += w;
    if (e.completedAt !== null) done += w;
  }
  const percent = total > 0 ? (done / total) * 100 : 0;
  // Floating-point shares (e.g. 100 / 3) must still count as exactly 100.
  const mismatch = Math.abs(total - 100) > 1e-9;
  return { percent, total, mismatch };
}
