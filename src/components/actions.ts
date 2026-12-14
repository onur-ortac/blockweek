// Task and block actions with their toasts (UNDO-02, EVT-07, EVT-08, EVT-10).
// Business logic stays in src/domain; these only call the store and report.
import { toast } from 'sonner';
import { config } from '../config';
import { describeCopy } from '../domain/calendarModel';
import type { ISODate } from '../domain/dates';
import { describeToggle, describeUndefer } from '../domain/listModel';
import { toISODate } from '../domain/dates';
import { hasEntryOn, isInMainList } from '../domain/subtasks';
import { t } from '../i18n/core';
import { useClockStore } from '../store/clockStore';
import { useDataStore } from '../store/dataStore';
import { useFocusStore } from '../store/focusStore';
import { useUiStore } from '../store/uiStore';
import { useWeekStore } from '../store/weekStore';
import { playCompletionFx } from '../motion';

const data = () => useDataStore.getState();

/** A toast whose button calls the same undo as `mod+Z`. */
export function undoToast(message: string): void {
  toast(message, {
    duration: config.toastDurationMs,
    action: { label: t('common.undo'), onClick: () => void data().undo() },
  });
}

export function toggleTask(id: string): void {
  const result = data().toggleTaskDone(id);
  if (result && (result.kind === 'completed-task' || result.kind === 'completed-blocks')) {
    playCompletionFx(`task:${id}`);
  }
  if (result && (result.kind === 'completed-blocks' || result.kind === 'reopened-blocks')) {
    undoToast(describeToggle(result));
  }
}

export function archiveTask(id: string): void {
  data().archiveTask(id);
  undoToast(t('toast.taskArchived'));
}

export function deleteTask(id: string): void {
  data().deleteTask(id);
  undoToast(t('toast.taskDeleted'));
}

export function undeferTask(id: string): void {
  const message = describeUndefer(data().undeferTask(id));
  if (message) undoToast(message);
}

export function deleteEntry(id: string): void {
  data().deleteEntry(id);
  undoToast(t('toast.blockDeleted'));
}

export function toggleEntry(id: string, done: boolean): void {
  if (done) data().untickEntry(id);
  else {
    data().tickEntry(id);
    playCompletionFx(`entry:${id}`);
  }
}

export function archiveTasks(ids: readonly string[]): void {
  data().archiveTasks(ids);
  undoToast(t('toast.tasksArchived', { count: ids.length }));
}

export function deleteTasks(ids: readonly string[]): void {
  data().deleteTasks(ids);
  undoToast(t('toast.tasksDeleted', { count: ids.length }));
}

/** CAL-16 / KEY-01: deleting the selected block also clears the selection. */
export function deleteEntryAndDeselect(id: string): void {
  if (useFocusStore.getState().selectedEntryId === id) useFocusStore.getState().clearSelection();
  deleteEntry(id);
}

export function copyEntryToNextWeek(id: string): void {
  undoToast(describeCopy(data().copyEntryToNextWeek(id)));
}

/** WEEK-02 / WEEK-06 */
export function copyWeekToNext(week: ISODate): void {
  undoToast(describeCopy(data().copyWeekToNext(week)));
}

export function moveEntryToNextWeek(id: string): void {
  data().moveEntryToNextWeek(id);
  undoToast(t('toast.movedNextWeek'));
}

const HIGHLIGHT_MS = 1600;

/** CAL-15: scroll the list to the task row, expand it and highlight it briefly. */
export function goToTask(taskId: string): void {
  const task = data().tasks.find((t) => t.id === taskId);
  if (!task) return;
  const ui = useUiStore.getState();
  ui.expandTask(taskId);
  ui.expandGroup(task.categoryId);
  const entries = data().scheduleEntries.filter((e) => e.taskId === taskId);
  const now = useClockStore.getState().now;
  // ORDER-07 / ORDER-08: a task handed off to the Completed tab is shown there.
  const inMain = isInMainList(task, entries, useWeekStore.getState().week);
  ui.setLeftTab(inMain ? 'tasks' : 'completed');
  // ORDER-06: leave the Today scope when the task has nothing today.
  if (inMain && ui.listScope === 'today' && !hasEntryOn(entries, toISODate(now))) {
    ui.setListScope('all');
  }
  // Wait for the list to render the expanded row.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const row = document.querySelector(`[data-task-id="${CSS.escape(taskId)}"]`);
      if (!row) {
        toast(t('toast.taskHidden'));
        return;
      }
      row.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const focus = useFocusStore.getState();
      focus.setHighlight(taskId);
      setTimeout(() => {
        if (useFocusStore.getState().highlightedTaskId === taskId) focus.setHighlight(null);
      }, HIGHLIGHT_MS);
    }),
  );
}
