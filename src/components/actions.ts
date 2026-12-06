// Task and block actions with their toasts (UNDO-02, EVT-07, EVT-08, EVT-10).
// Business logic stays in src/domain; these only call the store and report.
import { toast } from 'sonner';
import { config } from '../config';
import { describeToggle, describeUndefer } from '../domain/listModel';
import { useDataStore } from '../store/dataStore';

const data = () => useDataStore.getState();

/** A toast whose button calls the same undo as `mod+Z`. */
export function undoToast(message: string): void {
  toast(message, {
    duration: config.toastDurationMs,
    action: { label: 'Undo', onClick: () => void data().undo() },
  });
}

export function toggleTask(id: string): void {
  const result = data().toggleTaskDone(id);
  if (result && (result.kind === 'completed-blocks' || result.kind === 'reopened-blocks')) {
    undoToast(describeToggle(result));
  }
}

export function archiveTask(id: string): void {
  data().archiveTask(id);
  undoToast('Task archived');
}

export function deleteTask(id: string): void {
  data().deleteTask(id);
  undoToast('Task deleted');
}

export function undeferTask(id: string): void {
  const message = describeUndefer(data().undeferTask(id));
  if (message) undoToast(message);
}

export function deleteEntry(id: string): void {
  data().deleteEntry(id);
  undoToast('Block deleted');
}

export function toggleEntry(id: string, done: boolean): void {
  if (done) data().untickEntry(id);
  else data().tickEntry(id);
}

export function archiveTasks(ids: readonly string[]): void {
  data().archiveTasks(ids);
  undoToast(`Archived ${ids.length} ${ids.length === 1 ? 'task' : 'tasks'}`);
}

export function deleteTasks(ids: readonly string[]): void {
  data().deleteTasks(ids);
  undoToast(`Deleted ${ids.length} ${ids.length === 1 ? 'task' : 'tasks'}`);
}
