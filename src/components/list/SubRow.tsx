// LIST-07 / SYNC-02 / SYNC-04: a derived view of one block.
import { Trash2 } from 'lucide-react';
import { formatEntryLabel } from '../../domain/format';
import type { SubRow as SubRowData } from '../../domain/listModel';
import { deleteEntry, toggleEntry } from '../actions';
import { STATUS_STYLES } from '../statusStyles';
import { iconBtn } from '../ui/styles';
import { TaskCheckbox } from './TaskCheckbox';

export function SubRow({ sub }: { sub: SubRowData }) {
  const { entry, status } = sub;
  const style = STATUS_STYLES[status];
  const done = status === 'done';
  const label = formatEntryLabel(entry);
  return (
    <li
      className={`group flex items-center gap-2 rounded-md border border-l-4 py-1 pr-1 pl-2 ${style.stripe} ${style.tint}`}
      aria-label={`${label}, ${style.label}`}
    >
      <TaskCheckbox
        checked={done}
        onToggle={() => toggleEntry(entry.id, done)}
        label={`${done ? 'Untick' : 'Tick'} block ${label}`}
      />
      <span
        className={`min-w-0 flex-1 truncate text-xs ${done ? 'text-zinc-400 line-through' : 'text-zinc-200'}`}
      >
        {label}
      </span>
      <span className="text-[11px] text-zinc-400">{style.label}</span>
      <button
        type="button"
        className={`${iconBtn} size-6 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100`}
        aria-label={`Delete block ${label}`}
        onClick={() => deleteEntry(entry.id)}
      >
        <Trash2 className="size-3.5" />
      </button>
    </li>
  );
}
