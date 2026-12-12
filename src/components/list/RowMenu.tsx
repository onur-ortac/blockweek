// LIST-14: the row `⋯` menu (a button, not right-click).
import { DropdownMenu } from 'radix-ui';
import { MoreHorizontal } from 'lucide-react';
import { useRef } from 'react';
import { iconBtn, menuContent, menuItem } from '../ui/styles';

export type RowAction =
  | 'details'
  | 'schedule'
  | 'add-subtask'
  | 'duplicate'
  | 'defer'
  | 'undefer'
  | 'reopen'
  | 'archive'
  | 'delete';

const FULL: [RowAction, string][] = [
  ['details', 'Details…'],
  ['schedule', 'Schedule…'],
  ['add-subtask', 'Add subtask'], // SUB-02
  ['duplicate', 'Duplicate'],
];

export function RowMenu({
  title,
  deferred,
  completed,
  onAction,
}: {
  title: string;
  deferred: boolean;
  /** ORDER-08: rows in the Completed tab offer Reopen, Archive and Delete. */
  completed: boolean;
  onAction: (action: RowAction) => void;
}) {
  // Details… opens a popover that must keep focus; don't hand it back to the trigger.
  const keepFocus = useRef(false);
  const select = (action: RowAction) => {
    // Details… and Add subtask move focus elsewhere; don't hand it back to the trigger.
    keepFocus.current = action === 'details' || action === 'add-subtask';
    onAction(action);
  };
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className={iconBtn} aria-label={`Actions for ${title}`}>
        <MoreHorizontal className="size-4" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={menuContent}
          align="end"
          sideOffset={4}
          onCloseAutoFocus={(e) => {
            if (keepFocus.current) e.preventDefault();
          }}
        >
          {completed ? (
            <DropdownMenu.Item className={menuItem} onSelect={() => select('reopen')}>
              Reopen
            </DropdownMenu.Item>
          ) : null}
          {completed
            ? null
            : FULL.map(([action, text]) => (
                <DropdownMenu.Item
                  key={action}
                  className={menuItem}
                  onSelect={() => select(action)}
                >
                  {text}
                </DropdownMenu.Item>
              ))}
          {completed ? null : (
            <DropdownMenu.Item
              className={menuItem}
              onSelect={() => select(deferred ? 'undefer' : 'defer')}
            >
              {deferred ? 'Undefer' : 'Defer…'}
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item className={menuItem} onSelect={() => select('archive')}>
            Archive
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className={`${menuItem} text-red-300 data-[highlighted]:text-red-200`}
            onSelect={() => select('delete')}
          >
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
