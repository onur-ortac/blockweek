// IO-09 / SHOW-01: demo data for the first run, in the active language, and clearing it.
import { translate, type Lang, type MessageKey } from '../i18n/core';
import { addDays, isBefore, minuteOfDay, toISODate, weekStart } from './dates';
import * as ev from './events';
import type { CategoryColor, DataContent, Priority } from './schema';

type Text = MessageKey;

interface SampleBlock {
  /** 0 = Monday … 6 = Sunday */
  day: number | null;
  /** `null` = All-Day */
  start: number | null;
  duration: number;
  label?: Text;
  weight?: number;
  /** SHOW-01: ticked whatever the time, so the demo always shows this status. */
  done?: boolean;
}

interface SampleTask {
  title: Text;
  category: number;
  priority?: Priority;
  estimatedMinutes?: number;
  notes?: Text;
  tags?: Text[];
  deferred?: boolean;
  blocks?: SampleBlock[];
}

const CATEGORIES: { name: Text; color: CategoryColor }[] = [
  { name: 'sample.cat.school', color: 'sky' },
  { name: 'sample.cat.sideProject', color: 'fuchsia' },
  { name: 'sample.cat.personal', color: 'lime' },
];

const h = (hour: number, minute = 0) => hour * 60 + minute;

/**
 * SHOW-01: a student with an exam and a side project. Listed in display order
 * (first = top of the list): one In progress task with labelled and weighted
 * subtasks, one Done, one Deferred, one Backlog, one All-Day item.
 */
const TASKS: SampleTask[] = [
  {
    title: 'sample.task.study',
    category: 0,
    priority: 'very-high',
    estimatedMinutes: 120,
    notes: 'sample.task.studyNotes',
    tags: ['sample.tag.exam'],
    blocks: [
      { day: 0, start: h(10), duration: 120, label: 'sample.sub.graphs', weight: 40, done: true },
      { day: 2, start: h(10), duration: 120, label: 'sample.sub.dp', weight: 40 },
      { day: 3, start: h(10), duration: 120, label: 'sample.sub.pastExams', weight: 20 },
    ],
  },
  {
    title: 'sample.task.exam',
    category: 0,
    priority: 'high',
    tags: ['sample.tag.exam'],
    blocks: [{ day: 4, start: null, duration: 60 }],
  },
  {
    title: 'sample.task.darkMode',
    category: 1,
    priority: 'medium',
    estimatedMinutes: 90,
    blocks: [
      { day: 1, start: h(20), duration: 90 },
      { day: 3, start: h(20), duration: 90 },
      // Unscheduled (SUB-02), so the task is still In progress late in the week.
      { day: null, start: null, duration: 60, label: 'sample.sub.ship' },
    ],
  },
  { title: 'sample.task.portfolio', category: 1, priority: 'low' },
  {
    title: 'sample.task.internship',
    category: 0,
    priority: 'high',
    blocks: [{ day: 0, start: h(9), duration: 30, done: true }],
  },
  {
    title: 'sample.task.gym',
    category: 2,
    blocks: [
      { day: 1, start: h(18), duration: 60 },
      { day: 3, start: h(18), duration: 60 },
    ],
  },
  {
    title: 'sample.task.tidy',
    category: 2,
    priority: 'low',
    deferred: true,
    blocks: [{ day: 5, start: h(11), duration: 60 }],
  },
  {
    title: 'sample.task.planWeek',
    category: 2,
    priority: 'medium',
    blocks: [{ day: 6, start: h(20), duration: 30 }],
  },
];

/**
 * IO-09 / SHOW-01: sample categories, tasks and blocks in the week of `now`,
 * all with `isSample: true`, written in `lang` and never re-translated
 * (I18N-06). Blocks that have already ended are ticked, so the demo starts
 * without overdue items.
 */
export function buildSampleData(
  now: Date,
  makeId: ev.IdFactory = ev.newId,
  lang: Lang = 'en',
): DataContent {
  const tx = (key: Text) => translate(lang, key);
  const today = toISODate(now);
  const monday = weekStart(today);
  let data: DataContent = { categories: [], tasks: [], scheduleEntries: [] };
  const categoryIds = CATEGORIES.map((c) => {
    const id = makeId();
    data = ev.addCategory(data, { name: tx(c.name), color: c.color, isSample: true }, id);
    return id;
  });
  // addTask puts new tasks first (LIST-13), so add in reverse display order.
  for (const t of [...TASKS].reverse()) {
    const taskId = makeId();
    data = ev.addTask(
      data,
      {
        title: tx(t.title),
        categoryId: categoryIds[t.category] ?? null,
        priority: t.priority ?? null,
        estimatedMinutes: t.estimatedMinutes ?? null,
        notes: t.notes ? tx(t.notes) : '',
        tags: (t.tags ?? []).map(tx),
        isSample: true,
      },
      now,
      taskId,
    );
    for (const b of t.blocks ?? []) {
      const entryId = makeId();
      const date = b.day === null ? null : addDays(monday, b.day);
      data = ev.createEntry(
        data,
        {
          taskId,
          date,
          startMinute: b.start,
          duration: b.duration,
          label: b.label ? tx(b.label) : null,
        },
        now,
        entryId,
      );
      if (b.weight !== undefined) data = ev.setEntryWeight(data, entryId, b.weight);
      const ended =
        date !== null &&
        !t.deferred &&
        (isBefore(date, today) ||
          (date === today && b.start !== null && b.start + b.duration <= minuteOfDay(now)));
      if (b.done || ended) data = ev.tickEntry(data, entryId, now);
    }
    if (t.deferred) data = ev.deferTask(data, taskId, now);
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
