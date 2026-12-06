// DROP-01: one DndContext wraps both panels. Only list reordering exists so far.
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import type { ReactNode } from 'react';
import { reorderTargetIndex } from '../domain/listModel';
import { useDataStore } from '../store/dataStore';

function onDragEnd({ active, over }: DragEndEvent) {
  if (!over) return;
  if (active.data.current?.type === 'task' && over.data.current?.type === 'task') {
    const { tasks, reorderTask } = useDataStore.getState();
    const toIndex = reorderTargetIndex(tasks, String(active.id), String(over.id));
    if (toIndex !== null) reorderTask(String(active.id), toIndex);
  }
}

export function DndShell({ children }: { children: ReactNode }) {
  const sensors = useSensors(
    // DROP-03: a 5 px move starts a drag, so clicks still work.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      {children}
    </DndContext>
  );
}
