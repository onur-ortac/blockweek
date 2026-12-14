// DATA-01 / DATA-02: the persisted, exportable data store. Every mutation goes
// through `commit`, so the undo history captures it (UNDO-01).
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ISODate } from '../domain/dates';
import * as ev from '../domain/events';
import { toContent, toDataState } from '../domain/io';
import { loadDataStateFromString, type LoadResult } from '../domain/migrations';
import type { Placement } from '../domain/placement';
import { emptyDataState, type Category, type DataContent, type DataState } from '../domain/schema';
import { buildSampleData, clearSampleData } from '../domain/sample';
import { emptyHistory, record, redo, undo, type History } from '../domain/undo';
import * as wk from '../domain/week';
import { applyStatusSteps, type StatusStep } from '../domain/statusMenu';
import { resolveLanguage } from '../i18n/core';
import { useSaveStatusStore } from './saveStatusStore';
import { useUiStore } from './uiStore';
import {
  browserStorage,
  createDataStorage,
  DATA_KEY,
  PERSIST_VERSION,
  PRE_IMPORT_KEY,
  safeSetItem,
  type DataStorageStatus,
} from './storage';

type LoadFailure = Extract<LoadResult, { ok: false }>;

export interface DataActions {
  // categories
  /** With `assignToTaskId`, the new category is also set on that task, as one undo step. */
  addCategory: (input: ev.NewCategory, assignToTaskId?: string) => string;
  updateCategory: (id: string, patch: Partial<Pick<Category, 'name' | 'color'>>) => void;
  reorderCategory: (id: string, toIndex: number) => void;
  deleteCategory: (id: string) => void;
  // tasks
  addTask: (input: ev.NewTask) => string;
  /** `coalesce`: part of an inline editing session (UNDO-03). */
  updateTask: (id: string, patch: ev.TaskPatch, opts?: { coalesce?: boolean }) => void;
  reorderTask: (id: string, toIndex: number) => void;
  duplicateTask: (id: string) => string | null;
  deleteTask: (id: string) => void;
  archiveTask: (id: string) => void;
  archiveTasks: (ids: readonly string[]) => void;
  deleteTasks: (ids: readonly string[]) => void;
  unarchiveTask: (id: string) => void;
  deferTask: (id: string, until?: ISODate | null) => void;
  undeferTask: (id: string) => number;
  toggleTaskDone: (id: string) => ev.TaskToggleResult | null;
  /** STATUS-15 / STATUS-16: run the events behind a status-menu pick as one undo step. */
  applyStatusSteps: (
    steps: readonly StatusStep[],
    target: { taskId: string; entryId: string | null },
  ) => void;
  // entries
  createEntry: (input: ev.NewEntry) => string | null;
  deleteEntry: (id: string) => void;
  tickEntry: (id: string) => void;
  untickEntry: (id: string) => void;
  startEntry: (id: string) => void;
  stopEntry: (id: string) => void;
  moveEntry: (id: string, placement: Placement) => void;
  convertEntryToAllDay: (id: string) => void;
  setEntryDuration: (id: string, duration: number) => void;
  setEntryActualMinutes: (id: string, minutes: number | null) => void;
  copyEntry: (id: string, placement?: Placement) => string | null;
  moveEntryToToday: (id: string) => void;
  copyEntryToNextWeek: (id: string) => { copied: number; skipped: number };
  moveEntryToNextWeek: (id: string) => void;
  copyWeekToNext: (week: ISODate) => { copied: number; skipped: number };
  // subtasks (section 20)
  /** SUB-02: a new unscheduled subtask at the end of the task. */
  addSubtask: (taskId: string) => string | null;
  /**
   * SUB-02: removes a subtask just made by addSubtask that was left without a
   * label, together with its undo step.
   */
  discardNewSubtask: (id: string) => void;
  /** DATA-18 / LIST-24 */
  setEntryLabel: (id: string, label: string | null) => void;
  /** SUB-06 */
  setEntryWeight: (id: string, weight: number | null) => void;
  /** SUB-01 */
  reorderEntry: (id: string, toIndex: number) => void;
  // history
  undo: () => boolean;
  redo: () => boolean;
  /** Ends the current inline editing session (UNDO-03). */
  endEditSession: () => void;
  /** UNDO-04 */
  clearHistory: () => void;
  // data safety (section 10)
  /** IO-04 / IO-07 / UNDO-06: snapshot to `blockweek:pre-import`, then replace as one step. */
  importData: (data: DataContent) => { ok: boolean };
  /** IO-07: the stored pre-import snapshot, or null if missing or unreadable. */
  readPreImport: () => DataContent | null;
  /** IO-07: replace the data with the pre-import snapshot (one undoable step). */
  restorePreImport: () => boolean;
  /** IO-09 */
  clearSampleData: () => void;
  /** DATA-16: the raw stored string, for "Export raw data". */
  readRawData: () => string | null;
  /** DATA-16: "Reset" — empty data, overwriting the unreadable value. */
  resetData: () => void;
  /** IO-11 / UNDO-04: reload from localStorage after another tab wrote. */
  rehydrateFromStorage: () => void;
  /** IO-07: refresh `preImportAvailable` (another tab may have imported). */
  refreshPreImport: () => void;
}

export interface DataStoreState extends DataState, DataActions {
  history: History<DataContent>;
  canUndo: boolean;
  canRedo: boolean;
  /** DATA-16: set when the stored data failed validation. */
  loadError: LoadFailure | null;
  /** IO-07: `blockweek:pre-import` exists. */
  preImportAvailable: boolean;
}

export interface DataStoreOptions {
  storage?: Storage;
  now?: () => Date;
  makeId?: ev.IdFactory;
  /** IO-09: data for the first run (no stored value). */
  seed?: (now: Date) => DataContent;
  /** DATA-17: result of every data write. */
  onSaveResult?: (ok: boolean) => void;
}

const content = (s: DataContent): DataContent => ({
  categories: s.categories,
  tasks: s.tasks,
  scheduleEntries: s.scheduleEntries,
});

function sameArray<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function sameContent(a: DataContent, b: DataContent): boolean {
  return (
    sameArray(a.categories, b.categories) &&
    sameArray(a.tasks, b.tasks) &&
    sameArray(a.scheduleEntries, b.scheduleEntries)
  );
}

export function createDataStore(options: DataStoreOptions = {}) {
  const now = options.now ?? (() => new Date());
  const makeId = options.makeId ?? ev.newId;
  const status: DataStorageStatus = { lastLoad: null, onWrite: options.onSaveResult };
  const storage = createDataStorage(options.storage, status);
  const raw = (key: string) => {
    try {
      return options.storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  };
  const firstRun = raw(DATA_KEY) === null;

  const store = create<DataStoreState>()(
    persist(
      (set, get) => {
        const historyFlags = (h: History<DataContent>) => ({
          history: h,
          canUndo: h.past.length > 0,
          canRedo: h.future.length > 0,
        });

        /** Applies a pure operation and records an undo step if anything changed. */
        const commit = (fn: (d: DataContent) => DataContent, key: string | null = null) => {
          const state = get();
          const before = content(state);
          const after = fn(before);
          if (sameContent(before, after)) return false;
          set({ ...content(after), ...historyFlags(record(state.history, before, key)) });
          return true;
        };

        const withResult = <R>(fn: (d: DataContent) => { data: DataContent } & R): R | null => {
          let result: R | null = null;
          commit((d) => {
            const { data, ...rest } = fn(d);
            result = rest as R;
            return data;
          });
          return result;
        };

        const created = (fn: (d: DataContent, id: string) => DataContent): string | null => {
          const id = makeId();
          return commit((d) => fn(d, id)) ? id : null;
        };

        return {
          ...emptyDataState(),
          ...historyFlags(emptyHistory<DataContent>()),
          loadError: null,
          preImportAvailable: raw(PRE_IMPORT_KEY) !== null,

          addCategory: (input, assignToTaskId) =>
            created((d, id) => {
              const next = ev.addCategory(d, input, id);
              return assignToTaskId
                ? ev.updateTask(next, assignToTaskId, { categoryId: id })
                : next;
            }) ?? '',
          updateCategory: (id, patch) => void commit((d) => ev.updateCategory(d, id, patch)),
          reorderCategory: (id, toIndex) => void commit((d) => ev.reorderCategory(d, id, toIndex)),
          deleteCategory: (id) => void commit((d) => ev.deleteCategory(d, id)),

          addTask: (input) => created((d, id) => ev.addTask(d, input, now(), id)) ?? '',
          updateTask: (id, patch, opts) => {
            const key = opts?.coalesce ? `task:${id}:${Object.keys(patch).sort().join(',')}` : null;
            commit((d) => ev.updateTask(d, id, patch), key);
          },
          reorderTask: (id, toIndex) => void commit((d) => ev.reorderTask(d, id, toIndex)),
          duplicateTask: (id) => created((d, newId) => ev.duplicateTask(d, id, now(), newId)),
          deleteTask: (id) => void commit((d) => ev.deleteTask(d, id)),
          archiveTask: (id) => void commit((d) => ev.archiveTask(d, id, now())),
          archiveTasks: (ids) => void commit((d) => ev.archiveTasks(d, ids, now())),
          deleteTasks: (ids) => void commit((d) => ev.deleteTasks(d, ids)),
          unarchiveTask: (id) => void commit((d) => ev.unarchiveTask(d, id)),
          deferTask: (id, until = null) => void commit((d) => ev.deferTask(d, id, now(), until)),
          undeferTask: (id) => withResult((d) => ev.undeferTask(d, id, now()))?.newlyOverdue ?? 0,
          toggleTaskDone: (id) => {
            let result: ev.TaskToggleResult | null = null;
            commit((d) => {
              const r = ev.toggleTaskDone(d, id, now());
              if (!r) return d;
              result = r.result;
              return r.data;
            });
            return result;
          },

          applyStatusSteps: (steps, target) =>
            void commit((d) => applyStatusSteps(d, steps, target, now())),

          createEntry: (input) => created((d, id) => ev.createEntry(d, input, now(), id)),
          deleteEntry: (id) => void commit((d) => ev.deleteEntry(d, id)),
          tickEntry: (id) => void commit((d) => ev.tickEntry(d, id, now())),
          untickEntry: (id) => void commit((d) => ev.untickEntry(d, id)),
          startEntry: (id) => void commit((d) => ev.startEntry(d, id, now())),
          stopEntry: (id) => void commit((d) => ev.stopEntry(d, id)),
          moveEntry: (id, placement) => void commit((d) => ev.moveEntry(d, id, placement)),
          convertEntryToAllDay: (id) => void commit((d) => ev.convertEntryToAllDay(d, id)),
          setEntryDuration: (id, duration) =>
            void commit((d) => ev.setEntryDuration(d, id, duration)),
          setEntryActualMinutes: (id, minutes) =>
            void commit((d) => ev.setEntryActualMinutes(d, id, minutes)),
          copyEntry: (id, placement) =>
            created((d, newId) => ev.copyEntry(d, id, now(), placement, newId)),
          moveEntryToToday: (id) => void commit((d) => ev.moveEntryToToday(d, id, now())),
          copyEntryToNextWeek: (id) =>
            withResult((d) => wk.copyEntryToNextWeek(d, id, now(), makeId)) ?? {
              copied: 0,
              skipped: 0,
            },
          moveEntryToNextWeek: (id) => void commit((d) => wk.moveEntryToNextWeek(d, id)),
          copyWeekToNext: (week) =>
            withResult((d) => wk.copyWeekToNext(d, week, now(), makeId)) ?? {
              copied: 0,
              skipped: 0,
            },

          addSubtask: (taskId) => created((d, id) => ev.addSubtask(d, taskId, now(), id)),
          discardNewSubtask: (id) => {
            const state = get();
            const entry = state.scheduleEntries.find((e) => e.id === id);
            if (!entry || entry.label !== null) return;
            const after = ev.deleteEntry(content(state), id);
            const previous = state.history.past[state.history.past.length - 1];
            if (previous && sameContent(previous, after)) {
              // Back to exactly the state before addSubtask: drop that step too.
              const history = {
                ...state.history,
                past: state.history.past.slice(0, -1),
                lastKey: null,
              };
              set({ ...previous, ...historyFlags(history) });
              return;
            }
            commit(() => after);
          },
          setEntryLabel: (id, label) => void commit((d) => ev.setEntryLabel(d, id, label)),
          setEntryWeight: (id, weight) => void commit((d) => ev.setEntryWeight(d, id, weight)),
          reorderEntry: (id, toIndex) => void commit((d) => ev.reorderEntry(d, id, toIndex)),

          undo: () => {
            const state = get();
            const step = undo(state.history, content(state));
            if (!step) return false;
            set({ ...step.state, ...historyFlags(step.history) });
            return true;
          },
          redo: () => {
            const state = get();
            const step = redo(state.history, content(state));
            if (!step) return false;
            set({ ...step.state, ...historyFlags(step.history) });
            return true;
          },
          endEditSession: () => {
            const { history } = get();
            if (history.lastKey !== null) set({ history: { ...history, lastKey: null } });
          },
          clearHistory: () => set(historyFlags(emptyHistory<DataContent>())),

          importData: (data) => {
            const snapshot = JSON.stringify(toDataState(content(get())));
            // IO-07: never replace the data without a pre-import snapshot.
            if (!safeSetItem(options.storage, PRE_IMPORT_KEY, snapshot)) return { ok: false };
            set({ preImportAvailable: true });
            commit(() => toContent(data));
            return { ok: true };
          },
          readPreImport: () => {
            const value = raw(PRE_IMPORT_KEY);
            if (value === null) return null;
            const result = loadDataStateFromString(value);
            return result.ok ? toContent(result.data) : null;
          },
          restorePreImport: () => {
            const data = get().readPreImport();
            if (!data) return false;
            commit(() => data);
            return true;
          },
          clearSampleData: () => void commit((d) => clearSampleData(d)),
          readRawData: () => raw(DATA_KEY),
          resetData: () => {
            storage.unblock();
            set({
              ...emptyDataState(),
              ...historyFlags(emptyHistory<DataContent>()),
              loadError: null,
            });
          },
          rehydrateFromStorage: () => {
            void store.persist.rehydrate();
            const lastLoad = status.lastLoad as LoadResult | null;
            set({
              loadError: lastLoad && !lastLoad.ok ? lastLoad : null,
              preImportAvailable: raw(PRE_IMPORT_KEY) !== null,
              ...historyFlags(emptyHistory<DataContent>()),
            });
          },
          refreshPreImport: () => set({ preImportAvailable: raw(PRE_IMPORT_KEY) !== null }),
        };
      },
      {
        name: DATA_KEY,
        version: PERSIST_VERSION,
        storage,
        partialize: (s): DataState => ({
          schemaVersion: s.schemaVersion,
          categories: s.categories,
          tasks: s.tasks,
          scheduleEntries: s.scheduleEntries,
        }),
      },
    ),
  );

  const lastLoad = status.lastLoad as LoadResult | null;
  if (lastLoad && !lastLoad.ok) store.setState({ loadError: lastLoad });
  else if (firstRun && options.seed) store.setState(options.seed(now()));
  return store;
}

type DataStore = ReturnType<typeof createDataStore>;

interface StorageEventLike {
  key: string | null;
}

/** IO-11: follow writes made by other tabs. Returns the unsubscribe function. */
export function listenToOtherTabs(
  store: DataStore,
  target: Pick<Window, 'addEventListener' | 'removeEventListener'>,
): () => void {
  const onStorage = (event: Event) => {
    const { key } = event as unknown as StorageEventLike;
    // `key === null`: the other tab cleared all of localStorage.
    if (key === DATA_KEY || key === null) store.getState().rehydrateFromStorage();
    else if (key === PRE_IMPORT_KEY) store.getState().refreshPreImport();
  };
  target.addEventListener('storage', onStorage);
  return () => target.removeEventListener('storage', onStorage);
}

export const useDataStore = createDataStore({
  storage: browserStorage(),
  // SHOW-01 / I18N-03: the samples are written in the language the app opens in.
  seed: (now) =>
    buildSampleData(
      now,
      undefined,
      resolveLanguage(useUiStore.getState().language, globalThis.navigator?.languages),
    ),
  onSaveResult: (ok) => useSaveStatusStore.getState().setSaveResult(ok),
});
