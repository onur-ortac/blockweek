import { describe, expect, it } from 'vitest';
import { at, makeCategory, makeData, makeEntry, makeTask, makeV1Entry } from '../test/fixtures';
import {
  buildExportFile,
  exportFileName,
  formatSummary,
  importedMessage,
  parseImportFile,
  serializeExportFile,
  summarize,
  toDataState,
} from './io';
import { CURRENT_SCHEMA_VERSION, dataStateSchema } from './schema';

const now = at('2026-10-21', '09:30');
const data = makeData({
  categories: [makeCategory()],
  tasks: [makeTask({ categoryId: 'c1' }), makeTask({ id: 't2', title: 'Other' })],
  scheduleEntries: [makeEntry(), makeEntry({ id: 'e2' }), makeEntry({ id: 'e3', taskId: 't2' })],
});
const file = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ ...buildExportFile(data, now), ...overrides });

describe('export', () => {
  it('IO-01: the file wraps the data with app, schemaVersion and exportedAt', () => {
    const f = buildExportFile(data, now);
    expect(f).toEqual({
      app: 'blockweek',
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: now.toISOString(),
      data: {
        categories: data.categories,
        tasks: data.tasks,
        scheduleEntries: data.scheduleEntries,
      },
    });
  });

  it('IO-01: only the data store content is exported (DATA-01)', () => {
    const withExtras = { ...data, history: { past: [] }, gridVisible: true } as typeof data;
    expect(Object.keys(buildExportFile(withExtras, now).data).sort()).toEqual([
      'categories',
      'scheduleEntries',
      'tasks',
    ]);
  });

  it('IO-01: file name uses the local date', () => {
    expect(exportFileName(at('2026-10-21', '23:59'))).toBe('blockweek-backup-2026-10-21.json');
  });

  it('IO-01 / IO-02: an exported file imports back unchanged', () => {
    const r = parseImportFile(serializeExportFile(buildExportFile(data, now)));
    expect(r).toEqual({ ok: true, data, summary: summarize(data), migrated: false });
  });
});

describe('import', () => {
  it('IO-02: rejects text that is not JSON', () => {
    expect(parseImportFile('{oops')).toMatchObject({ ok: false, error: 'not-json' });
  });

  it('IO-02: rejects JSON that is not a Blockweek export', () => {
    expect(parseImportFile('[]')).toMatchObject({ ok: false, error: 'not-blockweek' });
    expect(parseImportFile(file({ app: 'other' }))).toMatchObject({
      ok: false,
      error: 'not-blockweek',
    });
    expect(parseImportFile(file({ data: null }))).toMatchObject({
      ok: false,
      error: 'not-blockweek',
    });
    // A raw data store (no envelope) is not an export file.
    expect(parseImportFile(JSON.stringify(toDataState(data)))).toMatchObject({
      ok: false,
      error: 'not-blockweek',
    });
  });

  it('IO-02: rejects data that fails validation (DATA-15)', () => {
    const bad = { ...data, scheduleEntries: [makeEntry({ taskId: 'missing' })] };
    expect(parseImportFile(file({ data: bad }))).toMatchObject({ ok: false, error: 'invalid' });
    expect(parseImportFile(file({ data: { ...data, tasks: 'x' } }))).toMatchObject({
      ok: false,
      error: 'invalid',
    });
    expect(parseImportFile(file({ schemaVersion: undefined }))).toMatchObject({
      ok: false,
      error: 'invalid',
    });
  });

  it('IO-06: a newer schemaVersion is rejected with a clear message', () => {
    const r = parseImportFile(file({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 }));
    expect(r).toMatchObject({ ok: false, error: 'newer-version' });
    if (!r.ok) expect(r.message).toMatch(/newer version of Blockweek/);
  });

  it('IO-04: the imported data is exactly the file content (no extra keys)', () => {
    const r = parseImportFile(file({ data: { ...data, junk: 1 } }));
    expect(r.ok && Object.keys(r.data).sort()).toEqual(['categories', 'scheduleEntries', 'tasks']);
  });
});

describe('summary', () => {
  it('IO-03: summary counts tasks, blocks and categories', () => {
    expect(summarize(data)).toEqual({ tasks: 2, blocks: 3, categories: 1 });
    expect(formatSummary({ tasks: 14, blocks: 38, categories: 4 })).toBe(
      '14 tasks, 38 blocks, 4 categories',
    );
    expect(formatSummary({ tasks: 1, blocks: 1, categories: 1 })).toBe(
      '1 task, 1 block, 1 category',
    );
  });

  it('IO-05: import toast text', () => {
    expect(importedMessage({ tasks: 14, blocks: 0, categories: 0 })).toBe('Imported 14 tasks');
    expect(importedMessage({ tasks: 1, blocks: 0, categories: 0 })).toBe('Imported 1 task');
  });

  it('IO-07: the pre-import snapshot is a valid data state', () => {
    expect(dataStateSchema.safeParse(toDataState(data)).success).toBe(true);
  });

  it('IO-02 / DATA-15: a v1 export file still imports, migrated to v2', () => {
    const raw = JSON.stringify({
      app: 'blockweek',
      schemaVersion: 1,
      exportedAt: '2026-12-01T10:00:00.000Z',
      data: { categories: [], tasks: [makeTask()], scheduleEntries: [makeV1Entry()] },
    });
    const r = parseImportFile(raw);
    expect(r).toMatchObject({ ok: true, migrated: true, summary: { tasks: 1, blocks: 1 } });
    if (!r.ok) return;
    expect(r.data.scheduleEntries[0]).toMatchObject({ label: null, weight: null });
    expect(r.data.scheduleEntries[0]!.order).not.toBe('');
  });
});
