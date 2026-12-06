import { describe, expect, it } from 'vitest';
import { emptyHistory, record, redo, undo } from './undo';

describe('undo history', () => {
  it('UNDO-01: undo restores the previous snapshot; redo re-applies', () => {
    let h = record(emptyHistory<number>(), 1);
    h = record(h, 2);
    const u = undo(h, 3)!;
    expect(u.state).toBe(2);
    const u2 = undo(u.history, 2)!;
    expect(u2.state).toBe(1);
    const r = redo(u2.history, 1)!;
    expect(r.state).toBe(2);
    expect(redo(r.history, 2)!.state).toBe(3);
  });

  it('UNDO-01: keeps at most 20 steps', () => {
    let h = emptyHistory<number>();
    for (let i = 0; i < 25; i++) h = record(h, i);
    expect(h.past).toHaveLength(20);
    expect(h.past[0]).toBe(5);
  });

  it('UNDO-02: a new mutation clears the redo stack', () => {
    let h = record(record(emptyHistory<number>(), 1), 2);
    h = undo(h, 3)!.history;
    expect(h.future).toEqual([3]);
    h = record(h, 2);
    expect(h.future).toEqual([]);
  });

  it('UNDO-01: undo/redo on an empty stack does nothing', () => {
    expect(undo(emptyHistory<number>(), 1)).toBeNull();
    expect(redo(emptyHistory<number>(), 1)).toBeNull();
  });

  it('UNDO-03: consecutive edits with the same key are one step', () => {
    let h = record(emptyHistory<string>(), 'a', 'title:t1');
    h = record(h, 'ab', 'title:t1');
    h = record(h, 'abc', 'title:t1');
    expect(h.past).toEqual(['a']);
    h = record(h, 'abcd', 'notes:t1');
    expect(h.past).toEqual(['a', 'abcd']);
  });

  it('UNDO-03: undo ends the coalescing session', () => {
    let h = record(emptyHistory<string>(), 'a', 'k');
    h = undo(h, 'ab')!.history;
    h = record(h, 'a', 'k');
    expect(h.past).toEqual(['a']);
    expect(h.lastKey).toBe('k');
  });
});
