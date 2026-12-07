// CAL-01 … CAL-07: the weekly calendar panel. DROP-02: one droppable per day
// column and one per All-Day cell.
import { useDroppable } from '@dnd-kit/core';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  GRID_HEIGHT_PX,
  HOUR_PX,
  blockHeight,
  blockTop,
  buildWeekModel,
  initialScrollTop,
  nowLineTop,
  sameDay,
  type DayModel,
} from '../../domain/calendarModel';
import { toISODate } from '../../domain/dates';
import type { DropZone } from '../../domain/dnd';
import {
  formatDayHeader,
  formatDayLabel,
  formatMinute,
  formatTimeRange,
} from '../../domain/format';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useDragStore } from '../../store/dragStore';
import { useUiStore } from '../../store/uiStore';
import { useWeekStore } from '../../store/weekStore';
import { calendarDropId } from '../dndIds';
import { Collapse } from '../ui/Collapse';
import { useAutoHeight } from '../ui/useAutoHeight';
import { useFlip } from '../ui/useFlip';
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
  const past = useClockStore((s) => date < toISODate(s.now));
  const { weekday, day } = formatDayHeader(date);
  return (
    <div
      className={`flex items-center justify-center gap-1.5 border-l border-zinc-800 px-2 py-2 text-[12px] ${
        today ? 'bg-indigo-400/[0.06]' : ''
      }`}
      aria-current={today ? 'date' : undefined}
      aria-label={formatDayLabel(date)}
    >
      <span className={today ? 'text-indigo-300' : past ? 'text-zinc-500' : 'text-zinc-400'}>
        {weekday}
      </span>
      <span
        className={`min-w-[1.5rem] rounded-md px-1 py-px text-center font-medium tabular-nums ${
          today ? 'bg-indigo-500 text-white' : past ? 'text-zinc-400' : 'text-zinc-200'
        }`}
      >
        {day}
      </span>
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
      className="now-line pointer-events-none absolute top-0 right-0 left-0 z-20 h-px bg-red-500"
      style={{ transform: `translateY(${top}px)` }}
    >
      <span className="absolute -top-[3px] -left-1 size-[7px] rounded-full bg-red-500" />
    </div>
  );
}

type Zone = Extract<DropZone, { type: 'calendar' }>['zone'];

function useCalendarDrop(zone: Zone, date: string) {
  const data: DropZone = { type: 'calendar', zone, date };
  return useDroppable({ id: calendarDropId(zone, date), data });
}

const dropHighlight = 'bg-indigo-400/10 ring-1 ring-indigo-400 ring-inset';

/** Where a dragged item would land on the hour grid (DROP-02, DROP-09). */
function DropGhost({ date }: { date: string }) {
  const preview = useDragStore((s) =>
    s.preview !== null && s.preview.date === date && s.preview.startMinute !== null
      ? s.preview
      : null,
  );
  if (!preview || preview.startMinute === null) return null;
  return (
    <div
      aria-hidden
      data-testid="drop-ghost"
      className="anim-fade-in pointer-events-none absolute inset-x-0.5 z-10 overflow-hidden rounded border-2 border-dashed border-indigo-400 bg-indigo-400/15 px-1 font-mono text-[11px] text-indigo-200"
      style={{ top: blockTop(preview.startMinute), height: blockHeight(preview.duration) }}
    >
      {formatTimeRange(preview.startMinute, preview.duration)}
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
    const { setNodeRef } = useCalendarDrop('grid', day.date);
    return (
      <div
        ref={setNodeRef}
        className={`relative border-l border-zinc-800 ${today ? 'bg-indigo-400/[0.04]' : ''}`}
        style={{ height: GRID_HEIGHT_PX, ...gridLines }}
        data-date={day.date}
        data-zone="grid"
      >
        {day.timed.map((b) => (
          <Block key={b.entry.id} block={b} variant="timed" slot={day.slots.get(b.entry.id)} />
        ))}
        <DropGhost date={day.date} />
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
    const { setNodeRef, isOver } = useCalendarDrop('all-day', day.date);
    return (
      <div
        ref={setNodeRef}
        className={`flex min-h-24 flex-col gap-1 border-l border-zinc-800 p-1 ${isOver ? dropHighlight : today ? 'bg-indigo-400/[0.04]' : ''}`}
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
    const { setNodeRef, isOver } = useCalendarDrop('day', day.date);
    return (
      <div
        ref={setNodeRef}
        className={`flex flex-col gap-1 border-l border-zinc-800 p-1 ${isOver ? dropHighlight : today ? 'bg-indigo-400/[0.04]' : ''}`}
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

  // MOTION-08: remember which way the week changed; the grid is re-keyed so it fades in.
  // Turning the hour grid on or off cross-fades the day columns instead (MOTION-14).
  const [nav, setNav] = useState<{ week: string; grid: boolean; anim: string }>({
    week,
    grid: gridVisible,
    anim: '',
  });
  if (nav.week !== week) {
    setNav({ week, grid: gridVisible, anim: week > nav.week ? 'week-in-next' : 'week-in-prev' });
  } else if (nav.grid !== gridVisible) {
    setNav({ week, grid: gridVisible, anim: 'view-in' });
  }

  // MOTION-12: blocks glide, appear and leave in place; a new week or view starts fresh.
  const flipRoot = useFlip(`${week}|${gridVisible}`);
  const [allDayOuter, allDayInner] = useAutoHeight<HTMLDivElement>();

  // CAL-03: on load (and when the grid comes back) scroll to ~07:00.
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A little above the hour line, so its label is not cut off.
    if (gridVisible && scroller.current) scroller.current.scrollTop = initialScrollTop() - 12;
  }, [gridVisible]);

  // LAYOUT-06: empty week.
  const weekEmpty = days.every(
    (d) => d.timed.length === 0 && d.allDay.length === 0 && d.chips.length === 0,
  );

  return (
    <section
      ref={flipRoot}
      aria-label="Calendar"
      className="relative flex h-full min-h-0 min-w-0 flex-col border-l border-zinc-800"
    >
      {weekEmpty ? (
        <p
          data-testid="empty-week"
          className="anim-fade-in pointer-events-none absolute inset-x-0 top-1/2 z-30 mx-auto w-fit max-w-xs -translate-y-1/2 rounded-lg border border-zinc-800 bg-zinc-900/95 px-4 py-3 text-center text-sm text-zinc-300"
        >
          Nothing planned this week. Drag a task here to block time.
        </p>
      ) : null}
      <div
        key={`head-${week}`}
        className={`grid ${COLUMNS} overflow-y-hidden border-b border-zinc-800 ${GUTTER} ${nav.anim === 'view-in' ? '' : nav.anim}`}
        role="row"
      >
        <div />
        {days.map((d) => (
          <DayHeader key={d.date} date={d.date} />
        ))}
      </div>

      <Collapse open={gridVisible} className="shrink-0">
        {/* MOTION-07: the All-Day area eases to its new height as chips come and go. */}
        <div ref={allDayOuter} className="overflow-hidden">
          <div
            key={`allday-${week}`}
            ref={allDayInner}
            data-flip-clip=""
            className={`grid ${COLUMNS} max-h-[35vh] min-h-24 overflow-y-auto border-b border-zinc-800 ${GUTTER} ${nav.anim}`}
            aria-label="All-day"
          >
            <div className="pt-1.5 pr-2 text-right text-[10.5px] font-medium text-zinc-500">
              All day
            </div>
            {days.map((d) => (
              <AllDayCell key={d.date} day={d} />
            ))}
          </div>
        </div>
      </Collapse>

      <div ref={scroller} data-flip-clip="" className={`min-h-0 flex-1 overflow-y-auto ${GUTTER}`}>
        {gridVisible ? (
          <div key={`grid-${week}`} className={`grid ${COLUMNS} ${nav.anim}`}>
            <div className="relative" style={{ height: GRID_HEIGHT_PX }} aria-hidden>
              {/* CAL-03a: quiet sans labels with tabular figures, centred on their line; no 00:00. */}
              {HOURS.slice(1).map((h) => (
                <span
                  key={h}
                  className="absolute right-2 -translate-y-1/2 text-[10.5px] leading-none font-medium tracking-[0.01em] text-zinc-500 tabular-nums"
                  style={{ top: h * HOUR_PX }}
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
          <div key={`chips-${week}`} className={`grid min-h-full ${COLUMNS} ${nav.anim}`}>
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
