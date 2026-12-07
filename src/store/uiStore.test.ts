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
});
