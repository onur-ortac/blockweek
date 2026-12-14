// LAYOUT-01: top bar.
import {
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Download,
  Grid3x3,
  Moon,
  PanelLeft,
  Rows3,
  Sun,
} from 'lucide-react';
import { config } from '../config';
import { formatWeekRange, formatWeekRangeShort } from '../domain/format';
import { topBarLevel } from '../domain/responsive';
import { useT } from '../i18n';
import { useClockStore } from '../store/clockStore';
import { useUiStore } from '../store/uiStore';
import { useWeekStore } from '../store/weekStore';
import { copyWeekToNext } from './actions';
import { AppMenu } from './AppMenu';
import { Logo } from './Logo';
import { ImportButton } from './data/ImportButton';
import { exportData, openImportPicker } from './data/ioActions';
import { btnGhost, iconBtn } from './ui/styles';
import { toggleTheme, useResolvedTheme } from './theme';
import { useElementWidth } from './ui/useElementWidth';
import { usePhone } from './ui/usePhone';

export function TopBar({ onShowTour }: { onShowTour?: () => void }) {
  const t = useT();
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
  const theme = useResolvedTheme();
  // RESP-03: one row with a fixed height; it gives way step by step as it narrows.
  const [headerRef, width] = useElementWidth<HTMLElement>(window.innerWidth);
  const level = topBarLevel(width);
  const labels = level === 0;
  const folded = level === 3;
  const compact = width < config.topBarCompactBelow;
  // MOB-02 / MOB-10: no list toggle on a phone; the tab bar switches panels.
  const phone = usePhone();

  return (
    <header
      ref={headerRef}
      data-level={level}
      className={`flex shrink-0 items-center justify-between overflow-hidden border-b border-line bg-canvas whitespace-nowrap ${phone ? 'safe-top h-[calc(49px+env(safe-area-inset-top))]' : 'h-[49px]'} ${compact ? 'gap-1 px-2' : 'gap-4 px-4'}`}
    >
      <div className="flex shrink-0 items-center gap-2">
        {/* LAYOUT-07: hide the task list to see the calendar at full width. */}
        <button
          type="button"
          hidden={phone}
          className={`${iconBtn} ${listOpen ? '' : 'text-fg'}`}
          aria-label={listOpen ? t('top.hideList') : t('top.showList')}
          aria-pressed={!listOpen}
          title={listOpen ? t('top.hideListTip') : t('top.showListTip')}
          onClick={toggleList}
        >
          <PanelLeft className="size-[18px]" />
        </button>
        <Logo className="size-5 text-accent" />
        <span className={`text-[15px] font-semibold tracking-tight ${compact ? 'sr-only' : ''}`}>
          Blockweek
        </span>
      </div>

      <nav className="flex min-w-0 items-center gap-1" aria-label={t('top.week')}>
        <button
          type="button"
          className={iconBtn}
          aria-label={t('top.prevWeek')}
          onClick={() => shiftWeek(-1)}
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          className={iconBtn}
          aria-label={t('top.nextWeek')}
          onClick={() => shiftWeek(1)}
        >
          <ChevronRight className="size-5" />
        </button>
        <button
          type="button"
          className={`${btnGhost} ${compact ? 'px-1.5' : ''}`}
          title={t('top.todayTip')}
          onClick={() => goToToday(useClockStore.getState().now)}
        >
          {t('top.today')}
        </button>
        <span
          className={`min-w-0 truncate text-center text-sm font-medium text-fg tabular-nums ${level >= 2 ? '' : 'min-w-40'}`}
          aria-live="polite"
          title={formatWeekRange(week)}
        >
          {/* MOTION-08: the range cross-fades with the columns. */}
          <span key={week} className="anim-fade-in inline-block">
            {level >= 2 ? formatWeekRangeShort(week) : formatWeekRange(week)}
          </span>
        </span>
        {folded ? null : (
          <button
            type="button"
            className={btnGhost}
            title={t('top.copyWeekTip')}
            aria-label={labels ? undefined : t('menu.copyWeek')}
            onClick={copyWeek}
          >
            <CopyPlus className="size-4" aria-hidden />
            {labels ? <span>{t('menu.copyWeek')}</span> : null}
          </button>
        )}
      </nav>

      <div className="flex shrink-0 items-center gap-1">
        {folded ? null : (
          <>
            <button
              type="button"
              className={btnGhost}
              aria-pressed={gridVisible}
              title={t('top.gridTip')}
              aria-label={labels ? undefined : t('menu.grid')}
              onClick={toggleGrid}
            >
              <Grid3x3 className="size-4" aria-hidden />
              {labels ? <span>{t('menu.grid')}</span> : null}
            </button>
            {/* CAL-17 */}
            <button
              type="button"
              className={btnGhost}
              aria-pressed={details}
              title={t('top.detailsTip')}
              aria-label={labels ? undefined : t('menu.showDetails')}
              onClick={toggleDetails}
            >
              <Rows3 className="size-4" aria-hidden />
              {labels ? <span>{t('menu.showDetails')}</span> : null}
            </button>
            <button
              type="button"
              className={btnGhost}
              title={t('menu.export')}
              aria-label={labels ? undefined : t('menu.export')}
              onClick={exportData}
            >
              <Download className="size-4" aria-hidden />
              {labels ? <span>{t('menu.export')}</span> : null}
            </button>
          </>
        )}
        <ImportButton showLabel={labels} hidden={folded} />
        {/* THEME-04: one click switches light and dark. */}
        <button
          type="button"
          className={iconBtn}
          aria-label={theme === 'dark' ? t('top.toLight') : t('top.toDark')}
          title={theme === 'dark' ? t('top.lightTip') : t('top.darkTip')}
          onClick={toggleTheme}
        >
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
        <AppMenu
          onShowTour={onShowTour}
          folded={
            folded
              ? {
                  gridVisible,
                  onToggleGrid: toggleGrid,
                  details,
                  onToggleDetails: toggleDetails,
                  onCopyWeek: copyWeek,
                  onExport: exportData,
                  onImport: openImportPicker,
                }
              : null
          }
        />
      </div>
    </header>
  );
}
