// LIST-07 / SYNC-02 / SYNC-04: a derived view of one block.
import { useDraggable } from '@dnd-kit/core';
import { Trash2 } from 'lucide-react';
import { formatEntryLabel } from '../../domain/format';
import type { SubRow as SubRowData } from '../../domain/listModel';
import { deleteEntry, toggleEntry } from '../actions';
import { pointerListener, type DragData } from '../dndIds';
import { STATUS_STYLES } from '../statusStyles';
import { iconBtn } from '../ui/styles';
import { TaskCheckbox } from './TaskCheckbox';
import { BlockStatusMenu } from '../StatusMenu';
import { DeferDialog } from '../dialogs/DeferDialog';
import { useState } from 'react';

interface Props {
  sub: SubRowData;
  /** Task title, shown while dragging. */
  title: string;
  /** DROP-12: sub-rows of completed rows are not draggable. */
  draggable: boolean;
}

export function SubRow({ sub, title, draggable }: Props) {
  const { entry, status } = sub;
  // DROP-05: dragging a sub-row moves its block. Pointer only (KEY-07).
  const data: DragData = { type: 'entry', entryId: entry.id, title };
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: `subrow:${entry.id}`,
    data,
    disabled: !draggable,
  });
  const style = STATUS_STYLES[status];
  const done = status === 'done';
  const label = formatEntryLabel(entry);
  const [deferOpen, setDeferOpen] = useState(false);
  return (
    <>
      <li
        ref={setNodeRef}
        {...pointerListener(listeners)}
        className={`group flex items-center gap-2 rounded-md border border-l-4 py-1 pr-1 pl-2 motion-fast ${style.stripe} ${style.tint} ${
          draggable ? 'cursor-grab' : ''
        } ${isDragging ? 'opacity-40' : ''}`}
        aria-label={`${label}, ${style.label}`}
      >
        <TaskCheckbox
          checked={done}
          onToggle={() => toggleEntry(entry.id, done)}
          label={`${done ? 'Untick' : 'Tick'} block ${label}`}
        />
        <span
          className={`min-w-0 flex-1 truncate text-xs strike-fade ${done ? 'is-done text-zinc-400' : 'text-zinc-200'}`}
        >
          {label}
        </span>
        <BlockStatusMenu
          entryId={entry.id}
          label={`${title}, ${label}`}
          status={status}
          compact
          onDefer={() => setDeferOpen(true)}
        />
        <button
          type="button"
          className={`${iconBtn} size-6 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100`}
          aria-label={`Delete block ${label}`}
          onClick={() => deleteEntry(entry.id)}
        >
          <Trash2 className="size-3.5" />
        </button>
      </li>
      {/* Outside the row, so events from the dialog never reach the drag listener. */}
      {deferOpen ? (
        <DeferDialog task={{ id: entry.taskId, title }} onOpenChange={setDeferOpen} />
      ) : null}
    </>
  );
}
