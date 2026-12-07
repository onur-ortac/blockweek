// KEY-08: `?` opens the list of keyboard shortcuts.
import { Fragment } from 'react';
import { useOverlayStore } from '../../store/overlayStore';
import { Modal } from '../ui/Modal';

const isMac = () =>
  typeof navigator !== 'undefined' &&
  /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

type Row = [keys: string[], action: string];

function groups(mod: string): [string, Row[]][] {
  return [
    [
      'Tasks',
      [
        [['N'], 'New task'],
        [['/'], 'Search'],
        [['L'], 'Hide or show the task list'],
      ],
    ],
    [
      'Calendar',
      [
        [['←', '→'], 'Previous or next week'],
        [['T'], 'Go to today'],
        [['G'], 'Hour grid on or off'],
        [['D'], 'Show details on blocks'],
        [['Delete'], 'Delete the selected block'],
        [['Alt', 'drag'], 'Copy a block instead of moving it'],
      ],
    ],
    [
      'General',
      [
        [[mod, 'Z'], 'Undo'],
        [[mod, 'Shift', 'Z'], 'Redo'],
        [['Esc'], 'Close, then clear the selection'],
        [['?'], 'This list'],
      ],
    ],
  ];
}

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((k) => (
        <kbd
          key={k}
          className="min-w-[1.375rem] rounded border border-zinc-700 border-b-zinc-600 bg-zinc-800/70 px-1.5 py-px text-center font-sans text-[11px] leading-4 text-zinc-200"
        >
          {k}
        </kbd>
      ))}
    </span>
  );
}

export function ShortcutsDialog() {
  const open = useOverlayStore((s) => s.shortcutsOpen);
  const setOpen = useOverlayStore((s) => s.setShortcutsOpen);
  const mod = isMac() ? '⌘' : 'Ctrl';
  return (
    <Modal open={open} onOpenChange={setOpen} title="Keyboard shortcuts">
      <div className="flex flex-col gap-4 pb-1">
        {groups(mod).map(([title, rows]) => (
          <section key={title} aria-label={title}>
            <h3 className="mb-1.5 text-xs font-medium text-zinc-500">{title}</h3>
            <dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 text-sm">
              {rows.map(([keys, action]) => (
                <Fragment key={action}>
                  <dt className="text-zinc-300">{action}</dt>
                  <dd>
                    <Keys keys={keys} />
                  </dd>
                </Fragment>
              ))}
            </dl>
          </section>
        ))}
        <p className="text-xs text-zinc-500">
          Single keys are off while you type in a field or a menu is open.
        </p>
      </div>
    </Modal>
  );
}
