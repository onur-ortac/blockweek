// LIST-07 / SYNC-02 / SYNC-04 / section 20.2: a derived view of one subtask,
// with its number, label, duration and weight.
import { formatPercent, t } from '../../i18n/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Pencil, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { formatDuration, formatEntryLabel, formatSubRowLabel } from '../../domain/format';
import type { SubRow as SubRowData } from '../../domain/listModel';
import { LABEL_MAX_LENGTH } from '../../domain/schema';
import { useDataStore } from '../../store/dataStore';
import { deleteEntry, toggleEntry } from '../actions';
import { pointerListener, type DragData } from '../dndIds';
import { DeferDialog } from '../dialogs/DeferDialog';
import { BlockStatusMenu } from '../StatusMenu';
import { STATUS_STYLES } from '../statusStyles';
import { iconBtn, input } from '../ui/styles';
import { ChipPopover, DurationEditor, WeightEditor } from './SubtaskEditors';
import { TaskCheckbox } from './TaskCheckbox';

interface Props {
  sub: SubRowData;
  /** Task title, shown while dragging. */
  title: string;
  /** DROP-05: the sub-row can be dragged (not in the Completed tab). */
  draggable: boolean;
  /** SUB-01: reordering inside the task, same conditions as LIST-10. */
  reorderEnabled: boolean;
  /** LIST-24: the label is being edited. */
  editing: boolean;
  /** SUB-02: this subtask was just created by Enter / Add subtask. */
  isNew: boolean;
  onEditingChange: (editing: boolean) => void;
  /** SUB-02: Enter in the label field adds the next subtask. */
  onAddNext: () => void;
}

export function SubRow({
  sub,
  title,
  draggable,
  reorderEnabled,
  editing,
  isNew,
  onEditingChange,
  onAddNext,
}: Props) {
  const { entry, status, number } = sub;
  const setEntryLabel = useDataStore((s) => s.setEntryLabel);
  const discardNewSubtask = useDataStore((s) => s.discardNewSubtask);
  // DROP-05: dragging a sub-row moves its block (pointer only, KEY-07);
  // SUB-01: dropping it on another sub-row of the task reorders.
  const data: DragData = { type: 'entry', entryId: entry.id, taskId: entry.taskId, title };
  const { setNodeRef, listeners, isDragging, transform, transition } = useSortable({
    id: `subrow:${entry.id}`,
    data,
    disabled: { draggable: !draggable || editing, droppable: !reorderEnabled },
  });
  const style = STATUS_STYLES[status];
  const done = status === 'done';
  const label = formatSubRowLabel(entry);
  const named = number ? `${number} ${label}` : label;
  const [deferOpen, setDeferOpen] = useState(false);
  const [draft, setDraft] = useState(entry.label ?? '');

  // The input can blur while it unmounts after Enter or Esc; finish only once.
  const finished = useRef(false);
  const startEditing = () => {
    finished.current = false;
    setDraft(entry.label ?? '');
    onEditingChange(true);
  };
  /** SUB-02: an empty new subtask is removed again (decided in M9). */
  const finish = (next: 'enter' | 'blur' | 'escape') => {
    if (finished.current) return;
    finished.current = true;
    onEditingChange(false);
    const unnamed = next === 'escape' ? entry.label === null : draft.trim() === '';
    if (isNew && unnamed) {
      discardNewSubtask(entry.id);
      return;
    }
    if (next === 'escape') return;
    setEntryLabel(entry.id, draft);
    if (next === 'enter') onAddNext();
  };

  return (
    <>
      <li
        ref={setNodeRef}
        {...(editing ? {} : pointerListener(listeners))}
        style={{ transform: CSS.Translate.toString(transform), transition }}
        data-flip-key={`sub:${entry.id}`}
        data-subrow-id={entry.id}
        data-fx={`entry:${entry.id}`}
        className={`group relative flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border-l-2 py-1 pr-1 pl-2 motion-fast hover:bg-fill/60 ${style.stripe} ${
          draggable && !editing ? 'cursor-grab' : ''
        } ${isDragging ? 'opacity-40' : ''}`}
        aria-label={`${named}, ${style.label}`}
      >
        <TaskCheckbox
          checked={done}
          onToggle={() => toggleEntry(entry.id, done)}
          label={done ? t('sub.untick', { name: named }) : t('sub.tick', { name: named })}
        />
        {number ? (
          <span className="shrink-0 text-[11px] text-fg-3 tabular-nums" aria-hidden>
            {number}
          </span>
        ) : null}
        {editing ? (
          <input
            autoFocus
            aria-label={t('sub.nameField', { name: number ?? title })}
            placeholder={t('sub.namePlaceholder')}
            maxLength={LABEL_MAX_LENGTH}
            className={`${input} min-w-0 flex-1 py-0 text-xs`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onPointerDown={(e) => e.stopPropagation()}
            onBlur={() => finish('blur')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                finish('enter');
              }
              if (e.key === 'Escape') {
                e.stopPropagation();
                finish('escape');
              }
            }}
          />
        ) : (
          // RESP-04: the label truncates first; the date and time stay readable.
          <span
            className={`flex min-w-0 flex-1 basis-32 text-xs strike-fade ${done ? 'is-done text-fg-3' : 'text-fg'}`}
            title={`${entry.label !== null ? `${entry.label} · ` : ''}${formatEntryLabel(entry)}\n${t('sub.renameHint')}`}
            onDoubleClick={startEditing}
          >
            {entry.label !== null ? (
              <span
                className={`min-w-0 shrink-[100] truncate ${done ? '' : 'font-medium text-fg'}`}
              >
                {entry.label}
                <span className="whitespace-pre"> · </span>
              </span>
            ) : null}
            <span className="min-w-0 truncate">{formatEntryLabel(entry)}</span>
          </span>
        )}
        {editing ? null : (
          <span className="hover-fade-host ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              className={`${iconBtn} hover-fade size-6`}
              aria-label={t('sub.rename', { name: named })}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={startEditing}
            >
              <Pencil className="size-3.5" />
            </button>
            <ChipPopover
              label={t('chip.durationEdit', { value: formatDuration(entry.duration) })}
              chip={formatDuration(entry.duration)}
            >
              {(close) => <DurationEditor entry={entry} onDone={close} />}
            </ChipPopover>
            <ChipPopover
              label={
                entry.weight === null
                  ? t('weight.none')
                  : t('weight.edit', { value: formatPercent(entry.weight) })
              }
              className={entry.weight === null ? 'hover-fade text-fg-3' : ''}
              chip={entry.weight === null ? '%' : formatPercent(entry.weight)}
            >
              {(close) => <WeightEditor entry={entry} onDone={close} />}
            </ChipPopover>
            <BlockStatusMenu
              entryId={entry.id}
              label={`${title}, ${named}`}
              status={status}
              compact
              onDefer={() => setDeferOpen(true)}
            />
            <button
              type="button"
              className={`${iconBtn} hover-fade size-6`}
              aria-label={t('sub.delete', { name: named })}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => deleteEntry(entry.id)}
            >
              <Trash2 className="size-3.5" />
            </button>
          </span>
        )}
      </li>
      {/* Outside the row, so events from the dialog never reach the drag listener. */}
      {deferOpen ? (
        <DeferDialog task={{ id: entry.taskId, title }} onOpenChange={setDeferOpen} />
      ) : null}
    </>
  );
}
