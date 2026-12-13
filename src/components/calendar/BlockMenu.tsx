// CAL-14: block right-click menu. Items only appear when the action is allowed.
import { ContextMenu } from 'radix-ui';
import type { DayBlock } from '../../domain/calendarModel';
import { canStartEntry, canStopEntry } from '../../domain/events';
import type { Status } from '../../domain/schema';
import { isActivelyDeferred } from '../../domain/status';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import {
  copyEntryToNextWeek,
  deleteEntryAndDeselect,
  goToTask,
  moveEntryToNextWeek,
  toggleEntry,
  undeferTask,
} from '../actions';
import { menuContent, menuItem } from '../ui/styles';

export function BlockMenu({
  block,
  status,
  onDefer,
  onRename,
}: {
  block: DayBlock;
  status: Status;
  onDefer: () => void;
  /** CAL-18: open the popover with its Label field focused. */
  onRename: () => void;
}) {
  const { entry, task } = block;
  const now = useClockStore((s) => s.now);
  const data = useDataStore.getState();
  const done = entry.completedAt !== null;
  const deferred = isActivelyDeferred(task, now);

  return (
    <ContextMenu.Portal>
      <ContextMenu.Content collisionPadding={8} className={menuContent} aria-label="Block actions">
        <ContextMenu.Item className={menuItem} onSelect={() => toggleEntry(entry.id, done)}>
          {done ? 'Mark not done' : 'Mark done'}
        </ContextMenu.Item>
        {canStartEntry(entry, task, now) ? (
          <ContextMenu.Item className={menuItem} onSelect={() => data.startEntry(entry.id)}>
            Start
          </ContextMenu.Item>
        ) : null}
        {canStopEntry(entry) ? (
          <ContextMenu.Item className={menuItem} onSelect={() => data.stopEntry(entry.id)}>
            Stop
          </ContextMenu.Item>
        ) : null}
        {status === 'overdue' ? (
          <ContextMenu.Item className={menuItem} onSelect={() => data.moveEntryToToday(entry.id)}>
            Move to today
          </ContextMenu.Item>
        ) : null}
        <ContextMenu.Item className={menuItem} onSelect={onRename}>
          Rename…
        </ContextMenu.Item>
        <ContextMenu.Item className={menuItem} onSelect={() => data.copyEntry(entry.id)}>
          Duplicate
        </ContextMenu.Item>
        <ContextMenu.Item className={menuItem} onSelect={() => copyEntryToNextWeek(entry.id)}>
          Copy to next week
        </ContextMenu.Item>
        <ContextMenu.Item className={menuItem} onSelect={() => moveEntryToNextWeek(entry.id)}>
          Move to next week
        </ContextMenu.Item>
        {entry.startMinute !== null ? (
          <ContextMenu.Item
            className={menuItem}
            onSelect={() => data.convertEntryToAllDay(entry.id)}
          >
            Convert to all-day
          </ContextMenu.Item>
        ) : null}
        <ContextMenu.Separator className="my-1 h-px bg-fill" />
        <ContextMenu.Item className={menuItem} onSelect={() => goToTask(task.id)}>
          Go to task
        </ContextMenu.Item>
        <ContextMenu.Item
          className={menuItem}
          onSelect={() => (deferred ? undeferTask(task.id) : onDefer())}
        >
          {deferred ? 'Undefer task' : 'Defer task…'}
        </ContextMenu.Item>
        <ContextMenu.Separator className="my-1 h-px bg-fill" />
        <ContextMenu.Item
          className={`${menuItem} text-danger data-[highlighted]:text-danger`}
          onSelect={() => deleteEntryAndDeselect(entry.id)}
        >
          Delete
        </ContextMenu.Item>
      </ContextMenu.Content>
    </ContextMenu.Portal>
  );
}
