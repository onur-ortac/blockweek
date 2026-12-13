import { describe, expect, it } from 'vitest';
import { at, idSequence, makeEntry, makeTask } from '../test/fixtures';
import { createDataStore } from './dataStore';
import { createMemoryStorage, DATA_KEY } from './storage';

const now = at('2026-10-21', '12:00');

function setup(initial: Record<string, string> = {}) {
  const storage = createMemoryStorage(initial);
  const store = createDataStore({ storage, now: () => now, makeId: idSequence('id') });
  return { storage, store, s: () => store.getState() };
}

describe('data store', () => {
  it('DATA-02: persists the data state under blockweek:data', () => {
    const { storage, s } = setup();
    s().addTask({ title: 'Write spec' });
    const saved = JSON.parse(storage.getItem(DATA_KEY)!);
    expect(saved).toMatchObject({ schemaVersion: 2, tasks: [{ id: 'id1', title: 'Write spec' }] });
    expect(Object.keys(saved).sort()).toEqual([
      'categories',
      'scheduleEntries',
      'schemaVersion',
      'tasks',
    ]);
  });

  it('DATA-03: derived state and history are never persisted', () => {
    const { storage, s } = setup();
    const t = s().addTask({ title: 'a' });
    s().createEntry({ taskId: t, date: '2026-10-21', startMinute: 600 });
    s().tickEntry('id2');
    const raw = storage.getItem(DATA_KEY)!;
    expect(raw).not.toMatch(/history|status|progress|canUndo|loadError/);
  });

  it('DATA-15: rehydrates a valid stored state', () => {
    const data = {
      schemaVersion: 1,
      categories: [],
      tasks: [makeTask()],
      scheduleEntries: [makeEntry()],
    };
    const { s } = setup({ [DATA_KEY]: JSON.stringify(data) });
    expect(s().tasks).toEqual(data.tasks);
    expect(s().scheduleEntries).toEqual(data.scheduleEntries);
    expect(s().loadError).toBeNull();
  });

  it('DATA-16: invalid stored data is reported and never overwritten', () => {
    const raw = '{"schemaVersion":1,"tasks":"broken"}';
    const { storage, s } = setup({ [DATA_KEY]: raw });
    expect(s().loadError).toMatchObject({ ok: false, reason: 'invalid' });
    s().addTask({ title: 'new' });
    expect(storage.getItem(DATA_KEY)).toBe(raw);
  });

  it('IO-06: a newer schemaVersion in storage is reported and kept', () => {
    const raw = JSON.stringify({
      schemaVersion: 99,
      categories: [],
      tasks: [],
      scheduleEntries: [],
    });
    const { storage, s } = setup({ [DATA_KEY]: raw });
    expect(s().loadError).toMatchObject({ reason: 'newer-version' });
    s().addTask({ title: 'new' });
    expect(storage.getItem(DATA_KEY)).toBe(raw);
  });
});

describe('data store undo', () => {
  it('UNDO-01: every mutation is undoable and redoable', () => {
    const { s } = setup();
    const t = s().addTask({ title: 'a' });
    s().createEntry({ taskId: t, date: '2026-10-21', startMinute: 600 });
    expect(s().canUndo).toBe(true);
    expect(s().undo()).toBe(true);
    expect(s().scheduleEntries).toEqual([]);
    expect(s().undo()).toBe(true);
    expect(s().tasks).toEqual([]);
    expect(s().canUndo).toBe(false);
    expect(s().redo()).toBe(true);
    expect(s().redo()).toBe(true);
    expect(s().scheduleEntries).toHaveLength(1);
    expect(s().canRedo).toBe(false);
  });

  it('UNDO-01: undo is persisted like any other change', () => {
    const { storage, s } = setup();
    s().addTask({ title: 'a' });
    s().undo();
    expect(JSON.parse(storage.getItem(DATA_KEY)!).tasks).toEqual([]);
  });

  it('UNDO-01: a no-op mutation does not create a step', () => {
    const { s } = setup();
    s().deleteTask('missing');
    s().tickEntry('missing');
    expect(s().canUndo).toBe(false);
  });

  it('UNDO-01: keeps at most 20 steps', () => {
    const { s } = setup();
    for (let i = 0; i < 25; i++) s().addTask({ title: `t${i}` });
    let undone = 0;
    while (s().undo()) undone++;
    expect(undone).toBe(20);
    expect(s().tasks).toHaveLength(5);
  });

  it('UNDO-02: a new mutation clears redo', () => {
    const { s } = setup();
    s().addTask({ title: 'a' });
    s().undo();
    s().addTask({ title: 'b' });
    expect(s().canRedo).toBe(false);
  });

  it('UNDO-03: coalesced edits of one field in one session are one step', () => {
    const { s } = setup();
    const t = s().addTask({ title: '' });
    for (const title of ['H', 'He', 'Hel', 'Hello'])
      s().updateTask(t, { title }, { coalesce: true });
    s().endEditSession();
    s().updateTask(t, { title: 'Hello!' }, { coalesce: true });
    s().undo();
    expect(s().tasks[0]!.title).toBe('Hello');
    s().undo();
    expect(s().tasks[0]!.title).toBe('');
  });

  it('UNDO-04: clearHistory empties both stacks', () => {
    const { s } = setup();
    s().addTask({ title: 'a' });
    s().addTask({ title: 'b' });
    s().undo();
    s().clearHistory();
    expect(s().canUndo).toBe(false);
    expect(s().canRedo).toBe(false);
  });
});

describe('data store actions', () => {
  it('EVT-07: toggleTaskDone returns counts for the toast and is one undo step', () => {
    const { s } = setup();
    const t = s().addTask({ title: 'a' });
    s().createEntry({ taskId: t, date: '2026-10-20', startMinute: 600 });
    s().createEntry({ taskId: t, date: '2026-10-28', startMinute: 600 });
    expect(s().toggleTaskDone(t)).toEqual({
      kind: 'completed-blocks',
      completed: 2,
      inFutureWeeks: 1,
    });
    expect(s().scheduleEntries.every((e) => e.completedAt !== null)).toBe(true);
    s().undo();
    expect(s().scheduleEntries.every((e) => e.completedAt === null)).toBe(true);
  });

  it('EVT-10: undeferTask returns the newly overdue count', () => {
    const { s } = setup();
    const t = s().addTask({ title: 'a' });
    s().createEntry({ taskId: t, date: '2026-10-19', startMinute: 600 });
    s().deferTask(t);
    expect(s().undeferTask(t)).toBe(1);
  });

  it('WEEK-06: copyWeekToNext returns counts', () => {
    const { s } = setup();
    const t = s().addTask({ title: 'a' });
    s().createEntry({ taskId: t, date: '2026-10-22', startMinute: 600 });
    expect(s().copyWeekToNext('2026-10-19')).toEqual({ copied: 1, skipped: 0 });
    expect(s().copyWeekToNext('2026-10-19')).toEqual({ copied: 0, skipped: 1 });
    expect(s().copyEntryToNextWeek('id2')).toEqual({ copied: 0, skipped: 1 });
  });

  it('SYNC-01: createEntry returns the new id; unknown tasks are ignored', () => {
    const { s } = setup();
    const t = s().addTask({ title: 'a' });
    expect(s().createEntry({ taskId: t, date: '2026-10-21', startMinute: null })).toBe('id2');
    expect(s().createEntry({ taskId: 'nope', date: '2026-10-21', startMinute: null })).toBeNull();
  });
});

describe('subtask actions (UNDO-01)', () => {
  function withTask() {
    const ctx = setup();
    const taskId = ctx.s().addTask({ title: 'AutoCAD HW' });
    const a = ctx.s().createEntry({ taskId, date: '2026-10-21', startMinute: 600 })!;
    const b = ctx.s().createEntry({ taskId, date: '2026-10-22', startMinute: 600 })!;
    return { ...ctx, taskId, a, b };
  }

  it('label, weight and subtask order changes are each one undo step', () => {
    const { s, a, b } = withTask();
    const entry = (id: string) => s().scheduleEntries.find((e) => e.id === id)!;
    s().setEntryLabel(a, 'HW1');
    s().setEntryWeight(a, 25);
    s().reorderEntry(b, 0);
    expect(entry(a)).toMatchObject({ label: 'HW1', weight: 25 });
    expect(entry(b).order < entry(a).order).toBe(true);
    s().undo();
    expect(entry(b).order > entry(a).order).toBe(true);
    s().undo();
    expect(entry(a).weight).toBeNull();
    s().undo();
    expect(entry(a).label).toBeNull();
    s().redo();
    expect(entry(a).label).toBe('HW1');
  });

  it('an unchanged label records no undo step', () => {
    const { s, a } = withTask();
    s().setEntryLabel(a, 'HW1');
    const steps = s().history.past.length;
    s().setEntryLabel(a, ' HW1 ');
    expect(s().history.past.length).toBe(steps);
  });

  it('SUB-02: discarding an empty new subtask leaves no trace in the history', () => {
    const { s, taskId } = withTask();
    const steps = s().history.past.length;
    const id = s().addSubtask(taskId)!;
    expect(s().scheduleEntries.find((e) => e.id === id)).toMatchObject({ date: null });
    s().discardNewSubtask(id);
    expect(s().scheduleEntries.some((e) => e.id === id)).toBe(false);
    expect(s().history.past.length).toBe(steps);
  });

  it('SUB-02: a named subtask is not discarded', () => {
    const { s, taskId } = withTask();
    const id = s().addSubtask(taskId)!;
    s().setEntryLabel(id, 'HW3');
    s().discardNewSubtask(id);
    expect(s().scheduleEntries.some((e) => e.id === id)).toBe(true);
  });
});
