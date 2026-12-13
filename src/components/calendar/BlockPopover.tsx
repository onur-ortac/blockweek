// CAL-11: the block popover.
import { t } from '../../i18n/core';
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
        {t('block.actualTime')}
      </label>
      <input
        id={`actual-${id}`}
        className={`${input} ${invalid ? 'border-red-400' : ''}`}
        value={text}
        placeholder={t('block.actualPlaceholder')}
        aria-invalid={invalid}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
        }}
      />
      {invalid ? <p className="mt-1 text-xs text-danger">{t('block.actualInvalid')}</p> : null}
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
        {t('block.label')}
      </label>
      <input
        id={`label-${entry.id}`}
        autoFocus={autoFocus}
        className={input}
        value={text}
        maxLength={LABEL_MAX_LENGTH}
        placeholder={t('block.labelPlaceholder')}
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
          {t('block.duration', { value: formatDuration(entry.duration) })}
          {entry.startMinute === null ? ` ${t('block.keptAllDay')}` : ''}
        </p>
      </div>

      <LabelField key={entry.label ?? ''} entry={entry} autoFocus={focusLabel} onEnter={onClose} />

      <div>
        <p className={labelClass}>{t('block.weight')}</p>
        <WeightEditor key={entry.weight ?? 'none'} entry={entry} />
      </div>

      <p className="flex items-center gap-2 text-xs">
        <BlockStatusMenu
          entryId={entry.id}
          label={`${task.title}, ${formatEntryLabel(entry)}`}
          status={status}
          onDefer={onDefer}
        />
        {block.afterDue ? <span className="text-warn">{t('block.afterDue')}</span> : null}
      </p>

      {canStartEntry(entry, task, now) ? (
        <button type="button" className={btn} onClick={() => startEntry(entry.id)}>
          {t('block.start')}
        </button>
      ) : null}
      {canStopEntry(entry) ? (
        <button type="button" className={btn} onClick={() => stopEntry(entry.id)}>
          {t('block.stop')}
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
          <p className={labelClass}>{t('block.taskNotes')}</p>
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
          {t('block.goToTask')}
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
            {t('common.delete')}
          </button>
          {/* MOB-07: the right-click actions without a right click. */}
          <BlockMoreMenu block={block} status={status} onDefer={onDefer} />
        </div>
      </div>
    </div>
  );
}
