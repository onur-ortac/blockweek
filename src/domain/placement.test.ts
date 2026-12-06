import { describe, expect, it } from 'vitest';
import {
  defaultDuration,
  normalizeDuration,
  placeDrop,
  pullBackOverflow,
  resizeDuration,
  snapMinute,
} from './placement';

const PX = 1; // 1 px per minute → 60 px per hour

describe('snapMinute', () => {
  it('DROP-02: snaps pointer y to the 15-min slot under the pointer', () => {
    expect(snapMinute(0, PX)).toBe(0);
    expect(snapMinute(14.9, PX)).toBe(0);
    expect(snapMinute(15, PX)).toBe(15);
    expect(snapMinute(611, PX)).toBe(600);
    expect(snapMinute(629, 2)).toBe(300); // 2 px per minute
  });

  it('DROP-02: clamps to the day', () => {
    expect(snapMinute(-20, PX)).toBe(0);
    expect(snapMinute(1439, PX)).toBe(1425);
    expect(snapMinute(5000, PX)).toBe(1425);
  });
});

describe('durations', () => {
  it('DATA-09: default duration is the estimate rounded up to 15, otherwise 60', () => {
    expect(defaultDuration({ estimatedMinutes: null })).toBe(60);
    expect(defaultDuration({ estimatedMinutes: 20 })).toBe(30);
    expect(defaultDuration({ estimatedMinutes: 90 })).toBe(90);
    expect(defaultDuration({ estimatedMinutes: 5 })).toBe(15);
    expect(defaultDuration({ estimatedMinutes: 3000 })).toBe(1440);
  });

  it('DATA-08: durations are 15–1440 in 15-min steps', () => {
    expect(normalizeDuration(1)).toBe(15);
    expect(normalizeDuration(46)).toBe(60);
    expect(normalizeDuration(2000)).toBe(1440);
  });
});

describe('placeDrop', () => {
  const task = { kind: 'task', duration: 60 } as const;

  it('DROP-04: task on the hour grid → timed at the snapped minute', () => {
    expect(placeDrop(task, { kind: 'grid', date: '2026-10-21', minute: 540 })).toEqual({
      date: '2026-10-21',
      startMinute: 540,
    });
  });

  it('DROP-04: task on the All-Day cell → All-Day', () => {
    expect(placeDrop(task, { kind: 'all-day', date: '2026-10-21' })).toEqual({
      date: '2026-10-21',
      startMinute: null,
    });
  });

  it('DROP-04: grid off, task on a day → All-Day', () => {
    expect(placeDrop(task, { kind: 'day', date: '2026-10-21' })).toEqual({
      date: '2026-10-21',
      startMinute: null,
    });
  });

  it('DROP-06: All-Day block onto the grid becomes timed with its kept duration', () => {
    const entry = { date: '2026-10-20', startMinute: null, duration: 120 };
    expect(
      placeDrop({ kind: 'entry', entry }, { kind: 'grid', date: '2026-10-22', minute: 1380 }),
    ).toEqual({
      date: '2026-10-22',
      startMinute: 1320,
    });
  });

  it('DROP-06: timed block onto an All-Day cell → All-Day', () => {
    const entry = { date: '2026-10-20', startMinute: 600, duration: 60 };
    expect(placeDrop({ kind: 'entry', entry }, { kind: 'all-day', date: '2026-10-20' })).toEqual({
      date: '2026-10-20',
      startMinute: null,
    });
  });

  it('DROP-07: grid off, same day keeps the time', () => {
    const entry = { date: '2026-10-20', startMinute: 600, duration: 60 };
    expect(placeDrop({ kind: 'entry', entry }, { kind: 'day', date: '2026-10-20' })).toEqual({
      date: '2026-10-20',
      startMinute: 600,
    });
  });

  it('DROP-07: grid off, another day → All-Day', () => {
    const entry = { date: '2026-10-20', startMinute: 600, duration: 60 };
    expect(placeDrop({ kind: 'entry', entry }, { kind: 'day', date: '2026-10-21' })).toEqual({
      date: '2026-10-21',
      startMinute: null,
    });
  });

  it('DROP-09: timed drop ending after 24:00 is pulled back, duration kept', () => {
    expect(
      placeDrop({ kind: 'task', duration: 90 }, { kind: 'grid', date: '2026-10-21', minute: 1395 }),
    ).toEqual({
      date: '2026-10-21',
      startMinute: 1350,
    });
    expect(pullBackOverflow(1380, 60)).toBe(1380);
    expect(pullBackOverflow(1425, 1440)).toBe(0);
  });
});

describe('resizeDuration', () => {
  it('CAL-13: snaps to 15 minutes', () => {
    expect(resizeDuration(600, 52)).toBe(45);
    expect(resizeDuration(600, 53)).toBe(60);
  });

  it('CAL-13: minimum 15 minutes', () => {
    expect(resizeDuration(600, 3)).toBe(15);
    expect(resizeDuration(600, -40)).toBe(15);
  });

  it('DROP-09: resize stops at 24:00', () => {
    expect(resizeDuration(1380, 120)).toBe(60);
    expect(resizeDuration(0, 2000)).toBe(1440);
  });
});
