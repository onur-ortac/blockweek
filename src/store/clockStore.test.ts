import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createClockStore, msUntilNextMinute, startClock, type ClockEnv } from './clockStore';

function fakeTarget() {
  const listeners = new Map<string, () => void>();
  return {
    visibilityState: 'visible' as DocumentVisibilityState,
    addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
    removeEventListener: (type: string) => listeners.delete(type),
    fire: (type: string) => listeners.get(type)?.(),
    listeners,
  };
}

describe('clock store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 21, 12, 0, 40));
  });
  afterEach(() => vi.useRealTimers());

  const env = (doc = fakeTarget(), win = fakeTarget()): ClockEnv => ({
    currentTime: () => new Date(),
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
    document: doc as unknown as ClockEnv['document'],
    window: win as unknown as ClockEnv['window'],
  });

  it('TIME-01: ticks aligned to the start of each minute', () => {
    const store = createClockStore();
    const stop = startClock(store, env());
    expect(store.getState().now.getSeconds()).toBe(40);
    vi.advanceTimersByTime(19_999);
    expect(store.getState().now.getMinutes()).toBe(0);
    vi.advanceTimersByTime(1);
    expect(store.getState().now.getMinutes()).toBe(1);
    expect(store.getState().now.getSeconds()).toBe(0);
    vi.advanceTimersByTime(60_000);
    expect(store.getState().now.getMinutes()).toBe(2);
    stop();
    vi.advanceTimersByTime(120_000);
    expect(store.getState().now.getMinutes()).toBe(2);
  });

  it('TIME-01: re-syncs on visibilitychange (visible) and window focus', () => {
    const doc = fakeTarget();
    const win = fakeTarget();
    const store = createClockStore();
    const stop = startClock(store, env(doc, win));
    vi.setSystemTime(new Date(2026, 9, 21, 15, 30, 10));
    doc.visibilityState = 'hidden';
    doc.fire('visibilitychange');
    expect(store.getState().now.getHours()).toBe(12);
    doc.visibilityState = 'visible';
    doc.fire('visibilitychange');
    expect(store.getState().now.getHours()).toBe(15);
    vi.setSystemTime(new Date(2026, 9, 21, 16, 0, 0));
    win.fire('focus');
    expect(store.getState().now.getHours()).toBe(16);
    stop();
    expect(doc.listeners.size).toBe(0);
    expect(win.listeners.size).toBe(0);
  });

  it('TIME-01: msUntilNextMinute', () => {
    expect(msUntilNextMinute(new Date(2026, 0, 1, 0, 0, 59, 500))).toBe(500);
    expect(msUntilNextMinute(new Date(2026, 0, 1, 0, 0, 0, 0))).toBe(60_000);
  });
});
