import { describe, expect, it } from 'vitest';
import { at } from '../test/fixtures';
import { createWeekStore } from './weekStore';

function setup(initial = '2026-10-19') {
  const written: string[] = [];
  const store = createWeekStore(initial, { writeUrl: (w) => written.push(w) });
  return { store, written };
}

describe('DATA-14: displayed week', () => {
  it('shifts by whole weeks and writes the URL', () => {
    const { store, written } = setup();
    store.getState().shiftWeek(1);
    store.getState().shiftWeek(-2);
    expect(store.getState().week).toBe('2026-10-12');
    expect(written).toEqual(['2026-10-26', '2026-10-12']);
  });

  it('setWeek normalises to the Monday; same week writes nothing', () => {
    const { store, written } = setup();
    store.getState().setWeek('2026-10-22');
    expect(written).toEqual([]);
    store.getState().setWeek('2026-11-04');
    expect(store.getState().week).toBe('2026-11-02');
  });

  it('Today goes to the current week', () => {
    const { store } = setup('2026-01-05');
    store.getState().goToToday(at('2026-10-21', '12:00'));
    expect(store.getState().week).toBe('2026-10-19');
  });
});
