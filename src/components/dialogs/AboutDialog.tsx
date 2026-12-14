// SHOW-03: About Blockweek, with the privacy note.
import { ExternalLink } from 'lucide-react';
import { t } from '../../i18n/core';
import { GITHUB_URL } from '../../config';
import { Logo } from '../Logo';
import { Modal } from '../ui/Modal';
import { btn } from '../ui/styles';

export function AboutDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={t('about.title')}>
      <div className="flex flex-col gap-4 text-sm">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-fill text-accent">
            <Logo className="size-6" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">Blockweek</p>
            <p className="text-xs text-fg-3">{t('about.version', { version: __APP_VERSION__ })}</p>
          </div>
        </div>
        <p className="text-fg-2">{t('about.pitch')}</p>
        <p className="rounded-lg bg-fill px-3 py-2 text-fg-2">{t('about.privacy')}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a className={btn} href={GITHUB_URL} target="_blank" rel="noreferrer">
            {t('about.github')}
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
          <span className="text-xs text-fg-4">{t('about.licence')}</span>
        </div>
      </div>
    </Modal>
  );
}
