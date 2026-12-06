import { describe, expect, it } from 'vitest';
import { compareOrder, firstKey, keyAfter, keyForIndex, lastKey, sortByOrder } from './order';

const items = (ids: string[]) => {
  let prev: string | null = null;
  return ids.map((id) => {
    prev = keyAfter([], prev ?? 'a0');
    return { id, order: prev };
  });
};

describe('fractional ordering', () => {
  it('LIST-08: keys sort by code unit, not locale', () => {
    expect(compareOrder('Zz', 'a0')).toBe(-1);
    expect(
      sortByOrder([{ order: 'a1' }, { order: 'Zz' }, { order: 'a0' }]).map((i) => i.order),
    ).toEqual(['Zz', 'a0', 'a1']);
  });

  it('LIST-13: firstKey sorts before all; lastKey after all', () => {
    const list = items(['a', 'b', 'c']);
    expect(compareOrder(firstKey(list), list[0]!.order)).toBe(-1);
    expect(compareOrder(lastKey(list), list[2]!.order)).toBe(1);
    expect(firstKey([])).toBe(lastKey([]));
  });

  it('LIST-19: keyAfter fits between an item and its successor', () => {
    const list = items(['a', 'b']);
    const k = keyAfter(list, list[0]!.order);
    expect(compareOrder(list[0]!.order, k)).toBe(-1);
    expect(compareOrder(k, list[1]!.order)).toBe(-1);
  });

  it('LIST-08: keyForIndex places an item at the requested index', () => {
    const list = items(['a', 'b', 'c', 'd']);
    const place = (id: string, to: number) =>
      sortByOrder(
        list.map((i) => (i.id === id ? { ...i, order: keyForIndex(list, id, to) } : i)),
      ).map((i) => i.id);
    expect(place('d', 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(place('a', 3)).toEqual(['b', 'c', 'd', 'a']);
    expect(place('a', 99)).toEqual(['b', 'c', 'd', 'a']);
    expect(place('c', 1)).toEqual(['a', 'c', 'b', 'd']);
  });
});
