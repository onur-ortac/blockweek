// LIST-23: restore or permanently delete archived tasks.
import { t } from '../../i18n/core';
import { useMemo, useState } from 'react';
import { buildRows, type TaskRow } from '../../domain/listModel';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useOverlayStore } from '../../store/overlayStore';
import { useWeekStore } from '../../store/weekStore';
import { deleteTask, undoToast } from '../actions';
import { StatusBadge } from '../list/StatusBadge';
import { ConfirmDialog, Modal } from '../ui/Modal';
import { useFlip } from '../ui/useFlip';
import { btn } from '../ui/styles';

export function ArchiveDrawer() {
  const open = useOverlayStore((s) => s.archiveOpen);
  const setOpen = useOverlayStore((s) => s.setArchiveOpen);
  const categories = useDataStore((s) => s.categories);
  const tasks = useDataStore((s) => s.tasks);
  const scheduleEntries = useDataStore((s) => s.scheduleEntries);
  const unarchiveTask = useDataStore((s) => s.unarchiveTask);
  const week = useWeekStore((s) => s.week);
  const now = useClockStore((s) => s.now);
  const [pending, setPending] = useState<TaskRow | null>(null);
  const flipRoot = useFlip(open);

  const rows = useMemo(
    () =>
      buildRows({ categories, tasks, scheduleEntries }, week, now, true).sort(
        (a, b) => Date.parse(b.task.archivedAt ?? '') - Date.parse(a.task.archivedAt ?? ''),
      ),
    [categories, tasks, scheduleEntries, week, now],
  );

  return (
    <>
      <Modal
        resize="archive"
        open={open}
        onOpenChange={setOpen}
        side="right"
        title={t('archive.title')}
        description={t('archive.description')}
      >
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-fg-3">{t('archive.empty')}</p>
        ) : (
          <ul ref={flipRoot} className="flex flex-col gap-2">
            {rows.map((row) => (
              <li
                key={row.task.id}
                data-flip-key={row.task.id}
                className="flex items-center gap-3 rounded-xl bg-fill/50 px-3 py-2"
              >
                <span className="min-w-0 flex-1 truncate text-sm">{row.task.title}</span>
                <StatusBadge status={row.status} />
                <button
                  type="button"
                  className={`${btn} px-2 py-1 text-xs`}
                  onClick={() => {
                    unarchiveTask(row.task.id);
                    undoToast(t('archive.restored'));
                  }}
                >
                  {t('archive.restore')}
                </button>
                <button
                  type="button"
                  className={`${btn} px-2 py-1 text-xs text-danger`}
                  onClick={() => setPending(row)}
                >
                  {t('common.delete')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(o) => {
          if (!o) setPending(null);
        }}
        title={t('archive.deleteTitle', { name: pending?.task.title ?? '' })}
        description={
          pending && pending.progress.total > 0
            ? t('archive.deleteWithBlocks', { count: pending.progress.total })
            : t('archive.deleteBody')
        }
        confirmLabel={t('common.delete')}
        onConfirm={() => {
          if (pending) deleteTask(pending.task.id);
        }}
      />
    </>
  );
}
