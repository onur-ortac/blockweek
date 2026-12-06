// Transient app-level overlays opened from several places (not persisted, UNDO-07).
import { create } from 'zustand';

export interface OverlayState {
  manageCategoriesOpen: boolean;
  archiveOpen: boolean;
  setManageCategoriesOpen: (open: boolean) => void;
  setArchiveOpen: (open: boolean) => void;
}

export const useOverlayStore = create<OverlayState>()((set) => ({
  manageCategoriesOpen: false,
  archiveOpen: false,
  setManageCategoriesOpen: (manageCategoriesOpen) => set({ manageCategoriesOpen }),
  setArchiveOpen: (archiveOpen) => set({ archiveOpen }),
}));
