// LIST-03: line-2 chips, only for fields that have a value. Each chip opens a
// small popover that edits its field (LIST-14).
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
          label={`Category: ${category.name}. Edit`}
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
          label={`Priority: ${PRIORITY_LABEL[task.priority]}. Edit`}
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
          label={`Due ${formatDayLabel(task.dueDate)}${overdueDue ? ', past due' : ''}. Edit`}
          className={overdueDue ? 'text-danger hover:text-danger' : ''}
          chip={<>Due {formatDayLabel(task.dueDate)}</>}
        >
          {() => <DueField task={task} />}
        </EditableChip>
      ) : null}

      {row.totalMinutes !== null ? (
        // SUB-04: with subtasks the chip shows their sum; the task estimate stays
        // the default duration for new blocks and is still edited here.
        <EditableChip
          label={`Total of subtask durations: ${formatDuration(row.totalMinutes)}${task.estimatedMinutes ? `, default for new blocks ${formatDuration(task.estimatedMinutes)}` : ''}. Edit default`}
          chip={<>Σ {formatDuration(row.totalMinutes)}</>}
        >
          {(close) => (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-fg-3">
                Σ {formatDuration(row.totalMinutes!)} over {row.entries.length}{' '}
                {row.entries.length === 1 ? 'subtask' : 'subtasks'}. Default duration for new
                blocks:
              </p>
              <EstimateField task={task} onDone={close} />
            </div>
          )}
        </EditableChip>
      ) : task.estimatedMinutes ? (
        <EditableChip
          label={`Estimate: ${formatDuration(task.estimatedMinutes)}. Edit`}
          chip={<>{formatDuration(task.estimatedMinutes)}</>}
        >
          {(close) => <EstimateField task={task} onDone={close} />}
        </EditableChip>
      ) : null}

      {progress.total > 0 ? (
        <span
          className="rounded-full px-1 text-xs text-fg-3"
          aria-label={`Progress: ${progress.done} of ${progress.total} blocks done`}
        >
          {progress.done}/{progress.total}
        </span>
      ) : null}

      {otherWeeks.count > 0 && otherWeeks.targetWeek ? (
        <button
          type="button"
          className={`${chipBase} ${otherWeeks.hasOverdue ? 'text-danger hover:text-danger' : ''}`}
          aria-label={`Blocks in ${otherWeeks.count} other ${otherWeeks.count === 1 ? 'week' : 'weeks'}${otherWeeks.hasOverdue ? ', some overdue' : ''}. Go to week`}
          onClick={() => setWeek(otherWeeks.targetWeek!)}
        >
          +{otherWeeks.count} wk
        </button>
      ) : null}

      {task.tags.length > 0 ? (
        <EditableChip
          label={`Tags: ${task.tags.join(', ')}. Edit`}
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
