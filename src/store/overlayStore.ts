// Transient app-level overlays opened from several places (not persisted, UNDO-07).
import { create } from 'zustand';

export interface OverlayState {
  manageCategoriesOpen: boolean;
  archiveOpen: boolean;
  /** KEY-08 */
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;
  setManageCategoriesOpen: (open: boolean) => void;
  setArchiveOpen: (open: boolean) => void;
}

export const useOverlayStore = create<OverlayState>()((set) => ({
  manageCategoriesOpen: false,
  archiveOpen: false,
  shortcutsOpen: false,
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setManageCategoriesOpen: (manageCategoriesOpen) => set({ manageCategoriesOpen }),
  setArchiveOpen: (archiveOpen) => set({ archiveOpen }),
}));
