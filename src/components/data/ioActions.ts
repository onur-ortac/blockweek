// Section 10 actions with their toasts. Logic lives in src/domain and the stores.
import { t } from '../../i18n/core';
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
import { QUICK_ADD_ID } from '../list/QuickAdd';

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
    toast.error(t('io.couldNotImport'), { description: t('io.noStorage') });
    return;
  }
  undoToast(importedMessage(summary));
}

/** IO-07 */
export function restorePreImport(): void {
  if (useDataStore.getState().restorePreImport()) undoToast(t('io.restored'));
  else toast.error(t('io.couldNotRestore'), { description: t('io.backupUnreadable') });
}

/** IO-09 */
export function clearSampleData(): void {
  useDataStore.getState().clearSampleData();
  undoToast(t('sample.cleared'));
}

/** SHOW-02: clear the samples, hide the banner and put the cursor in quick add. */
export function startWithOwnData(): void {
  useDataStore.getState().clearSampleData();
  const ui = useUiStore.getState();
  ui.dismissSampleBanner();
  // MOB-02: on a phone quick add lives on the Tasks tab.
  ui.setMobileTab('tasks');
  ui.setLeftTab('tasks');
  undoToast(t('sample.cleared'));
  requestAnimationFrame(() => document.getElementById(QUICK_ADD_ID)?.focus());
}

export const IMPORT_INPUT_ID = 'import-file-input';

/** RESP-03: the `⋯` menu opens the same file picker when the Import button is folded away. */
export function openImportPicker(): void {
  document.getElementById(IMPORT_INPUT_ID)?.click();
}
