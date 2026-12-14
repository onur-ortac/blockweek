import { describe, expect, it } from 'vitest';
import { isTourOpen, tourTarget } from './tour';

describe('TOUR-01', () => {
  it('points at quick add, the calendar and a sample block', () => {
    expect([0, 1, 2].map((s) => tourTarget(s as 0 | 1 | 2, false))).toEqual([
      'quick-add',
      'calendar',
      'sample-block',
    ]);
  });
  it('on a phone step 2 points at a task (planned with Schedule…)', () => {
    expect(tourTarget(1, true)).toBe('first-task');
  });
  it('opens on its own only with sample data, or when replayed', () => {
    expect(isTourOpen({ tourDone: false, hasSample: true, replay: false })).toBe(true);
    expect(isTourOpen({ tourDone: false, hasSample: false, replay: false })).toBe(false);
    expect(isTourOpen({ tourDone: false, hasSample: false, replay: true })).toBe(true);
    expect(isTourOpen({ tourDone: true, hasSample: true, replay: false })).toBe(false);
  });
});
