import { useEffect, useState } from 'react';
import { Tooltip } from 'radix-ui';
import { Toaster } from 'sonner';
import { CalendarPanel } from './components/calendar/CalendarPanel';
import { DndShell } from './components/DndShell';
import { ArchiveDrawer } from './components/dialogs/ArchiveDrawer';
import { ManageCategoriesDialog } from './components/dialogs/ManageCategoriesDialog';
import { TaskListPanel } from './components/list/TaskListPanel';
import { TopBar } from './components/TopBar';
import { useShortcuts } from './components/useShortcuts';
import { config } from './config';
import { browserClockEnv, startClock, useClockStore } from './store/clockStore';

export default function App() {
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
