// LIST-03: line-2 chips, only for fields that have a value. Each chip opens a
// small popover that edits its field (LIST-14).
import { t } from '../../i18n/core';
import { Popover } from 'radix-ui';
import { Flag } from 'lucide-react';
import type { ReactNode } from 'react';
import { toISODate } from '../../domain/dates';
import { formatDayLabel, formatDuration } from '../../domain/format';
import type { TaskRow } from '../../domain/listModel';
import type { Category } from '../../domain/schema';
import { useWeekStore } from '../../store/weekStore';
import { CATEGORY_DOT, PRIORITY_FLAG, PRIORITY_LABEL } from '../categoryStyles';
import { focusRing, popoverContent } from '../ui/styles';
import { CategoryPicker, DueField, EstimateField, PriorityPicker, TagsField } from './FieldEditors';
import { useState } from 'react';

// LOOK-02: chips are quiet metadata: no border or fill until hovered.
const chipBase = `motion-fast press inline-flex max-w-full min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-fg-3 hover:bg-fill hover:text-fg ${focusRing}`;

function EditableChip({
  label,
  className = '',
  chip,
  children,
}: {
  /** Accessible name, e.g. "Category: Work. Edit". */
  label: string;
  className?: string;
  chip: ReactNode;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className={`${chipBase} ${className}`} aria-label={label}>
        {chip}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-sheet=""
          className={popoverContent}
          sideOffset={4}
          align="start"
          collisionPadding={8}
        >
          {children(() => setOpen(false))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function TaskChips({
  row,
  category,
  now,
}: {
  row: TaskRow;
  category: Category | null;
  now: Date;
}) {
  const { task, progress, otherWeeks, status } = row;
  const setWeek = useWeekStore((s) => s.setWeek);
  const today = toISODate(now);
  const overdueDue = task.dueDate !== null && task.dueDate < today && status !== 'done'; // LIST-05
  const shownTags = task.tags.slice(0, 2);

  return (
    <>
      {category ? (
        <EditableChip
          label={t('chip.category', { name: category.name })}
          chip={
            <>
              <span
                className={`size-2 shrink-0 rounded-full ${CATEGORY_DOT[category.color]}`}
                aria-hidden
              />
              {/* RESP-04: a long name truncates; the full name is in the tooltip. */}
              <span className="max-w-40 truncate" title={category.name}>
                {category.name}
              </span>
            </>
          }
        >
          {(close) => <CategoryPicker task={task} onDone={close} />}
        </EditableChip>
      ) : null}

      {task.priority ? (
        <EditableChip
          label={t('chip.priority', { name: PRIORITY_LABEL[task.priority] })}
          chip={
            <>
              <Flag className={`size-3 ${PRIORITY_FLAG[task.priority]}`} aria-hidden />
              {PRIORITY_LABEL[task.priority]}
            </>
          }
        >
          {(close) => <PriorityPicker task={task} onDone={close} />}
        </EditableChip>
      ) : null}

      {task.dueDate ? (
        <EditableChip
          label={
            overdueDue
              ? t('chip.duePast', { date: formatDayLabel(task.dueDate) })
              : t('chip.due', { date: formatDayLabel(task.dueDate) })
          }
          className={overdueDue ? 'text-danger hover:text-danger' : ''}
          chip={<>{t('chip.dueShort', { date: formatDayLabel(task.dueDate) })}</>}
        >
          {() => <DueField task={task} />}
        </EditableChip>
      ) : null}

      {row.totalMinutes !== null ? (
        // SUB-04: with subtasks the chip shows their sum; the task estimate stays
        // the default duration for new blocks and is still edited here.
        <EditableChip
          label={
            task.estimatedMinutes
              ? t('chip.totalWithDefault', {
                  total: formatDuration(row.totalMinutes),
                  value: formatDuration(task.estimatedMinutes),
                })
              : t('chip.total', { total: formatDuration(row.totalMinutes) })
          }
          chip={<>Σ {formatDuration(row.totalMinutes)}</>}
        >
          {(close) => (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-fg-3">
                {t('chip.totalHelp', {
                  total: formatDuration(row.totalMinutes!),
                  count: row.entries.length,
                })}
              </p>
              <EstimateField task={task} onDone={close} />
            </div>
          )}
        </EditableChip>
      ) : task.estimatedMinutes ? (
        <EditableChip
          label={t('chip.estimate', { value: formatDuration(task.estimatedMinutes) })}
          chip={<>{formatDuration(task.estimatedMinutes)}</>}
        >
          {(close) => <EstimateField task={task} onDone={close} />}
        </EditableChip>
      ) : null}

      {progress.total > 0 ? (
        <span
          className="rounded-full px-1 text-xs text-fg-3"
          aria-label={t('chip.progress', { done: progress.done, count: progress.total })}
        >
          {progress.done}/{progress.total}
        </span>
      ) : null}

      {otherWeeks.count > 0 && otherWeeks.targetWeek ? (
        <button
          type="button"
          className={`${chipBase} ${otherWeeks.hasOverdue ? 'text-danger hover:text-danger' : ''}`}
          aria-label={
            otherWeeks.hasOverdue
              ? t('chip.otherWeeksOverdue', { count: otherWeeks.count })
              : t('chip.otherWeeks', { count: otherWeeks.count })
          }
          onClick={() => setWeek(otherWeeks.targetWeek!)}
        >
          {t('chip.weeksShort', { count: otherWeeks.count })}
        </button>
      ) : null}

      {task.tags.length > 0 ? (
        <EditableChip
          label={t('chip.tags', { tags: task.tags.join(', ') })}
          chip={
            <span className="max-w-48 truncate" title={task.tags.join(' · ')}>
              {shownTags.join(' · ')}
              {task.tags.length > 2 ? ` +${task.tags.length - 2}` : ''}
            </span>
          }
        >
          {() => <TagsField task={task} />}
        </EditableChip>
      ) : null}
    </>
  );
}
