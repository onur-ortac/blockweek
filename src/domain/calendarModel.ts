// Section 7.1: the derived view of the weekly calendar (DATA-03). Pure.
// Time-dependent parts (status, now line) are computed by the components from
// the clock store, so this model never needs `now` (PERF-01).
import { config } from '../config';
import { isInWeek, minuteOfDay, toISODate, weekDays, type ISODate } from './dates';
import { formatTimeRange } from './format';
import { compareChips, overlapLayout, type OverlapSlot } from './layout';
import { MINUTES_PER_DAY } from './placement';
import type { Category, DataContent, ScheduleEntry, Task } from './schema';
import { entriesByTask } from './status';
import { formatSubtaskNumber, subtaskIndexes, taskNumbers } from './subtasks';

/** CAL-03: height of one hour in the grid. */
export const HOUR_PX = 72;
export const PX_PER_MINUTE = HOUR_PX / 60;
export const GRID_HEIGHT_PX = 24 * HOUR_PX;
/** CAL-08: blocks up to this long show a single line and a tooltip. */
export const SHORT_BLOCK_MINUTES = 30;

export interface DayBlock {
  entry: ScheduleEntry;
  task: Task;
  category: Category | null;
  /** CAL-09 */
  afterDue: boolean;
  /** SUB-01: `1.2`, null when the task has no number (ORDER-07). */
  number: string | null;
}

export interface DayModel {
  date: ISODate;
  /** All-Day blocks, CAL-07 order. */
  allDay: DayBlock[];
  /** Timed blocks, in overlap-layout order. */
  timed: DayBlock[];
  /** CAL-05 */
  slots: ReadonlyMap<string, OverlapSlot>;
  /** CAL-06 / CAL-07: all blocks of the day as one chip list. */
  chips: DayBlock[];
}

/** CAL-09: the block's date is after its task's due date. */
export function isAfterDue(entry: Pick<ScheduleEntry, 'date'>, task: Pick<Task, 'dueDate'>) {
  return task.dueDate !== null && entry.date !== null && entry.date > task.dueDate;
}

export function isShortBlock(duration: number): boolean {
  return duration <= SHORT_BLOCK_MINUTES;
}

export function blockTop(startMinute: number): number {
  return startMinute * PX_PER_MINUTE;
}

export function blockHeight(duration: number): number {
  return duration * PX_PER_MINUTE;
}

/** CAL-03: the grid scrolls to this offset on load. */
export function initialScrollTop(): number {
  return config.initialScrollHour * HOUR_PX;
}

/** CAL-04: now-line offset inside the grid, 0 … GRID_HEIGHT_PX. */
export function nowLineTop(now: Date): number {
  return Math.min(minuteOfDay(now), MINUTES_PER_DAY) * PX_PER_MINUTE;
}

const idCompare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** CAL-10 / SYNC-06: blocks of archived tasks are hidden, everything else is shown. */
export function buildDayModel(
  date: ISODate,
  entries: readonly ScheduleEntry[],
  tasks: ReadonlyMap<string, Task>,
  categories: ReadonlyMap<string, Category>,
  numbers: ReadonlyMap<string, string> = new Map(),
): DayModel {
  const blocks: DayBlock[] = [];
  for (const entry of entries) {
    if (entry.date !== date) continue;
    const task = tasks.get(entry.taskId);
    if (!task || task.archivedAt !== null) continue;
    blocks.push({
      entry,
      task,
      category: task.categoryId === null ? null : (categories.get(task.categoryId) ?? null),
      afterDue: isAfterDue(entry, task),
      number: numbers.get(entry.id) ?? null,
    });
  }
  const chips = blocks.sort(
    (a, b) => compareChips(a.entry, b.entry) || idCompare(a.entry.id, b.entry.id),
  );
  const timedBlocks = chips.filter((b) => b.entry.startMinute !== null);
  return {
    date,
    allDay: chips.filter((b) => b.entry.startMinute === null),
    timed: timedBlocks,
    slots: overlapLayout(timedBlocks.map((b) => b.entry)),
    chips,
  };
}

/** The seven day models of the displayed week. */
export function buildWeekModel(data: DataContent, week: ISODate): DayModel[] {
  const tasks = new Map(data.tasks.map((t) => [t.id, t]));
  const categories = new Map(data.categories.map((c) => [c.id, c]));
  // SUB-02: unscheduled subtasks never show on the calendar.
  const inWeek = data.scheduleEntries.filter((e) => e.date !== null && isInWeek(e.date, week));
  // SUB-01: subtask numbers of the week's blocks (ORDER-01 numbers depend on the week).
  const taskNumber = taskNumbers(data.tasks, entriesByTask(data.scheduleEntries), week);
  const indexes = subtaskIndexes(data.scheduleEntries);
  const numbers = new Map<string, string>();
  for (const e of inWeek) {
    const n = formatSubtaskNumber(taskNumber.get(e.taskId), indexes.get(e.id));
    if (n !== null) numbers.set(e.id, n);
  }
  return weekDays(week).map((date) => buildDayModel(date, inWeek, tasks, categories, numbers));
}

/** PERF-02: whether a block would render the same (all inputs are immutable store records). */
export function sameBlock(a: DayBlock, b: DayBlock): boolean {
  return (
    a.entry === b.entry &&
    a.task === b.task &&
    a.category === b.category &&
    a.afterDue === b.afterDue &&
    a.number === b.number
  );
}

/** PERF-02: whether a day column needs no re-render. */
export function sameDay(a: DayModel, b: DayModel): boolean {
  return (
    a === b ||
    (a.date === b.date &&
      a.chips.length === b.chips.length &&
      a.chips.every((x, i) => sameBlock(x, b.chips[i]!)))
  );
}

/** CAL-06: the time label of a chip, or null for an All-Day chip. */
export function chipTime(entry: Pick<ScheduleEntry, 'startMinute' | 'duration'>): string | null {
  return entry.startMinute === null ? null : formatTimeRange(entry.startMinute, entry.duration);
}

/** WEEK-06: toast text for a copy result. */
export function describeCopy(result: { copied: number; skipped: number }): string {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (result.copied === 0) return `Nothing copied, skipped ${plural(result.skipped, 'duplicate')}`;
  const base = `Copied ${plural(result.copied, 'block')}`;
  return result.skipped > 0 ? `${base}, skipped ${plural(result.skipped, 'duplicate')}` : base;
}

/** True when `now` falls on `date` (used for today highlight and the now line). */
export const isToday = (date: ISODate, now: Date): boolean => date === toISODate(now);
