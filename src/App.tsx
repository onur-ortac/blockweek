import { t } from './i18n/core';
import { useLanguage } from './i18n';
import { useEffect, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronRight, ListTodo } from 'lucide-react';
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
import { Tour } from './components/Tour';
import { useShortcuts } from './components/useShortcuts';
import { config } from './config';
import { browserClockEnv, startClock, useClockStore } from './store/clockStore';
import { listenToOtherTabs, useDataStore } from './store/dataStore';
import { useOverlayStore } from './store/overlayStore';
import { useUiStore } from './store/uiStore';
import { focusRing } from './components/ui/styles';
import { useApplyTheme } from './components/theme';
import { useOnScreenKeyboard, usePhone } from './components/ui/usePhone';
import type { MobileTab } from './domain/schema';

export default function App() {
  const corrupt = useDataStore((s) => s.loadError !== null);
  const theme = useApplyTheme();
  // I18N-03 / I18N-04: the language applies at once; the tree re-renders in it.
  const lang = useLanguage();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t('app.title');
  }, [lang]);

  // IO-11: follow other tabs. IO-08: remember the first run.
  useEffect(() => listenToOtherTabs(useDataStore, window), []);
  useEffect(() => {
    const ui = useUiStore.getState();
    if (ui.firstRunAt === null) ui.setFirstRunAt(new Date().toISOString());
  }, []);

  // DATA-16: nothing else renders while the stored data is unreadable.
  return corrupt ? (
    <>
      <CorruptDataScreen key={lang} />
      <Toaster theme={theme} position="bottom-right" duration={config.toastDurationMs} />
    </>
  ) : (
    <MainApp key={lang} theme={theme} />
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
  // MOB-02: one panel at a time on a phone, chosen with the bottom tab bar.
  const phone = usePhone();
  const tab = useUiStore((s) => s.mobileTab);
  const keyboardOpen = useOnScreenKeyboard(phone);

  // TOUR-01: replay from the ⋯ menu.
  const showTour = () => {
    useOverlayStore.getState().setTourReplay(true);
    useUiStore.getState().setTourDone(false);
  };

  // TIME-01: one minute-aligned clock.
  useEffect(() => startClock(useClockStore, browserClockEnv()), []);

  return (
    <Tooltip.Provider delayDuration={300}>
      <DndShell>
        <div className="flex h-dvh flex-col bg-canvas text-fg" data-phone={phone || undefined}>
          <TopBar onShowTour={showTour} />
          <Banners />
          <Tour />
          {phone ? (
            <main className="relative min-h-0 flex-1">
              {/* MOB-02: both panels stay mounted; the other one is hidden. */}
              <div
                className={`h-full ${tab === 'tasks' ? 'view-in' : 'hidden'}`}
                data-testid="phone-tasks"
              >
                <TaskListPanel query={query} onQueryChange={setQuery} />
              </div>
              <div
                className={`h-full ${tab === 'calendar' ? 'view-in' : 'hidden'}`}
                data-testid="phone-calendar"
              >
                <CalendarPanel active={tab === 'calendar'} />
              </div>
            </main>
          ) : (
            // LAYOUT-03: fixed 35 / 65 split. LAYOUT-04: stacked below 1024 px.
            <main
              className={`panel-split flex min-h-0 flex-1 flex-col max-lg:overflow-y-auto lg:grid ${
                listOpen ? 'lg:grid-cols-[35fr_65fr]' : 'lg:grid-cols-[0fr_100fr]'
              }`}
            >
              <StackToggle label={t('tabs.tasks')} open={listOpen} onToggle={toggleList} />
              {/* The panel keeps its width and slides out to the left instead of squeezing. */}
              <div
                className={`min-h-0 max-lg:h-[60dvh] max-lg:shrink-0 lg:flex lg:h-full lg:min-w-0 lg:justify-end lg:overflow-hidden ${listOpen ? '' : 'max-lg:hidden'}`}
                inert={!listOpen}
                data-open={listOpen}
              >
                <div className="panel-slide h-full lg:w-[35vw] lg:shrink-0">
                  <TaskListPanel query={query} onQueryChange={setQuery} />
                </div>
              </div>
              <StackToggle
                label={t('tabs.calendar')}
                open={calendarOpen}
                onToggle={() => setCalendarOpen((o) => !o)}
              />
              <div
                className={`min-h-0 min-w-0 max-lg:h-[85dvh] max-lg:shrink-0 lg:h-full ${calendarOpen ? '' : 'max-lg:hidden'}`}
              >
                {/* RESP-05: the calendar scrolls its own day area sideways. */}
                <div className="h-full">
                  <CalendarPanel />
                </div>
              </div>
            </main>
          )}
          {phone && !keyboardOpen ? <TabBar tab={tab} /> : null}
        </div>
        <ManageCategoriesDialog />
        <ArchiveDrawer />
        <ShortcutsDialog />
        {/* MOB-11: on a phone toasts sit above the tab bar and the home indicator. */}
        <Toaster
          theme={theme}
          position={phone ? 'bottom-center' : 'bottom-right'}
          duration={config.toastDurationMs}
          mobileOffset={{ bottom: 'calc(64px + env(safe-area-inset-bottom))' }}
        />
      </DndShell>
    </Tooltip.Provider>
  );
}

const TABS: { id: MobileTab; label: () => string; Icon: typeof ListTodo }[] = [
  { id: 'tasks', label: () => t('tabs.tasks'), Icon: ListTodo },
  { id: 'calendar', label: () => t('tabs.calendar'), Icon: CalendarDays },
];

/** MOB-02: the phone's bottom tab bar, above the home indicator (MOB-11). */
function TabBar({ tab }: { tab: MobileTab }) {
  const setTab = useUiStore((s) => s.setMobileTab);
  return (
    <nav
      aria-label={t('tabs.views')}
      className="safe-bottom safe-x flex shrink-0 border-t border-line bg-surface"
    >
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-current={tab === id ? 'page' : undefined}
          className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium motion-fast ${
            tab === id ? 'text-accent' : 'text-fg-3'
          } ${focusRing}`}
          onClick={() => setTab(id)}
        >
          <Icon className="size-5" aria-hidden />
          {label()}
        </button>
      ))}
    </nav>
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
