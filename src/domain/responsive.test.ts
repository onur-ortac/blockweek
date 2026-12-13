import { describe, expect, it } from 'vitest';
import { config } from '../config';
import {
  canResize,
  clampWindowSize,
  initialWindowSize,
  maxWindowSize,
  resizeByKey,
  topBarLevel,
} from './responsive';

describe('RESP-03: top bar give-way order', () => {
  it('labels, then icons, then a short date, then the ⋯ menu', () => {
    expect(topBarLevel(2560)).toBe(0);
    expect(topBarLevel(config.topBarIconsBelow)).toBe(0);
    expect(topBarLevel(config.topBarIconsBelow - 1)).toBe(1);
    expect(topBarLevel(config.topBarShortDateBelow - 1)).toBe(2);
    expect(topBarLevel(config.topBarMenuBelow - 1)).toBe(3);
    expect(topBarLevel(360)).toBe(3);
  });
});

describe('RESIZE-03: size clamping', () => {
  const defaults = { width: 320, height: 400 };
  const viewport = { width: 1440, height: 900 };

  it('never goes below the default size', () => {
    expect(clampWindowSize({ width: 100, height: 50 }, defaults, viewport)).toEqual(defaults);
  });

  it('never goes above the window minus 16 px on each side', () => {
    expect(maxWindowSize(viewport)).toEqual({ width: 1408, height: 868 });
    expect(clampWindowSize({ width: 5000, height: 5000 }, defaults, viewport)).toEqual({
      width: 1408,
      height: 868,
    });
  });

  it('keeps a size in range and rounds it to whole px', () => {
    expect(clampWindowSize({ width: 500.4, height: 610.6 }, defaults, viewport)).toEqual({
      width: 500,
      height: 611,
    });
  });

  it('a viewport smaller than the default wins (RESP-07)', () => {
    expect(clampWindowSize(defaults, defaults, { width: 700, height: 300 })).toEqual({
      width: 320,
      height: 268,
    });
  });
});

describe('RESIZE-04 / RESIZE-07: stored sizes', () => {
  const defaults = { width: 320, height: 400 };

  it('no stored size opens at the default size', () => {
    expect(initialWindowSize(undefined, defaults, { width: 1440, height: 900 })).toBeNull();
  });

  it('a stored size is clamped to the current window', () => {
    expect(
      initialWindowSize({ width: 1200, height: 800 }, defaults, { width: 1024, height: 700 }),
    ).toEqual({ width: 992, height: 668 });
  });

  it('resizing is off under 640 px', () => {
    expect(canResize({ width: 639, height: 900 })).toBe(false);
    expect(canResize({ width: 640, height: 900 })).toBe(true);
    expect(
      initialWindowSize({ width: 500, height: 500 }, defaults, { width: 390, height: 844 }),
    ).toBeNull();
  });
});

describe('RESIZE-06: keyboard resizing', () => {
  const size = { width: 400, height: 400 };
  it('arrows change the size by 16 px, Shift by 64 px', () => {
    expect(resizeByKey(size, 'ArrowRight', false)).toEqual({ width: 416, height: 400 });
    expect(resizeByKey(size, 'ArrowUp', false)).toEqual({ width: 400, height: 384 });
    expect(resizeByKey(size, 'ArrowDown', true)).toEqual({ width: 400, height: 464 });
  });
  it('a width-only grip ignores ↑ ↓; a left-edge grip grows with ←', () => {
    expect(resizeByKey(size, 'ArrowDown', false, 'width')).toEqual(size);
    expect(resizeByKey(size, 'ArrowLeft', false, 'width', true)).toEqual({
      width: 416,
      height: 400,
    });
  });
});
