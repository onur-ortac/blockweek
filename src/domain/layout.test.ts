import { describe, expect, it } from 'vitest';
import { makeEntry } from '../test/fixtures';
import { compareChips, overlapLayout, sortChips } from './layout';

const e = (
  id: string,
  startMinute: number | null,
  duration = 60,
  createdAt = '2026-01-01T00:00:00.000Z',
) => makeEntry({ id, startMinute, duration, createdAt });

describe('overlapLayout', () => {
  it('CAL-05: non-overlapping blocks get the full width', () => {
    const map = overlapLayout([e('a', 540), e('b', 600), e('c', 720)]);
    expect([...map.values()]).toEqual([
      { column: 0, columns: 1, span: 1 },
      { column: 0, columns: 1, span: 1 },
      { column: 0, columns: 1, span: 1 },
    ]);
  });

  it('CAL-05: blocks touching end-to-start do not overlap', () => {
    const map = overlapLayout([e('a', 540), e('b', 600)]);
    expect(map.get('b')).toEqual({ column: 0, columns: 1, span: 1 });
  });

  it('CAL-05: overlapping blocks are laid out side by side', () => {
    const map = overlapLayout([e('a', 540, 120), e('b', 600), e('c', 630)]);
    expect(map.get('a')).toEqual({ column: 0, columns: 3, span: 1 });
    expect(map.get('b')).toEqual({ column: 1, columns: 3, span: 1 });
    expect(map.get('c')).toEqual({ column: 2, columns: 3, span: 1 });
  });

  it('CAL-05: a freed column is reused inside the cluster', () => {
    // a 9:00–11:00, b 9:00–10:00, c 10:00–11:00 → c reuses b's column
    const map = overlapLayout([e('c', 600), e('a', 540, 120), e('b', 540)]);
    expect(map.get('a')).toEqual({ column: 0, columns: 2, span: 1 });
    expect(map.get('b')).toEqual({ column: 1, columns: 2, span: 1 });
    expect(map.get('c')).toEqual({ column: 1, columns: 2, span: 1 });
  });

  it('CAL-05: separate clusters have their own column counts', () => {
    const map = overlapLayout([e('a', 540), e('b', 570), e('c', 900)]);
    expect(map.get('a')?.columns).toBe(2);
    expect(map.get('c')).toEqual({ column: 0, columns: 1, span: 1 });
  });

  it('CAL-05: a block widens over columns that are free for its whole window', () => {
    // a 9:00–12:00, b 9:00–10:00, c 9:30–10:30, d 11:00–11:30
    const map = overlapLayout([e('a', 540, 180), e('b', 540), e('c', 570), e('d', 660, 30)]);
    expect(map.get('a')).toEqual({ column: 0, columns: 3, span: 1 });
    expect(map.get('b')).toEqual({ column: 1, columns: 3, span: 1 });
    expect(map.get('c')).toEqual({ column: 2, columns: 3, span: 1 });
    expect(map.get('d')).toEqual({ column: 1, columns: 3, span: 2 });
  });

  it('CAL-05: All-Day entries are ignored', () => {
    expect(overlapLayout([e('a', null), e('b', 600)]).has('a')).toBe(false);
  });
});

describe('chip order', () => {
  it('CAL-07: All-Day by createdAt, then timed by startMinute then createdAt', () => {
    const chips = [
      e('t2', 600, 60, '2026-01-01T00:00:00.000Z'),
      e('ad2', null, 60, '2026-01-03T00:00:00.000Z'),
      e('t1', 540, 60, '2026-01-05T00:00:00.000Z'),
      e('t3', 600, 60, '2025-12-01T00:00:00.000Z'),
      e('ad1', null, 60, '2026-01-02T00:00:00.000Z'),
    ];
    expect(sortChips(chips).map((c) => c.id)).toEqual(['ad1', 'ad2', 't1', 't3', 't2']);
    expect(compareChips(chips[0]!, chips[0]!)).toBe(0);
  });
});
