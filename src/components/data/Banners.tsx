// DATA-17, IO-08, IO-09 / IO-10, MOB-15: banners under the top bar.
import { t } from '../../i18n/core';
import { AlertTriangle, Archive, FlaskConical, Monitor, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { backupReminderDays, formatBackupAge, snoozeUntil } from '../../domain/backup';
import { showDesktopHint, showSampleBanner } from '../../domain/mobile';
import { hasSampleData } from '../../domain/sample';
import { isTourOpen } from '../../domain/tour';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useOverlayStore } from '../../store/overlayStore';
import { useSaveStatusStore } from '../../store/saveStatusStore';
import { useUiStore } from '../../store/uiStore';
import { Collapse } from '../ui/Collapse';
import { iconBtn } from '../ui/styles';
import { usePhone } from '../ui/usePhone';
import { exportData, startWithOwnData } from './ioActions';

const link =
  'motion-fast rounded px-1.5 py-0.5 font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-400';
const primaryLink = `${link} text-accent`;

function Banner({
  tone,
  icon,
  label,
  children,
  onDismiss,
}: {
  tone: 'error' | 'info';
  icon: ReactNode;
  label: string;
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const colors =
    tone === 'error'
      ? 'border-danger/40 bg-danger-tint text-danger'
      : 'border-line bg-surface text-fg';
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-label={label}
      className={`flex items-center gap-2 border-b px-4 py-2 text-sm ${colors}`}
    >
      {icon}
      <div className="flex flex-1 flex-wrap items-center gap-x-1">{children}</div>
      {onDismiss ? (
        <button
          type="button"
          className={iconBtn}
          aria-label={t('banner.dismiss', { name: label })}
          onClick={onDismiss}
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

/** DATA-17 */
function StorageErrorBanner() {
  const saveError = useSaveStatusStore((s) => s.saveError);
  return (
    <Collapse open={saveError}>
      <Banner
        tone="error"
        label={t('banner.storageError')}
        icon={<AlertTriangle className="size-4" aria-hidden />}
      >
        <span>{t('banner.saveFailed')}</span>
        <button type="button" className={link} onClick={exportData}>
          {t('banner.exportNow')}
        </button>
      </Banner>
    </Collapse>
  );
}

/** IO-08 */
function BackupReminderBanner() {
  const now = useClockStore((s) => s.now);
  const tasks = useDataStore((s) => s.tasks);
  const lastExportAt = useUiStore((s) => s.lastExportAt);
  const firstRunAt = useUiStore((s) => s.firstRunAt);
  const snoozedUntil = useUiStore((s) => s.backupReminderSnoozedUntil);
  const snooze = useUiStore((s) => s.setBackupReminderSnoozedUntil);
  const days = backupReminderDays({
    data: { tasks },
    lastExportAt,
    firstRunAt,
    backupReminderSnoozedUntil: snoozedUntil,
    now,
  });
  // MOTION-07: the banner keeps its text while it slides away.
  const [shownDays, setShownDays] = useState(days);
  if (days !== null && days !== shownDays) setShownDays(days);
  const remindLater = () => snooze(snoozeUntil(new Date()));
  return (
    <Collapse open={days !== null}>
      <Banner
        tone="info"
        label={t('banner.backup')}
        icon={<Archive className="size-4 text-accent" aria-hidden />}
        onDismiss={remindLater}
      >
        <span>{shownDays === null ? null : formatBackupAge(shownDays)}</span>
        <span aria-hidden>·</span>
        <button type="button" className={link} onClick={exportData}>
          {t('banner.exportNow')}
        </button>
        <span aria-hidden>·</span>
        <button type="button" className={link} onClick={remindLater}>
          {t('banner.remindLater')}
        </button>
      </Banner>
    </Collapse>
  );
}

/** IO-09 / IO-10 / SHOW-02 */
function SampleBanner({ desktopHint }: { desktopHint: boolean }) {
  const hasSample = useDataStore(hasSampleData);
  const dismissed = useUiStore((s) => s.sampleBannerDismissed);
  const dismiss = useUiStore((s) => s.dismissSampleBanner);
  return (
    <Collapse open={showSampleBanner({ hasSample, dismissed, desktopHint })}>
      <Banner
        tone="info"
        label={t('banner.sample')}
        icon={<FlaskConical className="size-4 text-accent" aria-hidden />}
        onDismiss={dismiss}
      >
        <span>{t('banner.sampleText')}</span>
        <span className="flex flex-wrap items-center gap-x-1">
          <button type="button" className={primaryLink} onClick={startWithOwnData}>
            {t('banner.startOwn')}
          </button>
          <button type="button" className={link} onClick={dismiss}>
            {t('banner.keepExploring')}
          </button>
        </span>
      </Banner>
    </Collapse>
  );
}

/** MOB-15 */
function DesktopHintBanner({ open }: { open: boolean }) {
  const dismiss = useUiStore((s) => s.dismissDesktopHint);
  return (
    <Collapse open={open}>
      <Banner
        tone="info"
        label={t('banner.desktop')}
        icon={<Monitor className="size-4 shrink-0 text-accent" aria-hidden />}
        onDismiss={dismiss}
      >
        <span>{t('banner.desktopText')}</span>
      </Banner>
    </Collapse>
  );
}

export function Banners() {
  const phone = usePhone();
  const dismissed = useUiStore((s) => s.desktopHintDismissed);
  const tourDone = useUiStore((s) => s.tourDone);
  const hasSample = useDataStore(hasSampleData);
  const replay = useOverlayStore((s) => s.tourReplay);
  const tourOpen = isTourOpen({ tourDone, hasSample, replay });
  const desktopHint = showDesktopHint({ phone, dismissed, tourOpen });
  return (
    <>
      <StorageErrorBanner />
      <BackupReminderBanner />
      <DesktopHintBanner open={desktopHint} />
      <SampleBanner desktopHint={desktopHint} />
    </>
  );
}
