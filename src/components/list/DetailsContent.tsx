// LIST-14: the Details popover with all fields, notes and actual time.
import { formatDuration } from '../../domain/format';
import type { TaskRow } from '../../domain/listModel';
import { sortByOrder } from '../../domain/order';
import type { Priority } from '../../domain/schema';
import { useDataStore } from '../../store/dataStore';
import { PRIORITY_LABEL, PRIORITY_ORDER } from '../categoryStyles';
import { STATUS_STYLES } from '../statusStyles';
import { input, label } from '../ui/styles';
import { DueField, EstimateField, TagsField } from './FieldEditors';

export function DetailsContent({ row }: { row: TaskRow }) {
  const { task } = row;
  const categories = useDataStore((s) => s.categories);
  const updateTask = useDataStore((s) => s.updateTask);
  const endEditSession = useDataStore((s) => s.endEditSession);

  return (
    <div className="flex flex-col gap-3">
      <div>
        <label className={label} htmlFor={`d-title-${task.id}`}>
          Title
        </label>
        <input
          id={`d-title-${task.id}`}
          className={input}
          value={task.title}
          onChange={(e) => updateTask(task.id, { title: e.target.value }, { coalesce: true })}
          onBlur={() => {
            if (task.title.trim() === '') updateTask(task.id, { title: 'Untitled task' });
            endEditSession();
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor={`d-cat-${task.id}`}>
            Category
          </label>
          <select
            id={`d-cat-${task.id}`}
            className={input}
            value={task.categoryId ?? ''}
            onChange={(e) => updateTask(task.id, { categoryId: e.target.value || null })}
          >
            <option value="">Uncategorized</option>
            {sortByOrder(categories).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor={`d-pri-${task.id}`}>
            Priority
          </label>
          <select
            id={`d-pri-${task.id}`}
            className={input}
            value={task.priority ?? ''}
            onChange={(e) =>
              updateTask(task.id, { priority: (e.target.value || null) as Priority | null })
            }
          >
            <option value="">None</option>
            {[...PRIORITY_ORDER].reverse().map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <span className={label}>Due date</span>
        <DueField task={task} />
      </div>
      <div>
        <span className={label}>Estimate</span>
        <EstimateField task={task} />
      </div>
      <div>
        <span className={label}>Tags</span>
        <TagsField task={task} />
      </div>

      <div>
        <label className={label} htmlFor={`d-notes-${task.id}`}>
          Notes
        </label>
        <textarea
          id={`d-notes-${task.id}`}
          rows={4}
          className={input}
          value={task.notes}
          onChange={(e) => updateTask(task.id, { notes: e.target.value }, { coalesce: true })}
          onBlur={endEditSession}
        />
      </div>

      <dl className="grid grid-cols-2 gap-3 text-xs text-zinc-400">
        <div>
          <dt>Status</dt>
          <dd className="text-sm text-zinc-100">{STATUS_STYLES[row.status].label}</dd>
        </div>
        <div>
          <dt>Actual time</dt>
          <dd className="text-sm text-zinc-100">
            {row.actualMinutes === null ? '—' : formatDuration(row.actualMinutes)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
