// LIST-01 … LIST-07, LIST-14, section 20: one task card with its number and subtasks.
import { formatPercent, t } from '../../i18n/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlertTriangle, ChevronDown, ChevronRight, GripVertical } from 'lucide-react';
import { Popover, Tooltip } from 'radix-ui';
import { memo, useState } from 'react';
import type { TaskRow } from '../../domain/listModel';
import type { Category } from '../../domain/schema';
import { useDataStore } from '../../store/dataStore';
import { useFocusStore } from '../../store/focusStore';
import { useUiStore } from '../../store/uiStore';
import { archiveTask, deleteTask, toggleTask, undeferTask } from '../actions';
import { pointerListener, type DragData } from '../dndIds';
import { DeferDialog } from '../dialogs/DeferDialog';
import { ScheduleDialog } from '../dialogs/ScheduleDialog';
import { STATUS_STYLES } from '../statusStyles';
import { TaskStatusMenu } from '../StatusMenu';
import { Collapse } from '../ui/Collapse';
import { ResizablePopoverContent } from '../ui/ResizablePopover';
import { ConfirmDialog } from '../ui/Modal';
import { cardReveal, iconBtn, tooltipContent } from '../ui/styles';
import { TaskChips } from './Chips';
import { DetailsContent } from './DetailsContent';
import { InlineTitle } from './InlineTitle';
import { RowMenu, type RowAction } from './RowMenu';
import { SubRow } from './SubRow';
import { TaskCheckbox } from './TaskCheckbox';

interface Props {
  row: TaskRow;
  category: Category | null;
  now: Date;
  /** LIST-10: false hides the drag affordance's effect. */
  reorderEnabled: boolean;
  /** ORDER-08: a row in the Completed tab; not draggable. */
  completed?: boolean;
}

/** SUB-08 / SUB-09: the weighted progress bar and the warning chip. */
function WeightBar({ row, indent }: { row: TaskRow; indent: string }) {
  const weighted = row.weighted;
  if (!weighted) return null;
  const percent = Math.round(weighted.percent);
  const full = weighted.percent >= 100 - 1e-9;
  const total = Math.round(weighted.total);
  return (
    <div className={`mt-2 flex items-center gap-2 ${indent}`}>
      <div
        role="progressbar"
        aria-label={t('weight.progressOf', { name: row.task.title })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-fill"
      >
        <div
          className={`motion-base h-full rounded-full ${full ? 'bg-green-500' : 'bg-[#D4A017]'}`}
          style={{ width: `${weighted.percent}%`, transitionProperty: 'width, background-color' }}
        />
      </div>
      <span className="shrink-0 text-[11px] text-fg-3 tabular-nums">{formatPercent(percent)}</span>
      {weighted.mismatch ? (
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <span
              tabIndex={0}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-px text-[11px] text-warn tabular-nums"
            >
              <AlertTriangle className="size-3" aria-hidden />
              {t('weight.chip', { value: formatPercent(total) })}
            </span>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content className={tooltipContent} sideOffset={4}>
              {t('weight.mismatch', { value: formatPercent(total), full: formatPercent(100) })}
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      ) : null}
    </div>
  );
}

function TaskCardImpl({ row, category, now, reorderEnabled, completed = false }: Props) {
  const { task, status, subRows } = row;
  const style = STATUS_STYLES[status];
  const done = status === 'done';
  const deferred = status === 'deferred';

  const highlighted = useFocusStore((s) => s.highlightedTaskId === task.id);
  const collapsed = useUiStore((s) => s.collapsedTaskIds.includes(task.id));
  const toggleCollapsed = useUiStore((s) => s.toggleTaskCollapsed);
  const duplicateTask = useDataStore((s) => s.duplicateTask);
  const addSubtask = useDataStore((s) => s.addSubtask);
  const expandTask = useUiStore((s) => s.expandTask);
  // LIST-24 / SUB-02: which sub-row label is being edited, and the one just created.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newId, setNewId] = useState<string | null>(null);
  const addAndEdit = () => {
    const id = addSubtask(task.id);
    if (!id) return;
    expandTask(task.id);
    setNewId(id);
    setEditingId(id);
  };
  const isDeferredNow = row.task.deferredAt !== null && status === 'deferred';

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [deferOpen, setDeferOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // LIST-10: dragging to the calendar is enabled unless the task is Done
  // (ORDER-03, checked on drop); reordering only when reorderEnabled.
  // ORDER-08: rows in the Completed tab are not draggable at all.
  const dragData: DragData = { type: 'task', taskId: task.id, title: task.title };
  const sortable = useSortable({
    id: task.id,
    data: dragData,
    disabled: { draggable: completed, droppable: completed || !reorderEnabled },
  });
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = sortable;

  const onAction = (action: RowAction) => {
    switch (action) {
      case 'details':
        return setDetailsOpen(true);
      case 'schedule':
        return setScheduleOpen(true);
      case 'add-subtask':
        return addAndEdit();
      case 'reopen':
        return toggleTask(task.id);
      case 'duplicate':
        return void duplicateTask(task.id);
      case 'defer':
        return setDeferOpen(true);
      case 'undefer':
        return undeferTask(task.id);
      case 'archive':
        return archiveTask(task.id);
      case 'delete':
        return setDeleteOpen(true);
    }
  };

  const showSubRows = subRows.length > 0 && !collapsed;

  return (
    <Popover.Root open={detailsOpen} onOpenChange={setDetailsOpen}>
      <Popover.Anchor asChild>
        <li
          ref={setNodeRef}
          data-task-id={task.id}
          data-flip-key={`task:${task.id}`}
          data-fx={`task:${task.id}`}
          style={{ transform: CSS.Transform.toString(transform), transition }}
          aria-label={`${task.title}, ${style.label}${row.number !== null && !completed ? `, ${t('task.number', { number: row.number })}` : ''}${row.isNext && !completed ? `, ${t('task.nextUp')}` : ''}`}
          className={`group/card relative rounded-xl border-l-[3px] bg-surface py-3 pr-2 pl-2 shadow-card motion-fast ${style.stripe} ${style.tint} ${isDragging ? 'opacity-40' : ''} ${highlighted ? 'ring-2 ring-indigo-400' : row.isNext && !completed ? 'ring-1 ring-indigo-400/60' : ''}`}
        >
          <div className="flex min-w-0 items-center gap-2">
            {/* ORDER-01: the derived order number. */}
            {completed ? null : (
              <span className="w-5 shrink-0 text-right text-xs text-fg-4 tabular-nums" aria-hidden>
                {row.number ?? ''}
              </span>
            )}
            {completed ? (
              <span className="size-5 shrink-0" />
            ) : (
              <button
                type="button"
                ref={setActivatorNodeRef}
                className={`${iconBtn} ${cardReveal} size-5 shrink-0 cursor-grab touch-none`}
                aria-label={
                  reorderEnabled
                    ? t('task.drag', { name: task.title })
                    : t('task.dragToCalendar', { name: task.title })
                }
                title={reorderEnabled ? t('task.dragTip') : t('task.dragTipNoReorder')}
                {...(reorderEnabled ? { ...attributes, ...listeners } : pointerListener(listeners))}
              >
                <GripVertical className="size-4" />
              </button>
            )}

            <TaskCheckbox
              checked={done}
              onToggle={() => toggleTask(task.id)}
              label={
                done
                  ? t('task.reopen', { name: task.title })
                  : t('task.complete', { name: task.title })
              }
            />

            {subRows.length > 0 ? (
              <button
                type="button"
                className={`${iconBtn} size-5 shrink-0`}
                aria-expanded={!collapsed}
                aria-label={
                  collapsed
                    ? t('task.expand', { name: task.title })
                    : t('task.collapse', { name: task.title })
                }
                onClick={() => toggleCollapsed(task.id)}
              >
                {collapsed ? (
                  <ChevronRight className="size-4" />
                ) : (
                  <ChevronDown className="size-4" />
                )}
              </button>
            ) : null}

            {/* RESP-04: the title takes up to 2 lines; the badges wrap below it when narrow. */}
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
              <InlineTitle
                task={task}
                className={`line-clamp-2 min-w-24 flex-1 text-sm font-medium [overflow-wrap:anywhere] strike-fade ${done ? 'is-done text-fg-3' : deferred ? 'text-fg-3' : 'text-fg'}`}
              />
              <div className="flex shrink-0 items-center gap-2">
                {row.isNext && !completed ? (
                  <span className="shrink-0 rounded-full bg-indigo-500/15 px-2 py-px text-[11px] font-medium text-accent">
                    {t('task.next')}
                  </span>
                ) : null}

                <TaskStatusMenu
                  taskId={task.id}
                  title={task.title}
                  status={status}
                  onSchedule={() => setScheduleOpen(true)}
                  onDefer={() => setDeferOpen(true)}
                />
              </div>
            </div>
            <RowMenu
              title={task.title}
              deferred={isDeferredNow}
              completed={completed}
              onAction={onAction}
            />
          </div>

          <div
            className={`mt-1 -ml-1.5 flex min-w-0 flex-wrap items-center gap-x-1 ${completed ? 'pl-[3.25rem]' : 'pl-[5rem]'}`}
          >
            <TaskChips row={row} category={category} now={now} />
          </div>

          <WeightBar row={row} indent={completed ? 'pl-[3.25rem]' : 'pl-[5rem]'} />

          <Collapse open={showSubRows}>
            <SortableContext
              items={subRows.map((s) => `subrow:${s.entry.id}`)}
              strategy={verticalListSortingStrategy}
            >
              <ul
                className={`mt-3 ml-[1.75rem] flex min-w-0 flex-col gap-1`}
                aria-label={t('task.subtasksOf', { name: task.title })}
              >
                {subRows.map((s) => (
                  <SubRow
                    key={s.entry.id}
                    sub={s}
                    title={task.title}
                    draggable={!completed}
                    reorderEnabled={reorderEnabled && !completed}
                    editing={editingId === s.entry.id}
                    isNew={newId === s.entry.id}
                    onEditingChange={(editing) => {
                      setEditingId(editing ? s.entry.id : null);
                      if (!editing && newId === s.entry.id) setNewId(null);
                    }}
                    onAddNext={addAndEdit}
                  />
                ))}
              </ul>
            </SortableContext>
          </Collapse>

          {scheduleOpen ? <ScheduleDialog task={task} onOpenChange={setScheduleOpen} /> : null}
          {deferOpen ? <DeferDialog task={task} onOpenChange={setDeferOpen} /> : null}
          <ConfirmDialog
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            title={t('task.deleteTitle', { name: task.title })}
            description={
              row.progress.total > 0
                ? t('task.deleteWithBlocks', { count: row.progress.total })
                : t('archive.deleteBody')
            }
            confirmLabel={t('common.delete')}
            onConfirm={() => deleteTask(task.id)}
          />
        </li>
      </Popover.Anchor>
      <Popover.Portal>
        <ResizablePopoverContent
          kind="details"
          className="w-80"
          align="start"
          sideOffset={6}
          collisionPadding={8}
        >
          <DetailsContent row={row} />
        </ResizablePopoverContent>
      </Popover.Portal>
    </Popover.Root>
  );
}

export const TaskCard = memo(TaskCardImpl);
