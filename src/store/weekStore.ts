// DATA-14: the displayed week lives in the URL (`?week=YYYY-MM-DD`); this store
// mirrors it. Not persisted and not part of the undo history.
import { create } from 'zustand';
import { addDays, parseWeekParam, toISODate, weekStart, type ISODate } from '../domain/dates';

export interface WeekState {
  week: ISODate;
  setWeek: (date: ISODate) => void;
  shiftWeek: (weeks: number) => void;
  goToToday: (now: Date) => void;
}

export interface WeekEnv {
  /** Writes the week into the address bar (DATA-14: replaceState). */
  writeUrl: (week: ISODate) => void;
}

export function createWeekStore(initial: ISODate, env: WeekEnv) {
  return create<WeekState>()((set, get) => {
    const apply = (date: ISODate) => {
      const week = weekStart(date);
      if (week === get().week) return;
      env.writeUrl(week);
      set({ week });
    };
    return {
      week: initial,
      setWeek: apply,
      shiftWeek: (weeks) => apply(addDays(get().week, weeks * 7)),
      goToToday: (now) => apply(toISODate(now)),
    };
  });
}

export const browserWeekEnv: WeekEnv = {
  writeUrl: (week) => {
    const url = new URL(window.location.href);
    url.searchParams.set('week', week);
    window.history.replaceState(null, '', url);
  },
};

export const useWeekStore = createWeekStore(
  parseWeekParam(
    typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('week'),
    new Date(),
  ),
  browserWeekEnv,
);
