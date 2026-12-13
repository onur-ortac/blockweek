// RESIZE-01..07: a resizable popover, dialog or drawer. Dedicated pointer handlers
// with pointer capture (like CAL-13), keyboard resizing, sizes remembered per kind.
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react';
import type { ResizeMode } from './ResizeGrip';
import { config } from '../../config';
import {
  canResize,
  clampWindowSize,
  initialWindowSize,
  resizeByKey,
  type ResizeKey,
} from '../../domain/responsive';
import type { WindowKind, WindowSize } from '../../domain/schema';
import { useUiStore } from '../../store/uiStore';
import { ResizeGrip } from './ResizeGrip';
import { useViewport } from './useViewport';

export type { ResizeMode } from './ResizeGrip';

interface Drag {
  pointerId: number;
  grip: HTMLElement;
  x: number;
  y: number;
  start: WindowSize;
  min: WindowSize;
  signX: number;
  signY: number;
}

const ARROWS: readonly string[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

export function useResizableWindow(kind: WindowKind, mode: ResizeMode) {
  const stored = useUiStore((s) => s.windowSizes[kind]);
  const setWindowSize = useUiStore((s) => s.setWindowSize);
  const viewport = useViewport();
  const defaults = config.windowDefaults[kind];
  const enabled = canResize(viewport);

  const [live, setLive] = useState<WindowSize | null>(null);
  const [placement, setPlacement] = useState({ top: false, left: mode === 'left-edge' });
  const content = useRef<HTMLElement | null>(null);
  const drag = useRef<Drag | null>(null);
  const observer = useRef<MutationObserver | null>(null);

  const size = live ?? initialWindowSize(stored, defaults, viewport);

  /** Where the grip goes: the corner away from a popover's anchor (RESIZE-02). */
  const readPlacement = useCallback(() => {
    const el = content.current;
    if (!el || mode !== 'anchored') return;
    const side = el.dataset.side;
    const end = el.dataset.align === 'end';
    const vertical = side === 'top' || side === 'bottom';
    const top = side === 'top' || (!vertical && end);
    const left = side === 'left' || (vertical && end);
    setPlacement((p) => (p.top === top && p.left === left ? p : { top, left }));
  }, [mode]);

  const attach = useCallback(
    (el: HTMLElement | null) => {
      observer.current?.disconnect();
      content.current = el;
      if (!el || mode !== 'anchored') return;
      readPlacement();
      observer.current = new MutationObserver(readPlacement);
      observer.current.observe(el, {
        attributes: true,
        attributeFilter: ['data-side', 'data-align'],
      });
    },
    [mode, readPlacement],
  );
  useEffect(() => () => observer.current?.disconnect(), []);

  /** Layout size, not the on-screen box: the open animation scales the window. */
  const measure = (el: HTMLElement): WindowSize => ({
    width: el.offsetWidth,
    height: el.offsetHeight,
  });

  const minFor = (rect: WindowSize): WindowSize => ({
    width: Math.min(defaults.width, rect.width),
    // An auto-height window shorter than the default never jumps taller on grab.
    height: mode === 'left-edge' ? rect.height : Math.min(defaults.height, rect.height),
  });

  const clampTo = (next: WindowSize, min: WindowSize): WindowSize => {
    const clamped = clampWindowSize(next, min, viewport);
    // RESIZE-02: the drawer resizes its width only; it keeps the full height.
    return mode === 'left-edge' ? { width: clamped.width, height: min.height } : clamped;
  };

  const escape = useRef<((e: KeyboardEvent) => void) | null>(null);

  const stopDrag = () => {
    const d = drag.current;
    drag.current = null;
    if (escape.current) window.removeEventListener('keydown', escape.current, true);
    escape.current = null;
    if (d?.grip.hasPointerCapture(d.pointerId)) d.grip.releasePointerCapture(d.pointerId);
  };
  useEffect(() => () => stopDrag(), []);

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !content.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = measure(content.current);
    const factor = mode === 'centered' ? 2 : 1;
    drag.current = {
      pointerId: e.pointerId,
      grip: e.currentTarget,
      x: e.clientX,
      y: e.clientY,
      start: { width: rect.width, height: rect.height },
      min: minFor(rect),
      signX: (placement.left ? -1 : 1) * factor,
      signY: (placement.top ? -1 : 1) * factor,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    // RESIZE-05: Esc during a drag goes back to the size before it and keeps the window
    // open. Captured on window, so it runs before the dialog's own Esc handling.
    escape.current = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      ev.stopPropagation();
      stopDrag();
      setLive(null);
    };
    window.addEventListener('keydown', escape.current, true);
    setLive({ width: rect.width, height: rect.height });
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    setLive(
      clampTo(
        {
          width: d.start.width + (e.clientX - d.x) * d.signX,
          height: d.start.height + (e.clientY - d.y) * d.signY,
        },
        d.min,
      ),
    );
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    stopDrag();
    if (live) setWindowSize(kind, live);
    setLive(null);
  };

  const onPointerCancel = () => {
    stopDrag();
    setLive(null);
  };

  /** RESIZE-02 / RESIZE-06: double-click or Home restores the default size. */
  const reset = () => {
    stopDrag();
    setLive(null);
    setWindowSize(kind, null);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === 'Home') {
      e.preventDefault();
      e.stopPropagation();
      reset();
      return;
    }
    if (!ARROWS.includes(e.key) || !content.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = measure(content.current);
    const next = resizeByKey(
      rect,
      e.key as ResizeKey,
      e.shiftKey,
      mode === 'left-edge' ? 'width' : 'both',
      mode === 'left-edge',
    );
    setWindowSize(kind, clampTo(next, minFor(rect)));
  };

  const style: CSSProperties | undefined = size
    ? mode === 'left-edge'
      ? { width: size.width, maxWidth: 'none' }
      : { width: size.width, height: size.height, maxWidth: 'none' }
    : undefined;

  const grip: ReactNode = enabled ? (
    <ResizeGrip
      mode={mode}
      top={placement.top}
      left={placement.left}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onDoubleClick={reset}
      onKeyDown={onKeyDown}
    />
  ) : null;

  return { attach, style, grip, resized: size !== null, resizing: live !== null };
}
