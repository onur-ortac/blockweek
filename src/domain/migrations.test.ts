import { describe, expect, it } from 'vitest';
import { makeCategory, makeEntry, makeTask, makeV1Entry } from '../test/fixtures';
import { loadDataState, loadDataStateFromString, migrateDataState, migrations } from './migrations';
import { CURRENT_SCHEMA_VERSION, dataStateSchema, emptyDataState } from './schema';

const valid = {
  schemaVersion: 2,
  categories: [makeCategory()],
  tasks: [makeTask({ categoryId: 'c1' })],
  scheduleEntries: [makeEntry()],
};

describe('schema', () => {
  it('DATA-15: a valid v2 state passes validation', () => {
    expect(dataStateSchema.safeParse(valid).success).toBe(true);
    expect(dataStateSchema.safeParse(emptyDataState()).success).toBe(true);
  });

  it('DATA-08: durations must be 15–1440 and multiples of 15', () => {
    for (const duration of [0, 10, 50, 1455]) {
      const s = { ...valid, scheduleEntries: [makeEntry({ duration })] };
      expect(dataStateSchema.safeParse(s).success).toBe(false);
    }
  });

  it('DATA-06: dates must be YYYY-MM-DD and minutes 0–1439', () => {
    expect(
      dataStateSchema.safeParse({ ...valid, scheduleEntries: [makeEntry({ date: '2026-2-30' })] })
        .success,
    ).toBe(false);
    expect(
      dataStateSchema.safeParse({ ...valid, scheduleEntries: [makeEntry({ startMinute: 1440 })] })
        .success,
    ).toBe(false);
    expect(
      dataStateSchema.safeParse({ ...valid, tasks: [makeTask({ dueDate: '19/10/2026' })] }).success,
    ).toBe(false);
  });

  it('DATA-15: rejects dangling references and duplicate ids', () => {
    expect(
      dataStateSchema.safeParse({ ...valid, scheduleEntries: [makeEntry({ taskId: 'nope' })] })
        .success,
    ).toBe(false);
    expect(
      dataStateSchema.safeParse({ ...valid, tasks: [makeTask({ categoryId: 'nope' })] }).success,
    ).toBe(false);
    expect(
      dataStateSchema.safeParse({ ...valid, scheduleEntries: [makeEntry(), makeEntry()] }).success,
    ).toBe(false);
  });

  it('COLOR-06: category colours are palette keys only', () => {
    const s = { ...valid, categories: [{ ...makeCategory(), color: '#ff0000' }] };
    expect(dataStateSchema.safeParse(s).success).toBe(false);
  });
});

describe('migrations', () => {
  it('DATA-15: v2 is current; a v2 state loads unchanged', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(2);
    expect(Object.keys(migrations)).toEqual(['1']);
    expect(loadDataState(valid)).toEqual({ ok: true, data: valid, migrated: false });
  });

  it('DATA-15: runs the migration chain in order up to the target version', () => {
    const chain = {
      1: (s: Record<string, unknown>) => ({ ...s, steps: ['1→2'] }),
      2: (s: Record<string, unknown>) => ({
        ...s,
        steps: [...((s.steps as string[] | undefined) ?? []), '2→3'],
      }),
    };
    const r = migrateDataState({ schemaVersion: 1 }, chain, 3);
    expect(r).toEqual({
      ok: true,
      migrated: true,
      data: { schemaVersion: 3, steps: ['1→2', '2→3'] },
    });
    expect(migrateDataState({ schemaVersion: 2 }, chain, 3)).toMatchObject({
      ok: true,
      data: { steps: ['2→3'] },
    });
  });

  it('DATA-15: a gap in the chain is an error', () => {
    expect(migrateDataState({ schemaVersion: 1 }, {}, 2)).toMatchObject({
      ok: false,
      reason: 'invalid',
    });
  });

  it('IO-06: a newer schemaVersion is rejected', () => {
    expect(loadDataState({ ...valid, schemaVersion: 3 })).toMatchObject({
      ok: false,
      reason: 'newer-version',
    });
  });

  it('DATA-16: invalid input is reported, not thrown', () => {
    expect(loadDataStateFromString('{not json')).toMatchObject({ ok: false, reason: 'invalid' });
    expect(loadDataState(null)).toMatchObject({ ok: false, reason: 'invalid' });
    expect(loadDataState({ categories: [] })).toMatchObject({ ok: false, reason: 'invalid' });
    expect(loadDataState({ ...valid, tasks: 'x' })).toMatchObject({ ok: false, reason: 'invalid' });
  });
});

const v1Entry = makeV1Entry;

describe('DATA-15 / DATA-18 / SUB-01: v1 → v2 migration', () => {
  const v1 = {
    schemaVersion: 1,
    categories: [],
    tasks: [makeTask({ id: 'a' }), makeTask({ id: 'b', order: 'a1' })],
    scheduleEntries: [
      v1Entry({ id: 'a-wed', taskId: 'a', date: '2026-10-21', startMinute: 540 }),
      v1Entry({ id: 'a-mon-late', taskId: 'a', date: '2026-10-19', startMinute: 900 }),
      v1Entry({ id: 'b-only', taskId: 'b', date: '2026-10-20' }),
      v1Entry({ id: 'a-mon-allday', taskId: 'a', date: '2026-10-19', startMinute: null }),
      v1Entry({
        id: 'a-mon-9-new',
        taskId: 'a',
        date: '2026-10-19',
        startMinute: 540,
        createdAt: '2026-01-02T00:00:00.000Z',
      }),
      v1Entry({ id: 'a-mon-9-old', taskId: 'a', date: '2026-10-19', startMinute: 540 }),
    ],
  };

  it('adds label and weight as null and validates as v2', () => {
    const r = loadDataState(v1);
    expect(r.ok && r.migrated).toBe(true);
    if (!r.ok) return;
    expect(r.data.schemaVersion).toBe(2);
    for (const e of r.data.scheduleEntries) {
      expect(e.label).toBeNull();
      expect(e.weight).toBeNull();
      expect(e.date).not.toBeNull();
    }
  });

  it('orders each task by date, All-Day first, start time, then createdAt', () => {
    const r = loadDataState(v1);
    if (!r.ok) throw new Error(r.message);
    const ofTask = (taskId: string) =>
      [...r.data.scheduleEntries]
        .filter((e) => e.taskId === taskId)
        .sort((x, y) => (x.order < y.order ? -1 : 1))
        .map((e) => e.id);
    expect(ofTask('a')).toEqual([
      'a-mon-allday',
      'a-mon-9-old',
      'a-mon-9-new',
      'a-mon-late',
      'a-wed',
    ]);
    expect(ofTask('b')).toEqual(['b-only']);
  });

  it('keeps the original entry list order and touches nothing else', () => {
    const r = loadDataState(v1);
    if (!r.ok) throw new Error(r.message);
    expect(r.data.scheduleEntries.map((e) => e.id)).toEqual(v1.scheduleEntries.map((e) => e.id));
    expect(r.data.tasks).toEqual(v1.tasks);
  });

  it('migrates an empty v1 state', () => {
    expect(loadDataState({ ...v1, scheduleEntries: [] })).toMatchObject({ ok: true });
  });

  it('a v1 state with unscheduled entries is still rejected (date was required in v1)', () => {
    const bad = { ...v1, scheduleEntries: [v1Entry({ date: null })] };
    expect(loadDataState(bad)).toMatchObject({ ok: false, reason: 'invalid' });
  });
});

describe('v2 schema rules', () => {
  const state = (entry: Record<string, unknown>) => ({
    ...valid,
    scheduleEntries: [{ ...makeEntry(), ...entry }],
  });
  it('SUB-02: date may be null, but then there is no start time', () => {
    expect(dataStateSchema.safeParse(state({ date: null, startMinute: null })).success).toBe(true);
    expect(dataStateSchema.safeParse(state({ date: null, startMinute: 600 })).success).toBe(false);
  });
  it('DATA-18: label is null or 1–80 characters', () => {
    expect(dataStateSchema.safeParse(state({ label: 'HW1' })).success).toBe(true);
    expect(dataStateSchema.safeParse(state({ label: '' })).success).toBe(false);
    expect(dataStateSchema.safeParse(state({ label: 'x'.repeat(81) })).success).toBe(false);
  });
  it('SUB-06: weight is null or a whole number 1–100', () => {
    for (const weight of [1, 50, 100, null]) {
      expect(dataStateSchema.safeParse(state({ weight })).success).toBe(true);
    }
    for (const weight of [0, 101, 12.5]) {
      expect(dataStateSchema.safeParse(state({ weight })).success).toBe(false);
    }
  });
  it('SUB-01: order is required', () => {
    expect(dataStateSchema.safeParse(state({ order: '' })).success).toBe(false);
  });
});
