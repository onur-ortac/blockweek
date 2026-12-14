// TIME-01: the single clock source. Ticks at the start of every minute and
// re-syncs when the tab becomes visible again or the window gains focus.
import { create } from 'zustand';

export interface ClockState {
  now: Date;
  /** Sets `now` to the current time. */
  sync: () => void;
}

export interface ClockEnv {
  currentTime: () => Date;
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
  window?: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  document?: Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'>;
}

export function createClockStore(currentTime: () => Date = () => new Date()) {
  return create<ClockState>()((set) => ({
    now: currentTime(),
    sync: () => set({ now: currentTime() }),
  }));
}

export const msUntilNextMinute = (now: Date): number => 60_000 - (now.getTime() % 60_000);

/** Starts ticking `store`; returns a stop function. */
export function startClock(
  store: Pick<ReturnType<typeof createClockStore>, 'setState'>,
  env: ClockEnv,
): () => void {
  let handle: unknown = null;

  const tick = () => {
    const now = env.currentTime();
    store.setState({ now });
    env.clearTimeout(handle);
    handle = env.setTimeout(tick, msUntilNextMinute(now));
  };
  const onVisibility = () => {
    if (env.document?.visibilityState === 'visible') tick();
  };

  env.document?.addEventListener('visibilitychange', onVisibility);
  env.window?.addEventListener('focus', tick);
  tick();

  return () => {
    env.clearTimeout(handle);
    env.document?.removeEventListener('visibilitychange', onVisibility);
    env.window?.removeEventListener('focus', tick);
  };
}

export const browserClockEnv = (): ClockEnv => ({
  currentTime: () => new Date(),
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (h) => globalThis.clearTimeout(h as ReturnType<typeof setTimeout>),
  window: typeof window === 'undefined' ? undefined : window,
  document: typeof document === 'undefined' ? undefined : document,
});

export const useClockStore = createClockStore();
