// LIST-14: the Details popover with all fields, notes and actual time.
import { t } from '../../i18n/core';
import { formatDuration } from '../../domain/format';
import type { TaskRow } from '../../domain/listModel';
import { useDataStore } from '../../store/dataStore';
import { STATUS_STYLES } from '../statusStyles';
import { input, label } from '../ui/styles';
import { CategoryButton, DueField, EstimateField, PriorityButton, TagsField } from './FieldEditors';

export function DetailsContent({ row }: { row: TaskRow }) {
  const { task } = row;
  const updateTask = useDataStore((s) => s.updateTask);
  const addCategory = useDataStore((s) => s.addCategory);
  const endEditSession = useDataStore((s) => s.endEditSession);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div>
        <label className={label} htmlFor={`d-title-${task.id}`}>
          {t('details.title')}
        </label>
        <input
          id={`d-title-${task.id}`}
          className={input}
          value={task.title}
          onChange={(e) => updateTask(task.id, { title: e.target.value }, { coalesce: true })}
          onBlur={() => {
            if (task.title.trim() === '') updateTask(task.id, { title: t('details.untitled') });
            endEditSession();
          }}
        />
      </div>

      {/* PRIO-03: category and priority on one row. */}
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <label className={label} htmlFor={`d-cat-${task.id}`}>
            {t('details.category')}
          </label>
          <CategoryButton
            id={`d-cat-${task.id}`}
            label={t('details.category')}
            value={task.categoryId}
            onChange={(categoryId) => updateTask(task.id, { categoryId })}
            onCreate={(name, color) => addCategory({ name, color }, task.id)}
          />
        </div>
        <div className="min-w-0">
          <label className={label} htmlFor={`d-pri-${task.id}`}>
            {t('details.priority')}
          </label>
          <PriorityButton
            id={`d-pri-${task.id}`}
            label={t('details.priority')}
            variant="field"
            value={task.priority}
            onChange={(priority) => updateTask(task.id, { priority })}
          />
        </div>
      </div>

      <div>
        <span className={label}>{t('details.due')}</span>
        <DueField task={task} />
      </div>
      <div>
        <span className={label}>{t('details.estimate')}</span>
        <EstimateField task={task} />
      </div>
      <div>
        <span className={label}>{t('details.tags')}</span>
        <TagsField task={task} />
      </div>

      {/* RESIZE-03: the notes field takes the extra height of a larger window. */}
      <div className="flex flex-1 flex-col">
        <label className={label} htmlFor={`d-notes-${task.id}`}>
          {t('details.notes')}
        </label>
        <textarea
          id={`d-notes-${task.id}`}
          rows={4}
          className={`${input} min-h-24 flex-1`}
          value={task.notes}
          onChange={(e) => updateTask(task.id, { notes: e.target.value }, { coalesce: true })}
          onBlur={endEditSession}
        />
      </div>

      <dl className="grid grid-cols-2 gap-3 text-xs text-fg-3">
        <div>
          <dt>{t('statusMenu.menu')}</dt>
          <dd className="text-sm text-fg">{STATUS_STYLES[row.status].label}</dd>
        </div>
        <div>
          <dt>{t('block.actualTime')}</dt>
          <dd className="text-sm text-fg">
            {row.actualMinutes === null ? '—' : formatDuration(row.actualMinutes)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
