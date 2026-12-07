// MOTION-01 / MOTION-10: durations come from the CSS tokens in index.css; JS only reads them.

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Reads a duration token such as `--duration-base` in milliseconds. */
export function durationMs(token: 'fast' | 'base' | 'slow'): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--duration-${token}`);
  const ms = parseFloat(raw);
  return Number.isFinite(ms) ? ms : 0;
}

export function easing(name: 'out-soft' | 'in-soft'): string {
  return (
    getComputedStyle(document.documentElement).getPropertyValue(`--ease-${name}`).trim() || 'ease'
  );
}

/**
 * MOTION-05: where a dropped item was released, so the block that appears or
 * moves can settle from there. Set before the store action runs; consumed once.
 */
interface Settle {
  entryIds: ReadonlySet<string>;
  left: number;
  top: number;
  at: number;
}
let settle: Settle | null = null;
/** True when the last drag ended with a drop that changed data (no return animation). */
export let dropApplied = false;

export function setDropApplied(value: boolean): void {
  dropApplied = value;
}
export function setSettle(next: Settle | null): void {
  settle = next;
}
/** Offset from the new block position back to the drop point, if this block should settle. */
export function takeSettleOffset(entryId: string, left: number, top: number) {
  if (!settle || !settle.entryIds.has(entryId) || performance.now() - settle.at > 600) return null;
  const offset = { x: settle.left - left, y: settle.top - top };
  const ids = new Set(settle.entryIds);
  ids.delete(entryId);
  settle = ids.size === 0 ? null : { ...settle, entryIds: ids };
  return offset;
}
