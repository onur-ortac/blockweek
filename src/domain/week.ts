// Section 7.3: copy and move between weeks (WEEK-02 … WEEK-06).
import { addDays, isInWeek, type ISODate } from './dates';
import { newId, type IdFactory } from './events';
import type { DataContent, ScheduleEntry, Task } from './schema';
import { entriesByTask, taskStatus } from './status';

export interface CopyResult {
  data: DataContent;
  copied: number;
  skipped: number;
}

/** WEEK-03: same date, same task and same slot (both All-Day, or same startMinute). */
export function isDuplicateSlot(
  a: Pick<ScheduleEntry, 'taskId' | 'date' | 'startMinute'>,
  b: Pick<ScheduleEntry, 'taskId' | 'date' | 'startMinute'>,
): boolean {
  return a.taskId === b.taskId && a.date === b.date && a.startMinute === b.startMinute;
}

/** WEEK-02: active = Planned, In progress or Overdue, and not archived. */
export function isTaskActive(task: Task, entries: readonly ScheduleEntry[], now: Date): boolean {
  if (task.archivedAt !== null) return false;
  const status = taskStatus(task, entries, now);
  return status === 'planned' || status === 'in-progress' || status === 'overdue';
}

function copyAll(
  data: DataContent,
  sources: readonly ScheduleEntry[],
  now: Date,
  makeId: IdFactory,
): CopyResult {
  const added: ScheduleEntry[] = [];
  let skipped = 0;
  const stamp = now.toISOString();
  for (const source of sources) {
    const target = { ...source, date: addDays(source.date, 7) };
    const exists = [...data.scheduleEntries, ...added].some((e) => isDuplicateSlot(e, target));
    if (exists) {
      skipped++;
      continue;
    }
    added.push({
      ...target,
      id: makeId(),
      completedAt: null,
      startedAt: null,
      actualMinutes: null,
      createdAt: stamp,
      seriesId: null,
    });
  }
  return {
    data: added.length ? { ...data, scheduleEntries: [...data.scheduleEntries, ...added] } : data,
    copied: added.length,
    skipped,
  };
}

/** WEEK-02 / WEEK-03: copy the displayed week's entries of active tasks to +7 days. */
export function copyWeekToNext(
  data: DataContent,
  week: ISODate,
  now: Date,
  makeId: IdFactory = newId,
): CopyResult {
  const byTask = entriesByTask(data.scheduleEntries);
  const activeTaskIds = new Set(
    data.tasks.filter((t) => isTaskActive(t, byTask.get(t.id) ?? [], now)).map((t) => t.id),
  );
  const sources = data.scheduleEntries.filter(
    (e) => activeTaskIds.has(e.taskId) && isInWeek(e.date, week),
  );
  return copyAll(data, sources, now, makeId);
}

/** WEEK-04: copy one block to +7 days with the duplicate check. */
export function copyEntryToNextWeek(
  data: DataContent,
  entryId: string,
  now: Date,
  makeId: IdFactory = newId,
): CopyResult {
  const source = data.scheduleEntries.find((e) => e.id === entryId);
  if (!source) return { data, copied: 0, skipped: 0 };
  return copyAll(data, [source], now, makeId);
}

/** WEEK-05: date + 7 days, everything else kept (EVT-05). */
export function moveEntryToNextWeek(data: DataContent, entryId: string): DataContent {
  return {
    ...data,
    scheduleEntries: data.scheduleEntries.map((e) =>
      e.id === entryId ? { ...e, date: addDays(e.date, 7) } : e,
    ),
  };
}
