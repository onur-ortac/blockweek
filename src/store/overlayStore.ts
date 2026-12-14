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
  /** TOUR-01: Show tour from the ⋯ menu, also without sample data. */
  tourReplay: boolean;
  setTourReplay: (replay: boolean) => void;
}

export const useOverlayStore = create<OverlayState>()((set) => ({
  manageCategoriesOpen: false,
  archiveOpen: false,
  shortcutsOpen: false,
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setManageCategoriesOpen: (manageCategoriesOpen) => set({ manageCategoriesOpen }),
  setArchiveOpen: (archiveOpen) => set({ archiveOpen }),
  tourReplay: false,
  setTourReplay: (tourReplay) => set({ tourReplay }),
}));
