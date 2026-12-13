// Section 4: derived statuses (DATA-03). Pure; `now` is always a parameter (TIME-02).
import { isBefore, minuteOfDay, toISODate } from './dates';
import type { ISODateTime } from './dates';
import type { ScheduleEntry, Status, Task } from './schema';

type DeferFields = Pick<Task, 'deferredAt' | 'deferredUntil'>;

/** STATUS-14 */
export function isActivelyDeferred(task: DeferFields, now: Date): boolean {
  if (task.deferredAt === null) return false;
  return task.deferredUntil === null || isBefore(toISODate(now), task.deferredUntil);
}

export type WindowPosition = 'before' | 'inside' | 'after';

/** TIME-06: where `now` sits relative to the block's window. */
export function blockWindowPosition(
  entry: Pick<ScheduleEntry, 'date' | 'startMinute' | 'duration'>,
  now: Date,
): WindowPosition {
  // SUB-03: an unscheduled subtask has no window, so it is never running or overdue.
  if (entry.date === null) return 'before';
  const today = toISODate(now);
  if (entry.date < today) return 'after';
  if (entry.date > today) return 'before';
  if (entry.startMinute === null) return 'inside';
  const m = minuteOfDay(now);
  if (m < entry.startMinute) return 'before';
  if (m < entry.startMinute + entry.duration) return 'inside';
  return 'after';
}

/** STATUS-04 … STATUS-09, SUB-03 */
export function blockStatus(entry: ScheduleEntry, task: DeferFields, now: Date): Status {
  if (entry.completedAt !== null) return 'done';
  if (isActivelyDeferred(task, now)) return 'deferred';
  if (entry.startedAt !== null) return 'in-progress';
  if (entry.date === null) return 'backlog';
  const pos = blockWindowPosition(entry, now);
  if (entry.startMinute !== null && pos === 'inside') return 'in-progress';
  if (pos === 'after') return 'overdue';
  return 'planned';
}

/** STATUS-10 … STATUS-12. `entries` are the task's entries in all weeks. */
export function taskStatus(task: Task, entries: readonly ScheduleEntry[], now: Date): Status {
  if (entries.length === 0) {
    if (task.completedAt !== null) return 'done';
    if (isActivelyDeferred(task, now)) return 'deferred';
    return 'backlog';
  }
  if (entries.every((e) => e.completedAt !== null)) return 'done';
  if (isActivelyDeferred(task, now)) return 'deferred';
  const statuses = entries.map((e) => blockStatus(e, task, now));
  if (statuses.includes('overdue')) return 'overdue';
  if (statuses.includes('in-progress') || statuses.includes('done')) return 'in-progress';
  // SUB-03: only unscheduled subtasks left.
  if (statuses.every((s) => s === 'backlog')) return 'backlog';
  return 'planned';
}

/** STATUS-10 / STATUS-12: Done does not depend on the clock. */
export function isTaskDone(
  task: Pick<Task, 'completedAt'>,
  entries: readonly Pick<ScheduleEntry, 'completedAt'>[],
): boolean {
  return entries.length === 0
    ? task.completedAt !== null
    : entries.every((e) => e.completedAt !== null);
}

/** LIST-04: done/total over all weeks. */
export function taskProgress(entries: readonly ScheduleEntry[]): { done: number; total: number } {
  return {
    done: entries.filter((e) => e.completedAt !== null).length,
    total: entries.length,
  };
}

/** DATA-05: sum of entries' actualMinutes; null if all are null. */
export function taskActualMinutes(entries: readonly ScheduleEntry[]): number | null {
  let sum: number | null = null;
  for (const e of entries) {
    if (e.actualMinutes !== null) sum = (sum ?? 0) + e.actualMinutes;
  }
  return sum;
}

/** STATUS-13: derived "completed at". Null unless the task is Done. */
export function taskCompletedAt(task: Task, entries: readonly ScheduleEntry[]): ISODateTime | null {
  if (entries.length === 0) return task.completedAt;
  let latest: ISODateTime | null = null;
  for (const e of entries) {
    if (e.completedAt === null) return null;
    if (latest === null || Date.parse(e.completedAt) > Date.parse(latest)) latest = e.completedAt;
  }
  return latest;
}

/** Groups entries by task id, for per-task selectors. */
export function entriesByTask(entries: readonly ScheduleEntry[]): Map<string, ScheduleEntry[]> {
  const map = new Map<string, ScheduleEntry[]>();
  for (const e of entries) {
    const list = map.get(e.taskId);
    if (list) list.push(e);
    else map.set(e.taskId, [e]);
  }
  return map;
}
