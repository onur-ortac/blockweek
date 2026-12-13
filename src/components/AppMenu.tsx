// LAYOUT-02: the `⋯` app menu.
import { DropdownMenu } from 'radix-ui';
import { Check, ChevronRight, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { formatSummary, summarize } from '../domain/io';
import { hasSampleData } from '../domain/sample';
import { useDataStore } from '../store/dataStore';
import { useOverlayStore } from '../store/overlayStore';
import { clearSampleData, restorePreImport } from './data/ioActions';
import { LANGUAGES, useLanguage, useT, type Lang } from '../i18n';
import { useUiStore } from '../store/uiStore';
import { AboutDialog } from './dialogs/AboutDialog';
import { ConfirmDialog } from './ui/Modal';
import { iconBtn, menuContent, menuItem } from './ui/styles';

/** RESP-03: top bar actions that move into the menu when the bar is narrow. */
export interface FoldedActions {
  gridVisible: boolean;
  onToggleGrid: () => void;
  details: boolean;
  onToggleDetails: () => void;
  onCopyWeek: () => void;
  onExport: () => void;
  onImport: () => void;
}

const kbd = 'ml-auto pl-4 font-sans text-xs text-fg-4';

/** I18N-04: names stay in their own language whatever the UI language is. */
const LANGUAGE_NAMES: Record<Lang, string> = { en: 'English', tr: 'Türkçe' };

export function AppMenu({
  folded,
  onShowTour,
}: {
  folded?: FoldedActions | null;
  onShowTour?: () => void;
}) {
  const t = useT();
  const lang = useLanguage();
  const setLanguage = useUiStore((s) => s.setLanguage);
  const [aboutOpen, setAboutOpen] = useState(false);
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
        <DropdownMenu.Trigger className={iconBtn} aria-label={t('menu.app')}>
          <MoreHorizontal className="size-5" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className={menuContent}
            align="end"
            sideOffset={6}
            collisionPadding={8}
          >
            {folded ? (
              <>
                <DropdownMenu.CheckboxItem
                  className={menuItem}
                  checked={folded.gridVisible}
                  onSelect={folded.onToggleGrid}
                >
                  {t('menu.grid')}
                  <kbd className={kbd}>G</kbd>
                  <span className="flex size-4 items-center justify-center">
                    <DropdownMenu.ItemIndicator>
                      <Check className="size-4" aria-label={t('common.on')} />
                    </DropdownMenu.ItemIndicator>
                  </span>
                </DropdownMenu.CheckboxItem>
                <DropdownMenu.CheckboxItem
                  className={menuItem}
                  checked={folded.details}
                  onSelect={folded.onToggleDetails}
                >
                  {t('menu.showDetails')}
                  <kbd className={kbd}>D</kbd>
                  <span className="flex size-4 items-center justify-center">
                    <DropdownMenu.ItemIndicator>
                      <Check className="size-4" aria-label={t('common.on')} />
                    </DropdownMenu.ItemIndicator>
                  </span>
                </DropdownMenu.CheckboxItem>
                <DropdownMenu.Item className={menuItem} onSelect={folded.onCopyWeek}>
                  {t('menu.copyWeek')}
                </DropdownMenu.Item>
                <DropdownMenu.Item className={menuItem} onSelect={folded.onExport}>
                  {t('menu.export')}
                </DropdownMenu.Item>
                <DropdownMenu.Item className={menuItem} onSelect={folded.onImport}>
                  {t('menu.import')}
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-fill" />
              </>
            ) : null}
            <DropdownMenu.Item className={menuItem} onSelect={() => setManageOpen(true)}>
              {t('menu.manageCategories')}
            </DropdownMenu.Item>
            <DropdownMenu.Item className={menuItem} onSelect={() => setArchiveOpen(true)}>
              {t('menu.archive')}
            </DropdownMenu.Item>
            {hasSample ? (
              <DropdownMenu.Item className={menuItem} onSelect={clearSampleData}>
                {t('menu.clearSample')}
              </DropdownMenu.Item>
            ) : null}
            {preImportAvailable ? (
              <DropdownMenu.Item className={menuItem} onSelect={askRestore}>
                {t('menu.restorePreImport')}
              </DropdownMenu.Item>
            ) : null}
            <DropdownMenu.Separator className="my-1 h-px bg-fill" />
            <DropdownMenu.Item
              className={`${menuItem} justify-between`}
              onSelect={() => setShortcutsOpen(true)}
            >
              {t('menu.shortcuts')}
              <kbd className="font-sans text-xs text-fg-4">?</kbd>
            </DropdownMenu.Item>
            {/* I18N-04: each language named in its own language. */}
            <DropdownMenu.Sub>
              <DropdownMenu.SubTrigger className={`${menuItem} justify-between`}>
                {t('menu.language')}
                <ChevronRight className="size-4 text-fg-4" aria-hidden />
              </DropdownMenu.SubTrigger>
              <DropdownMenu.Portal>
                <DropdownMenu.SubContent
                  className={menuContent}
                  sideOffset={4}
                  collisionPadding={8}
                >
                  <DropdownMenu.RadioGroup
                    value={lang}
                    onValueChange={(value) => setLanguage(value as Lang)}
                  >
                    {LANGUAGES.map((code) => (
                      <DropdownMenu.RadioItem
                        key={code}
                        value={code}
                        lang={code}
                        className={`${menuItem} justify-between`}
                      >
                        {LANGUAGE_NAMES[code]}
                        <span className="flex size-4 items-center justify-center">
                          <DropdownMenu.ItemIndicator>
                            <Check className="size-4" aria-hidden />
                          </DropdownMenu.ItemIndicator>
                        </span>
                      </DropdownMenu.RadioItem>
                    ))}
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.SubContent>
              </DropdownMenu.Portal>
            </DropdownMenu.Sub>
            {onShowTour ? (
              <DropdownMenu.Item className={menuItem} onSelect={onShowTour}>
                {t('menu.showTour')}
              </DropdownMenu.Item>
            ) : null}
            <DropdownMenu.Item className={menuItem} onSelect={() => setAboutOpen(true)}>
              {t('menu.about')}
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
        title={t('restore.title')}
        description={
          restoreSummary ? t('restore.body', { summary: restoreSummary }) : t('restore.unreadable')
        }
        confirmLabel={t('restore.confirm')}
        onConfirm={restorePreImport}
      />
      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
    </>
  );
}
