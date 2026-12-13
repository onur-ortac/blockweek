// Section 8: what a drop does. Pure; the components only translate dnd-kit
// events and pointer positions into these types (DROP-01).
import type { ISODate } from './dates';
import {
  defaultDuration,
  placeDrop,
  snapMinute,
  type DropTarget,
  type Placement,
} from './placement';
import type { DataContent } from './schema';
import { isTaskDone } from './status';

/** What is being dragged. */
export type DragItem =
  /** A task card in the list (DROP-04). */
  | { type: 'task'; taskId: string }
  /**
   * A calendar block or a list sub-row (DROP-05, DROP-06, DROP-07). Sub-rows
   * also carry their task, so they can be reordered inside it (SUB-01).
   */
  | { type: 'entry'; entryId: string; taskId?: string };

/** Where it is dropped (DROP-01). */
export type DropZone =
  /** Another task card in the list (LIST-10). */
  | { type: 'task'; taskId: string }
  /** Another sub-row of the same task (SUB-01). */
  | { type: 'entry'; entryId: string; taskId?: string }
  /** A calendar droppable: hour grid, All-Day cell, or grid-off day column. */
  | { type: 'calendar'; zone: DropTarget['kind']; date: ISODate };

export type DropAction =
  | { kind: 'reorder'; taskId: string; overTaskId: string }
  | { kind: 'reorder-entry'; entryId: string; overEntryId: string }
  | { kind: 'create'; taskId: string; placement: Placement; duration: number }
  | { kind: 'move'; entryId: string; placement: Placement; duration: number }
  | { kind: 'copy'; entryId: string; placement: Placement; duration: number };

/**
 * DROP-02: the calendar target under the pointer. `y` is the pointer's offset
 * from the top of the day's hour-grid column; it is only read for the grid.
 */
export function calendarTarget(
  zone: Extract<DropZone, { type: 'calendar' }>,
  y: number,
  pxPerMinute: number,
): DropTarget {
  if (zone.zone === 'grid') {
    return { kind: 'grid', date: zone.date, minute: snapMinute(y, pxPerMinute) };
  }
  return { kind: zone.zone, date: zone.date };
}

/**
 * DROP-01 … DROP-10: the result of dropping `item` on `zone`.
 * Returns null when the drop does nothing (no target, unsupported target, or
 * the block would land where it already is, so no undo step is recorded).
 */
export function planDrop(
  data: DataContent,
  item: DragItem,
  zone: DropZone | null,
  y: number,
  pxPerMinute: number,
  copy = false,
): DropAction | null {
  if (!zone) return null;

  if (zone.type === 'task') {
    // LIST-10: reorder inside the list. DROP-10: blocks are never dropped on the list.
    if (item.type !== 'task' || item.taskId === zone.taskId) return null;
    return { kind: 'reorder', taskId: item.taskId, overTaskId: zone.taskId };
  }

  if (zone.type === 'entry') {
    // SUB-01: sub-rows reorder only inside their own task.
    if (item.type !== 'entry' || item.entryId === zone.entryId) return null;
    const a = data.scheduleEntries.find((e) => e.id === item.entryId);
    const b = data.scheduleEntries.find((e) => e.id === zone.entryId);
    if (!a || !b || a.taskId !== b.taskId) return null;
    return { kind: 'reorder-entry', entryId: a.id, overEntryId: b.id };
  }

  const target = calendarTarget(zone, y, pxPerMinute);

  if (item.type === 'task') {
    const task = data.tasks.find((t) => t.id === item.taskId);
    if (!task) return null;
    // ORDER-03 / DROP-12: a Done task in the list cannot be dragged to the calendar.
    const entries = data.scheduleEntries.filter((e) => e.taskId === task.id);
    if (isTaskDone(task, entries)) return null;
    const duration = defaultDuration(task);
    const placement = placeDrop({ kind: 'task', duration }, target);
    return { kind: 'create', taskId: task.id, placement, duration };
  }

  const entry = data.scheduleEntries.find((e) => e.id === item.entryId);
  if (!entry) return null;
  const placement = placeDrop({ kind: 'entry', entry }, target);
  // DROP-08: Alt/Option copies instead of moving; dropping in place still copies.
  if (copy) return { kind: 'copy', entryId: entry.id, placement, duration: entry.duration };
  if (placement.date === entry.date && placement.startMinute === entry.startMinute) return null;
  return { kind: 'move', entryId: entry.id, placement, duration: entry.duration };
}
