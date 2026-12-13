// LIST-23: restore or permanently delete archived tasks.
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
        title="Archive"
        description="Archived tasks and their blocks are hidden from the list and the calendar."
      >
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-fg-3">The archive is empty.</p>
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
                    undoToast('Task restored');
                  }}
                >
                  Restore
                </button>
                <button
                  type="button"
                  className={`${btn} px-2 py-1 text-xs text-danger`}
                  onClick={() => setPending(row)}
                >
                  Delete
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
        title={`Delete “${pending?.task.title ?? ''}” permanently?`}
        description={
          pending && pending.progress.total > 0
            ? `Its ${pending.progress.total} ${pending.progress.total === 1 ? 'block is' : 'blocks are'} deleted too. You can undo it right after.`
            : 'You can undo it right after.'
        }
        confirmLabel="Delete"
        onConfirm={() => {
          if (pending) deleteTask(pending.task.id);
        }}
      />
    </>
  );
}
