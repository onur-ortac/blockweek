// DATA-17, IO-08, IO-09 / IO-10: banners under the top bar.
import { AlertTriangle, Archive, FlaskConical, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { backupReminderDays, formatBackupAge, snoozeUntil } from '../../domain/backup';
import { hasSampleData } from '../../domain/sample';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useSaveStatusStore } from '../../store/saveStatusStore';
import { useUiStore } from '../../store/uiStore';
import { Collapse } from '../ui/Collapse';
import { iconBtn } from '../ui/styles';
import { clearSampleData, exportData } from './ioActions';

const link =
  'motion-fast rounded px-1.5 py-0.5 font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-400';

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
      ? 'border-red-900 bg-red-950/70 text-red-100'
      : 'border-zinc-800 bg-zinc-900 text-zinc-200';
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-label={label}
      className={`flex items-center gap-2 border-b px-3 py-1.5 text-sm ${colors}`}
    >
      {icon}
      <div className="flex flex-1 flex-wrap items-center gap-x-1">{children}</div>
      {onDismiss ? (
        <button
          type="button"
          className={iconBtn}
          aria-label={`Dismiss ${label}`}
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
        label="Storage error"
        icon={<AlertTriangle className="size-4" aria-hidden />}
      >
        <span>Couldn&apos;t save. Your latest changes are only in this tab.</span>
        <button type="button" className={link} onClick={exportData}>
          Export now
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
        label="Backup reminder"
        icon={<Archive className="size-4 text-indigo-400" aria-hidden />}
        onDismiss={remindLater}
      >
        <span>{shownDays === null ? null : formatBackupAge(shownDays)}</span>
        <span aria-hidden>·</span>
        <button type="button" className={link} onClick={exportData}>
          Export now
        </button>
        <span aria-hidden>·</span>
        <button type="button" className={link} onClick={remindLater}>
          Remind me later
        </button>
      </Banner>
    </Collapse>
  );
}

/** IO-09 / IO-10 */
function SampleBanner() {
  const hasSample = useDataStore(hasSampleData);
  const dismissed = useUiStore((s) => s.sampleBannerDismissed);
  const dismiss = useUiStore((s) => s.dismissSampleBanner);
  return (
    <Collapse open={hasSample && !dismissed}>
      <Banner
        tone="info"
        label="Sample data"
        icon={<FlaskConical className="size-4 text-indigo-400" aria-hidden />}
        onDismiss={dismiss}
      >
        <span>This is sample data</span>
        <span aria-hidden>·</span>
        <button type="button" className={link} onClick={clearSampleData}>
          Clear sample data
        </button>
      </Banner>
    </Collapse>
  );
}

export function Banners() {
  return (
    <>
      <StorageErrorBanner />
      <BackupReminderBanner />
      <SampleBanner />
    </>
  );
}
