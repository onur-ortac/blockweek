// Section 6: the left panel.
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  applyView,
  buildRows,
  groupByCategory,
  isFilterActive,
  isReorderEnabled,
  type TaskRow,
} from '../../domain/listModel';
import type { Category } from '../../domain/schema';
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

function CompletedSection({
  rows,
  categories,
  now,
}: {
  rows: TaskRow[];
  categories: Map<string, Category>;
  now: Date;
}) {
  const open = useUiStore((s) => s.completedSectionOpen);
  const setOpen = useUiStore((s) => s.setCompletedSectionOpen);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ids = rows.map((r) => r.task.id);

  return (
    <section aria-label="Completed" className="mt-4 border-t border-zinc-800 pt-2">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className={`flex items-center gap-1 rounded px-1 py-1 text-sm font-medium text-zinc-300 motion-fast hover:text-zinc-100 ${focusRing}`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          Completed ({rows.length})
        </button>
        {open && rows.length > 0 ? (
          <div className="anim-fade-in flex gap-1">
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
        ) : null}
      </div>
      <Collapse open={open}>
        {rows.length === 0 ? (
          <p className="px-1 py-3 text-sm text-zinc-400">No completed tasks yet.</p>
        ) : (
          <div className="mt-2">
            <CardList
              rows={rows}
              categories={categories}
              now={now}
              reorderEnabled={false}
              completed
            />
          </div>
        )}
      </Collapse>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${rows.length} completed ${rows.length === 1 ? 'task' : 'tasks'}?`}
        description="Their blocks are deleted from the calendar too. You can undo it right after."
        confirmLabel="Delete all"
        onConfirm={() => deleteTasks(ids)}
      />
    </section>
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

  const { active, completed } = useMemo(() => {
    const rows = buildRows({ categories, tasks, scheduleEntries }, week, now);
    return applyView(rows, { query, filters, sortBy }, scheduleEntries);
  }, [categories, tasks, scheduleEntries, week, now, query, filters, sortBy]);

  const filtering = isFilterActive(filters) || query.trim() !== '';
  const reorderEnabled = isReorderEnabled(listView, { query, filters, sortBy });
  const groups = useMemo(
    () => (listView === 'grouped' ? groupByCategory(active, categories) : []),
    [listView, active, categories],
  );
  const hasAnyTask = tasks.some((t) => t.archivedAt === null);
  const nothingShown = active.length === 0 && completed.length === 0;
  // MOTION-12: cards glide when they move, appear or leave (Done -> Completed too).
  // Typing a search filters at once, so the results keep up with the keyboard.
  const flipRoot = useFlip(query);

  return (
    <section ref={flipRoot} aria-label="Tasks" className="flex h-full min-h-0 flex-col">
      <div className="flex flex-col gap-2 border-b border-zinc-800 p-3">
        <QuickAdd />
        <ListToolbar query={query} onQueryChange={onQueryChange} />
      </div>

      <div id={LIST_SCROLLER_ID} data-flip-clip="" className="min-h-0 flex-1 overflow-y-auto p-3">
        {!hasAnyTask ? (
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

        {hasAnyTask || completed.length > 0 ? (
          <CompletedSection rows={completed} categories={categoryMap} now={now} />
        ) : null}
      </div>
    </section>
  );
}
