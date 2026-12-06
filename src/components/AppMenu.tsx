// LAYOUT-02: the `⋯` app menu. Items for later milestones are stubs.
import { DropdownMenu } from 'radix-ui';
import { MoreHorizontal } from 'lucide-react';
import { useDataStore } from '../store/dataStore';
import { useOverlayStore } from '../store/overlayStore';
import { browserStorage, PRE_IMPORT_KEY } from '../store/storage';
import { iconBtn, menuContent, menuItem } from './ui/styles';

export const GITHUB_URL = 'https://github.com/onur-ortac/blockweek';

export function AppMenu() {
  const setManageOpen = useOverlayStore((s) => s.setManageCategoriesOpen);
  const setArchiveOpen = useOverlayStore((s) => s.setArchiveOpen);
  const hasSample = useDataStore(
    (s) => s.tasks.some((t) => t.isSample) || s.categories.some((c) => c.isSample),
  );

  return (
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
            <DropdownMenu.Item className={menuItem} disabled title="Available in a later release">
              Clear sample data
            </DropdownMenu.Item>
          ) : null}
          {browserStorage()?.getItem(PRE_IMPORT_KEY) ? (
            <DropdownMenu.Item className={menuItem} disabled title="Available in a later release">
              Restore pre-import backup
            </DropdownMenu.Item>
          ) : null}
          <DropdownMenu.Separator className="my-1 h-px bg-zinc-800" />
          <DropdownMenu.Item className={menuItem} asChild>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              About / GitHub
            </a>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
