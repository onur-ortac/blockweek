// LIST-09, LIST-11, LIST-12: search, sort, view and filters.
import { t, type MessageKey } from '../../i18n/core';
import { Checkbox, Popover } from 'radix-ui';
import { Check, Filter, LayoutList, Rows3, Search, SlidersHorizontal, X } from 'lucide-react';
import { allTags, isFilterActive } from '../../domain/listModel';
import { sortByOrder } from '../../domain/order';
import type { Filters, Priority, SortBy, Status } from '../../domain/schema';
import { useDataStore } from '../../store/dataStore';
import { useOverlayStore } from '../../store/overlayStore';
import { useUiStore } from '../../store/uiStore';
import { CATEGORY_DOT, PRIORITY_LABEL, PRIORITY_ORDER } from '../categoryStyles';
import { STATUS_ORDER, STATUS_STYLES } from '../statusStyles';
import { btn, btnGhost, focusRing, iconBtn, input, menuItem, popoverContent } from '../ui/styles';

export const SEARCH_ID = 'task-search';

const SORTS: [SortBy, MessageKey][] = [
  ['manual', 'sort.manual'],
  ['priority', 'details.priority'],
  ['dueDate', 'details.due'],
  ['created', 'sort.created'],
];

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function Option({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-fill">
      <Checkbox.Root
        checked={checked}
        onCheckedChange={onChange}
        className={`flex size-4 items-center justify-center rounded border border-line-2 bg-surface data-[state=checked]:border-indigo-400 data-[state=checked]:bg-indigo-500 ${focusRing}`}
      >
        <Checkbox.Indicator>
          <Check className="size-3 text-white" strokeWidth={3} />
        </Checkbox.Indicator>
      </Checkbox.Root>
      {children}
    </label>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mb-2">
      <legend className="mb-0.5 text-xs font-medium text-fg-3">{title}</legend>
      {children}
    </fieldset>
  );
}

/** LOOK-03: a segmented control; the chosen segment is a raised surface. */
const viewSegment = (active: boolean) =>
  `motion-fast press inline-flex size-7 items-center justify-center rounded-md ${focusRing} ${
    active ? 'bg-surface text-fg shadow-card' : 'text-fg-3 hover:text-fg'
  }`;

/** LIST-11: flat list or grouped by category. */
function ViewToggle({ className = '' }: { className?: string }) {
  const listView = useUiStore((s) => s.listView);
  const setListView = useUiStore((s) => s.setListView);
  return (
    <div
      className={`flex shrink-0 rounded-lg bg-fill p-0.5 ${className}`}
      role="group"
      aria-label={t('view.label')}
    >
      <button
        type="button"
        className={viewSegment(listView === 'flat')}
        aria-pressed={listView === 'flat'}
        aria-label={t('view.flat')}
        title={t('view.flat')}
        onClick={() => setListView('flat')}
      >
        <LayoutList className="size-4" />
      </button>
      <button
        type="button"
        className={viewSegment(listView === 'grouped')}
        aria-pressed={listView === 'grouped'}
        aria-label={t('view.grouped')}
        title={t('view.grouped')}
        onClick={() => setListView('grouped')}
      >
        <Rows3 className="size-4" />
      </button>
    </div>
  );
}

export function ListToolbar({
  query,
  onQueryChange,
}: {
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const categories = useDataStore((s) => s.categories);
  const tasks = useDataStore((s) => s.tasks);
  const sortBy = useUiStore((s) => s.sortBy);
  const setSortBy = useUiStore((s) => s.setSortBy);
  const filters = useUiStore((s) => s.filters);
  const setFilters = useUiStore((s) => s.setFilters);
  const clearFilters = useUiStore((s) => s.clearFilters);
  const setManageOpen = useOverlayStore((s) => s.setManageCategoriesOpen);

  const active = isFilterActive(filters);
  const count =
    filters.categoryIds.length +
    filters.statuses.length +
    filters.priorities.length +
    filters.tags.length +
    (filters.hideDeferred ? 1 : 0);
  const patch = (p: Partial<Filters>) => setFilters(p);
  const tags = allTags(tasks.filter((t) => t.archivedAt === null));

  return (
    // RESP-06: the search shrinks to 120 px first; in a narrow panel Sort and View
    // fold into a View options menu.
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-30 flex-1 basis-40">
        <Search
          className="pointer-events-none absolute top-2 left-2.5 size-4 text-fg-4"
          aria-hidden
        />
        <input
          id={SEARCH_ID}
          type="search"
          aria-label={t('search.label')}
          placeholder={t('search.placeholder')}
          className={`${input} pr-7 pl-8 [&::-webkit-search-cancel-button]:hidden`}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              if (query !== '') onQueryChange('');
              else (e.target as HTMLInputElement).blur();
            }
          }}
        />
        {query !== '' ? (
          <button
            type="button"
            className={`${iconBtn} absolute top-0.5 right-0.5 size-6`}
            aria-label={t('search.clear')}
            onClick={() => onQueryChange('')}
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      <label className="sr-only" htmlFor="task-sort">
        {t('sort.by')}
      </label>
      <select
        id="task-sort"
        className={`${btnGhost} shrink-0 cursor-pointer appearance-none @max-sm:hidden`}
        value={sortBy}
        onChange={(e) => setSortBy(e.target.value as SortBy)}
      >
        {SORTS.map(([value, text]) => (
          <option key={value} value={value}>
            {t('sort.option', { name: t(text) })}
          </option>
        ))}
      </select>

      <ViewToggle className="@max-sm:hidden" />

      <Popover.Root>
        <Popover.Trigger
          className={`${iconBtn} size-8 shrink-0 @sm:hidden!`}
          aria-label={t('view.options')}
          title={t('view.options')}
        >
          <SlidersHorizontal className="size-4" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            data-sheet=""
            className={`${popoverContent} w-56`}
            align="end"
            sideOffset={6}
            collisionPadding={8}
          >
            <fieldset className="mb-3">
              <legend className="mb-1 text-xs font-medium text-fg-3">{t('sort.by')}</legend>
              <div role="radiogroup" aria-label={t('sort.by')} className="flex flex-col">
                {SORTS.map(([value, text]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={sortBy === value}
                    className={`${menuItem} w-full justify-between hover:bg-fill ${focusRing}`}
                    onClick={() => setSortBy(value)}
                  >
                    {t(text)}
                    {sortBy === value ? <Check className="size-4" aria-hidden /> : null}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-fg-3">{t('view.title')}</span>
              <ViewToggle />
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <Popover.Root>
        <Popover.Trigger
          className={`${btnGhost} shrink-0 ${active ? 'text-accent hover:text-accent' : ''}`}
        >
          <Filter className="size-4" aria-hidden />
          {t('filters.title')}
          {active ? ` (${count})` : ''}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            data-sheet=""
            className={`${popoverContent} w-72`}
            align="end"
            sideOffset={6}
            collisionPadding={8}
          >
            <FilterGroup title={t('details.category')}>
              <Option
                checked={filters.categoryIds.includes(null)}
                onChange={() => patch({ categoryIds: toggle(filters.categoryIds, null) })}
              >
                {t('cat.uncategorized')}
              </Option>
              {sortByOrder(categories).map((c) => (
                <Option
                  key={c.id}
                  checked={filters.categoryIds.includes(c.id)}
                  onChange={() => patch({ categoryIds: toggle(filters.categoryIds, c.id) })}
                >
                  <span className={`size-2.5 rounded-full ${CATEGORY_DOT[c.color]}`} aria-hidden />
                  {c.name}
                </Option>
              ))}
              <button
                type="button"
                className="mt-1 text-xs text-fg-3 underline hover:text-fg"
                onClick={() => setManageOpen(true)}
              >
                {t('menu.manageCategories')}
              </button>
            </FilterGroup>
            <FilterGroup title={t('statusMenu.menu')}>
              {STATUS_ORDER.map((s: Status) => (
                <Option
                  key={s}
                  checked={filters.statuses.includes(s)}
                  onChange={() => patch({ statuses: toggle(filters.statuses, s) })}
                >
                  {STATUS_STYLES[s].label}
                </Option>
              ))}
            </FilterGroup>
            <FilterGroup title={t('details.priority')}>
              {[...PRIORITY_ORDER].reverse().map((p: Priority) => (
                <Option
                  key={p}
                  checked={filters.priorities.includes(p)}
                  onChange={() => patch({ priorities: toggle(filters.priorities, p) })}
                >
                  {PRIORITY_LABEL[p]}
                </Option>
              ))}
            </FilterGroup>
            {tags.length > 0 ? (
              <FilterGroup title={t('filters.tag')}>
                {tags.map((t) => (
                  <Option
                    key={t}
                    checked={filters.tags.includes(t)}
                    onChange={() => patch({ tags: toggle(filters.tags, t) })}
                  >
                    {t}
                  </Option>
                ))}
              </FilterGroup>
            ) : null}
            <FilterGroup title={t('filters.other')}>
              <Option
                checked={filters.hideDeferred}
                onChange={() => patch({ hideDeferred: !filters.hideDeferred })}
              >
                {t('filters.hideDeferred')}
              </Option>
            </FilterGroup>
            <button type="button" className={btn} disabled={!active} onClick={clearFilters}>
              {t('filters.clear')}
            </button>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
