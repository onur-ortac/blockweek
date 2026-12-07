// CAL-01 … CAL-07: the weekly calendar panel (no drag and drop yet, M4a).
import { memo, useEffect, useMemo, useRef } from 'react';
import {
  GRID_HEIGHT_PX,
  HOUR_PX,
  buildWeekModel,
  initialScrollTop,
  nowLineTop,
  sameDay,
  type DayModel,
} from '../../domain/calendarModel';
import { toISODate } from '../../domain/dates';
import { formatDayLabel, formatMinute } from '../../domain/format';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useUiStore } from '../../store/uiStore';
import { useWeekStore } from '../../store/weekStore';
import { Block } from './Block';

const COLUMNS = 'grid-cols-[3rem_repeat(7,minmax(0,1fr))]';
// The same reserved scrollbar gutter on header, All-Day area and grid keeps columns aligned.
const GUTTER = '[scrollbar-gutter:stable]';
const HOURS = Array.from({ length: 24 }, (_, h) => h);

/** CAL-01: today's column is highlighted; re-renders only when the date changes. */
function useIsToday(date: string): boolean {
  return useClockStore((s) => toISODate(s.now) === date);
}

function DayHeader({ date }: { date: string }) {
  const today = useIsToday(date);
  return (
    <div
      className={`border-l border-zinc-800 px-2 py-1.5 text-center text-xs ${
        today ? 'bg-indigo-400/10 font-semibold text-indigo-300' : 'text-zinc-300'
      }`}
      aria-current={today ? 'date' : undefined}
    >
      {formatDayLabel(date)}
    </div>
  );
}

/** CAL-04: red line at the current minute; the only thing here that reads `now`. */
function NowLine() {
  const top = useClockStore((s) => nowLineTop(s.now));
  return (
    <div
      aria-hidden
      data-testid="now-line"
      className="pointer-events-none absolute right-0 left-0 z-20 h-px bg-red-500"
      style={{ top }}
    >
      <span className="absolute -top-[3px] -left-1 size-[7px] rounded-full bg-red-500" />
    </div>
  );
}

const gridLines = {
  backgroundImage: 'linear-gradient(to bottom, rgb(39 39 42) 1px, transparent 1px)',
  backgroundSize: `100% ${HOUR_PX}px`,
};

/** One hour-grid column with its timed blocks (CAL-03, CAL-05). */
const HourColumn = memo(
  function HourColumn({ day }: { day: DayModel }) {
    const today = useIsToday(day.date);
    return (
      <div
        className={`relative border-l border-zinc-800 ${today ? 'bg-indigo-400/5' : ''}`}
        style={{ height: GRID_HEIGHT_PX, ...gridLines }}
        data-date={day.date}
        data-zone="grid"
      >
        {day.timed.map((b) => (
          <Block key={b.entry.id} block={b} variant="timed" slot={day.slots.get(b.entry.id)} />
        ))}
        {today ? <NowLine /> : null}
      </div>
    );
  },
  (a, b) => sameDay(a.day, b.day),
);

/** CAL-02: one All-Day cell. */
const AllDayCell = memo(
  function AllDayCell({ day }: { day: DayModel }) {
    const today = useIsToday(day.date);
    return (
      <div
        className={`flex min-h-24 flex-col gap-1 border-l border-zinc-800 p-1 ${today ? 'bg-indigo-400/5' : ''}`}
        data-date={day.date}
        data-zone="all-day"
      >
        {day.allDay.map((b) => (
          <Block key={b.entry.id} block={b} variant="chip" />
        ))}
      </div>
    );
  },
  (a, b) => sameDay(a.day, b.day),
);

/** CAL-06: with the grid off a day is one surface with a chip list. */
const ChipColumn = memo(
  function ChipColumn({ day }: { day: DayModel }) {
    const today = useIsToday(day.date);
    return (
      <div
        className={`flex flex-col gap-1 border-l border-zinc-800 p-1 ${today ? 'bg-indigo-400/5' : ''}`}
        data-date={day.date}
        data-zone="day"
      >
        {day.chips.map((b) => (
          <Block key={b.entry.id} block={b} variant="chip" />
        ))}
      </div>
    );
  },
  (a, b) => sameDay(a.day, b.day),
);

export function CalendarPanel() {
  const week = useWeekStore((s) => s.week);
  const gridVisible = useUiStore((s) => s.gridVisible);
  const categories = useDataStore((s) => s.categories);
  const tasks = useDataStore((s) => s.tasks);
  const scheduleEntries = useDataStore((s) => s.scheduleEntries);

  const days = useMemo(
    () => buildWeekModel({ categories, tasks, scheduleEntries }, week),
    [categories, tasks, scheduleEntries, week],
  );

  // CAL-03: on load (and when the grid comes back) scroll to ~07:00.
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (gridVisible && scroller.current) scroller.current.scrollTop = initialScrollTop();
  }, [gridVisible]);

  return (
    <section
      aria-label="Calendar"
      className="flex h-full min-h-0 min-w-0 flex-col border-l border-zinc-800"
    >
      <div
        className={`grid ${COLUMNS} overflow-y-hidden border-b border-zinc-800 ${GUTTER}`}
        role="row"
      >
        <div />
        {days.map((d) => (
          <DayHeader key={d.date} date={d.date} />
        ))}
      </div>

      {gridVisible ? (
        <div
          className={`grid ${COLUMNS} max-h-[35vh] min-h-24 shrink-0 overflow-y-auto border-b border-zinc-800 ${GUTTER}`}
          aria-label="All-day"
        >
          <div className="p-1 text-right text-[11px] text-zinc-400">All day</div>
          {days.map((d) => (
            <AllDayCell key={d.date} day={d} />
          ))}
        </div>
      ) : null}

      <div ref={scroller} className={`min-h-0 flex-1 overflow-y-auto ${GUTTER}`}>
        {gridVisible ? (
          <div className={`grid ${COLUMNS}`}>
            <div className="relative" style={{ height: GRID_HEIGHT_PX }} aria-hidden>
              {HOURS.map((h) => (
                <span
                  key={h}
                  className="absolute right-1 -translate-y-1/2 font-mono text-[11px] text-zinc-400"
                  style={{ top: h * HOUR_PX + (h === 0 ? 8 : 0) }}
                >
                  {formatMinute(h * 60)}
                </span>
              ))}
            </div>
            {days.map((d) => (
              <HourColumn key={d.date} day={d} />
            ))}
          </div>
        ) : (
          <div className={`grid min-h-full ${COLUMNS}`}>
            <div />
            {days.map((d) => (
              <ChipColumn key={d.date} day={d} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
