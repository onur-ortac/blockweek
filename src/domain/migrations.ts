// DATA-15: chain of pure migrations, then Zod validation. IO-06: newer versions are rejected.
import { sequentialKeys } from './order';
import { CURRENT_SCHEMA_VERSION, dataStateSchema, type DataState } from './schema';

export type Migration = (state: Record<string, unknown>) => Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const field = (r: Record<string, unknown>, key: string): string =>
  typeof r[key] === 'string' ? r[key] : '';

/**
 * SUB-01 migration order inside a task: date, then All-Day first, then start
 * time, then createdAt. Malformed values sort last; validation rejects them later.
 */
function compareV1Entries(a: Record<string, unknown>, b: Record<string, unknown>): number {
  const ad = field(a, 'date');
  const bd = field(b, 'date');
  if (ad !== bd) return ad < bd ? -1 : 1;
  const am = typeof a.startMinute === 'number' ? a.startMinute : -1;
  const bm = typeof b.startMinute === 'number' ? b.startMinute : -1;
  if (am !== bm) return am - bm;
  const ac = field(a, 'createdAt');
  const bc = field(b, 'createdAt');
  return ac < bc ? -1 : ac > bc ? 1 : 0;
}

/** DATA-15 / DATA-18 / SUB-01: v1 → v2 adds `label`, `weight` and a per-task `order`. */
export function migrateV1toV2(state: Record<string, unknown>): Record<string, unknown> {
  const entries = Array.isArray(state.scheduleEntries) ? state.scheduleEntries : [];
  const byTask = new Map<string, Record<string, unknown>[]>();
  for (const e of entries) {
    if (!isRecord(e)) continue;
    const taskId = field(e, 'taskId');
    const list = byTask.get(taskId);
    if (list) list.push(e);
    else byTask.set(taskId, [e]);
  }
  const orderOf = new Map<Record<string, unknown>, string>();
  for (const list of byTask.values()) {
    const sorted = [...list].sort(compareV1Entries);
    const keys = sequentialKeys(sorted.length);
    sorted.forEach((e, i) => orderOf.set(e, keys[i]!));
  }
  return {
    ...state,
    scheduleEntries: entries.map((e) =>
      isRecord(e) ? { ...e, label: null, weight: null, order: orderOf.get(e) } : e,
    ),
  };
}

/** `migrations[n]` turns a version-n state into a version-(n+1) state. v1 is the baseline. */
export const migrations: Readonly<Record<number, Migration>> = { 1: migrateV1toV2 };

export type LoadResult =
  | { ok: true; data: DataState; migrated: boolean }
  | { ok: false; reason: 'invalid' | 'newer-version'; message: string };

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
