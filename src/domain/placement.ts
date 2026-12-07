// Section 8: pure drop placement and snapping (DROP-02, 04, 06, 07, 09), CAL-13, DATA-09.
import { config } from '../config';
import type { ISODate } from './dates';
import type { ScheduleEntry, Task } from './schema';

export const MINUTES_PER_DAY = 1440;

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Rounds minutes up to the next snap step. */
export function ceilToSnap(minutes: number): number {
  return Math.ceil(minutes / config.snapMinutes) * config.snapMinutes;
}

/**
 * DROP-02: pointer y (px from the top of the day column) → start minute of the
 * 15-min slot under the pointer.
 */
export function snapMinute(y: number, pxPerMinute: number): number {
  const raw = Math.floor(y / pxPerMinute / config.snapMinutes) * config.snapMinutes;
  return clamp(raw, 0, MINUTES_PER_DAY - config.snapMinutes);
}

/** DATA-08: clamp to 15–1440 on the 15-min grid. */
export function normalizeDuration(minutes: number): number {
  return clamp(ceilToSnap(minutes), config.minBlockMinutes, MINUTES_PER_DAY);
}

/** DATA-09 */
export function defaultDuration(task: Pick<Task, 'estimatedMinutes'>): number {
  if (task.estimatedMinutes !== null && task.estimatedMinutes > 0) {
    return normalizeDuration(task.estimatedMinutes);
  }
  return config.defaultBlockMinutes;
}

/** DROP-09: a timed placement that would end after 24:00 is pulled back. */
export function pullBackOverflow(startMinute: number, duration: number): number {
  return clamp(Math.min(startMinute, MINUTES_PER_DAY - duration), 0, MINUTES_PER_DAY - 1);
}

/** CAL-13 / DROP-09: resize from the bottom edge. Snaps to the nearest step, min 15, stops at 24:00. */
export function resizeDuration(startMinute: number, rawDuration: number): number {
  const snapped = Math.round(rawDuration / config.snapMinutes) * config.snapMinutes;
  return clamp(snapped, config.minBlockMinutes, MINUTES_PER_DAY - startMinute);
}

/** CAL-13: duration while dragging the bottom edge by `dy` px from where the resize began. */
export function resizeByPixels(
  startMinute: number,
  initialDuration: number,
  dy: number,
  pxPerMinute: number,
): number {
  return resizeDuration(startMinute, initialDuration + dy / pxPerMinute);
}

export type DropTarget =
  /** Grid on: hour grid of a day, at the snapped minute. */
  | { kind: 'grid'; date: ISODate; minute: number }
  /** Grid on: All-Day cell of a day. */
  | { kind: 'all-day'; date: ISODate }
  /** Grid off: the whole day column. */
  | { kind: 'day'; date: ISODate };

export type DragSource =
  | { kind: 'task'; duration: number }
  | { kind: 'entry'; entry: Pick<ScheduleEntry, 'date' | 'startMinute' | 'duration'> };

export interface Placement {
  date: ISODate;
  startMinute: number | null;
}

/** DROP-04 (task), DROP-06 (block, grid on), DROP-07 (block, grid off). */
export function placeDrop(source: DragSource, target: DropTarget): Placement {
  const duration = source.kind === 'task' ? source.duration : source.entry.duration;
  switch (target.kind) {
    case 'grid':
      return { date: target.date, startMinute: pullBackOverflow(target.minute, duration) };
    case 'all-day':
      return { date: target.date, startMinute: null };
    case 'day':
      if (source.kind === 'entry' && source.entry.date === target.date) {
        return { date: target.date, startMinute: source.entry.startMinute };
      }
      return { date: target.date, startMinute: null };
  }
}
