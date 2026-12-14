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
  type LeftTab,
  type MobileTab,
  type Language,
  type Priority,
  type ListScope,
  type ListView,
  type SortBy,
  type ThemePreference,
  type UiState,
  type WindowKind,
  type WindowSize,
} from '../domain/schema';
import { toggledTheme } from '../domain/theme';
import {
  browserStorage,
  createMemoryStorage,
  PERSIST_VERSION,
  safeStorage,
  UI_KEY,
} from './storage';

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
  /** CAL-15: Go to task expands the row and its group. */
  expandTask: (taskId: string) => void;
  expandGroup: (categoryId: string | null) => void;
  setCompletedSectionOpen: (open: boolean) => void;
  setLastExportAt: (at: ISODateTime) => void;
  setBackupReminderSnoozedUntil: (until: ISODateTime | null) => void;
  setFirstRunAt: (at: ISODateTime) => void;
  dismissSampleBanner: () => void;
  /** LAYOUT-07 */
  toggleListPanel: () => void;
  setListPanelOpen: (open: boolean) => void;
  /** CAL-17 */
  toggleBlockDetails: () => void;
  /** ORDER-06 */
  setListScope: (scope: ListScope) => void;
  /** ORDER-08 */
  setLeftTab: (tab: LeftTab) => void;
  /** THEME-04 */
  setTheme: (theme: ThemePreference) => void;
  /** THEME-04: one click flips what is shown now and remembers it. */
  toggleTheme: (systemPrefersDark: boolean) => void;
  /** PRIO-01 */
  setQuickAddPriority: (priority: Priority | null) => void;
  /** RESIZE-04: `null` forgets the size, so the default is used again. */
  setWindowSize: (kind: WindowKind, size: WindowSize | null) => void;
  /** MOB-02 */
  setMobileTab: (tab: MobileTab) => void;
  /** I18N-04 */
  setLanguage: (language: Language | null) => void;
  /** TOUR-01 */
  setTourDone: (done: boolean) => void;
  /** MOB-15 */
  dismissDesktopHint: () => void;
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
        expandTask: (id) =>
          set((s) => ({ collapsedTaskIds: s.collapsedTaskIds.filter((x) => x !== id) })),
        expandGroup: (id) =>
          set((s) => ({ collapsedGroups: s.collapsedGroups.filter((x) => x !== id) })),
        setCompletedSectionOpen: (completedSectionOpen) => set({ completedSectionOpen }),
        setLastExportAt: (lastExportAt) => set({ lastExportAt }),
        setBackupReminderSnoozedUntil: (backupReminderSnoozedUntil) =>
          set({ backupReminderSnoozedUntil }),
        setFirstRunAt: (firstRunAt) => set({ firstRunAt }),
        dismissSampleBanner: () => set({ sampleBannerDismissed: true }),
        toggleListPanel: () => set((s) => ({ listPanelOpen: !s.listPanelOpen })),
        setListPanelOpen: (listPanelOpen) => set({ listPanelOpen }),
        toggleBlockDetails: () => set((s) => ({ blockDetails: !s.blockDetails })),
        setListScope: (listScope) => set({ listScope }),
        setLeftTab: (leftTab) => set({ leftTab }),
        setTheme: (theme) => set({ theme }),
        toggleTheme: (systemPrefersDark) =>
          set((s) => ({ theme: toggledTheme(s.theme, systemPrefersDark) })),
        setQuickAddPriority: (quickAddPriority) => set({ quickAddPriority }),
        setWindowSize: (kind, size) =>
          set((s) => {
            const windowSizes = { ...s.windowSizes };
            if (size === null) delete windowSizes[kind];
            else windowSizes[kind] = size;
            return { windowSizes };
          }),
        setMobileTab: (mobileTab) => set({ mobileTab }),
        setLanguage: (language) => set({ language }),
        setTourDone: (tourDone) => set({ tourDone }),
        dismissDesktopHint: () => set({ desktopHintDismissed: true }),
      }),
      {
        name: UI_KEY,
        version: PERSIST_VERSION,
        storage: createJSONStorage(() => safeStorage(storage ?? createMemoryStorage())),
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
          listPanelOpen: s.listPanelOpen,
          blockDetails: s.blockDetails,
          listScope: s.listScope,
          leftTab: s.leftTab,
          theme: s.theme,
          quickAddPriority: s.quickAddPriority,
          windowSizes: s.windowSizes,
          mobileTab: s.mobileTab,
          language: s.language,
          tourDone: s.tourDone,
          desktopHintDismissed: s.desktopHintDismissed,
        }),
        merge: (persisted, current) => ({ ...current, ...parseUiState(persisted) }),
      },
    ),
  );
}

export const useUiStore = createUiStore(browserStorage());
