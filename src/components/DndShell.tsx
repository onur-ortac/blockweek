// DROP-01: one DndContext wraps both panels. The drop target picks the
// behaviour; what a drop does is decided by the pure planDrop (section 8).
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Active,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type DropAnimationFunction,
  type Over,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useEffect, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { PX_PER_MINUTE } from '../domain/calendarModel';
import { planDrop, type DropAction, type DropZone } from '../domain/dnd';
import { reorderTargetIndex } from '../domain/listModel';
import { CSS } from '@dnd-kit/utilities';
import {
  dropApplied,
  durationMs,
  easing,
  prefersReducedMotion,
  setDropApplied,
  setSettle,
} from '../motion';
import { config } from '../config';
import { useDataStore } from '../store/dataStore';
import { useDragStore } from '../store/dragStore';
import { LIST_SCROLLER_ID, calendarDropId, type DragData } from './dndIds';

/** DROP-11 / MOB-05: the pointer sensor ignores touch; touch has its own long-press sensor. */
class NoTouchPointerSensor extends PointerSensor {
  static activators = [
    {
      eventName: 'onPointerDown' as const,
      handler: (
        event: ReactPointerEvent,
        options: ConstructorParameters<typeof PointerSensor>[0]['options'],
      ) =>
        event.nativeEvent.pointerType !== 'touch' &&
        PointerSensor.activators[0]!.handler(event, options),
    },
  ];
}

// The live pointer position. dnd-kit's own coordinates are adjusted for
// scrolling, so the minute (DROP-02) is computed from client coordinates and
// a fresh column rect instead.
const pointer = { x: 0, y: 0, alt: false };
const trackPointer = (e: PointerEvent) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.alt = e.altKey;
};
// MOB-05: a finger also moves the pointer (the browser may stop sending pointer events).
const trackTouch = (e: TouchEvent) => {
  const t = e.touches[0];
  if (!t) return;
  pointer.x = t.clientX;
  pointer.y = t.clientY;
  pointer.alt = false;
};
// DROP-08: Alt/Option may be pressed or released mid-drag without moving.
const trackKey = (e: KeyboardEvent) => {
  pointer.alt = e.altKey;
};

/** The visible calendar zone element under the pointer, if any. */
function zoneElementAtPointer(): HTMLElement | null {
  for (const el of document.elementsFromPoint(pointer.x, pointer.y)) {
    const zone = el.closest<HTMLElement>('[data-zone][data-date]');
    if (zone) return zone;
  }
  return null;
}

function pointerInList(): boolean {
  return document
    .elementsFromPoint(pointer.x, pointer.y)
    .some((el) => el.closest(`#${LIST_SCROLLER_ID}`) !== null);
}

/**
 * DROP-01 / DROP-02: hit-test what is visible under the pointer (one droppable
 * per day column and per All-Day cell). Inside the list, the closest task card
 * (LIST-10). The keyboard sensor has no pointer and only reorders (KEY-07).
 */
const collisionDetection: CollisionDetection = (args) => {
  const item = args.active.data.current as DragData | undefined;
  // SUB-01: a sub-row only meets the other sub-rows of its own task. A calendar
  // block has no taskId here, so it never meets the list (DROP-10).
  const tasks = args.droppableContainers.filter((c) => {
    const data = c.data.current as DropZone | undefined;
    if (item?.type === 'entry') {
      return data?.type === 'entry' && item.taskId !== undefined && data.taskId === item.taskId;
    }
    return data?.type === 'task';
  });
  if (!args.pointerCoordinates) return closestCenter({ ...args, droppableContainers: tasks });

  const zone = zoneElementAtPointer();
  if (zone) {
    const id = calendarDropId(zone.dataset.zone!, zone.dataset.date!);
    return args.droppableContainers.some((c) => c.id === id) ? [{ id }] : [];
  }
  if (pointerInList()) return closestCenter({ ...args, droppableContainers: tasks });
  return [];
};

function toZone(over: Over | null): DropZone | null {
  const data = over?.data.current as DropZone | undefined;
  return data?.type === 'task' || data?.type === 'calendar' || data?.type === 'entry' ? data : null;
}

/** DROP-02: pointer y relative to the top of the day's hour-grid column. */
function gridY(zone: DropZone | null): number {
  if (zone?.type !== 'calendar' || zone.zone !== 'grid') return 0;
  const column = document.querySelector(`[data-zone="grid"][data-date="${zone.date}"]`);
  return column ? pointer.y - column.getBoundingClientRect().top : 0;
}

function plan(active: Active, over: Over | null): DropAction | null {
  const item = active.data.current as DragData | undefined;
  if (!item) return null;
  const zone = toZone(over);
  return planDrop(useDataStore.getState(), item, zone, gridY(zone), PX_PER_MINUTE, pointer.alt);
}

function onDragStart({ active, activatorEvent }: DragStartEvent) {
  const item = active.data.current as DragData | undefined;
  useDragStore.getState().start(item?.title ?? '');
  // MOB-03: the phone calendar stops snapping while something is dragged.
  document.documentElement.dataset.dragging = '';
  // MOB-05: a short haptic tick when a long press lifts the item.
  if (typeof TouchEvent !== 'undefined' && activatorEvent instanceof TouchEvent) {
    navigator.vibrate?.(10);
  }
}

const endDrag = () => {
  delete document.documentElement.dataset.dragging;
  useDragStore.getState().end();
};

function onDragMove({ active, over }: DragMoveEvent) {
  const zone = toZone(over);
  const key = zone?.type === 'calendar' ? calendarDropId(zone.zone, zone.date) : null;
  useDragStore.getState().update(plan(active, over), key);
}

function onDragEnd({ active, over }: DragEndEvent) {
  const action = plan(active, over);
  endDrag();
  setDropApplied(action !== null);
  if (!action) return;
  const store = useDataStore.getState();
  // MOTION-05: remember where the block was released so it can settle from there.
  const dropRect = active.rect.current.translated;
  const knownIds = new Set(store.scheduleEntries.map((e) => e.id));
  const settleLater = () => {
    if (!dropRect || prefersReducedMotion()) return;
    const ids =
      action.kind === 'move'
        ? new Set([action.entryId])
        : new Set(
            useDataStore
              .getState()
              .scheduleEntries.map((e) => e.id)
              .filter((id) => !knownIds.has(id)),
          );
    setSettle({ entryIds: ids, left: dropRect.left, top: dropRect.top, at: performance.now() });
  };
  if (action.kind === 'move') settleLater();
  switch (action.kind) {
    case 'reorder': {
      const toIndex = reorderTargetIndex(store.tasks, action.taskId, action.overTaskId);
      if (toIndex !== null) store.reorderTask(action.taskId, toIndex);
      return;
    }
    case 'reorder-entry': {
      const entry = store.scheduleEntries.find((e) => e.id === action.entryId);
      if (!entry) return;
      const siblings = store.scheduleEntries.filter((e) => e.taskId === entry.taskId);
      const toIndex = reorderTargetIndex(siblings, action.entryId, action.overEntryId);
      if (toIndex !== null) store.reorderEntry(action.entryId, toIndex);
      return;
    }
    case 'create':
      store.createEntry({ taskId: action.taskId, ...action.placement });
      settleLater();
      return;
    case 'move':
      store.moveEntry(action.entryId, action.placement);
      return;
    case 'copy':
      store.copyEntry(action.entryId, action.placement);
      settleLater();
      return;
  }
}

const onDragCancel = () => {
  setDropApplied(false);
  endDrag();
};

/**
 * MOTION-05: on cancel (or a drop nowhere) the overlay returns to its origin.
 * After a successful drop the block itself settles, so the overlay just goes.
 * MOTION-10: no return animation under reduced motion.
 */
const dropAnimation: DropAnimationFunction = ({ active, dragOverlay, transform }) => {
  if (dropApplied || prefersReducedMotion()) return;
  const dx = active.rect.left - dragOverlay.rect.left;
  const dy = active.rect.top - dragOverlay.rect.top;
  const from = CSS.Transform.toString(transform);
  const to = CSS.Transform.toString({ ...transform, x: transform.x + dx, y: transform.y + dy });
  return dragOverlay.node
    .animate([{ transform: from }, { transform: to }], {
      duration: durationMs('base'),
      easing: easing('out-soft'),
      fill: 'forwards',
    })
    .finished.then(() => undefined);
};

/** Follows the pointer. Hidden while the hour grid shows the drop preview. */
function Overlay() {
  const title = useDragStore((s) => s.title);
  const copy = useDragStore((s) => s.copy);
  const onGrid = useDragStore((s) => s.preview !== null && s.preview.startMinute !== null);
  return (
    <div
      className={`anim-lift pointer-events-none max-w-56 truncate rounded-lg border-l-[3px] border-indigo-400 bg-surface/90 px-2 py-1 text-xs text-fg shadow-pop backdrop-blur-xl transition-opacity duration-[var(--duration-fast)] ${
        onGrid ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {copy ? `+ ${title}` : title}
    </div>
  );
}

export function DndShell({ children }: { children: ReactNode }) {
  const sensors = useSensors(
    // DROP-03: a 5 px move starts a drag, so clicks still work; primary button only.
    useSensor(NoTouchPointerSensor, { activationConstraint: { distance: 5 } }),
    // MOB-05: a long press starts a touch drag; moving sooner scrolls.
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: config.touchDragDelayMs,
        tolerance: config.touchDragTolerancePx,
      },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    window.addEventListener('pointermove', trackPointer, { capture: true, passive: true });
    window.addEventListener('pointerdown', trackPointer, { capture: true, passive: true });
    window.addEventListener('pointerup', trackPointer, { capture: true, passive: true });
    window.addEventListener('keydown', trackKey, { capture: true, passive: true });
    window.addEventListener('keyup', trackKey, { capture: true, passive: true });
    window.addEventListener('touchstart', trackTouch, { capture: true, passive: true });
    window.addEventListener('touchmove', trackTouch, { capture: true, passive: true });
    return () => {
      window.removeEventListener('touchstart', trackTouch, { capture: true });
      window.removeEventListener('touchmove', trackTouch, { capture: true });
      window.removeEventListener('pointerup', trackPointer, { capture: true });
      window.removeEventListener('keydown', trackKey, { capture: true });
      window.removeEventListener('keyup', trackKey, { capture: true });
      window.removeEventListener('pointermove', trackPointer, { capture: true });
      window.removeEventListener('pointerdown', trackPointer, { capture: true });
    };
  }, []);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      {children}
      <DragOverlay dropAnimation={dropAnimation}>
        <Overlay />
      </DragOverlay>
    </DndContext>
  );
}
