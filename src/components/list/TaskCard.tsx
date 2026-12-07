// LIST-01 … LIST-07, LIST-14: one task card with its sub-rows.
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronDown, ChevronRight, GripVertical } from 'lucide-react';
import { Popover } from 'radix-ui';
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
import { ConfirmDialog } from '../ui/Modal';
import { iconBtn, popoverContent } from '../ui/styles';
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
  /** LIST-21: completed rows are not draggable. */
  completed?: boolean;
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
  const isDeferredNow = row.task.deferredAt !== null && status === 'deferred';

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [deferOpen, setDeferOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // LIST-10: dragging to the calendar is always enabled; reordering only when
  // reorderEnabled. LIST-21 / DROP-12: completed rows are not draggable at all.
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
          style={{ transform: CSS.Transform.toString(transform), transition }}
          aria-label={`${task.title}, ${style.label}`}
          className={`rounded-lg border border-l-4 px-2 py-2 motion-fast ${style.stripe} ${style.tint} ${isDragging ? 'opacity-40' : ''} ${highlighted ? 'ring-2 ring-indigo-400' : ''}`}
        >
          <div className="flex items-center gap-2">
            {completed ? (
              <span className="size-5 shrink-0" />
            ) : (
              <button
                type="button"
                ref={setActivatorNodeRef}
                className={`${iconBtn} size-5 shrink-0 cursor-grab touch-none`}
                aria-label={
                  reorderEnabled ? `Drag ${task.title}` : `Drag ${task.title} to the calendar`
                }
                title={
                  reorderEnabled
                    ? 'Drag to reorder or onto the calendar (or Space, then arrow keys to reorder)'
                    : 'Drag onto the calendar. Reordering needs Manual sort, flat view, no search and no filters'
                }
                {...(reorderEnabled ? { ...attributes, ...listeners } : pointerListener(listeners))}
              >
                <GripVertical className="size-4" />
              </button>
            )}

            <TaskCheckbox
              checked={done}
              onToggle={() => toggleTask(task.id)}
              label={`${done ? 'Reopen' : 'Complete'} ${task.title}`}
            />

            {subRows.length > 0 ? (
              <button
                type="button"
                className={`${iconBtn} size-5 shrink-0`}
                aria-expanded={!collapsed}
                aria-label={`${collapsed ? 'Expand' : 'Collapse'} blocks of ${task.title}`}
                onClick={() => toggleCollapsed(task.id)}
              >
                {collapsed ? (
                  <ChevronRight className="size-4" />
                ) : (
                  <ChevronDown className="size-4" />
                )}
              </button>
            ) : null}

            <InlineTitle
              task={task}
              className={`min-w-0 flex-1 truncate text-sm strike-fade ${done ? 'is-done text-zinc-400' : deferred ? 'text-zinc-400' : 'text-zinc-100'}`}
            />

            <TaskStatusMenu
              taskId={task.id}
              title={task.title}
              status={status}
              onSchedule={() => setScheduleOpen(true)}
              onDefer={() => setDeferOpen(true)}
            />
            <RowMenu
              title={task.title}
              deferred={isDeferredNow}
              completed={completed}
              onAction={onAction}
            />
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-[3.25rem]">
            <TaskChips row={row} category={category} now={now} />
          </div>

          <Collapse open={showSubRows}>
            <ul
              className="mt-2 ml-[3.25rem] flex flex-col gap-1"
              aria-label={`Blocks of ${task.title} this week`}
            >
              {subRows.map((s) => (
                <SubRow key={s.entry.id} sub={s} title={task.title} draggable={!completed} />
              ))}
            </ul>
          </Collapse>

          {scheduleOpen ? <ScheduleDialog task={task} onOpenChange={setScheduleOpen} /> : null}
          {deferOpen ? <DeferDialog task={task} onOpenChange={setDeferOpen} /> : null}
          <ConfirmDialog
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            title={`Delete “${task.title}”?`}
            description={
              row.progress.total > 0
                ? `This also deletes its ${row.progress.total} ${row.progress.total === 1 ? 'block' : 'blocks'} on the calendar. You can undo it right after.`
                : 'You can undo it right after.'
            }
            confirmLabel="Delete"
            onConfirm={() => deleteTask(task.id)}
          />
        </li>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          className={`${popoverContent} max-h-[80vh] w-80 overflow-y-auto`}
          align="start"
          sideOffset={6}
          collisionPadding={8}
        >
          <DetailsContent row={row} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export const TaskCard = memo(TaskCardImpl);
