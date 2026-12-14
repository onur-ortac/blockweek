// TECH-11 / LIST-08: fractional-index ordering helpers.
import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing';

/** Fractional keys compare by code unit, never with localeCompare. */
export function compareOrder(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function sortByOrder<T extends { order: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => compareOrder(a.order, b.order));
}

export function keyBetween(a: string | null, b: string | null): string {
  return generateKeyBetween(a, b);
}

/** `n` ascending keys, for assigning a fresh order to a list. */
export function sequentialKeys(n: number): string[] {
  return generateNKeysBetween(null, null, n);
}

export function firstKey(items: readonly { order: string }[]): string {
  const sorted = sortByOrder(items);
  return keyBetween(null, sorted[0]?.order ?? null);
}

export function lastKey(items: readonly { order: string }[]): string {
  const sorted = sortByOrder(items);
  return keyBetween(sorted[sorted.length - 1]?.order ?? null, null);
}

/** Key directly after `afterOrder` and before its successor in `items`. */
export function keyAfter(items: readonly { order: string }[], afterOrder: string): string {
  const next = sortByOrder(items).find((i) => compareOrder(i.order, afterOrder) > 0);
  return keyBetween(afterOrder, next?.order ?? null);
}

/**
 * Key that places an item at `toIndex` of the ordered list once the item
 * itself is removed from it.
 */
export function keyForIndex<T extends { id: string; order: string }>(
  items: readonly T[],
  id: string,
  toIndex: number,
): string {
  const others = sortByOrder(items.filter((i) => i.id !== id));
  const index = Math.max(0, Math.min(toIndex, others.length));
  return keyBetween(others[index - 1]?.order ?? null, others[index]?.order ?? null);
}
