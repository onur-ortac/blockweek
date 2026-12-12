// Transient drag state (not persisted, not undoable: UNDO-07).
import { create } from 'zustand';
import type { DropAction } from '../domain/dnd';
import type { Placement } from '../domain/placement';

export interface DropPreview extends Placement {
  duration: number;
}

export interface DragState {
  /** KEY-06: a drag is in progress. */
  dragging: boolean;
  /** Title shown in the drag overlay. */
  title: string;
  /** DROP-08: the drop would copy instead of move. */
  copy: boolean;
  /** Where the current drop would land on the calendar, if anywhere. */
  preview: DropPreview | null;
  /** `zone:date` of the calendar droppable under the pointer. */
  overKey: string | null;
  start: (title: string) => void;
  update: (action: DropAction | null, overKey: string | null) => void;
  end: () => void;
}

const samePreview = (a: DropPreview | null, b: DropPreview | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.date === b.date &&
    a.startMinute === b.startMinute &&
    a.duration === b.duration);

export const useDragStore = create<DragState>()((set, get) => ({
  dragging: false,
  title: '',
  preview: null,
  overKey: null,
  copy: false,
  start: (title) => set({ dragging: true, title, preview: null, overKey: null, copy: false }),
  update: (action, overKey) => {
    const preview =
      action && action.kind !== 'reorder' && action.kind !== 'reorder-entry'
        ? { ...action.placement, duration: action.duration }
        : null;
    const copy = action?.kind === 'copy';
    const s = get();
    if (samePreview(s.preview, preview) && s.overKey === overKey && s.copy === copy) return;
    set({ preview: samePreview(s.preview, preview) ? s.preview : preview, overKey, copy });
  },
  end: () => set({ dragging: false, title: '', preview: null, overKey: null, copy: false }),
}));
