import { describe, expect, it } from 'vitest';
import { at, idSequence, makeCategory, makeData, makeEntry, makeTask } from '../test/fixtures';
import { weekDays } from './dates';
import { buildSampleData, clearSampleData, hasSampleData } from './sample';
import { dataStateSchema } from './schema';
import { taskStatus } from './status';
import { weightedProgress } from './subtasks';

const now = at('2026-10-21', '12:00'); // Wednesday

describe('sample data', () => {
  const sample = buildSampleData(now, idSequence('s'));

  it('IO-09: builds valid demo data, all marked isSample', () => {
    expect(dataStateSchema.safeParse({ schemaVersion: 2, ...sample }).success).toBe(true);
    expect(sample.categories.length).toBeGreaterThan(0);
    expect(sample.tasks.length).toBeGreaterThan(0);
    expect(sample.scheduleEntries.length).toBeGreaterThan(0);
    expect(sample.categories.every((c) => c.isSample)).toBe(true);
    expect(sample.tasks.every((t) => t.isSample)).toBe(true);
    expect(hasSampleData(sample)).toBe(true);
  });

  it('IO-09: blocks are in the current week; only blocks that have ended are ticked', () => {
    const days = weekDays('2026-10-19');
    for (const e of sample.scheduleEntries) {
      // SUB-02: an unscheduled subtask is never ticked by the seed.
      if (e.date === null) {
        expect(e.completedAt).toBeNull();
        continue;
      }
      expect(days).toContain(e.date);
      const endedToday =
        e.date === '2026-10-21' && e.startMinute !== null && e.startMinute + e.duration <= 720;
      expect(e.completedAt !== null).toBe((e.date ?? '') < '2026-10-21' || endedToday);
    }
    // Wednesday 22:00: the 21:00–21:30 block of that day has ended too.
    const late = buildSampleData(at('2026-10-21', '22:00'), idSequence('s'));
    const wed = late.scheduleEntries.filter((e) => e.date === '2026-10-21');
    expect(wed.map((e) => e.completedAt !== null)).toEqual(wed.map(() => true));
    expect(late.scheduleEntries.some((e) => (e.date ?? '') > '2026-10-21' && e.completedAt)).toBe(
      false,
    );
  });

  it('IO-09: clearing removes only sample items and their entries', () => {
    const mine = makeTask({ id: 'mine', categoryId: sample.categories[0]!.id });
    const myCategory = makeCategory({ id: 'cat-mine' });
    const data = {
      categories: [...sample.categories, myCategory],
      tasks: [...sample.tasks, mine],
      scheduleEntries: [...sample.scheduleEntries, makeEntry({ id: 'my-e', taskId: 'mine' })],
    };
    const cleared = clearSampleData(data);
    expect(cleared.categories).toEqual([myCategory]);
    // DATA-10: a user task in a sample category becomes Uncategorized.
    expect(cleared.tasks).toEqual([{ ...mine, categoryId: null }]);
    expect(cleared.scheduleEntries.map((e) => e.id)).toEqual(['my-e']);
    expect(hasSampleData(cleared)).toBe(false);
  });

  it('IO-09: clearing without sample items changes nothing', () => {
    const data = makeData({ tasks: [makeTask()] });
    expect(clearSampleData(data)).toBe(data);
  });

  const statuses = (data: typeof sample, at: Date) =>
    data.tasks.map((t) =>
      taskStatus(
        t,
        data.scheduleEntries.filter((e) => e.taskId === t.id),
        at,
      ),
    );

  it('SHOW-01: 3 categories, 6–8 tasks with mixed statuses and priorities', () => {
    expect(sample.categories).toHaveLength(3);
    expect(sample.tasks.length).toBeGreaterThanOrEqual(6);
    expect(sample.tasks.length).toBeLessThanOrEqual(8);
    const found = statuses(sample, now);
    for (const s of ['in-progress', 'done', 'deferred', 'backlog'] as const) {
      expect(found).toContain(s);
    }
    expect(new Set(sample.tasks.map((t) => t.priority)).size).toBeGreaterThanOrEqual(4);
  });

  it('SHOW-01: the statuses hold on Monday morning and Sunday night too', () => {
    for (const when of [at('2026-10-19', '07:00'), at('2026-10-25', '23:00')]) {
      const found = statuses(buildSampleData(when, idSequence('m')), when);
      for (const s of ['in-progress', 'done', 'deferred', 'backlog'] as const) {
        expect(found).toContain(s);
      }
      expect(found).not.toContain('overdue');
    }
  });

  it('SHOW-01: one task has labelled, weighted subtasks; one All-Day item; several days', () => {
    const weighted = sample.tasks.find((t) => {
      const entries = sample.scheduleEntries.filter((e) => e.taskId === t.id);
      return entries.every((e) => e.label !== null) && weightedProgress(entries) !== null;
    });
    expect(weighted).toBeDefined();
    expect(sample.scheduleEntries.some((e) => e.startMinute === null)).toBe(true);
    expect(new Set(sample.scheduleEntries.map((e) => e.date)).size).toBeGreaterThanOrEqual(5);
  });

  it('SHOW-01 / I18N-06: seeded in the given language', () => {
    const tr = buildSampleData(now, idSequence('t'), 'tr');
    expect(tr.categories.map((c) => c.name)).toEqual(['Okul', 'Yan proje', 'Kişisel']);
    expect(sample.categories.map((c) => c.name)).toEqual(['School', 'Side project', 'Personal']);
    expect(tr.tasks.map((t) => t.id)).toEqual(sample.tasks.map((t) => t.id.replace(/^s/, 't')));
  });
});
