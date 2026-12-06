// DATA-02 / DATA-15 / DATA-16: persistence adapters. The data store is saved as
// a plain DataState under `blockweek:data`, validated and migrated on load.
import type { PersistStorage, StorageValue } from 'zustand/middleware';
import { loadDataStateFromString, type LoadResult } from '../domain/migrations';
import type { DataState } from '../domain/schema';

export const DATA_KEY = 'blockweek:data';
export const UI_KEY = 'blockweek:ui';
export const PRE_IMPORT_KEY = 'blockweek:pre-import';

/** Version passed to zustand's persist; schema versions live inside the data. */
export const PERSIST_VERSION = 1;

export function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export interface DataStorageStatus {
  /** Result of the last load; null until a stored value has been read. */
  lastLoad: LoadResult | null;
}

/**
 * A PersistStorage for the data store. When the stored value fails validation
 * it is never overwritten (DATA-16): writes are blocked until `reset` is called.
 */
export function createDataStorage(
  storage: Storage | undefined,
  status: DataStorageStatus,
): PersistStorage<DataState> & { unblock: () => void } {
  let blocked = false;
  return {
    getItem(name): StorageValue<DataState> | null {
      const raw = storage?.getItem(name) ?? null;
      if (raw === null) {
        status.lastLoad = null;
        return null;
      }
      const result = loadDataStateFromString(raw);
      status.lastLoad = result;
      if (!result.ok) {
        blocked = true;
        return null;
      }
      return { state: result.data, version: PERSIST_VERSION };
    },
    setItem(name, value) {
      if (blocked || !storage) return;
      storage.setItem(name, JSON.stringify(value.state));
    },
    removeItem(name) {
      storage?.removeItem(name);
    },
    unblock() {
      blocked = false;
    },
  };
}

/** In-memory Storage, used in tests and when localStorage is unavailable. */
export function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => void map.delete(key),
    setItem: (key, value) => void map.set(key, String(value)),
  };
}
