// LIST-14: the row `⋯` menu (a button, not right-click).
import { DropdownMenu } from 'radix-ui';
import { MoreHorizontal } from 'lucide-react';
import { useRef } from 'react';
import { cardReveal, iconBtn, menuContent, menuItem } from '../ui/styles';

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
  // Add subtask focuses a new input, which only works once the menu has let go of focus.
  const afterClose = useRef<RowAction | null>(null);
  const select = (action: RowAction) => {
    keepFocus.current = action === 'details';
    if (action === 'add-subtask') afterClose.current = action;
    else onAction(action);
  };
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className={`${iconBtn} ${cardReveal}`}
        aria-label={`Actions for ${title}`}
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          collisionPadding={8}
          className={menuContent}
          align="end"
          sideOffset={4}
          onCloseAutoFocus={(e) => {
            const pending = afterClose.current;
            afterClose.current = null;
            if (keepFocus.current || pending) e.preventDefault();
            if (pending) onAction(pending);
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
            className={`${menuItem} text-danger data-[highlighted]:text-danger`}
            onSelect={() => select('delete')}
          >
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
