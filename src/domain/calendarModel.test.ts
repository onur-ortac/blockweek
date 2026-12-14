import { describe, expect, it } from 'vitest';
import {
  GRID_HEIGHT_PX,
  HOUR_PX,
  buildWeekModel,
  chipTime,
  describeCopy,
  initialScrollTop,
  isAfterDue,
  isShortBlock,
  nowLineTop,
  sameBlock,
  sameDay,
} from './calendarModel';
import { at, makeCategory, makeData, makeEntry, makeTask } from '../test/fixtures';

const WEEK = '2026-10-19';

describe('CAL-10: archived tasks are hidden', () => {
  it('drops blocks of archived tasks and of unknown tasks, keeps deferred and done ones', () => {
    const data = makeData({
      tasks: [
        makeTask({ id: 'live' }),
        makeTask({ id: 'arch', archivedAt: '2026-10-01T00:00:00.000Z' }),
        makeTask({ id: 'def', deferredAt: '2026-10-01T00:00:00.000Z' }),
        makeTask({ id: 'done', completedAt: null }),
      ],
      scheduleEntries: [
        makeEntry({ id: 'a', taskId: 'live' }),
        makeEntry({ id: 'b', taskId: 'arch' }),
        makeEntry({ id: 'c', taskId: 'def' }),
        makeEntry({ id: 'd', taskId: 'ghost' }),
        makeEntry({ id: 'e', taskId: 'done', completedAt: '2026-10-19T10:00:00.000Z' }),
      ],
    });
    const mon = buildWeekModel(data, WEEK)[0]!;
    expect(mon.chips.map((b) => b.entry.id).sort()).toEqual(['a', 'c', 'e']);
  });
});

describe('CAL-01: week model', () => {
  it('has seven days Mon–Sun and only the displayed week’s entries', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ id: 'in', date: '2026-10-25' }),
        makeEntry({ id: 'before', date: '2026-10-18' }),
        makeEntry({ id: 'after', date: '2026-10-26' }),
      ],
    });
    const days = buildWeekModel(data, WEEK);
    expect(days.map((d) => d.date)).toEqual([
      '2026-10-19',
      '2026-10-20',
      '2026-10-21',
      '2026-10-22',
      '2026-10-23',
      '2026-10-24',
      '2026-10-25',
    ]);
    expect(days.flatMap((d) => d.chips.map((b) => b.entry.id))).toEqual(['in']);
  });

  it('attaches the category and leaves it null for Uncategorized', () => {
    const data = makeData({
      categories: [makeCategory({ id: 'c1' })],
      tasks: [makeTask({ id: 't1', categoryId: 'c1' }), makeTask({ id: 't2' })],
      scheduleEntries: [
        makeEntry({ id: 'a', taskId: 't1' }),
        makeEntry({ id: 'b', taskId: 't2', startMinute: 900 }),
      ],
    });
    const [a, b] = buildWeekModel(data, WEEK)[0]!.chips;
    expect(a!.category?.id).toBe('c1');
    expect(b!.category).toBeNull();
  });
});

describe('CAL-07: chip order', () => {
  it('All-Day first by createdAt, then timed by start then createdAt', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ id: 'late', startMinute: 900, createdAt: '2026-01-01T00:00:00.000Z' }),
        makeEntry({ id: 'early', startMinute: 540, createdAt: '2026-01-03T00:00:00.000Z' }),
        makeEntry({ id: 'ad2', startMinute: null, createdAt: '2026-01-02T00:00:00.000Z' }),
        makeEntry({ id: 'ad1', startMinute: null, createdAt: '2026-01-01T00:00:00.000Z' }),
      ],
    });
    const day = buildWeekModel(data, WEEK)[0]!;
    expect(day.chips.map((b) => b.entry.id)).toEqual(['ad1', 'ad2', 'early', 'late']);
    expect(day.allDay.map((b) => b.entry.id)).toEqual(['ad1', 'ad2']);
    expect(day.timed.map((b) => b.entry.id)).toEqual(['early', 'late']);
  });
});

describe('CAL-05: overlap slots in the day model', () => {
  it('overlapping blocks share columns, All-Day blocks get none', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ id: 'a', startMinute: 600, duration: 60 }),
        makeEntry({ id: 'b', startMinute: 630, duration: 60 }),
        makeEntry({ id: 'c', startMinute: null }),
      ],
    });
    const day = buildWeekModel(data, WEEK)[0]!;
    expect(day.slots.get('a')).toEqual({ column: 0, columns: 2, span: 1 });
    expect(day.slots.get('b')).toEqual({ column: 1, columns: 2, span: 1 });
    expect(day.slots.has('c')).toBe(false);
  });
});

describe('CAL-09: after due date', () => {
  it('flags blocks dated after the due date only', () => {
    const task = makeTask({ dueDate: '2026-10-20' });
    expect(isAfterDue({ date: '2026-10-21' }, task)).toBe(true);
    expect(isAfterDue({ date: '2026-10-20' }, task)).toBe(false);
    expect(isAfterDue({ date: '2026-10-21' }, makeTask())).toBe(false);
  });

  it('is part of the day model', () => {
    const data = makeData({
      tasks: [makeTask({ dueDate: '2026-10-19' })],
      scheduleEntries: [makeEntry({ id: 'a', date: '2026-10-20' })],
    });
    expect(buildWeekModel(data, WEEK)[1]!.chips[0]!.afterDue).toBe(true);
  });
});

describe('CAL-08: short blocks', () => {
  it('15 and 30 minutes are short, 45 is not', () => {
    expect(isShortBlock(15)).toBe(true);
    expect(isShortBlock(30)).toBe(true);
    expect(isShortBlock(45)).toBe(false);
  });
});

describe('CAL-03 / CAL-04: geometry', () => {
  it('scrolls to 07:00 and the grid is 24 hours', () => {
    expect(initialScrollTop()).toBe(7 * HOUR_PX);
    expect(GRID_HEIGHT_PX).toBe(24 * HOUR_PX);
  });

  it('the now line sits at the wall-clock minute', () => {
    expect(nowLineTop(at('2026-10-19', '00:00'))).toBe(0);
    expect(nowLineTop(at('2026-10-19', '12:00'))).toBe(12 * HOUR_PX);
    expect(nowLineTop(at('2026-10-19', '23:59'))).toBeCloseTo((23 * 60 + 59) * (HOUR_PX / 60));
  });
});

describe('CAL-06: chips', () => {
  it('timed chips show their time range, All-Day chips none', () => {
    expect(chipTime({ startMinute: 870, duration: 60 })).toBe('14:30–15:30');
    expect(chipTime({ startMinute: null, duration: 60 })).toBeNull();
  });
});

describe('PERF-02: unchanged days are detected', () => {
  const base = makeData({
    tasks: [makeTask()],
    scheduleEntries: [
      makeEntry({ id: 'a', date: '2026-10-19' }),
      makeEntry({ id: 'b', date: '2026-10-20' }),
    ],
  });

  it('a day is the same when its records are the same objects', () => {
    const prev = buildWeekModel(base, WEEK);
    const changed = {
      ...base,
      scheduleEntries: [base.scheduleEntries[0]!, { ...base.scheduleEntries[1]!, duration: 90 }],
    };
    const next = buildWeekModel(changed, WEEK);
    expect(sameDay(prev[0]!, next[0]!)).toBe(true);
    expect(sameDay(prev[1]!, next[1]!)).toBe(false);
    expect(sameDay(prev[2]!, next[2]!)).toBe(true);
  });

  it('sameBlock compares the underlying records', () => {
    const [a] = buildWeekModel(base, WEEK)[0]!.chips;
    const [b] = buildWeekModel(base, WEEK)[0]!.chips;
    expect(sameBlock(a!, b!)).toBe(true);
    expect(sameBlock(a!, { ...b!, afterDue: true })).toBe(false);
  });
});

describe('WEEK-06: copy toast text', () => {
  it('states counts', () => {
    expect(describeCopy({ copied: 12, skipped: 2 })).toBe('Copied 12 blocks, skipped 2 duplicates');
    expect(describeCopy({ copied: 1, skipped: 0 })).toBe('Copied 1 block');
    expect(describeCopy({ copied: 0, skipped: 1 })).toBe('Nothing copied, skipped 1 duplicate');
  });
});

describe('SUB-01 / CAL-18: numbers on blocks', () => {
  it('each block carries its subtask number; handed-off tasks have none', () => {
    const data = makeData({
      tasks: [
        makeTask({ id: 'a', order: 'a1' }),
        makeTask({ id: 'old', order: 'a0', completedAt: '2026-01-01T00:00:00.000Z' }),
        makeTask({ id: 'b', order: 'a2' }),
      ],
      scheduleEntries: [
        makeEntry({ id: 'a2', taskId: 'a', order: 'a5', label: 'HW2' }),
        makeEntry({ id: 'a1', taskId: 'a', order: 'a1', date: null, startMinute: null }),
        makeEntry({ id: 'b1', taskId: 'b', startMinute: 700 }),
      ],
    });
    const blocks = buildWeekModel(data, '2026-10-19').flatMap((d) => d.chips);
    expect(Object.fromEntries(blocks.map((b) => [b.entry.id, b.number]))).toEqual({
      a2: '1.2',
      b1: '2.1',
    });
  });
});
