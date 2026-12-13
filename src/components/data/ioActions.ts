// Section 10 actions with their toasts. Logic lives in src/domain and the stores.
import { toast } from 'sonner';
import {
  buildExportFile,
  exportFileName,
  importedMessage,
  rawDataFileName,
  serializeExportFile,
  type DataSummary,
} from '../../domain/io';
import type { DataContent } from '../../domain/schema';
import { useDataStore } from '../../store/dataStore';
import { useUiStore } from '../../store/uiStore';
import { undoToast } from '../actions';

export function downloadText(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** IO-01 */
export function exportData(): void {
  const now = new Date();
  const file = buildExportFile(useDataStore.getState(), now);
  downloadText(exportFileName(now), serializeExportFile(file));
  useUiStore.getState().setLastExportAt(now.toISOString());
}

/** DATA-16: "Export raw data". */
export function exportRawData(): void {
  const raw = useDataStore.getState().readRawData();
  if (raw !== null) downloadText(rawDataFileName(new Date()), raw);
}

/** IO-04 / IO-05 / IO-07 / UNDO-06 */
export function importData(data: DataContent, summary: DataSummary): void {
  const { ok } = useDataStore.getState().importData(data);
  if (!ok) {
    toast.error("Couldn't import", {
      description:
        "There isn't enough storage to keep a backup of your current data. Nothing was changed.",
    });
    return;
  }
  undoToast(importedMessage(summary));
}

/** IO-07 */
export function restorePreImport(): void {
  if (useDataStore.getState().restorePreImport()) undoToast('Restored pre-import backup');
  else toast.error("Couldn't restore", { description: 'The pre-import backup is unreadable.' });
}

/** IO-09 */
export function clearSampleData(): void {
  useDataStore.getState().clearSampleData();
  undoToast('Sample data cleared');
}

export const IMPORT_INPUT_ID = 'import-file-input';

/** RESP-03: the `⋯` menu opens the same file picker when the Import button is folded away. */
export function openImportPicker(): void {
  document.getElementById(IMPORT_INPUT_ID)?.click();
}
