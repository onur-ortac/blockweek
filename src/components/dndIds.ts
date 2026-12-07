// Shared identifiers for drag and drop (DROP-01).
import type { DragItem } from '../domain/dnd';

export const LIST_SCROLLER_ID = 'task-list-scroller';

/** Data attached to every draggable (list card, sub-row, calendar block). */
export type DragData = DragItem & { title: string };

/** dnd-kit id of a calendar droppable. */
export const calendarDropId = (zone: string, date: string) => `${zone}:${date}`;

type Listeners = Record<string, ((event: never) => void) | undefined> | undefined;

/** KEY-07: only the pointer sensor's listener, so the keyboard cannot start a calendar drag. */
export function pointerListener(listeners: unknown): {
  onPointerDown?: (event: React.PointerEvent) => void;
} {
  const fn = (listeners as Listeners)?.onPointerDown;
  return fn ? { onPointerDown: fn as (event: React.PointerEvent) => void } : {};
}
