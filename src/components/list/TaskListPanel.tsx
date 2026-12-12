// Section 6: the left panel.
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { toISODate } from '../../domain/dates';
import { useMemo, useState } from 'react';
import {
  applyView,
  buildRows,
  completedGroups,
  groupByCategory,
  scopeProgress,
  type CompletedGroup,
  isFilterActive,
  isReorderEnabled,
  type TaskRow,
} from '../../domain/listModel';
import type { Category, LeftTab } from '../../domain/schema';
import { todayBlocks } from '../../domain/subtasks';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useUiStore } from '../../store/uiStore';
import { useWeekStore } from '../../store/weekStore';
import { archiveTasks, deleteTasks } from '../actions';
import { CATEGORY_DOT } from '../categoryStyles';
import { btn, focusRing } from '../ui/styles';
import { Collapse } from '../ui/Collapse';
import { useFlip } from '../ui/useFlip';
import { ConfirmDialog } from '../ui/Modal';
import { ListToolbar } from './ListToolbar';
import { QuickAdd } from './QuickAdd';
import { TaskCard } from './TaskCard';
import { LIST_SCROLLER_ID } from '../dndIds';

function CardList({
  rows,
  categories,
  now,
  reorderEnabled,
  completed = false,
}: {
  rows: TaskRow[];
  categories: Map<string, Category>;
  now: Date;
  reorderEnabled: boolean;
  completed?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => (
        <TaskCard
          key={row.task.id}
          row={row}
          category={row.task.categoryId ? (categories.get(row.task.categoryId) ?? null) : null}
          now={now}
          reorderEnabled={reorderEnabled}
          completed={completed}
        />
      ))}
    </ul>
  );
}

/** ORDER-08: the Completed tab, grouped by completion week. */
function CompletedTab({
  groups,
  categories,
  now,
  query,
}: {
  groups: CompletedGroup[];
  categories: Map<string, Category>;
  now: Date;
  query: string;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ids = groups.flatMap((g) => g.rows.map((r) => r.task.id));

  if (ids.length === 0) {
    return (
      <p className="anim-fade-in py-8 text-center text-sm text-zinc-400">
        {query.trim() === '' ? 'No completed tasks yet.' : 'No completed tasks match your search.'}
      </p>
    );
  }
  return (
    <section aria-label="Completed tasks">
      <div className="mb-2 flex items-center justify-end gap-1">
        <button
          type="button"
          className={`${btn} px-2 py-1 text-xs`}
          onClick={() => archiveTasks(ids)}
        >
          Archive all
        </button>
        <button
          type="button"
          className={`${btn} px-2 py-1 text-xs text-red-300`}
          onClick={() => setConfirmDelete(true)}
        >
          Delete all
        </button>
      </div>
      <div className="flex flex-col gap-3">
        {groups.map((g) => (
          <section key={g.week} aria-label={`Completed ${g.label}`}>
            <h3 className="mb-1 px-1 text-xs font-medium text-zinc-400">
              {g.label} <span className="font-normal">· {g.rows.length}</span>
            </h3>
            <CardList
              rows={g.rows}
              categories={categories}
              now={now}
              reorderEnabled={false}
              completed
            />
          </section>
        ))}
      </div>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${ids.length} completed ${ids.length === 1 ? 'task' : 'tasks'}?`}
        description="Their blocks are deleted from the calendar too. You can undo it right after."
        confirmLabel="Delete all"
        onConfirm={() => deleteTasks(ids)}
      />
    </section>
  );
}

const segment = (active: boolean) =>
  `motion-fast rounded-md px-2 py-0.5 text-xs ${focusRing} ${
    active ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-400 hover:text-zinc-100'
  }`;

/** ORDER-05 / ORDER-06 / ORDER-08: tabs, scope toggle and the progress header. */
function ListHeader({
  tab,
  completedCount,
  progress,
  today,
}: {
  tab: LeftTab;
  completedCount: number;
  progress: { done: number; total: number };
  today: { done: number; total: number } | null;
}) {
  const setLeftTab = useUiStore((s) => s.setLeftTab);
  const scope = useUiStore((s) => s.listScope);
  const setListScope = useUiStore((s) => s.setListScope);
  const percent = progress.total === 0 ? 0 : (progress.done / progress.total) * 100;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div role="tablist" aria-label="Task list" className="flex gap-1">
          {(['tasks', 'completed'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={`rounded-md px-2 py-1 text-sm motion-fast ${focusRing} ${
                tab === t
                  ? 'bg-zinc-800 font-medium text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
              onClick={() => setLeftTab(t)}
            >
              {t === 'tasks'
                ? 'Tasks'
                : `Completed${completedCount > 0 ? ` (${completedCount})` : ''}`}
            </button>
          ))}
        </div>
        {tab === 'tasks' ? (
          <div
            role="group"
            aria-label="Scope"
            className="flex rounded-lg border border-zinc-800 p-0.5"
          >
            <button
              type="button"
              aria-pressed={scope === 'all'}
              className={segment(scope === 'all')}
              onClick={() => setListScope('all')}
            >
              All
            </button>
            <button
              type="button"
              aria-pressed={scope === 'today'}
              className={segment(scope === 'today')}
              onClick={() => setListScope('today')}
            >
              Today
            </button>
          </div>
        ) : null}
      </div>
      {tab === 'tasks' && progress.total > 0 ? (
        <div className="flex items-center gap-2 text-xs text-zinc-400 tabular-nums">
          <span>
            {progress.done}/{progress.total} completed
          </span>
          <div
            role="progressbar"
            aria-label="Tasks completed"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-zinc-800"
          >
            <div
              className={`motion-base h-full rounded-full ${percent >= 100 ? 'bg-green-500' : 'bg-indigo-400'}`}
              style={{ width: `${percent}%`, transitionProperty: 'width, background-color' }}
            />
          </div>
          {today ? (
            <span aria-label={`Today ${today.done} of ${today.total} blocks done`}>
              Today {today.done}/{today.total}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function TaskListPanel({
  query,
  onQueryChange,
}: {
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const categories = useDataStore((s) => s.categories);
  const tasks = useDataStore((s) => s.tasks);
  const scheduleEntries = useDataStore((s) => s.scheduleEntries);
  const week = useWeekStore((s) => s.week);
  const now = useClockStore((s) => s.now);
  const listView = useUiStore((s) => s.listView);
  const sortBy = useUiStore((s) => s.sortBy);
  const filters = useUiStore((s) => s.filters);
  const clearFilters = useUiStore((s) => s.clearFilters);
  const collapsedGroups = useUiStore((s) => s.collapsedGroups);
  const toggleGroupCollapsed = useUiStore((s) => s.toggleGroupCollapsed);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const tab = useUiStore((s) => s.leftTab);
  const scope = useUiStore((s) => s.listScope);

  const rows = useMemo(
    () => buildRows({ categories, tasks, scheduleEntries }, week, now),
    [categories, tasks, scheduleEntries, week, now],
  );
  const active = useMemo(
    () => applyView(rows, { query, filters, sortBy, scope }, now),
    [rows, query, filters, sortBy, scope, now],
  );
  const doneGroups = useMemo(() => completedGroups(rows, query), [rows, query]);
  const completedCount = useMemo(() => rows.filter((r) => r.status === 'done').length, [rows]);
  const progress = useMemo(() => scopeProgress(rows, scope, now), [rows, scope, now]);
  const today = useMemo(() => {
    if (scope !== 'today') return null;
    const live = new Set(tasks.filter((t) => t.archivedAt === null).map((t) => t.id));
    return todayBlocks(scheduleEntries, live, toISODate(now));
  }, [scope, tasks, scheduleEntries, now]);

  const filtering = isFilterActive(filters) || query.trim() !== '';
  const reorderEnabled = isReorderEnabled(listView, { query, filters, sortBy });
  const groups = useMemo(
    () => (listView === 'grouped' ? groupByCategory(active, categories) : []),
    [listView, active, categories],
  );
  const hasAnyTask = tasks.some((t) => t.archivedAt === null);
  const nothingShown = active.length === 0;
  // MOTION-12: cards glide when they move, appear or leave.
  // Typing a search filters at once, so the results keep up with the keyboard.
  const flipRoot = useFlip(query);

  return (
    <section ref={flipRoot} aria-label="Tasks" className="flex h-full min-h-0 flex-col">
      <div className="flex flex-col gap-2 border-b border-zinc-800 p-3">
        <QuickAdd />
        <ListToolbar query={query} onQueryChange={onQueryChange} />
        <ListHeader tab={tab} completedCount={completedCount} progress={progress} today={today} />
      </div>

      <div id={LIST_SCROLLER_ID} data-flip-clip="" className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'completed' ? (
          <CompletedTab groups={doneGroups} categories={categoryMap} now={now} query={query} />
        ) : !hasAnyTask ? (
          <p className="anim-fade-in py-8 text-center text-sm text-zinc-400">
            No tasks yet. Type a title above and press Enter.
          </p>
        ) : nothingShown && filtering ? (
          <div className="anim-fade-in py-8 text-center text-sm text-zinc-400">
            <p>No tasks match your search or filters.</p>
            <button
              type="button"
              className={`${btn} mt-3`}
              onClick={() => {
                onQueryChange('');
                clearFilters();
              }}
            >
              Clear filters
            </button>
          </div>
        ) : nothingShown ? (
          <p className="anim-fade-in py-8 text-center text-sm text-zinc-400">
            {scope === 'today'
              ? 'Nothing planned for today.'
              : 'All done for this week. Completed tasks are in the Completed tab.'}
          </p>
        ) : listView === 'flat' ? (
          <SortableContext
            items={active.map((r) => r.task.id)}
            strategy={verticalListSortingStrategy}
          >
            <CardList
              rows={active}
              categories={categoryMap}
              now={now}
              reorderEnabled={reorderEnabled}
            />
          </SortableContext>
        ) : (
          <div className="flex flex-col gap-3">
            {groups.map((g) => {
              const collapsed = collapsedGroups.includes(g.categoryId);
              const name = g.category?.name ?? 'Uncategorized';
              return (
                <section key={g.categoryId ?? 'uncategorized'} aria-label={name}>
                  <button
                    type="button"
                    className={`mb-1 flex w-full items-center gap-2 rounded px-1 py-1 text-sm font-medium text-zinc-200 motion-fast hover:bg-zinc-900 ${focusRing}`}
                    aria-expanded={!collapsed}
                    onClick={() => toggleGroupCollapsed(g.categoryId)}
                  >
                    {collapsed ? (
                      <ChevronRight className="size-4" />
                    ) : (
                      <ChevronDown className="size-4" />
                    )}
                    {g.category ? (
                      <span
                        className={`size-2.5 rounded-full ${CATEGORY_DOT[g.category.color]}`}
                        aria-hidden
                      />
                    ) : null}
                    {name}
                    <span className="text-xs font-normal text-zinc-400">{g.rows.length}</span>
                  </button>
                  <Collapse open={!collapsed}>
                    <SortableContext items={[]} strategy={verticalListSortingStrategy}>
                      <CardList
                        rows={g.rows}
                        categories={categoryMap}
                        now={now}
                        reorderEnabled={false}
                      />
                    </SortableContext>
                  </Collapse>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
