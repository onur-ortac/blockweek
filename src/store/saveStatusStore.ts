// DATA-17: whether the last data write failed. Not persisted. Kept apart from
// the data store so that reporting a write result never triggers another write.
import { create } from 'zustand';

export interface SaveStatusState {
  saveError: boolean;
  setSaveResult: (ok: boolean) => void;
}

export const useSaveStatusStore = create<SaveStatusState>()((set, get) => ({
  saveError: false,
  setSaveResult: (ok) => {
    if (get().saveError === ok) set({ saveError: !ok });
  },
}));
