// LAYOUT-02: the `⋯` app menu.
import { DropdownMenu } from 'radix-ui';
import { MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { formatSummary, summarize } from '../domain/io';
import { hasSampleData } from '../domain/sample';
import { useDataStore } from '../store/dataStore';
import { useOverlayStore } from '../store/overlayStore';
import { clearSampleData, restorePreImport } from './data/ioActions';
import { ConfirmDialog } from './ui/Modal';
import { iconBtn, menuContent, menuItem } from './ui/styles';

export const GITHUB_URL = 'https://github.com/onur-ortac/blockweek';

export function AppMenu() {
  const setManageOpen = useOverlayStore((s) => s.setManageCategoriesOpen);
  const setArchiveOpen = useOverlayStore((s) => s.setArchiveOpen);
  const setShortcutsOpen = useOverlayStore((s) => s.setShortcutsOpen);
  const hasSample = useDataStore(hasSampleData);
  const preImportAvailable = useDataStore((s) => s.preImportAvailable);
  const [restoreSummary, setRestoreSummary] = useState<string | null>(null);

  const askRestore = () => {
    const backup = useDataStore.getState().readPreImport();
    setRestoreSummary(backup ? formatSummary(summarize(backup)) : '');
  };

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className={iconBtn} aria-label="App menu">
          <MoreHorizontal className="size-5" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className={menuContent} align="end" sideOffset={6}>
            <DropdownMenu.Item className={menuItem} onSelect={() => setManageOpen(true)}>
              Manage categories…
            </DropdownMenu.Item>
            <DropdownMenu.Item className={menuItem} onSelect={() => setArchiveOpen(true)}>
              Archive…
            </DropdownMenu.Item>
            {hasSample ? (
              <DropdownMenu.Item className={menuItem} onSelect={clearSampleData}>
                Clear sample data
              </DropdownMenu.Item>
            ) : null}
            {preImportAvailable ? (
              <DropdownMenu.Item className={menuItem} onSelect={askRestore}>
                Restore pre-import backup…
              </DropdownMenu.Item>
            ) : null}
            <DropdownMenu.Separator className="my-1 h-px bg-zinc-800" />
            <DropdownMenu.Item
              className={`${menuItem} justify-between`}
              onSelect={() => setShortcutsOpen(true)}
            >
              Keyboard shortcuts
              <kbd className="font-sans text-xs text-zinc-500">?</kbd>
            </DropdownMenu.Item>
            <DropdownMenu.Item className={menuItem} asChild>
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                About / GitHub
              </a>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {/* IO-07: restoring replaces all data, so it is confirmed (decided in M5). */}
      <ConfirmDialog
        open={restoreSummary !== null}
        onOpenChange={(open) => {
          if (!open) setRestoreSummary(null);
        }}
        title="Restore pre-import backup?"
        description={
          restoreSummary
            ? `The backup taken before the last import contains ${restoreSummary}. Restoring replaces all current data. You can undo it.`
            : 'The pre-import backup is unreadable and cannot be restored.'
        }
        confirmLabel="Restore"
        onConfirm={restorePreImport}
      />
    </>
  );
}
