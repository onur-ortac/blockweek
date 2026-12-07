import { useEffect, useState } from 'react';
import { Tooltip } from 'radix-ui';
import { Toaster } from 'sonner';
import { CalendarPanel } from './components/calendar/CalendarPanel';
import { Banners } from './components/data/Banners';
import { CorruptDataScreen } from './components/data/CorruptDataScreen';
import { DndShell } from './components/DndShell';
import { ArchiveDrawer } from './components/dialogs/ArchiveDrawer';
import { ManageCategoriesDialog } from './components/dialogs/ManageCategoriesDialog';
import { TaskListPanel } from './components/list/TaskListPanel';
import { TopBar } from './components/TopBar';
import { useShortcuts } from './components/useShortcuts';
import { config } from './config';
import { browserClockEnv, startClock, useClockStore } from './store/clockStore';
import { listenToOtherTabs, useDataStore } from './store/dataStore';
import { useUiStore } from './store/uiStore';

export default function App() {
  const corrupt = useDataStore((s) => s.loadError !== null);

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
      <Toaster theme="dark" position="bottom-right" duration={config.toastDurationMs} />
    </>
  ) : (
    <MainApp />
  );
}

function MainApp() {
  // DATA-13: the search query is not persisted.
  const [query, setQuery] = useState('');
  useShortcuts();

  // TIME-01: one minute-aligned clock.
  useEffect(() => startClock(useClockStore, browserClockEnv()), []);

  return (
    <Tooltip.Provider delayDuration={300}>
      <DndShell>
        <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
          <TopBar />
          <Banners />
          {/* LAYOUT-03: fixed 35 / 65 split */}
          <main className="grid min-h-0 flex-1 grid-cols-[35fr_65fr]">
            <TaskListPanel query={query} onQueryChange={setQuery} />
            <CalendarPanel />
          </main>
        </div>
        <ManageCategoriesDialog />
        <ArchiveDrawer />
        <Toaster theme="dark" position="bottom-right" duration={config.toastDurationMs} />
      </DndShell>
    </Tooltip.Provider>
  );
}
