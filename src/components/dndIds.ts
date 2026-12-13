// Shared identifiers for drag and drop (DROP-01).
import type { DragItem } from '../domain/dnd';

export const LIST_SCROLLER_ID = 'task-list-scroller';

/** Data attached to every draggable (list card, sub-row, calendar block). */
export type DragData = DragItem & { title: string };

/** dnd-kit id of a calendar droppable. */
export const calendarDropId = (zone: string, date: string) => `${zone}:${date}`;

type Listeners = Record<string, ((event: never) => void) | undefined> | undefined;

/**
 * KEY-07: only the pointer and touch sensors' listeners (MOB-05), so the
 * keyboard cannot start a calendar drag.
 */
export function pointerListener(listeners: unknown): {
  onPointerDown?: (event: React.PointerEvent) => void;
  onTouchStart?: (event: React.TouchEvent) => void;
} {
  const l = listeners as Listeners;
  const out: {
    onPointerDown?: (event: React.PointerEvent) => void;
    onTouchStart?: (event: React.TouchEvent) => void;
  } = {};
  if (l?.onPointerDown) out.onPointerDown = l.onPointerDown as (e: React.PointerEvent) => void;
  if (l?.onTouchStart) out.onTouchStart = l.onTouchStart as (e: React.TouchEvent) => void;
  return out;
}
