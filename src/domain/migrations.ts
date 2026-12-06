// DATA-15: chain of pure migrations, then Zod validation. IO-06: newer versions are rejected.
import { CURRENT_SCHEMA_VERSION, dataStateSchema, type DataState } from './schema';

export type Migration = (state: Record<string, unknown>) => Record<string, unknown>;

/** `migrations[n]` turns a version-n state into a version-(n+1) state. v1 is the baseline. */
export const migrations: Readonly<Record<number, Migration>> = {};

export type LoadResult =
  | { ok: true; data: DataState; migrated: boolean }
  | { ok: false; reason: 'invalid' | 'newer-version'; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function migrateDataState(
  input: unknown,
  chain: Readonly<Record<number, Migration>> = migrations,
  targetVersion: number = CURRENT_SCHEMA_VERSION,
): LoadResult {
  if (!isRecord(input)) {
    return { ok: false, reason: 'invalid', message: 'Data is not an object' };
  }
  const version = input.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, reason: 'invalid', message: 'Missing or invalid schemaVersion' };
  }
  if (version > targetVersion) {
    return {
      ok: false,
      reason: 'newer-version',
      message: `Data uses schema version ${version}, this app supports up to ${targetVersion}`,
    };
  }
  let state: Record<string, unknown> = input;
  for (let v = version; v < targetVersion; v++) {
    const step = chain[v];
    if (!step) {
      return { ok: false, reason: 'invalid', message: `No migration from version ${v}` };
    }
    state = { ...step(state), schemaVersion: v + 1 };
  }
  return { ok: true, data: state as DataState, migrated: version !== targetVersion };
}

/** Migrate then validate an already-parsed value. */
export function loadDataState(input: unknown): LoadResult {
  const migrated = migrateDataState(input);
  if (!migrated.ok) return migrated;
  const parsed = dataStateSchema.safeParse(migrated.data);
  if (!parsed.success) {
    return { ok: false, reason: 'invalid', message: parsed.error.message };
  }
  return { ok: true, data: parsed.data, migrated: migrated.migrated };
}

/** Parse a raw localStorage / file string. */
export function loadDataStateFromString(raw: string): LoadResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'invalid', message: 'Not valid JSON' };
  }
  return loadDataState(json);
}
