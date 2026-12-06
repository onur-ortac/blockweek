// DATA-01 / DATA-12: device-only UI preferences, persisted under `blockweek:ui`,
// never exported and never part of the undo history (UNDO-07).
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ISODateTime } from '../domain/dates';
import {
  defaultUiState,
  emptyFilters,
  uiStateSchema,
  type Filters,
  type ListView,
  type SortBy,
  type UiState,
} from '../domain/schema';
import { browserStorage, createMemoryStorage, PERSIST_VERSION, UI_KEY } from './storage';

export interface UiActions {
  setGridVisible: (visible: boolean) => void;
  toggleGrid: () => void;
  setListView: (view: ListView) => void;
  setSortBy: (sortBy: SortBy) => void;
  setFilters: (patch: Partial<Filters>) => void;
  clearFilters: () => void;
  /** `null` stands for the Uncategorized group. */
  toggleGroupCollapsed: (categoryId: string | null) => void;
  toggleTaskCollapsed: (taskId: string) => void;
  setCompletedSectionOpen: (open: boolean) => void;
  setLastExportAt: (at: ISODateTime) => void;
  setBackupReminderSnoozedUntil: (until: ISODateTime | null) => void;
  setFirstRunAt: (at: ISODateTime) => void;
  dismissSampleBanner: () => void;
}

export type UiStoreState = UiState & UiActions;

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

/** DATA-15: a stored UI state that fails validation falls back to defaults. */
export function parseUiState(persisted: unknown): UiState {
  const parsed = uiStateSchema.safeParse(persisted);
  return parsed.success ? parsed.data : defaultUiState();
}

export function createUiStore(storage?: Storage) {
  return create<UiStoreState>()(
    persist(
      (set) => ({
        ...defaultUiState(),
        setGridVisible: (gridVisible) => set({ gridVisible }),
        toggleGrid: () => set((s) => ({ gridVisible: !s.gridVisible })),
        setListView: (listView) => set({ listView }),
        setSortBy: (sortBy) => set({ sortBy }),
        setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
        clearFilters: () => set({ filters: emptyFilters() }),
        toggleGroupCollapsed: (id) =>
          set((s) => ({ collapsedGroups: toggle(s.collapsedGroups, id) })),
        toggleTaskCollapsed: (id) =>
          set((s) => ({ collapsedTaskIds: toggle(s.collapsedTaskIds, id) })),
        setCompletedSectionOpen: (completedSectionOpen) => set({ completedSectionOpen }),
        setLastExportAt: (lastExportAt) => set({ lastExportAt }),
        setBackupReminderSnoozedUntil: (backupReminderSnoozedUntil) =>
          set({ backupReminderSnoozedUntil }),
        setFirstRunAt: (firstRunAt) => set({ firstRunAt }),
        dismissSampleBanner: () => set({ sampleBannerDismissed: true }),
      }),
      {
        name: UI_KEY,
        version: PERSIST_VERSION,
        storage: createJSONStorage(() => storage ?? createMemoryStorage()),
        partialize: (s): UiState => ({
          gridVisible: s.gridVisible,
          listView: s.listView,
          sortBy: s.sortBy,
          filters: s.filters,
          collapsedGroups: s.collapsedGroups,
          collapsedTaskIds: s.collapsedTaskIds,
          completedSectionOpen: s.completedSectionOpen,
          lastExportAt: s.lastExportAt,
          backupReminderSnoozedUntil: s.backupReminderSnoozedUntil,
          firstRunAt: s.firstRunAt,
          sampleBannerDismissed: s.sampleBannerDismissed,
        }),
        merge: (persisted, current) => ({ ...current, ...parseUiState(persisted) }),
      },
    ),
  );
}

export const useUiStore = createUiStore(browserStorage());
