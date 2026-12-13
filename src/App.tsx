import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Tooltip } from 'radix-ui';
import { Toaster } from 'sonner';
import { CalendarPanel } from './components/calendar/CalendarPanel';
import { Banners } from './components/data/Banners';
import { CorruptDataScreen } from './components/data/CorruptDataScreen';
import { DndShell } from './components/DndShell';
import { ArchiveDrawer } from './components/dialogs/ArchiveDrawer';
import { ManageCategoriesDialog } from './components/dialogs/ManageCategoriesDialog';
import { ShortcutsDialog } from './components/dialogs/ShortcutsDialog';
import { TaskListPanel } from './components/list/TaskListPanel';
import { TopBar } from './components/TopBar';
import { useShortcuts } from './components/useShortcuts';
import { config } from './config';
import { browserClockEnv, startClock, useClockStore } from './store/clockStore';
import { listenToOtherTabs, useDataStore } from './store/dataStore';
import { useUiStore } from './store/uiStore';
import { focusRing } from './components/ui/styles';
import { useApplyTheme } from './components/theme';

export default function App() {
  const corrupt = useDataStore((s) => s.loadError !== null);
  const theme = useApplyTheme();

  // IO-11: follow other tabs. IO-08: remember the first run.
  useEffect(() => listenToOtherTabs(useDataStore, window), []);
  useEffect(() => {
    const ui = useUiStore.getState();
    if (ui.firstRunAt === null) ui.setFirstRunAt(new Date().toISOString());
  }, []);

  // DATA-16: nothing else renders while the stored data is unreadable.
  return corrupt ? (
    <>
      <CorruptDataScreen />
      <Toaster theme={theme} position="bottom-right" duration={config.toastDurationMs} />
    </>
  ) : (
    <MainApp theme={theme} />
  );
}

function MainApp({ theme }: { theme: 'light' | 'dark' }) {
  // DATA-13: the search query is not persisted.
  const [query, setQuery] = useState('');
  useShortcuts();
  // LAYOUT-04: below 1024 px the panels stack and each can be collapsed. Not persisted.
  // LAYOUT-07: one "list panel open" preference for the side-by-side and stacked layouts.
  const listOpen = useUiStore((s) => s.listPanelOpen);
  const toggleList = useUiStore((s) => s.toggleListPanel);
  const [calendarOpen, setCalendarOpen] = useState(true);

  // TIME-01: one minute-aligned clock.
  useEffect(() => startClock(useClockStore, browserClockEnv()), []);

  return (
    <Tooltip.Provider delayDuration={300}>
      <DndShell>
        <div className="flex h-screen flex-col bg-canvas text-fg">
          <TopBar />
          <Banners />
          {/* LAYOUT-03: fixed 35 / 65 split. LAYOUT-04: stacked below 1024 px. */}
          <main
            className={`panel-split flex min-h-0 flex-1 flex-col max-lg:overflow-y-auto lg:grid ${
              listOpen ? 'lg:grid-cols-[35fr_65fr]' : 'lg:grid-cols-[0fr_100fr]'
            }`}
          >
            <StackToggle label="Tasks" open={listOpen} onToggle={toggleList} />
            {/* The panel keeps its width and slides out to the left instead of squeezing. */}
            <div
              className={`min-h-0 max-lg:h-[60vh] max-lg:shrink-0 lg:flex lg:h-full lg:min-w-0 lg:justify-end lg:overflow-hidden ${listOpen ? '' : 'max-lg:hidden'}`}
              inert={!listOpen}
              data-open={listOpen}
            >
              <div className="panel-slide h-full lg:w-[35vw] lg:shrink-0">
                <TaskListPanel query={query} onQueryChange={setQuery} />
              </div>
            </div>
            <StackToggle
              label="Calendar"
              open={calendarOpen}
              onToggle={() => setCalendarOpen((o) => !o)}
            />
            <div
              className={`min-h-0 min-w-0 max-lg:h-[85vh] max-lg:shrink-0 lg:h-full ${calendarOpen ? '' : 'max-lg:hidden'}`}
            >
              {/* RESP-05: the calendar scrolls its own day area sideways. */}
              <div className="h-full">
                <CalendarPanel />
              </div>
            </div>
          </main>
        </div>
        <ManageCategoriesDialog />
        <ArchiveDrawer />
        <ShortcutsDialog />
        <Toaster theme={theme} position="bottom-right" duration={config.toastDurationMs} />
      </DndShell>
    </Tooltip.Provider>
  );
}

/** LAYOUT-04: collapse handle shown only while the panels are stacked. */
function StackToggle({
  label,
  open,
  onToggle,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={`flex shrink-0 items-center gap-1.5 border-b border-line bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-fill lg:hidden ${focusRing}`}
      aria-expanded={open}
      onClick={onToggle}
    >
      {open ? (
        <ChevronDown className="size-4" aria-hidden />
      ) : (
        <ChevronRight className="size-4" aria-hidden />
      )}
      {label}
    </button>
  );
}
