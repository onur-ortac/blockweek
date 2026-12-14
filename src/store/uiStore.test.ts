import { describe, expect, it } from 'vitest';
import { defaultUiState } from '../domain/schema';
import { createMemoryStorage, UI_KEY } from './storage';
import { createUiStore, parseUiState } from './uiStore';

describe('ui store', () => {
  it('DATA-12: defaults', () => {
    const s = createUiStore(createMemoryStorage()).getState();
    expect(s).toMatchObject(defaultUiState());
    expect(s.gridVisible).toBe(true);
    expect(s.listView).toBe('flat');
    expect(s.sortBy).toBe('manual');
    expect(s.filters.hideDeferred).toBe(false);
    expect(s.completedSectionOpen).toBe(false);
  });

  it('DATA-02: persists under blockweek:ui and rehydrates', () => {
    const storage = createMemoryStorage();
    const a = createUiStore(storage);
    a.getState().toggleGrid();
    a.getState().setFilters({ tags: ['deep'] });
    a.getState().toggleTaskCollapsed('t1');
    const b = createUiStore(storage).getState();
    expect(b.gridVisible).toBe(false);
    expect(b.filters.tags).toEqual(['deep']);
    expect(b.collapsedTaskIds).toEqual(['t1']);
    expect(JSON.parse(storage.getItem(UI_KEY)!).state).not.toHaveProperty('toggleGrid');
  });

  it('DATA-15: a UI state stored before LAYOUT-07 / CAL-17 keeps its values', () => {
    const older: Record<string, unknown> = {
      ...defaultUiState(),
      gridVisible: false,
      lastExportAt: '2026-12-01T10:00:00.000Z',
    };
    delete older.listPanelOpen;
    delete older.blockDetails;
    const parsed = parseUiState(older);
    expect(parsed.gridVisible).toBe(false);
    expect(parsed.lastExportAt).toBe('2026-12-01T10:00:00.000Z');
    expect(parsed.listPanelOpen).toBe(true);
    expect(parsed.blockDetails).toBe(false);
  });

  it('LAYOUT-07 / CAL-17: list panel and block details toggles persist', () => {
    const storage = createMemoryStorage();
    const a = createUiStore(storage);
    a.getState().toggleListPanel();
    a.getState().toggleBlockDetails();
    const b = createUiStore(storage).getState();
    expect(b.listPanelOpen).toBe(false);
    expect(b.blockDetails).toBe(true);
  });

  it('DATA-13: the search query is not part of the UI store', () => {
    expect(Object.keys(defaultUiState())).not.toContain('search');
  });

  it('DATA-15: an invalid stored UI state falls back to defaults', () => {
    expect(parseUiState({ gridVisible: 'yes' })).toEqual(defaultUiState());
    const storage = createMemoryStorage({
      [UI_KEY]: JSON.stringify({ state: { listView: 'kanban' }, version: 1 }),
    });
    expect(createUiStore(storage).getState().listView).toBe('flat');
  });

  it('LIST-11: group and task collapse toggles', () => {
    const s = createUiStore(createMemoryStorage());
    s.getState().toggleGroupCollapsed(null);
    s.getState().toggleGroupCollapsed('c1');
    s.getState().toggleGroupCollapsed(null);
    expect(s.getState().collapsedGroups).toEqual(['c1']);
    s.getState().setFilters({ hideDeferred: true });
    s.getState().clearFilters();
    expect(s.getState().filters.hideDeferred).toBe(false);
  });

  it('CAL-15: expandTask and expandGroup undo a collapse', () => {
    const s = createUiStore(createMemoryStorage());
    s.getState().toggleTaskCollapsed('t1');
    s.getState().toggleGroupCollapsed('c1');
    s.getState().toggleGroupCollapsed(null);
    s.getState().expandTask('t1');
    s.getState().expandGroup('c1');
    s.getState().expandGroup(null);
    expect(s.getState().collapsedTaskIds).toEqual([]);
    expect(s.getState().collapsedGroups).toEqual([]);
    s.getState().expandTask('t1');
    expect(s.getState().collapsedTaskIds).toEqual([]);
  });

  it('PRIO-01 / DATA-12: quickAddPriority defaults to None and persists', () => {
    const storage = createMemoryStorage();
    const a = createUiStore(storage);
    expect(a.getState().quickAddPriority).toBeNull();
    a.getState().setQuickAddPriority('high');
    expect(createUiStore(storage).getState().quickAddPriority).toBe('high');
  });

  it('RESIZE-04: windowSizes defaults to {}, stores and forgets a size per kind', () => {
    const storage = createMemoryStorage();
    const a = createUiStore(storage);
    expect(a.getState().windowSizes).toEqual({});
    a.getState().setWindowSize('details', { width: 400, height: 500 });
    a.getState().setWindowSize('archive', { width: 520, height: 700 });
    a.getState().setWindowSize('archive', null);
    expect(createUiStore(storage).getState().windowSizes).toEqual({
      details: { width: 400, height: 500 },
    });
  });

  it('DATA-15: a UI state stored before M10 loads with the new defaults', () => {
    const older: Record<string, unknown> = { ...defaultUiState(), sortBy: 'priority' };
    delete older.quickAddPriority;
    delete older.windowSizes;
    const parsed = parseUiState(older);
    expect(parsed.sortBy).toBe('priority');
    expect(parsed.quickAddPriority).toBeNull();
    expect(parsed.windowSizes).toEqual({});
  });

  it('DATA-15: an invalid stored window size falls back to defaults', () => {
    const bad = { ...defaultUiState(), windowSizes: { details: { width: -1, height: 'x' } } };
    expect(parseUiState(bad)).toEqual(defaultUiState());
  });

  it('MOB-02 / DATA-15: mobileTab defaults to the calendar, persists, and older states load', () => {
    const storage = createMemoryStorage();
    expect(createUiStore(storage).getState().mobileTab).toBe('calendar');
    createUiStore(storage).getState().setMobileTab('tasks');
    expect(createUiStore(storage).getState().mobileTab).toBe('tasks');
    const older: Record<string, unknown> = { ...defaultUiState(), gridVisible: false };
    delete older.mobileTab;
    const parsed = parseUiState(older);
    expect(parsed.gridVisible).toBe(false);
    expect(parsed.mobileTab).toBe('calendar');
  });

  it('MOB-15 / DATA-15: the desktop hint dismissal persists, and older states load', () => {
    const storage = createMemoryStorage();
    expect(createUiStore(storage).getState().desktopHintDismissed).toBe(false);
    createUiStore(storage).getState().dismissDesktopHint();
    expect(createUiStore(storage).getState().desktopHintDismissed).toBe(true);
    const older: Record<string, unknown> = { ...defaultUiState(), gridVisible: false };
    delete older.desktopHintDismissed;
    const parsed = parseUiState(older);
    expect(parsed.gridVisible).toBe(false);
    expect(parsed.desktopHintDismissed).toBe(false);
  });
});
