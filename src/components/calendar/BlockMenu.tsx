// CAL-14: block right-click menu. Items only appear when the action is allowed.
import { ContextMenu, DropdownMenu } from 'radix-ui';
import type { ComponentType, ReactNode } from 'react';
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
import { iconBtn, menuContent, menuItem } from '../ui/styles';
import { MoreHorizontal } from 'lucide-react';

interface MenuParts {
  Item: ComponentType<{ className?: string; onSelect?: () => void; children?: ReactNode }>;
  Separator: ComponentType<{ className?: string }>;
}

interface Props {
  block: DayBlock;
  status: Status;
  onDefer: () => void;
  /** CAL-18: open the popover with its Label field focused. Left out where the field is shown. */
  onRename?: () => void;
}

/** CAL-14 / MOB-07: the block actions, shared by the right-click menu and the popover's ⋯ menu. */
function BlockMenuItems({ block, status, onDefer, onRename, Item, Separator }: Props & MenuParts) {
  const { entry, task } = block;
  const now = useClockStore((s) => s.now);
  const data = useDataStore.getState();
  const done = entry.completedAt !== null;
  const deferred = isActivelyDeferred(task, now);
  return (
    <>
      <Item className={menuItem} onSelect={() => toggleEntry(entry.id, done)}>
        {done ? 'Mark not done' : 'Mark done'}
      </Item>
      {canStartEntry(entry, task, now) ? (
        <Item className={menuItem} onSelect={() => data.startEntry(entry.id)}>
          Start
        </Item>
      ) : null}
      {canStopEntry(entry) ? (
        <Item className={menuItem} onSelect={() => data.stopEntry(entry.id)}>
          Stop
        </Item>
      ) : null}
      {status === 'overdue' ? (
        <Item className={menuItem} onSelect={() => data.moveEntryToToday(entry.id)}>
          Move to today
        </Item>
      ) : null}
      {onRename ? (
        <Item className={menuItem} onSelect={onRename}>
          Rename…
        </Item>
      ) : null}
      <Item className={menuItem} onSelect={() => data.copyEntry(entry.id)}>
        Duplicate
      </Item>
      <Item className={menuItem} onSelect={() => copyEntryToNextWeek(entry.id)}>
        Copy to next week
      </Item>
      <Item className={menuItem} onSelect={() => moveEntryToNextWeek(entry.id)}>
        Move to next week
      </Item>
      {entry.startMinute !== null ? (
        <Item className={menuItem} onSelect={() => data.convertEntryToAllDay(entry.id)}>
          Convert to all-day
        </Item>
      ) : null}
      <Separator className="my-1 h-px bg-fill" />
      <Item className={menuItem} onSelect={() => goToTask(task.id)}>
        Go to task
      </Item>
      <Item className={menuItem} onSelect={() => (deferred ? undeferTask(task.id) : onDefer())}>
        {deferred ? 'Undefer task' : 'Defer task…'}
      </Item>
      <Separator className="my-1 h-px bg-fill" />
      <Item
        className={`${menuItem} text-danger data-[highlighted]:text-danger`}
        onSelect={() => deleteEntryAndDeselect(entry.id)}
      >
        Delete
      </Item>
    </>
  );
}

export function BlockMenu(props: Props) {
  return (
    <ContextMenu.Portal>
      <ContextMenu.Content collisionPadding={8} className={menuContent} aria-label="Block actions">
        <BlockMenuItems {...props} Item={ContextMenu.Item} Separator={ContextMenu.Separator} />
      </ContextMenu.Content>
    </ContextMenu.Portal>
  );
}

/** MOB-07: the same actions from a ⋯ button, for touch screens (and everyone else). */
export function BlockMoreMenu(props: Props) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className={iconBtn} aria-label="More block actions">
        <MoreHorizontal className="size-4" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          collisionPadding={8}
          align="end"
          className={menuContent}
          aria-label="Block actions"
        >
          <BlockMenuItems {...props} Item={DropdownMenu.Item} Separator={DropdownMenu.Separator} />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
