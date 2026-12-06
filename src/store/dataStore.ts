// DATA-01 / DATA-02: the persisted, exportable data store. Every mutation goes
// through `commit`, so the undo history captures it (UNDO-01).
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ISODate } from '../domain/dates';
import * as ev from '../domain/events';
import type { LoadResult } from '../domain/migrations';
import type { Placement } from '../domain/placement';
import { emptyDataState, type Category, type DataContent, type DataState } from '../domain/schema';
import { emptyHistory, record, redo, undo, type History } from '../domain/undo';
import * as wk from '../domain/week';
import {
  browserStorage,
  createDataStorage,
  DATA_KEY,
  PERSIST_VERSION,
  type DataStorageStatus,
} from './storage';

type LoadFailure = Extract<LoadResult, { ok: false }>;

export interface DataActions {
  // categories
  addCategory: (input: ev.NewCategory) => string;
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
  // history
  undo: () => boolean;
  redo: () => boolean;
  /** Ends the current inline editing session (UNDO-03). */
  endEditSession: () => void;
  /** UNDO-04 */
  clearHistory: () => void;
}

export interface DataStoreState extends DataState, DataActions {
  history: History<DataContent>;
  canUndo: boolean;
  canRedo: boolean;
  /** DATA-16: set when the stored data failed validation. */
  loadError: LoadFailure | null;
}

export interface DataStoreOptions {
  storage?: Storage;
  now?: () => Date;
  makeId?: ev.IdFactory;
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
  const status: DataStorageStatus = { lastLoad: null };
  const storage = createDataStorage(options.storage, status);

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

          addCategory: (input) => created((d, id) => ev.addCategory(d, input, id)) ?? '',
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
  return store;
}

export const useDataStore = createDataStore({ storage: browserStorage() });
