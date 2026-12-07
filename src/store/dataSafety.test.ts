import { describe, expect, it, vi } from 'vitest';
import { buildExportFile, parseImportFile, serializeExportFile } from '../domain/io';
import { buildSampleData } from '../domain/sample';
import { at, idSequence, makeData, makeEntry, makeTask } from '../test/fixtures';
import { createDataStore, listenToOtherTabs } from './dataStore';
import { useSaveStatusStore } from './saveStatusStore';
import { createMemoryStorage, DATA_KEY, PRE_IMPORT_KEY } from './storage';
import { createUiStore } from './uiStore';

const now = at('2026-10-21', '12:00');

function setup(
  initial: Record<string, string> = {},
  extra: Parameters<typeof createDataStore>[0] = {},
) {
  const storage = createMemoryStorage(initial);
  const store = createDataStore({ storage, now: () => now, makeId: idSequence('id'), ...extra });
  return { storage, store, s: () => store.getState() };
}

const imported = makeData({
  tasks: [makeTask({ id: 'imp', title: 'Imported' })],
  scheduleEntries: [makeEntry({ id: 'imp-e', taskId: 'imp' })],
});

const quotaError = () => new DOMException('full', 'QuotaExceededError');

describe('import (IO-04, IO-07, UNDO-06)', () => {
  it('IO-04: replaces the data completely', () => {
    const { s } = setup();
    s().addTask({ title: 'old' });
    expect(s().importData(imported)).toEqual({ ok: true });
    expect(s().tasks).toEqual(imported.tasks);
    expect(s().scheduleEntries).toEqual(imported.scheduleEntries);
    expect(s().categories).toEqual([]);
  });

  it('UNDO-06: import is one undoable step', () => {
    const { s } = setup();
    s().addTask({ title: 'old' });
    s().importData(imported);
    expect(s().undo()).toBe(true);
    expect(s().tasks.map((t) => t.title)).toEqual(['old']);
    expect(s().redo()).toBe(true);
    expect(s().tasks).toEqual(imported.tasks);
  });

  it('IO-07: writes the current data to blockweek:pre-import first', () => {
    const { s, storage } = setup();
    s().addTask({ title: 'old' });
    expect(s().preImportAvailable).toBe(false);
    s().importData(imported);
    const snapshot = JSON.parse(storage.getItem(PRE_IMPORT_KEY)!);
    expect(snapshot).toMatchObject({ schemaVersion: 1, tasks: [{ title: 'old' }] });
    expect(s().preImportAvailable).toBe(true);
    // One slot, overwritten each time.
    s().importData(makeData());
    expect(JSON.parse(storage.getItem(PRE_IMPORT_KEY)!).tasks).toEqual(imported.tasks);
  });

  it('IO-07: the snapshot survives a reload and can be restored as one step (UNDO-06)', () => {
    const { s, storage } = setup();
    s().addTask({ title: 'old' });
    s().importData(imported);
    const reloaded = createDataStore({ storage, now: () => now });
    const r = () => reloaded.getState();
    expect(r().tasks).toEqual(imported.tasks);
    expect(r().preImportAvailable).toBe(true);
    expect(
      r()
        .readPreImport()
        ?.tasks.map((t) => t.title),
    ).toEqual(['old']);
    expect(r().restorePreImport()).toBe(true);
    expect(r().tasks.map((t) => t.title)).toEqual(['old']);
    expect(r().undo()).toBe(true);
    expect(r().tasks).toEqual(imported.tasks);
  });

  it('IO-07: an unreadable snapshot cannot be restored', () => {
    const { s } = setup({ [PRE_IMPORT_KEY]: '{broken' });
    expect(s().preImportAvailable).toBe(true);
    expect(s().readPreImport()).toBeNull();
    expect(s().restorePreImport()).toBe(false);
  });

  it('IO-07: if the snapshot cannot be written, the import is cancelled', () => {
    const { s, storage } = setup();
    s().addTask({ title: 'old' });
    storage.setItem = () => {
      throw quotaError();
    };
    expect(s().importData(imported)).toEqual({ ok: false });
    expect(s().tasks.map((t) => t.title)).toEqual(['old']);
    expect(s().canUndo).toBe(true);
    expect(s().history.past).toHaveLength(1);
  });

  it('IO-01 → IO-02: export then import round-trips', () => {
    const { s } = setup();
    const id = s().addTask({ title: 'Round trip' });
    s().createEntry({ taskId: id, date: '2026-10-21', startMinute: 600 });
    const file = serializeExportFile(buildExportFile(s(), now));
    const other = setup().s;
    const parsed = parseImportFile(file);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) other().importData(parsed.data);
    expect(other().tasks).toEqual(s().tasks);
    expect(other().scheduleEntries).toEqual(s().scheduleEntries);
  });
});

describe('sample data (IO-09)', () => {
  const seed = (n: Date) => buildSampleData(n, idSequence('s'));

  it('IO-09: seeds sample data on the first run and persists it', () => {
    const { s, storage } = setup({}, { seed });
    expect(s().tasks.length).toBeGreaterThan(0);
    expect(s().tasks.every((t) => t.isSample)).toBe(true);
    expect(s().canUndo).toBe(false);
    expect(JSON.parse(storage.getItem(DATA_KEY)!).tasks).toEqual(s().tasks);
  });

  it('IO-09: does not seed when data exists (even empty) or is unreadable', () => {
    const empty = JSON.stringify({
      schemaVersion: 1,
      categories: [],
      tasks: [],
      scheduleEntries: [],
    });
    expect(setup({ [DATA_KEY]: empty }, { seed }).s().tasks).toEqual([]);
    const broken = setup({ [DATA_KEY]: '{x' }, { seed });
    expect(broken.s().tasks).toEqual([]);
    expect(broken.storage.getItem(DATA_KEY)).toBe('{x');
  });

  it('IO-09: Clear sample data keeps user items and is undoable', () => {
    const { s } = setup({}, { seed });
    s().addTask({ title: 'mine' });
    s().clearSampleData();
    expect(s().tasks.map((t) => t.title)).toEqual(['mine']);
    expect(s().categories).toEqual([]);
    expect(s().scheduleEntries).toEqual([]);
    s().undo();
    expect(s().tasks.some((t) => t.isSample)).toBe(true);
  });
});

describe('corrupt data (DATA-16)', () => {
  it('DATA-16: raw data is readable for export and Reset overwrites it', () => {
    const { s, storage } = setup({ [DATA_KEY]: '{x' });
    expect(s().loadError).not.toBeNull();
    expect(s().readRawData()).toBe('{x');
    s().resetData();
    expect(s().loadError).toBeNull();
    expect(JSON.parse(storage.getItem(DATA_KEY)!)).toEqual({
      schemaVersion: 1,
      categories: [],
      tasks: [],
      scheduleEntries: [],
    });
    s().addTask({ title: 'after reset' });
    expect(JSON.parse(storage.getItem(DATA_KEY)!).tasks).toHaveLength(1);
  });
});

describe('storage errors (DATA-17)', () => {
  it('DATA-17: a QuotaExceededError is caught and reported; the next good write clears it', () => {
    const onSaveResult = vi.fn();
    const { s, storage } = setup({}, { onSaveResult });
    const realSetItem = storage.setItem.bind(storage);
    const spy = vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw quotaError();
    });
    expect(() => s().addTask({ title: 'kept in memory' })).not.toThrow();
    expect(s().tasks.map((t) => t.title)).toEqual(['kept in memory']);
    expect(onSaveResult).toHaveBeenLastCalledWith(false);
    spy.mockImplementation(realSetItem);
    s().addTask({ title: 'saved' });
    expect(onSaveResult).toHaveBeenLastCalledWith(true);
    expect(JSON.parse(storage.getItem(DATA_KEY)!).tasks).toHaveLength(2);
  });

  it('DATA-17: the save status store flips only on change', () => {
    const st = useSaveStatusStore;
    st.getState().setSaveResult(false);
    expect(st.getState().saveError).toBe(true);
    st.getState().setSaveResult(false);
    expect(st.getState().saveError).toBe(true);
    st.getState().setSaveResult(true);
    expect(st.getState().saveError).toBe(false);
  });

  it('DATA-17: a failed UI-store write never throws', () => {
    const storage = createMemoryStorage();
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw quotaError();
    });
    const ui = createUiStore(storage);
    expect(() => ui.getState().toggleGrid()).not.toThrow();
    expect(ui.getState().gridVisible).toBe(false);
  });
});

describe('multiple tabs (IO-11, UNDO-04)', () => {
  it('IO-11: a storage event for blockweek:data rehydrates and clears the undo history', () => {
    const { s, storage, store } = setup();
    s().addTask({ title: 'mine' });
    expect(s().canUndo).toBe(true);
    const target = new EventTarget();
    const stop = listenToOtherTabs(store, target as unknown as Window);

    // Another tab writes.
    storage.setItem(
      DATA_KEY,
      JSON.stringify({
        schemaVersion: 1,
        categories: [],
        tasks: [makeTask({ title: 'theirs' })],
        scheduleEntries: [],
      }),
    );
    target.dispatchEvent(Object.assign(new Event('storage'), { key: DATA_KEY }));
    expect(s().tasks.map((t) => t.title)).toEqual(['theirs']);
    expect(s().canUndo).toBe(false);
    expect(s().canRedo).toBe(false);

    // Other keys are ignored, except the pre-import slot.
    storage.setItem(PRE_IMPORT_KEY, '{}');
    target.dispatchEvent(Object.assign(new Event('storage'), { key: 'blockweek:ui' }));
    expect(s().preImportAvailable).toBe(false);
    target.dispatchEvent(Object.assign(new Event('storage'), { key: PRE_IMPORT_KEY }));
    expect(s().preImportAvailable).toBe(true);

    stop();
    storage.setItem(
      DATA_KEY,
      JSON.stringify({ schemaVersion: 1, categories: [], tasks: [], scheduleEntries: [] }),
    );
    target.dispatchEvent(Object.assign(new Event('storage'), { key: DATA_KEY }));
    expect(s().tasks.map((t) => t.title)).toEqual(['theirs']);
  });

  it('IO-11 / DATA-16: unreadable data from another tab blocks; a valid write lifts it', () => {
    const { s, storage, store } = setup();
    const target = new EventTarget();
    listenToOtherTabs(store, target as unknown as Window);
    storage.setItem(DATA_KEY, '{x');
    target.dispatchEvent(Object.assign(new Event('storage'), { key: DATA_KEY }));
    expect(s().loadError).not.toBeNull();
    s().addTask({ title: 'blocked' });
    expect(storage.getItem(DATA_KEY)).toBe('{x');

    storage.setItem(
      DATA_KEY,
      JSON.stringify({ schemaVersion: 1, categories: [], tasks: [], scheduleEntries: [] }),
    );
    target.dispatchEvent(Object.assign(new Event('storage'), { key: DATA_KEY }));
    expect(s().loadError).toBeNull();
  });
});
