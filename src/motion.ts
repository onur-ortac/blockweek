// MOTION-01 / MOTION-10: durations come from the CSS tokens in index.css; JS only reads them.

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Reads a duration token such as `--duration-base` in milliseconds. */
export function durationMs(token: 'fast' | 'base' | 'slow' | 'move'): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--duration-${token}`);
  return parseDuration(raw);
}

/** `"180ms"` -> 180, `".18s"` -> 180 (the production build minifies tokens to seconds). */
export function parseDuration(raw: string): number {
  const text = raw.trim();
  const value = parseFloat(text);
  if (!Number.isFinite(value)) return 0;
  return text.endsWith('s') && !text.endsWith('ms') ? value * 1000 : value;
}

export function easing(name: 'out-soft' | 'in-soft' | 'glide'): string {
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
/** True when a drop just landed this block and it will settle from the drop point. */
export function isSettling(entryId: string): boolean {
  return settle !== null && settle.entryIds.has(entryId) && performance.now() - settle.at <= 600;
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

/**
 * FX-01 / FX-03: the completion fill. Runs after the data write (FX-02) on the
 * elements that show the item the user ticked (`data-fx` = `task:<id>` or
 * `entry:<id>`). Bulk changes, undo and other tabs never call it.
 */
export function playCompletionFx(key: string): void {
  if (typeof window === 'undefined') return;
  requestAnimationFrame(() => {
    const els = document.querySelectorAll<HTMLElement>(`[data-fx="${CSS.escape(key)}"]`);
    const ms = (prefersReducedMotion() ? durationMs('fast') : fxDuration()) + 50;
    els.forEach((el) => {
      el.classList.remove('fx-complete');
      void el.offsetWidth; // restart if it is still playing
      el.classList.add('fx-complete');
      window.setTimeout(() => el.classList.remove('fx-complete'), ms);
    });
  });
}

function fxDuration(): number {
  return parseDuration(
    getComputedStyle(document.documentElement).getPropertyValue('--duration-fx'),
  );
}
