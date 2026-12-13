// CAL-11: the block popover.
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { DayBlock } from '../../domain/calendarModel';
import { canStopEntry, canStartEntry } from '../../domain/events';
import { parseEstimate } from '../../domain/estimate';
import { formatDuration, formatEntryLabel } from '../../domain/format';
import { LABEL_MAX_LENGTH, type ScheduleEntry, type Status } from '../../domain/schema';
import { WeightEditor } from '../list/SubtaskEditors';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { deleteEntryAndDeselect, goToTask } from '../actions';
import { BlockStatusMenu } from '../StatusMenu';
import { btn, input, label as labelClass } from '../ui/styles';
import { CategoryDot } from './CategoryDot';
import { BlockMoreMenu } from './BlockMenu';

function ActualMinutes({ id, minutes }: { id: string; minutes: number | null }) {
  const setActual = useDataStore((s) => s.setEntryActualMinutes);
  const [text, setText] = useState(minutes === null ? '' : formatDuration(minutes));
  const [invalid, setInvalid] = useState(false);

  const commit = () => {
    if (text.trim() === '') {
      setInvalid(false);
      if (minutes !== null) setActual(id, null);
      return;
    }
    const parsed = parseEstimate(text);
    if (parsed === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setText(formatDuration(parsed));
    if (parsed !== minutes) setActual(id, parsed);
  };

  return (
    <div>
      <label className={labelClass} htmlFor={`actual-${id}`}>
        Actual time
      </label>
      <input
        id={`actual-${id}`}
        className={`${input} ${invalid ? 'border-red-400' : ''}`}
        value={text}
        placeholder="e.g. 45, 1h30"
        aria-invalid={invalid}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
        }}
      />
      {invalid ? <p className="mt-1 text-xs text-danger">Use minutes or e.g. 1h30.</p> : null}
    </div>
  );
}

/** DATA-18 / CAL-18: the block's own name; empty clears it. */
export function LabelField({
  entry,
  autoFocus = false,
  onEnter,
}: {
  entry: Pick<ScheduleEntry, 'id' | 'label'>;
  autoFocus?: boolean;
  onEnter?: () => void;
}) {
  const setEntryLabel = useDataStore((s) => s.setEntryLabel);
  const [text, setText] = useState(entry.label ?? '');
  const commit = () => setEntryLabel(entry.id, text);
  return (
    <div>
      <label className={labelClass} htmlFor={`label-${entry.id}`}>
        Label
      </label>
      <input
        id={`label-${entry.id}`}
        autoFocus={autoFocus}
        className={input}
        value={text}
        maxLength={LABEL_MAX_LENGTH}
        placeholder="Optional, e.g. HW1"
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commit();
            onEnter?.();
          }
        }}
      />
    </div>
  );
}

export function BlockPopover({
  block,
  status,
  focusLabel = false,
  onClose,
  onDefer,
}: {
  block: DayBlock;
  status: Status;
  focusLabel?: boolean;
  onClose: () => void;
  onDefer: () => void;
}) {
  const { entry, task, category } = block;
  const now = useClockStore((s) => s.now);
  const startEntry = useDataStore((s) => s.startEntry);
  const stopEntry = useDataStore((s) => s.stopEntry);

  return (
    <div className="flex flex-col gap-2">
      <div>
        <p className="flex items-center gap-1.5 text-sm font-medium">
          {category ? <CategoryDot color={category.color} /> : null}
          {block.number ? (
            <span className="font-normal text-fg-3 tabular-nums">{block.number}</span>
          ) : null}
          <span className="min-w-0 break-words">{task.title}</span>
        </p>
        <p className="mt-1 text-xs text-fg-2 tabular-nums">{formatEntryLabel(entry)}</p>
        <p className="mt-0.5 text-xs text-fg-3">
          Duration {formatDuration(entry.duration)}
          {entry.startMinute === null ? ' (kept when All-Day)' : ''}
        </p>
      </div>

      <LabelField key={entry.label ?? ''} entry={entry} autoFocus={focusLabel} onEnter={onClose} />

      <div>
        <p className={labelClass}>Weight (share of the task)</p>
        <WeightEditor key={entry.weight ?? 'none'} entry={entry} />
      </div>

      <p className="flex items-center gap-2 text-xs">
        <BlockStatusMenu
          entryId={entry.id}
          label={`${task.title}, ${formatEntryLabel(entry)}`}
          status={status}
          onDefer={onDefer}
        />
        {block.afterDue ? <span className="text-warn">After due date</span> : null}
      </p>

      {canStartEntry(entry, task, now) ? (
        <button type="button" className={btn} onClick={() => startEntry(entry.id)}>
          Start
        </button>
      ) : null}
      {canStopEntry(entry) ? (
        <button type="button" className={btn} onClick={() => stopEntry(entry.id)}>
          Stop
        </button>
      ) : null}

      {entry.completedAt !== null ? (
        <ActualMinutes
          key={entry.actualMinutes ?? 'none'}
          id={entry.id}
          minutes={entry.actualMinutes}
        />
      ) : null}

      {task.notes.trim() !== '' ? (
        <div>
          <p className={labelClass}>Task notes</p>
          <p className="max-h-24 overflow-y-auto text-xs whitespace-pre-wrap text-fg-2">
            {task.notes}
          </p>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          className={btn}
          onClick={() => {
            onClose();
            goToTask(task.id);
          }}
        >
          Go to task
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={`${btn} text-danger`}
            onClick={() => {
              onClose();
              deleteEntryAndDeselect(entry.id);
            }}
          >
            <Trash2 className="size-4" aria-hidden />
            Delete
          </button>
          {/* MOB-07: the right-click actions without a right click. */}
          <BlockMoreMenu block={block} status={status} onDefer={onDefer} />
        </div>
      </div>
    </div>
  );
}
