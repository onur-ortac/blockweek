// LIST-13: quick add row, title + Enter, with a category and a priority picker (PRIO-01).
import { t } from '../../i18n/core';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { buildRows, isHiddenByFilters } from '../../domain/listModel';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useUiStore } from '../../store/uiStore';
import { useWeekStore } from '../../store/weekStore';
import { btnPrimary, input } from '../ui/styles';
import { CategoryButton, PriorityButton } from './FieldEditors';

export const QUICK_ADD_ID = 'quick-add-input';

/** RESP-04: below this row width the pickers and Add become icons. */
const narrow = '@max-md:hidden';

export function QuickAdd({ query, onClearQuery }: { query: string; onClearQuery: () => void }) {
  const categories = useDataStore((s) => s.categories);
  const addTask = useDataStore((s) => s.addTask);
  const addCategory = useDataStore((s) => s.addCategory);
  const priority = useUiStore((s) => s.quickAddPriority);
  const setPriority = useUiStore((s) => s.setQuickAddPriority);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');

  const known = categories.some((c) => c.id === categoryId) ? categoryId : '';

  const submit = () => {
    const text = title.trim();
    if (text === '') return;
    // PRIO-04: one mutation, so one undo step.
    const id = addTask({ title: text, categoryId: known || null, priority });
    setTitle('');
    // PRIO-05: say so when the new task is hidden by the search or filters.
    const ui = useUiStore.getState();
    const data = useDataStore.getState();
    const now = useClockStore.getState().now;
    const row = buildRows(data, useWeekStore.getState().week, now).find((r) => r.task.id === id);
    if (row && isHiddenByFilters(row, ui.filters, query)) {
      toast(t('quickAdd.hidden'), {
        action: {
          label: t('filters.clear'),
          onClick: () => {
            onClearQuery();
            useUiStore.getState().clearFilters();
          },
        },
      });
    }
  };

  return (
    <div className="@container">
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          id={QUICK_ADD_ID}
          aria-label={t('quickAdd.field')}
          placeholder={t('quickAdd.placeholder')}
          className={`${input} min-w-30 flex-1`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') (e.target as HTMLInputElement).blur();
          }}
        />
        <CategoryButton
          label={t('quickAdd.category')}
          className="w-40! shrink-0 @max-md:w-auto! @max-md:px-2.5"
          textClassName={narrow}
          value={known || null}
          onChange={(id) => setCategoryId(id ?? '')}
          onCreate={(name, color) => addCategory({ name, color })}
        />
        <PriorityButton
          label={t('quickAdd.priority')}
          variant="quiet"
          className="shrink-0"
          textClassName={narrow}
          value={priority}
          onChange={setPriority}
        />
        <button
          type="submit"
          className={`${btnPrimary} shrink-0 @max-md:px-2`}
          aria-label={t('quickAdd.add')}
          disabled={title.trim() === ''}
        >
          <Plus className="size-4" aria-hidden />
          <span className={narrow}>{t('quickAdd.add')}</span>
        </button>
      </form>
    </div>
  );
}
