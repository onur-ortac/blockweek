import { describe, expect, it } from 'vitest';
import { at, idSequence, makeCategory, makeData, makeEntry, makeTask } from '../test/fixtures';
import { weekDays } from './dates';
import { buildSampleData, clearSampleData, hasSampleData } from './sample';
import { dataStateSchema } from './schema';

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
});
