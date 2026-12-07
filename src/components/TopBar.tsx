// LAYOUT-01: top bar. Export and Import are stubs until M5.
import { CalendarRange, ChevronLeft, ChevronRight, Download, Grid3x3, Upload } from 'lucide-react';
import { formatWeekRange } from '../domain/format';
import { useClockStore } from '../store/clockStore';
import { useUiStore } from '../store/uiStore';
import { useWeekStore } from '../store/weekStore';
import { copyWeekToNext } from './actions';
import { AppMenu } from './AppMenu';
import { btn, iconBtn } from './ui/styles';

const stub = 'Available in a later release';

export function TopBar() {
  const week = useWeekStore((s) => s.week);
  const shiftWeek = useWeekStore((s) => s.shiftWeek);
  const goToToday = useWeekStore((s) => s.goToToday);
  const gridVisible = useUiStore((s) => s.gridVisible);
  const toggleGrid = useUiStore((s) => s.toggleGrid);
  const copyWeek = () => copyWeekToNext(week);

  return (
    <header className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950 px-3 py-2">
      <div className="flex items-center gap-2">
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
          onClick={() => goToToday(useClockStore.getState().now)}
        >
          Today
        </button>
        <span className="min-w-36 text-center text-sm text-zinc-200" aria-live="polite">
          {formatWeekRange(week)}
        </span>
        <button type="button" className={btn} onClick={copyWeek}>
          Copy week to next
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
          Grid
        </button>
        <button type="button" className={btn} disabled title={stub}>
          <Download className="size-4" aria-hidden />
          Export JSON
        </button>
        <button type="button" className={btn} disabled title={stub}>
          <Upload className="size-4" aria-hidden />
          Import JSON
        </button>
        <AppMenu />
      </div>
    </header>
  );
}
