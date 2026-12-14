// Section 10: export file format, import parsing and the import summary
// (IO-01 … IO-06). Pure: no storage, no DOM.
import { t } from '../i18n/core';
import { toISODate } from './dates';
import { loadDataState } from './migrations';
import { CURRENT_SCHEMA_VERSION, type DataContent, type DataState } from './schema';

export const EXPORT_APP_ID = 'blockweek';

/** IO-01 */
export interface ExportFile {
  app: typeof EXPORT_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  data: DataContent;
}

/** IO-01 */
export function buildExportFile(data: DataContent, now: Date): ExportFile {
  return {
    app: EXPORT_APP_ID,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    data: {
      categories: data.categories,
      tasks: data.tasks,
      scheduleEntries: data.scheduleEntries,
    },
  };
}

export function serializeExportFile(file: ExportFile): string {
  return `${JSON.stringify(file, null, 2)}\n`;
}

/** IO-01: `blockweek-backup-YYYY-MM-DD.json`, local date. */
export function exportFileName(now: Date): string {
  return `blockweek-backup-${toISODate(now)}.json`;
}

/** DATA-16: name for the raw-data download of an unreadable store. */
export function rawDataFileName(now: Date): string {
  return `blockweek-raw-data-${toISODate(now)}.json`;
}

export interface DataSummary {
  tasks: number;
  blocks: number;
  categories: number;
}

export function summarize(data: DataContent): DataSummary {
  return {
    tasks: data.tasks.length,
    blocks: data.scheduleEntries.length,
    categories: data.categories.length,
  };
}

/** IO-03: "14 tasks, 38 blocks, 4 categories". */
export function formatSummary(s: DataSummary): string {
  return [
    t('count.tasks', { count: s.tasks }),
    t('count.blocks', { count: s.blocks }),
    t('count.categories', { count: s.categories }),
  ].join(', ');
}

/** IO-05: "Imported 14 tasks". */
export function importedMessage(s: DataSummary): string {
  return t('io.imported', { tasks: t('count.tasks', { count: s.tasks }) });
}

export type ImportError = 'not-json' | 'not-blockweek' | 'newer-version' | 'invalid';

export type ImportResult =
  | { ok: true; data: DataContent; summary: DataSummary; migrated: boolean }
  | { ok: false; error: ImportError; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const fail = (error: ImportError, message: string): ImportResult => ({ ok: false, error, message });

/**
 * IO-02 / IO-06: parse an export file. Older schema versions are migrated
 * (DATA-15); anything that does not validate is rejected with a message.
 */
export function parseImportFile(raw: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail('not-json', t('io.notJson'));
  }
  if (!isRecord(json) || json.app !== EXPORT_APP_ID || !isRecord(json.data)) {
    return fail('not-blockweek', t('io.notBlockweek'));
  }
  const loaded = loadDataState({ ...json.data, schemaVersion: json.schemaVersion });
  if (!loaded.ok) {
    if (loaded.reason === 'newer-version') {
      return fail(
        'newer-version',
        t('io.newerVersion', {
          schema: String(json.schemaVersion),
          supported: CURRENT_SCHEMA_VERSION,
        }),
      );
    }
    return fail('invalid', t('io.invalid'));
  }
  const data = toContent(loaded.data);
  return { ok: true, data, summary: summarize(data), migrated: loaded.migrated };
}

export function toContent(state: DataContent): DataContent {
  return {
    categories: state.categories,
    tasks: state.tasks,
    scheduleEntries: state.scheduleEntries,
  };
}

/** IO-07: the pre-import slot stores a plain DataState. */
export function toDataState(data: DataContent): DataState {
  return { schemaVersion: CURRENT_SCHEMA_VERSION, ...toContent(data) };
}
