// Sections 2, 4.4 and 5: data operations (EVT-*, SYNC-*, CRUD). Pure: every
// function takes the current data and returns new data; `now` is a parameter.
import { weekStart, toISODate, minuteOfDay, type ISODate } from './dates';
import { firstKey, keyAfter, keyForIndex, lastKey } from './order';
import { normalizeLabel, normalizeWeight } from './subtasks';
import { ceilToSnap, defaultDuration, MINUTES_PER_DAY, normalizeDuration } from './placement';
import type { Category, CategoryColor, DataContent, Priority, ScheduleEntry, Task } from './schema';
import { blockStatus, blockWindowPosition, isActivelyDeferred, taskStatus } from './status';

export type IdFactory = () => string;
export const newId: IdFactory = () => crypto.randomUUID(); // TECH-10

function entriesOf(data: DataContent, taskId: string): ScheduleEntry[] {
  return data.scheduleEntries.filter((e) => e.taskId === taskId);
}

function findTask(data: DataContent, taskId: string): Task | undefined {
  return data.tasks.find((t) => t.id === taskId);
}

function mapTask(data: DataContent, taskId: string, fn: (t: Task) => Task): DataContent {
  return { ...data, tasks: data.tasks.map((t) => (t.id === taskId ? fn(t) : t)) };
}

function mapEntry(
  data: DataContent,
  entryId: string,
  fn: (e: ScheduleEntry) => ScheduleEntry,
): DataContent {
  return {
    ...data,
    scheduleEntries: data.scheduleEntries.map((e) => (e.id === entryId ? fn(e) : e)),
  };
}

/** EVT-01: default actual time when a block is ticked. */
function defaultActualMinutes(entry: ScheduleEntry): number | null {
  return entry.startMinute === null ? null : entry.duration;
}

// ---------------------------------------------------------------- categories

export interface NewCategory {
  name: string;
  color: CategoryColor;
  isSample?: boolean;
}

export function addCategory(data: DataContent, input: NewCategory, id = newId()): DataContent {
  const category: Category = {
    id,
    name: input.name,
    color: input.color,
    order: lastKey(data.categories),
    isSample: input.isSample ?? false,
  };
  return { ...data, categories: [...data.categories, category] };
}

export function updateCategory(
  data: DataContent,
  categoryId: string,
  patch: Partial<Pick<Category, 'name' | 'color'>>,
): DataContent {
  return {
    ...data,
    categories: data.categories.map((c) => (c.id === categoryId ? { ...c, ...patch } : c)),
  };
}

/** LAYOUT-05 */
export function reorderCategory(
  data: DataContent,
  categoryId: string,
  toIndex: number,
): DataContent {
  const order = keyForIndex(data.categories, categoryId, toIndex);
  return {
    ...data,
    categories: data.categories.map((c) => (c.id === categoryId ? { ...c, order } : c)),
  };
}

/** DATA-10 */
export function deleteCategory(data: DataContent, categoryId: string): DataContent {
  return {
    ...data,
    categories: data.categories.filter((c) => c.id !== categoryId),
    tasks: data.tasks.map((t) => (t.categoryId === categoryId ? { ...t, categoryId: null } : t)),
  };
}

// --------------------------------------------------------------------- tasks

export interface NewTask {
  title: string;
  categoryId?: string | null;
  priority?: Priority | null;
  dueDate?: ISODate | null;
  estimatedMinutes?: number | null;
  notes?: string;
  tags?: string[];
  isSample?: boolean;
}

/** LIST-13: new tasks take the first position in the global order. */
export function addTask(data: DataContent, input: NewTask, now: Date, id = newId()): DataContent {
  const task: Task = {
    id,
    title: input.title,
    categoryId: input.categoryId ?? null,
    priority: input.priority ?? null,
    dueDate: input.dueDate ?? null,
    estimatedMinutes: input.estimatedMinutes ?? null,
    notes: input.notes ?? '',
    tags: input.tags ?? [],
    order: firstKey(data.tasks),
    createdAt: now.toISOString(),
    completedAt: null,
    deferredAt: null,
    deferredUntil: null,
    archivedAt: null,
    isSample: input.isSample ?? false,
  };
  return { ...data, tasks: [...data.tasks, task] };
}

export type TaskPatch = Partial<
  Pick<
    Task,
    'title' | 'categoryId' | 'priority' | 'dueDate' | 'estimatedMinutes' | 'notes' | 'tags'
  >
>;

/** DATA-09: changing estimatedMinutes never touches existing blocks. */
export function updateTask(data: DataContent, taskId: string, patch: TaskPatch): DataContent {
  return mapTask(data, taskId, (t) => ({ ...t, ...patch }));
}

/** LIST-08 */
export function reorderTask(data: DataContent, taskId: string, toIndex: number): DataContent {
  const order = keyForIndex(data.tasks, taskId, toIndex);
  return mapTask(data, taskId, (t) => ({ ...t, order }));
}

/** LIST-19 */
export function duplicateTask(
  data: DataContent,
  taskId: string,
  now: Date,
  id = newId(),
): DataContent {
  const original = findTask(data, taskId);
  if (!original) return data;
  const copy: Task = {
    ...original,
    id,
    title: `${original.title} (copy)`,
    tags: [...original.tags],
    order: keyAfter(data.tasks, original.order),
    createdAt: now.toISOString(),
    completedAt: null,
    deferredAt: null,
    deferredUntil: null,
    archivedAt: null,
  };
  return { ...data, tasks: [...data.tasks, copy] };
}

/** DATA-11 / SYNC-05 */
export function deleteTask(data: DataContent, taskId: string): DataContent {
  return {
    ...data,
    tasks: data.tasks.filter((t) => t.id !== taskId),
    scheduleEntries: data.scheduleEntries.filter((e) => e.taskId !== taskId),
  };
}

/** SYNC-06 / SYNC-07 */
export function archiveTask(data: DataContent, taskId: string, now: Date): DataContent {
  return mapTask(data, taskId, (t) => ({ ...t, archivedAt: now.toISOString() }));
}

/** LIST-23 */
export function unarchiveTask(data: DataContent, taskId: string): DataContent {
  return mapTask(data, taskId, (t) => ({ ...t, archivedAt: null }));
}

/** LIST-22: one step for "Archive all". */
export function archiveTasks(
  data: DataContent,
  taskIds: readonly string[],
  now: Date,
): DataContent {
  const ids = new Set(taskIds);
  const stamp = now.toISOString();
  return {
    ...data,
    tasks: data.tasks.map((t) => (ids.has(t.id) ? { ...t, archivedAt: stamp } : t)),
  };
}

/** LIST-22: one step for "Delete all". DATA-11 applies to every task. */
export function deleteTasks(data: DataContent, taskIds: readonly string[]): DataContent {
  const ids = new Set(taskIds);
  return {
    ...data,
    tasks: data.tasks.filter((t) => !ids.has(t.id)),
    scheduleEntries: data.scheduleEntries.filter((e) => !ids.has(e.taskId)),
  };
}

/** EVT-09 */
export function deferTask(
  data: DataContent,
  taskId: string,
  now: Date,
  until: ISODate | null = null,
): DataContent {
  return mapTask(data, taskId, (t) => ({
    ...t,
    deferredAt: now.toISOString(),
    deferredUntil: until,
  }));
}

/** EVT-10: returns how many past blocks became Overdue. */
export function undeferTask(
  data: DataContent,
  taskId: string,
  now: Date,
): { data: DataContent; newlyOverdue: number } {
  const task = findTask(data, taskId);
  if (!task) return { data, newlyOverdue: 0 };
  const undeferred: Task = { ...task, deferredAt: null, deferredUntil: null };
  const newlyOverdue = entriesOf(data, taskId).filter(
    (e) => blockStatus(e, task, now) !== 'overdue' && blockStatus(e, undeferred, now) === 'overdue',
  ).length;
  return { data: mapTask(data, taskId, () => undeferred), newlyOverdue };
}

export type TaskToggleResult =
  | { kind: 'completed-task' }
  | { kind: 'reopened-task' }
  | { kind: 'completed-blocks'; completed: number; inFutureWeeks: number }
  | { kind: 'reopened-blocks'; reopened: number };

/** EVT-06 / EVT-07: tick a task. */
export function completeTask(
  data: DataContent,
  taskId: string,
  now: Date,
): { data: DataContent; result: TaskToggleResult } {
  const entries = entriesOf(data, taskId);
  if (entries.length === 0) {
    return {
      data: mapTask(data, taskId, (t) => ({ ...t, completedAt: now.toISOString() })),
      result: { kind: 'completed-task' },
    };
  }
  const today = toISODate(now);
  const thisWeek = weekStart(today);
  const stamp = now.toISOString();
  let completed = 0;
  let inFutureWeeks = 0;
  const scheduleEntries = data.scheduleEntries.map((e) => {
    if (e.taskId !== taskId || e.completedAt !== null) return e;
    completed++;
    if (e.date !== null && weekStart(e.date) > thisWeek) inFutureWeeks++;
    return {
      ...e,
      completedAt: stamp,
      startedAt: null,
      actualMinutes: e.date !== null && e.date <= today ? defaultActualMinutes(e) : null,
    };
  });
  return {
    data: { ...data, scheduleEntries },
    result: { kind: 'completed-blocks', completed, inFutureWeeks },
  };
}

/** EVT-06 / EVT-08: untick a task. */
export function reopenTask(
  data: DataContent,
  taskId: string,
): { data: DataContent; result: TaskToggleResult } {
  const entries = entriesOf(data, taskId);
  if (entries.length === 0) {
    return {
      data: mapTask(data, taskId, (t) => ({ ...t, completedAt: null })),
      result: { kind: 'reopened-task' },
    };
  }
  const scheduleEntries = data.scheduleEntries.map((e) =>
    e.taskId === taskId ? { ...e, completedAt: null, actualMinutes: null } : e,
  );
  return {
    data: { ...data, scheduleEntries },
    result: { kind: 'reopened-blocks', reopened: entries.length },
  };
}

/** Task checkbox: Done → reopen, otherwise complete. */
export function toggleTaskDone(
  data: DataContent,
  taskId: string,
  now: Date,
): { data: DataContent; result: TaskToggleResult } | null {
  const task = findTask(data, taskId);
  if (!task) return null;
  return taskStatus(task, entriesOf(data, taskId), now) === 'done'
    ? reopenTask(data, taskId)
    : completeTask(data, taskId, now);
}

// ------------------------------------------------------------------- entries

export interface NewEntry {
  taskId: string;
  /** SUB-02: null creates an unscheduled subtask (its startMinute is ignored). */
  date: ISODate | null;
  startMinute: number | null;
  /** Defaults to the task's default duration (DATA-09). */
  duration?: number;
  /** DATA-18 / LIST-24 */
  label?: string | null;
}

/** SUB-01: new entries go to the end of their task's subtask order. */
export function nextEntryOrder(
  data: DataContent,
  taskId: string,
  extra: readonly ScheduleEntry[] = [],
) {
  return lastKey([...entriesOf(data, taskId), ...extra.filter((e) => e.taskId === taskId)]);
}

/** STATUS-13: the first entry clears task.completedAt. */
function withTaskCompletedCleared(data: DataContent, taskId: string): DataContent {
  return mapTask(data, taskId, (t) => (t.completedAt === null ? t : { ...t, completedAt: null }));
}

/** SYNC-01 / DROP-04 / LIST-20: create a block. */
export function createEntry(
  data: DataContent,
  input: NewEntry,
  now: Date,
  id = newId(),
): DataContent {
  const task = findTask(data, input.taskId);
  if (!task) return data;
  const duration =
    input.duration !== undefined ? normalizeDuration(input.duration) : defaultDuration(task);
  const entry: ScheduleEntry = {
    id,
    taskId: input.taskId,
    date: input.date,
    startMinute: input.date === null ? null : input.startMinute,
    duration,
    completedAt: null,
    startedAt: null,
    actualMinutes: null,
    createdAt: now.toISOString(),
    seriesId: null,
    label: normalizeLabel(input.label ?? null),
    order: nextEntryOrder(data, input.taskId),
    weight: null,
  };
  const hadEntries = data.scheduleEntries.some((e) => e.taskId === input.taskId);
  const next = { ...data, scheduleEntries: [...data.scheduleEntries, entry] };
  return hadEntries ? next : withTaskCompletedCleared(next, input.taskId);
}

/** SUB-02: an unscheduled subtask at the end of the task, with the default duration. */
export function addSubtask(
  data: DataContent,
  taskId: string,
  now: Date,
  id = newId(),
  label: string | null = null,
): DataContent {
  return createEntry(data, { taskId, date: null, startMinute: null, label }, now, id);
}

/** DATA-18 / LIST-24: empty clears the label. */
export function setEntryLabel(data: DataContent, entryId: string, label: string | null) {
  const value = normalizeLabel(label);
  return mapEntry(data, entryId, (e) => (e.label === value ? e : { ...e, label: value }));
}

/** SUB-06: null clears the weight; invalid values change nothing. */
export function setEntryWeight(data: DataContent, entryId: string, weight: number | null) {
  const value = weight === null ? null : normalizeWeight(weight);
  if (weight !== null && value === null) return data;
  return mapEntry(data, entryId, (e) => (e.weight === value ? e : { ...e, weight: value }));
}

/** SUB-01: move a subtask to `toIndex` of its task's subtask order. */
export function reorderEntry(data: DataContent, entryId: string, toIndex: number): DataContent {
  const entry = data.scheduleEntries.find((e) => e.id === entryId);
  if (!entry) return data;
  const order = keyForIndex(entriesOf(data, entry.taskId), entryId, toIndex);
  return mapEntry(data, entryId, (e) => ({ ...e, order }));
}

/** SYNC-04 / CAL-16. STATUS-13: losing the last entry clears task.completedAt. */
export function deleteEntry(data: DataContent, entryId: string): DataContent {
  const entry = data.scheduleEntries.find((e) => e.id === entryId);
  if (!entry) return data;
  const next = {
    ...data,
    scheduleEntries: data.scheduleEntries.filter((e) => e.id !== entryId),
  };
  const remaining = next.scheduleEntries.some((e) => e.taskId === entry.taskId);
  return remaining ? next : withTaskCompletedCleared(next, entry.taskId);
}

/** EVT-01 / SYNC-02 */
export function tickEntry(data: DataContent, entryId: string, now: Date): DataContent {
  return mapEntry(data, entryId, (e) => ({
    ...e,
    completedAt: now.toISOString(),
    startedAt: null,
    actualMinutes: defaultActualMinutes(e),
  }));
}

/** EVT-02 */
export function untickEntry(data: DataContent, entryId: string): DataContent {
  return mapEntry(data, entryId, (e) => ({ ...e, completedAt: null, actualMinutes: null }));
}

/** EVT-03: whether Start is offered. */
export function canStartEntry(entry: ScheduleEntry, task: Task, now: Date): boolean {
  if (entry.completedAt !== null || entry.startedAt !== null) return false;
  if (isActivelyDeferred(task, now)) return false;
  if (entry.startMinute !== null && blockWindowPosition(entry, now) === 'inside') return false;
  // SUB-03: unscheduled subtasks can be started.
  return entry.date === null || entry.date <= toISODate(now);
}

/** EVT-04: Stop is offered only on manually started blocks. */
export function canStopEntry(entry: ScheduleEntry): boolean {
  return entry.startedAt !== null && entry.completedAt === null;
}

/** EVT-03 */
export function startEntry(data: DataContent, entryId: string, now: Date): DataContent {
  const entry = data.scheduleEntries.find((e) => e.id === entryId);
  const task = entry && findTask(data, entry.taskId);
  if (!entry || !task || !canStartEntry(entry, task, now)) return data;
  return mapEntry(data, entryId, (e) => ({ ...e, startedAt: now.toISOString() }));
}

/** EVT-04 */
export function stopEntry(data: DataContent, entryId: string): DataContent {
  return mapEntry(data, entryId, (e) => (canStopEntry(e) ? { ...e, startedAt: null } : e));
}

/** EVT-05 / DROP-05 / DROP-06 / DROP-07: completion, start and actual time are kept. */
export function moveEntry(
  data: DataContent,
  entryId: string,
  placement: { date: ISODate; startMinute: number | null },
): DataContent {
  return mapEntry(data, entryId, (e) => ({
    ...e,
    date: placement.date,
    startMinute: placement.startMinute,
  }));
}

/** CAL-14 "Convert to all-day". DATA-07: duration is kept. */
export function convertEntryToAllDay(data: DataContent, entryId: string): DataContent {
  return mapEntry(data, entryId, (e) => ({ ...e, startMinute: null }));
}

/** CAL-13: duration after a resize (already clamped by resizeDuration). */
export function setEntryDuration(
  data: DataContent,
  entryId: string,
  duration: number,
): DataContent {
  return mapEntry(data, entryId, (e) => ({ ...e, duration: normalizeDuration(duration) }));
}

/** CAL-11: actual minutes are editable when the block is Done. */
export function setEntryActualMinutes(
  data: DataContent,
  entryId: string,
  actualMinutes: number | null,
): DataContent {
  return mapEntry(data, entryId, (e) => (e.completedAt === null ? e : { ...e, actualMinutes }));
}

/**
 * DROP-08 / CAL-14 Duplicate: a fresh copy (not done, not started,
 * actualMinutes null) at `placement`, or at the same slot when omitted.
 */
export function copyEntry(
  data: DataContent,
  entryId: string,
  now: Date,
  placement?: { date: ISODate; startMinute: number | null },
  id = newId(),
): DataContent {
  const source = data.scheduleEntries.find((e) => e.id === entryId);
  if (!source) return data;
  // CAL-18 / SUB-06: label and weight are kept; the copy goes to the end (SUB-01).
  const copy: ScheduleEntry = {
    ...source,
    id,
    date: placement?.date ?? source.date,
    startMinute: placement ? placement.startMinute : source.startMinute,
    completedAt: null,
    startedAt: null,
    actualMinutes: null,
    createdAt: now.toISOString(),
    seriesId: null,
    order: nextEntryOrder(data, source.taskId),
  };
  return { ...data, scheduleEntries: [...data.scheduleEntries, copy] };
}

/** EVT-12: placement for "Move to today". */
export function moveToTodayPlacement(
  entry: Pick<ScheduleEntry, 'startMinute' | 'duration'>,
  now: Date,
): { date: ISODate; startMinute: number | null } {
  const today = toISODate(now);
  if (entry.startMinute === null) return { date: today, startMinute: null };
  const start = ceilToSnap(minuteOfDay(now));
  if (start + entry.duration > MINUTES_PER_DAY) return { date: today, startMinute: null };
  return { date: today, startMinute: start };
}

/** EVT-12: only Overdue blocks can be moved to today. */
export function moveEntryToToday(data: DataContent, entryId: string, now: Date): DataContent {
  const entry = data.scheduleEntries.find((e) => e.id === entryId);
  const task = entry && findTask(data, entry.taskId);
  if (!entry || !task || blockStatus(entry, task, now) !== 'overdue') return data;
  return moveEntry(data, entryId, moveToTodayPlacement(entry, now));
}
