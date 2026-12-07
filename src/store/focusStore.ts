// Transient calendar/list focus state (not persisted, not undoable: UNDO-07).
import { create } from 'zustand';

export interface FocusState {
  /** KEY-01: the single selected calendar block. */
  selectedEntryId: string | null;
  /** CAL-15: the task row highlighted briefly after Go to task. */
  highlightedTaskId: string | null;
  select: (entryId: string) => void;
  clearSelection: () => void;
  setHighlight: (taskId: string | null) => void;
}

export const useFocusStore = create<FocusState>()((set) => ({
  selectedEntryId: null,
  highlightedTaskId: null,
  select: (selectedEntryId) => set({ selectedEntryId }),
  clearSelection: () => set({ selectedEntryId: null }),
  setHighlight: (highlightedTaskId) => set({ highlightedTaskId }),
}));
