import { describe, expect, it } from 'vitest';
import { makeCategory, makeEntry, makeTask } from '../test/fixtures';
import { loadDataState, loadDataStateFromString, migrateDataState, migrations } from './migrations';
import { CURRENT_SCHEMA_VERSION, dataStateSchema, emptyDataState } from './schema';

const valid = {
  schemaVersion: 1,
  categories: [makeCategory()],
  tasks: [makeTask({ categoryId: 'c1' })],
  scheduleEntries: [makeEntry()],
};

describe('schema', () => {
  it('DATA-15: a valid v1 state passes validation', () => {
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
  it('DATA-15: v1 is the current baseline with no migrations', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(1);
    expect(Object.keys(migrations)).toEqual([]);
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
    expect(loadDataState({ ...valid, schemaVersion: 2 })).toMatchObject({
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
