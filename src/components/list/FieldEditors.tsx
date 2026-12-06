// Field editors shared by the chip popovers (LIST-14) and the Details popover.
import { Check, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { ESTIMATE_PRESETS, parseEstimate } from '../../domain/estimate';
import { formatDuration } from '../../domain/format';
import { sortByOrder } from '../../domain/order';
import type { Priority, Task } from '../../domain/schema';
import { useDataStore } from '../../store/dataStore';
import { CATEGORY_DOT, PRIORITY_FLAG, PRIORITY_LABEL, PRIORITY_ORDER } from '../categoryStyles';
import { Flag } from 'lucide-react';
import { btn, focusRing, input, menuItem } from '../ui/styles';

type TaskField = Pick<Task, 'id'>;

const pickRow = `${menuItem} w-full justify-between`;

export function CategoryPicker({
  task,
  onDone,
}: {
  task: TaskField & Pick<Task, 'categoryId'>;
  onDone?: () => void;
}) {
  const categories = useDataStore((s) => s.categories);
  const updateTask = useDataStore((s) => s.updateTask);
  const pick = (categoryId: string | null) => {
    updateTask(task.id, { categoryId });
    onDone?.();
  };
  return (
    <ul className="flex flex-col" aria-label="Category">
      <li>
        <button type="button" className={pickRow} onClick={() => pick(null)}>
          <span className="flex items-center gap-2 text-zinc-300">Uncategorized</span>
          {task.categoryId === null ? <Check className="size-4" aria-label="Selected" /> : null}
        </button>
      </li>
      {sortByOrder(categories).map((c) => (
        <li key={c.id}>
          <button type="button" className={pickRow} onClick={() => pick(c.id)}>
            <span className="flex items-center gap-2">
              <span className={`size-2.5 rounded-full ${CATEGORY_DOT[c.color]}`} aria-hidden />
              {c.name}
            </span>
            {task.categoryId === c.id ? <Check className="size-4" aria-label="Selected" /> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PriorityPicker({
  task,
  onDone,
}: {
  task: TaskField & Pick<Task, 'priority'>;
  onDone?: () => void;
}) {
  const updateTask = useDataStore((s) => s.updateTask);
  const pick = (priority: Priority | null) => {
    updateTask(task.id, { priority });
    onDone?.();
  };
  return (
    <ul className="flex flex-col" aria-label="Priority">
      <li>
        <button type="button" className={pickRow} onClick={() => pick(null)}>
          <span className="text-zinc-300">None</span>
          {task.priority === null ? <Check className="size-4" aria-label="Selected" /> : null}
        </button>
      </li>
      {[...PRIORITY_ORDER].reverse().map((p) => (
        <li key={p}>
          <button type="button" className={pickRow} onClick={() => pick(p)}>
            <span className="flex items-center gap-2">
              <Flag className={`size-3.5 ${PRIORITY_FLAG[p]}`} aria-hidden />
              {PRIORITY_LABEL[p]}
            </span>
            {task.priority === p ? <Check className="size-4" aria-label="Selected" /> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function DueField({ task }: { task: TaskField & Pick<Task, 'dueDate'> }) {
  const updateTask = useDataStore((s) => s.updateTask);
  return (
    <div className="flex items-center gap-2">
      <input
        type="date"
        lang="en-GB"
        aria-label="Due date"
        className={input}
        value={task.dueDate ?? ''}
        onChange={(e) => updateTask(task.id, { dueDate: e.target.value || null })}
      />
      {task.dueDate !== null ? (
        <button
          type="button"
          className={btn}
          aria-label="Clear due date"
          onClick={() => updateTask(task.id, { dueDate: null })}
        >
          Clear
        </button>
      ) : null}
    </div>
  );
}

/** LIST-16: presets and free input (`90`, `1h30`, `1.5h`, `45m`). */
export function EstimateField({
  task,
  onDone,
}: {
  task: TaskField & Pick<Task, 'estimatedMinutes'>;
  onDone?: () => void;
}) {
  const updateTask = useDataStore((s) => s.updateTask);
  const [text, setText] = useState(
    task.estimatedMinutes === null ? '' : formatDuration(task.estimatedMinutes),
  );
  const parsed = parseEstimate(text);
  const invalid = text.trim() !== '' && parsed === null;

  const apply = (minutes: number | null) => {
    updateTask(task.id, { estimatedMinutes: minutes });
    onDone?.();
  };
  const submit = () => {
    if (text.trim() === '') apply(null);
    else if (parsed !== null) apply(parsed);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1">
        {ESTIMATE_PRESETS.map((m) => (
          <button
            key={m}
            type="button"
            className={`${btn} px-2 py-1 text-xs ${task.estimatedMinutes === m ? 'border-indigo-400' : ''}`}
            aria-pressed={task.estimatedMinutes === m}
            onClick={() => apply(m)}
          >
            {formatDuration(m)}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input
          aria-label="Estimate"
          aria-invalid={invalid}
          placeholder="90, 1h30, 1.5h, 45m"
          className={`${input} ${invalid ? 'border-red-500' : ''}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
          onBlur={submit}
        />
        {task.estimatedMinutes !== null ? (
          <button type="button" className={btn} onClick={() => apply(null)}>
            Clear
          </button>
        ) : null}
      </div>
      {invalid ? (
        <p className="text-xs text-red-300" role="alert">
          Use minutes (90) or hours (1h30, 1.5h, 45m).
        </p>
      ) : null}
    </div>
  );
}

/** LIST-17: free text, multiple. */
export function TagsField({ task }: { task: TaskField & Pick<Task, 'tags'> }) {
  const updateTask = useDataStore((s) => s.updateTask);
  const [text, setText] = useState('');

  const add = () => {
    const incoming = text
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;
    const known = new Set(task.tags.map((t) => t.toLowerCase()));
    const fresh = incoming.filter((t) => {
      const key = t.toLowerCase();
      if (known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (fresh.length > 0) updateTask(task.id, { tags: [...task.tags, ...fresh] });
    setText('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {task.tags.length > 0 ? (
        <ul className="flex flex-wrap gap-1" aria-label="Tags">
          {task.tags.map((tag) => (
            <li
              key={tag}
              className="flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800 py-0.5 pr-1 pl-2 text-xs"
            >
              {tag}
              <button
                type="button"
                className={`rounded-full p-0.5 text-zinc-400 hover:text-zinc-100 ${focusRing}`}
                aria-label={`Remove tag ${tag}`}
                onClick={() => updateTask(task.id, { tags: task.tags.filter((t) => t !== tag) })}
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        aria-label="Add tag"
        placeholder="Add a tag, press Enter"
        className={input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKey}
        onBlur={add}
      />
    </div>
  );
}
