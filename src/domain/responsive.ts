// RESP-03 top bar give-way and RESIZE-03 / RESIZE-04 window size clamping. Pure.
import { config } from '../config';
import type { WindowSize } from './schema';

/**
 * RESP-03: how far the top bar has given way at a given width.
 * 0 = full labels, 1 = icon-only buttons, 2 = short date range,
 * 3 = Grid, Show details, Copy week, Export and Import live in the `⋯` menu.
 */
export type TopBarLevel = 0 | 1 | 2 | 3;

export function topBarLevel(width: number): TopBarLevel {
  if (width < config.topBarMenuBelow) return 3;
  if (width < config.topBarShortDateBelow) return 2;
  if (width < config.topBarIconsBelow) return 1;
  return 0;
}

export interface Viewport {
  width: number;
  height: number;
}

/** RESIZE-07: resizing is off in narrow windows. */
export function canResize(viewport: Viewport): boolean {
  return viewport.width >= config.resizeMinViewport;
}

/** RESIZE-03: the largest size a window may take in this viewport. */
export function maxWindowSize(viewport: Viewport): WindowSize {
  const m = config.resizeMargin * 2;
  return { width: Math.max(0, viewport.width - m), height: Math.max(0, viewport.height - m) };
}

/**
 * RESIZE-03: keeps a size between the window's default (minimum) and the
 * viewport minus the margins. When the viewport is smaller than the default,
 * the viewport wins, so a window never overflows the screen (RESP-07).
 */
export function clampWindowSize(
  size: WindowSize,
  defaults: WindowSize,
  viewport: Viewport,
): WindowSize {
  const max = maxWindowSize(viewport);
  const clamp = (value: number, min: number, top: number) =>
    Math.round(Math.min(Math.max(value, min), top));
  return {
    width: clamp(size.width, defaults.width, Math.max(max.width, 0)),
    height: clamp(size.height, defaults.height, Math.max(max.height, 0)),
  };
}

/**
 * RESIZE-04: the size to open a window with: the stored size, or the default
 * when none is stored, clamped to the current viewport. `null` = no explicit
 * size (the default, CSS-sized window) and resizing off (RESIZE-07).
 */
export function initialWindowSize(
  stored: WindowSize | undefined,
  defaults: WindowSize,
  viewport: Viewport,
): WindowSize | null {
  if (!canResize(viewport) || stored === undefined) return null;
  return clampWindowSize(stored, defaults, viewport);
}

export type ResizeKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

/** RESIZE-06: the size after an arrow key; Shift takes the large step. */
export function resizeByKey(
  size: WindowSize,
  key: ResizeKey,
  large: boolean,
  axes: 'both' | 'width' = 'both',
  /** A left-edge grip grows the window with ←. */
  invertX = false,
): WindowSize {
  const step = large ? config.resizeStepLarge : config.resizeStep;
  const x = (key === 'ArrowRight' ? step : key === 'ArrowLeft' ? -step : 0) * (invertX ? -1 : 1);
  const y = axes === 'both' ? (key === 'ArrowDown' ? step : key === 'ArrowUp' ? -step : 0) : 0;
  return { width: size.width + x, height: size.height + y };
}
