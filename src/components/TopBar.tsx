// LAYOUT-01: top bar.
import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Download,
  Grid3x3,
  PanelLeft,
  Rows3,
} from 'lucide-react';
import { formatWeekRange } from '../domain/format';
import { useClockStore } from '../store/clockStore';
import { useUiStore } from '../store/uiStore';
import { useWeekStore } from '../store/weekStore';
import { copyWeekToNext } from './actions';
import { AppMenu } from './AppMenu';
import { ImportButton } from './data/ImportButton';
import { exportData } from './data/ioActions';
import { btn, iconBtn } from './ui/styles';

export function TopBar() {
  const week = useWeekStore((s) => s.week);
  const shiftWeek = useWeekStore((s) => s.shiftWeek);
  const goToToday = useWeekStore((s) => s.goToToday);
  const gridVisible = useUiStore((s) => s.gridVisible);
  const toggleGrid = useUiStore((s) => s.toggleGrid);
  const listOpen = useUiStore((s) => s.listPanelOpen);
  const toggleList = useUiStore((s) => s.toggleListPanel);
  const details = useUiStore((s) => s.blockDetails);
  const toggleDetails = useUiStore((s) => s.toggleBlockDetails);
  const copyWeek = () => copyWeekToNext(week);

  return (
    <header className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950 px-3 py-2 whitespace-nowrap">
      <div className="flex items-center gap-2">
        {/* LAYOUT-07: hide the task list to see the calendar at full width. */}
        <button
          type="button"
          className={`${iconBtn} ${listOpen ? '' : 'text-zinc-200'}`}
          aria-label={listOpen ? 'Hide task list' : 'Show task list'}
          aria-pressed={!listOpen}
          title={`${listOpen ? 'Hide' : 'Show'} the task list (L)`}
          onClick={toggleList}
        >
          <PanelLeft className="size-[18px]" />
        </button>
        <CalendarRange className="size-5 text-indigo-400" aria-hidden />
        <span className="text-base font-semibold tracking-tight">Blockweek</span>
      </div>

      <nav className="flex items-center gap-2" aria-label="Week">
        <button
          type="button"
          className={iconBtn}
          aria-label="Previous week"
          onClick={() => shiftWeek(-1)}
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          className={iconBtn}
          aria-label="Next week"
          onClick={() => shiftWeek(1)}
        >
          <ChevronRight className="size-5" />
        </button>
        <button
          type="button"
          className={btn}
          title="Go to today (T)"
          onClick={() => goToToday(useClockStore.getState().now)}
        >
          Today
        </button>
        <span className="min-w-36 text-center text-sm text-zinc-200" aria-live="polite">
          {/* MOTION-08: the range cross-fades with the columns. */}
          <span key={week} className="anim-fade-in inline-block">
            {formatWeekRange(week)}
          </span>
        </span>
        <button
          type="button"
          className={btn}
          title="Copy this week's active blocks to next week"
          onClick={copyWeek}
        >
          <CopyPlus className="size-4" aria-hidden />
          <span className="max-xl:sr-only">Copy week to next</span>
        </button>
      </nav>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className={`${btn} ${gridVisible ? 'border-indigo-400' : ''}`}
          aria-pressed={gridVisible}
          title="Toggle the hour grid (G)"
          onClick={toggleGrid}
        >
          <Grid3x3 className="size-4" aria-hidden />
          <span className="max-xl:sr-only">Grid</span>
        </button>
        {/* CAL-17 */}
        <button
          type="button"
          className={`${btn} ${details ? 'border-indigo-400' : ''}`}
          aria-pressed={details}
          title="Show every task field on calendar blocks (D)"
          onClick={toggleDetails}
        >
          <Rows3 className="size-4" aria-hidden />
          <span className="max-xl:sr-only">Show details</span>
        </button>
        <button type="button" className={btn} title="Export JSON" onClick={exportData}>
          <Download className="size-4" aria-hidden />
          <span className="max-xl:sr-only">Export JSON</span>
        </button>
        <ImportButton />
        <AppMenu />
      </div>
    </header>
  );
}
