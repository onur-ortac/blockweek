// KEY-08: `?` opens the list of keyboard shortcuts.
import { t } from '../../i18n/core';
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
      t('shortcuts.tasks'),
      [
        [['N'], t('shortcuts.newTask')],
        [['/'], t('shortcuts.search')],
        [['L'], t('shortcuts.toggleList')],
      ],
    ],
    [
      t('shortcuts.calendar'),
      [
        [['←', '→'], t('shortcuts.prevNext')],
        [['T'], t('shortcuts.today')],
        [['G'], t('shortcuts.grid')],
        [['D'], t('shortcuts.details')],
        [['Delete'], t('shortcuts.deleteBlock')],
        [['Alt', t('shortcuts.drag')], t('shortcuts.altDrag')],
      ],
    ],
    [
      t('shortcuts.general'),
      [
        [[mod, 'Z'], t('common.undo')],
        [[mod, 'Shift', 'Z'], t('shortcuts.redo')],
        [['Esc'], t('shortcuts.esc')],
        [['?'], t('shortcuts.thisList')],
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
          className="min-w-[1.375rem] rounded border border-line-2 border-b-line-2 bg-fill/70 px-1.5 py-px text-center font-sans text-[11px] leading-4 text-fg"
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
    <Modal resize="shortcuts" open={open} onOpenChange={setOpen} title={t('menu.shortcuts')}>
      <div className="flex flex-col gap-4 pb-1">
        {groups(mod).map(([title, rows]) => (
          <section key={title} aria-label={title}>
            <h3 className="mb-1.5 text-xs font-medium text-fg-4">{title}</h3>
            <dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 text-sm">
              {rows.map(([keys, action]) => (
                <Fragment key={action}>
                  <dt className="text-fg-2">{action}</dt>
                  <dd>
                    <Keys keys={keys} />
                  </dd>
                </Fragment>
              ))}
            </dl>
          </section>
        ))}
        <p className="text-xs text-fg-4">{t('shortcuts.note')}</p>
      </div>
    </Modal>
  );
}
