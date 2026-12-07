// MOTION-12: items in a list or on the calendar glide to their new place when
// the data changes, fade in when they appear and fade out where they were when
// they go. FLIP with the Web Animations API on transform and opacity only.
//
// The "first" positions are read while the owning component renders, which is
// before React touches the DOM; the "last" positions after commit, before paint.
// Elements opt in with `data-flip-key`. `data-flip="presence"` marks elements
// whose same-node moves are animated elsewhere (calendar blocks, MOTION-13).
// A scroll container marked `data-flip-clip` clips the exit ghosts of its items.
import { useCallback, useLayoutEffect, useState } from 'react';
import { durationMs, easing, prefersReducedMotion } from '../../motion';
import { useDragStore } from '../../store/dragStore';

interface Snap {
  el: HTMLElement;
  rect: DOMRect;
  parentKey: string | null;
  clip: DOMRect | null;
}

/** More changes than this at once (an import, a big undo) are not animated. */
const MAX_ANIMATED = 80;
const FLIP_ID = 'flip';

function flipParentKey(el: HTMLElement, root: HTMLElement): string | null {
  const parent = el.parentElement?.closest<HTMLElement>('[data-flip-key]');
  return parent && root.contains(parent) ? (parent.dataset.flipKey ?? null) : null;
}

class FlipScope {
  root: HTMLElement | null = null;
  private first = new Map<string, Snap>();
  private resetKey: unknown = undefined;
  private skip = true;

  setRoot = (el: HTMLElement | null) => {
    this.root = el;
  };

  /** Called during render: records where everything is now. */
  capture(resetKey: unknown) {
    const changed = resetKey !== this.resetKey;
    this.resetKey = resetKey;
    this.first = new Map();
    // The first render, a reset (another week, another view) and drags are not animated.
    this.skip =
      changed || this.root === null || useDragStore.getState().dragging || prefersReducedMotion();
    if (this.skip || !this.root) return;
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-flip-key]')) {
      const key = el.dataset.flipKey;
      if (!key) continue;
      const clipEl = el.closest<HTMLElement>('[data-flip-clip]');
      this.first.set(key, {
        el,
        rect: el.getBoundingClientRect(),
        parentKey: flipParentKey(el, this.root),
        clip: clipEl ? clipEl.getBoundingClientRect() : null,
      });
    }
  }

  /** Called after commit, before paint. */
  play() {
    const root = this.root;
    const first = this.first;
    this.first = new Map();
    if (this.skip || !root) return;

    const els = [...root.querySelectorAll<HTMLElement>('[data-flip-key]')];
    const lastKeys = new Set<string>();
    // Interrupt: an element that is still gliding starts again from where it is now.
    for (const el of els) {
      for (const a of el.getAnimations()) if (a.id === FLIP_ID) a.cancel();
    }

    const moves: { el: HTMLElement; dx: number; dy: number }[] = [];
    const enters: HTMLElement[] = [];
    const totals = new Map<HTMLElement, { x: number; y: number }>();
    for (const el of els) {
      const key = el.dataset.flipKey;
      if (!key) continue;
      lastKeys.add(key);
      const snap = first.get(key);
      const ancestor = el.parentElement?.closest<HTMLElement>('[data-flip-key]') ?? null;
      const ancestorTotal = ancestor ? totals.get(ancestor) : undefined;
      if (!snap) {
        // Appears inside something that also appears: the parent's fade covers it.
        const parentIsNew = ancestor !== null && root.contains(ancestor) && !ancestorTotal;
        if (!parentIsNew && !el.classList.contains('anim-settle')) enters.push(el);
        continue;
      }
      const rect = el.getBoundingClientRect();
      const total = { x: snap.rect.left - rect.left, y: snap.rect.top - rect.top };
      totals.set(el, total);
      if (el.dataset.flip === 'presence' && snap.el === el) continue;
      if (el.classList.contains('anim-settle')) continue;
      // A nested item already travels with its parent.
      const dx = total.x - (ancestorTotal?.x ?? 0);
      const dy = total.y - (ancestorTotal?.y ?? 0);
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) moves.push({ el, dx, dy });
    }
    const exits = [...first].filter(
      ([key, snap]) =>
        !lastKeys.has(key) &&
        snap.rect.width > 0 &&
        // A removed child goes with its removed parent's ghost.
        (snap.parentKey === null || lastKeys.has(snap.parentKey)),
    );
    if (moves.length + enters.length + exits.length > MAX_ANIMATED) return;

    const move = durationMs('move');
    const glide = easing('glide');
    for (const { el, dx, dy } of moves) {
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
        id: FLIP_ID,
        duration: move,
        easing: glide,
      });
    }
    const slow = durationMs('slow');
    const outSoft = easing('out-soft');
    for (const el of enters) {
      el.animate(
        [
          { opacity: 0, transform: 'scale(0.985)' },
          { opacity: 1, transform: 'none' },
        ],
        { id: FLIP_ID, duration: slow, easing: outSoft },
      );
    }
    // Inside a dialog the ghost must sit above it; elsewhere below every overlay.
    const z = root.closest('[role="dialog"], [role="alertdialog"]') ? 70 : 30;
    for (const [, snap] of exits) ghost(snap, z);
  }
}

/** The removed element fades out where it was, above the layout, then goes. */
function ghost({ el, rect, clip }: Snap, z: number) {
  const clone = el.cloneNode(true) as HTMLElement;
  for (const node of [clone, ...clone.querySelectorAll<HTMLElement>('*')]) {
    node.removeAttribute('id');
    node.removeAttribute('data-testid');
    node.removeAttribute('data-flip-key');
    node.removeAttribute('data-task-id');
    node.removeAttribute('data-entry-id');
  }
  clone.setAttribute('aria-hidden', 'true');
  clone.inert = true;
  const s = clone.style;
  s.position = 'fixed';
  s.left = `${rect.left}px`;
  s.top = `${rect.top}px`;
  s.width = `${rect.width}px`;
  s.height = `${rect.height}px`;
  s.margin = '0';
  s.transform = 'none';
  s.pointerEvents = 'none';
  s.zIndex = String(z);
  s.boxSizing = 'border-box';
  if (clip) {
    const top = Math.max(0, clip.top - rect.top);
    const left = Math.max(0, clip.left - rect.left);
    const bottom = Math.max(0, rect.bottom - clip.bottom);
    const right = Math.max(0, rect.right - clip.right);
    s.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px)`;
  }
  document.body.appendChild(clone);
  const a = clone.animate(
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'scale(0.97)' },
    ],
    // Gone before the neighbours closing the gap reach it.
    { duration: durationMs('fast'), easing: easing('out-soft'), fill: 'forwards' },
  );
  const remove = () => clone.remove();
  a.onfinish = remove;
  a.oncancel = remove;
}

/**
 * MOTION-12: animate the `data-flip-key` items under the returned ref whenever
 * the calling component re-renders. A new `resetKey` skips one round.
 */
export function useFlip(resetKey: unknown): (el: HTMLElement | null) => void {
  const [scope] = useState(() => new FlipScope());
  scope.capture(resetKey);
  useLayoutEffect(() => scope.play());
  return useCallback((el: HTMLElement | null) => scope.setRoot(el), [scope]);
}
