// IO-09 / IO-10: English demo data for the first run, and clearing it.
import { addDays, isBefore, minuteOfDay, toISODate, weekStart } from './dates';
import * as ev from './events';
import type { CategoryColor, DataContent, Priority } from './schema';

interface SampleTask {
  title: string;
  category: number;
  priority?: Priority;
  estimatedMinutes?: number;
  notes?: string;
  tags?: string[];
  /** `[dayOfWeek 0–6, startMinute | null, duration]` */
  blocks?: [number, number | null, number][];
}

const CATEGORIES: { name: string; color: CategoryColor }[] = [
  { name: 'Work', color: 'sky' },
  { name: 'Personal', color: 'lime' },
  { name: 'Learning', color: 'fuchsia' },
];

/** Listed in display order (first = top of the list). */
const TASKS: SampleTask[] = [
  {
    title: 'Prepare quarterly report',
    category: 0,
    priority: 'high',
    estimatedMinutes: 180,
    tags: ['report'],
    notes: 'Drag a task onto the calendar to plan it. Tick a block when it is done.',
    blocks: [
      [0, 9 * 60, 90],
      [2, 9 * 60, 90],
    ],
  },
  {
    title: 'Team sync',
    category: 0,
    priority: 'medium',
    blocks: [
      [1, 11 * 60, 30],
      [3, 11 * 60, 30],
    ],
  },
  { title: 'Review pull requests', category: 0, estimatedMinutes: 45, blocks: [[4, 14 * 60, 45]] },
  {
    title: 'Gym',
    category: 1,
    blocks: [
      [1, 18 * 60, 60],
      [3, 18 * 60, 60],
    ],
  },
  { title: 'Grocery shopping', category: 1, priority: 'low', blocks: [[5, null, 60]] },
  {
    title: 'Read one chapter',
    category: 2,
    estimatedMinutes: 30,
    tags: ['books'],
    blocks: [[2, 21 * 60, 30]],
  },
  { title: 'Plan next week', category: 2, priority: 'medium' },
];

/**
 * IO-09: sample categories, tasks and blocks in the week of `now`, all with
 * `isSample: true`. Blocks that have already ended are ticked, so the demo
 * starts without overdue items.
 */
export function buildSampleData(now: Date, makeId: ev.IdFactory = ev.newId): DataContent {
  const today = toISODate(now);
  const monday = weekStart(today);
  let data: DataContent = { categories: [], tasks: [], scheduleEntries: [] };
  const categoryIds = CATEGORIES.map((c) => {
    const id = makeId();
    data = ev.addCategory(data, { ...c, isSample: true }, id);
    return id;
  });
  // addTask puts new tasks first (LIST-13), so add in reverse display order.
  for (const t of [...TASKS].reverse()) {
    const taskId = makeId();
    data = ev.addTask(
      data,
      {
        title: t.title,
        categoryId: categoryIds[t.category] ?? null,
        priority: t.priority ?? null,
        estimatedMinutes: t.estimatedMinutes ?? null,
        notes: t.notes ?? '',
        tags: t.tags ?? [],
        isSample: true,
      },
      now,
      taskId,
    );
    for (const [day, startMinute, duration] of t.blocks ?? []) {
      const entryId = makeId();
      const date = addDays(monday, day);
      data = ev.createEntry(data, { taskId, date, startMinute, duration }, now, entryId);
      const ended =
        isBefore(date, today) ||
        (date === today && startMinute !== null && startMinute + duration <= minuteOfDay(now));
      if (ended) data = ev.tickEntry(data, entryId, now);
    }
  }
  return data;
}

export function hasSampleData(data: DataContent): boolean {
  return data.tasks.some((t) => t.isSample) || data.categories.some((c) => c.isSample);
}

/**
 * IO-09: removes only `isSample` items and the entries of sample tasks. A
 * user task left in a sample category becomes Uncategorized (DATA-10).
 */
export function clearSampleData(data: DataContent): DataContent {
  const sampleTaskIds = new Set(data.tasks.filter((t) => t.isSample).map((t) => t.id));
  const sampleCategoryIds = new Set(data.categories.filter((c) => c.isSample).map((c) => c.id));
  if (sampleTaskIds.size === 0 && sampleCategoryIds.size === 0) return data;
  return {
    categories: data.categories.filter((c) => !c.isSample),
    tasks: data.tasks
      .filter((t) => !t.isSample)
      .map((t) =>
        t.categoryId !== null && sampleCategoryIds.has(t.categoryId)
          ? { ...t, categoryId: null }
          : t,
      ),
    scheduleEntries: data.scheduleEntries.filter((e) => !sampleTaskIds.has(e.taskId)),
  };
}
