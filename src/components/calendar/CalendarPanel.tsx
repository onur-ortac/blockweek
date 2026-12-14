// CAL-01 … CAL-07: the weekly calendar panel. DROP-02: one droppable per day
// column and one per All-Day cell.
import { t } from '../../i18n/core';
import { useDroppable } from '@dnd-kit/core';
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CAL_MIN_DAY_WIDTH } from '../../config';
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
import { usePhone } from '../ui/usePhone';
import { useElementWidth } from '../ui/useElementWidth';
import { scrollTargetDay, visibleDayCount } from '../../domain/mobile';
import { Block } from './Block';
import { setLastPhoneDay } from './phoneDay';

const COLUMNS = 'grid-cols-[3rem_repeat(7,minmax(0,1fr))]';
// The same reserved scrollbar gutter on header, All-Day area and grid keeps columns aligned.
const GUTTER = '[scrollbar-gutter:stable]';
const HOURS = Array.from({ length: 24 }, (_, h) => h);
/** RESP-05: the time column plus seven days at their minimum width. */
const MIN_WIDTH = { minWidth: `calc(3rem + 7 * ${CAL_MIN_DAY_WIDTH}px)` };
/** RESP-05: the time column stays in place while the days scroll sideways. */
const STICKY = 'sticky left-0 z-20 bg-canvas';

/** CAL-01: today's column is highlighted; re-renders only when the date changes. */
function useIsToday(date: string): boolean {
  return useClockStore((s) => toISODate(s.now) === date);
}

/** MOB-03: on a phone the day headers are a week strip; tapping one scrolls to it. */
function DayHeader({ date, onPick }: { date: string; onPick?: () => void }) {
  const today = useIsToday(date);
  const past = useClockStore((s) => date < toISODate(s.now));
  const { weekday, day } = formatDayHeader(date);
  const Tag = onPick ? 'button' : 'div';
  return (
    <Tag
      type={onPick ? 'button' : undefined}
      onClick={onPick}
      className={`flex items-center justify-center gap-1.5 border-l border-grid px-2 py-2.5 text-[12px] ${
        today ? 'bg-indigo-400/[0.06]' : ''
      } ${onPick ? 'min-h-11' : ''}`}
      aria-current={today ? 'date' : undefined}
      aria-label={formatDayLabel(date)}
    >
      <span className={today ? 'text-accent' : past ? 'text-fg-4' : 'text-fg-3'}>{weekday}</span>
      <span
        className={`min-w-[1.5rem] rounded-md px-1 py-px text-center font-medium tabular-nums ${
          today ? 'bg-indigo-500 text-white' : past ? 'text-fg-3' : 'text-fg'
        }`}
      >
        {day}
      </span>
    </Tag>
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
      className="anim-fade-in pointer-events-none absolute inset-x-0.5 z-10 overflow-hidden rounded border-2 border-dashed border-indigo-400 bg-indigo-400/15 px-1 text-[11px] text-accent tabular-nums"
      style={{ top: blockTop(preview.startMinute), height: blockHeight(preview.duration) }}
    >
      {formatTimeRange(preview.startMinute, preview.duration)}
    </div>
  );
}

const gridLines = {
  backgroundImage: 'linear-gradient(to bottom, var(--color-grid) 1px, transparent 1px)',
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
        className={`relative border-l border-grid ${today ? 'bg-indigo-400/[0.04]' : ''}`}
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
        className={`flex min-h-24 flex-col gap-1 border-l border-grid p-1 ${isOver ? dropHighlight : today ? 'bg-indigo-400/[0.04]' : ''}`}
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
        className={`flex flex-col gap-1 border-l border-grid p-1 ${isOver ? dropHighlight : today ? 'bg-indigo-400/[0.04]' : ''}`}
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

/** `active`: on a phone, whether the Calendar tab is showing (MOB-02). */
export function CalendarPanel({ active = true }: { active?: boolean }) {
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
  const headScroll = useRef<HTMLDivElement>(null);
  const allDayScroll = useRef<HTMLDivElement | null>(null);
  const syncScroll = () => {
    const x = scroller.current?.scrollLeft ?? 0;
    if (headScroll.current) headScroll.current.scrollLeft = x;
    if (allDayScroll.current) allDayScroll.current.scrollLeft = x;
  };
  // A new week or view starts at the same sideways position.
  useLayoutEffect(syncScroll, [week, gridVisible]);
  useEffect(() => {
    // A little above the hour line, so its label is not cut off.
    if (gridVisible && scroller.current) scroller.current.scrollTop = initialScrollTop() - 12;
  }, [gridVisible]);

  // MOB-03: on a phone 1–3 days fill the width; the week scrolls sideways a day at a time.
  const phone = usePhone();
  const today = useClockStore((s) => toISODate(s.now));
  const [widthRef, width] = useElementWidth<HTMLElement>(0);
  const dayWidth = phone ? Math.max(1, (width - 48) / visibleDayCount(width - 48)) : 0;
  const columns: React.CSSProperties = phone
    ? // The grid is as wide as the week, so the time column stays sticky across it.
      {
        gridTemplateColumns: `3rem repeat(7, ${dayWidth}px)`,
        minWidth: `calc(3rem + ${7 * dayWidth}px)`,
      }
    : MIN_WIDTH;
  const scrollToDay = (index: number, smooth = false) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: index * dayWidth, behavior: smooth ? 'smooth' : 'instant' });
    syncScroll();
  };
  const ready = phone && active && width > 0;
  useLayoutEffect(() => {
    if (!ready) return;
    const index = scrollTargetDay(week, today);
    scrollToDay(index);
    setLastPhoneDay(days[index]!.date);
    // Only when the week, the tab or the layout changes, not on every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, week, gridVisible]);
  const onScroll = () => {
    syncScroll();
    if (!phone || dayWidth <= 1) return;
    const x = scroller.current?.scrollLeft ?? 0;
    const day = days[Math.min(6, Math.max(0, Math.round(x / dayWidth)))];
    if (day) setLastPhoneDay(day.date);
  };

  // LAYOUT-06: empty week.
  const weekEmpty = days.every(
    (d) => d.timed.length === 0 && d.allDay.length === 0 && d.chips.length === 0,
  );

  return (
    <section
      ref={(el) => {
        flipRoot(el);
        widthRef(el);
      }}
      aria-label={t('tabs.calendar')}
      className={`relative flex h-full min-h-0 min-w-0 flex-col ${phone ? '' : 'border-l border-line'}`}
    >
      {weekEmpty ? (
        <p
          data-testid="empty-week"
          className="anim-fade-in pointer-events-none absolute inset-x-0 top-1/2 z-30 mx-auto w-fit max-w-xs -translate-y-1/2 rounded-xl bg-surface/90 px-4 py-3 text-center text-sm text-fg-2 shadow-pop backdrop-blur-xl"
        >
          {t('calendar.empty')}
        </p>
      ) : null}
      {/* RESP-05: header and All-Day rows follow the day area's sideways scroll. */}
      <div ref={headScroll} className={`overflow-hidden border-b border-grid ${GUTTER}`}>
        <div
          key={`head-${week}`}
          className={`grid ${COLUMNS} ${nav.anim === 'view-in' ? '' : nav.anim}`}
          style={columns}
          role="row"
        >
          <div className={STICKY} />
          {days.map((d, i) => (
            <DayHeader
              key={d.date}
              date={d.date}
              onPick={phone ? () => scrollToDay(i, true) : undefined}
            />
          ))}
        </div>
      </div>

      <Collapse open={gridVisible} className="shrink-0">
        {/* MOTION-07: the All-Day area eases to its new height as chips come and go. */}
        <div ref={allDayOuter} className="overflow-hidden">
          <div
            key={`allday-${week}`}
            ref={(el) => {
              allDayInner(el);
              allDayScroll.current = el;
            }}
            data-flip-clip=""
            className={`max-h-[35dvh] overflow-x-hidden overflow-y-auto border-b border-grid ${GUTTER} ${nav.anim}`}
            aria-label={t('calendar.allDayRow')}
          >
            <div className={`grid min-h-24 ${COLUMNS}`} style={columns}>
              <div
                className={`${STICKY} pt-1.5 pr-2 text-right text-[10.5px] font-medium text-fg-4`}
              >
                {t('entry.allDay')}
              </div>
              {days.map((d) => (
                <AllDayCell key={d.date} day={d} />
              ))}
            </div>
          </div>
        </div>
      </Collapse>

      <div
        ref={scroller}
        data-flip-clip=""
        data-testid="calendar-scroller"
        className={`min-h-0 flex-1 overflow-auto ${GUTTER} ${phone ? 'cal-snap' : ''}`}
        onScroll={onScroll}
      >
        {gridVisible ? (
          <div key={`grid-${week}`} className={`grid ${COLUMNS} ${nav.anim}`} style={columns}>
            <div className={`relative ${STICKY}`} style={{ height: GRID_HEIGHT_PX }} aria-hidden>
              {/* CAL-03a: quiet sans labels with tabular figures, centred on their line; no 00:00. */}
              {HOURS.slice(1).map((h) => (
                <span
                  key={h}
                  className="absolute right-2 -translate-y-1/2 text-[10.5px] leading-none font-medium tracking-[0.01em] text-fg-4 tabular-nums"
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
          <div
            key={`chips-${week}`}
            className={`grid min-h-full ${COLUMNS} ${nav.anim}`}
            style={columns}
          >
            <div className={STICKY} />
            {days.map((d) => (
              <ChipColumn key={d.date} day={d} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
