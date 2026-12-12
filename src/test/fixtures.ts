// Test-only builders for domain records.
import type { Category, DataContent, ScheduleEntry, Task } from '../domain/schema';

/** Local wall-clock time (the test runner's TZ). */
export const at = (date: string, time = '00:00', seconds = 0): Date => {
  const [y, mo, d] = date.split('-').map(Number) as [number, number, number];
  const [h, mi] = time.split(':').map(Number) as [number, number];
  return new Date(y, mo - 1, d, h, mi, seconds);
};

export const T0 = '2026-01-01T00:00:00.000Z';

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Task',
    categoryId: null,
    priority: null,
    dueDate: null,
    estimatedMinutes: null,
    notes: '',
    tags: [],
    order: 'a0',
    createdAt: T0,
    completedAt: null,
    deferredAt: null,
    deferredUntil: null,
    archivedAt: null,
    isSample: false,
    ...overrides,
  };
}

export function makeEntry(overrides: Partial<ScheduleEntry> = {}): ScheduleEntry {
  return {
    id: 'e1',
    taskId: 't1',
    date: '2026-10-19',
    startMinute: 600,
    duration: 60,
    completedAt: null,
    startedAt: null,
    actualMinutes: null,
    createdAt: T0,
    seriesId: null,
    label: null,
    order: 'a0',
    weight: null,
    ...overrides,
  };
}

/** A schemaVersion 1 entry, as stored before label, order and weight existed. */
export function makeV1Entry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const v2Only = new Set(['label', 'order', 'weight']);
  const entry = Object.fromEntries(Object.entries(makeEntry()).filter(([k]) => !v2Only.has(k)));
  return { ...entry, ...overrides };
}

export function makeCategory(overrides: Partial<Category> = {}): Category {
  return { id: 'c1', name: 'Work', color: 'sky', order: 'a0', isSample: false, ...overrides };
}

export function makeData(overrides: Partial<DataContent> = {}): DataContent {
  return { categories: [], tasks: [], scheduleEntries: [], ...overrides };
}

export function idSequence(prefix = 'id'): () => string {
  let n = 0;
  return () => `${prefix}${++n}`;
}
