// Section 9: snapshot-based undo/redo history (UNDO-01 … UNDO-03).
import { config } from '../config';

export interface History<S> {
  past: S[];
  future: S[];
  /** Coalescing key of the most recent step (UNDO-03), null when none. */
  lastKey: string | null;
}

export const emptyHistory = <S>(): History<S> => ({ past: [], future: [], lastKey: null });

/**
 * Records `before` (the state prior to a mutation). A mutation with the same
 * non-null `key` as the previous one is merged into that step. Any new
 * mutation clears the redo stack (UNDO-02).
 */
export function record<S>(
  history: History<S>,
  before: S,
  key: string | null = null,
  limit: number = config.undoLimit,
): History<S> {
  if (key !== null && key === history.lastKey) {
    return { ...history, future: [] };
  }
  const past = [...history.past, before];
  return { past: past.slice(Math.max(0, past.length - limit)), future: [], lastKey: key };
}

export function undo<S>(history: History<S>, current: S): { history: History<S>; state: S } | null {
  const state = history.past[history.past.length - 1];
  if (state === undefined) return null;
  return {
    history: {
      past: history.past.slice(0, -1),
      future: [...history.future, current],
      lastKey: null,
    },
    state,
  };
}

export function redo<S>(history: History<S>, current: S): { history: History<S>; state: S } | null {
  const state = history.future[history.future.length - 1];
  if (state === undefined) return null;
  return {
    history: {
      past: [...history.past, current],
      future: history.future.slice(0, -1),
      lastKey: null,
    },
    state,
  };
}
