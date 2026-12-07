// DATA-16: blocking screen when `blockweek:data` can't be read.
import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { useDataStore } from '../../store/dataStore';
import { ConfirmDialog } from '../ui/Modal';
import { btn, btnDanger } from '../ui/styles';
import { exportRawData } from './ioActions';

export function CorruptDataScreen() {
  const loadError = useDataStore((s) => s.loadError);
  const resetData = useDataStore((s) => s.resetData);
  const [confirm, setConfirm] = useState(false);
  const newer = loadError?.reason === 'newer-version';

  return (
    <div className="flex h-screen items-center justify-center bg-zinc-950 p-6 text-zinc-100">
      <div
        role="alertdialog"
        aria-labelledby="corrupt-title"
        aria-describedby="corrupt-desc"
        className="anim-fade-in w-full max-w-lg rounded-xl border border-zinc-700 bg-zinc-900 p-6 shadow-2xl"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-5 text-red-400" aria-hidden />
          <h1 id="corrupt-title" className="text-lg font-semibold">
            {newer ? 'Saved data is from a newer version' : "Saved data can't be read"}
          </h1>
        </div>
        <p id="corrupt-desc" className="mt-2 text-sm text-zinc-300">
          {newer
            ? 'Your data was saved by a newer version of Blockweek. Open the latest version of the app, or export the raw data to keep a copy.'
            : 'Blockweek found data in this browser that it cannot read. It has not been changed. Export the raw data to keep a copy, or reset to start over.'}
        </p>
        {loadError ? (
          <p className="mt-2 max-h-24 overflow-auto rounded bg-zinc-950 p-2 font-mono text-xs text-zinc-400">
            {loadError.message}
          </p>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className={btn} onClick={exportRawData}>
            Export raw data
          </button>
          <button type="button" className={btnDanger} onClick={() => setConfirm(true)}>
            Reset
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Reset all data?"
        description="The unreadable data in this browser will be deleted and Blockweek starts empty. Export the raw data first if you want to keep it."
        confirmLabel="Reset"
        onConfirm={resetData}
      />
    </div>
  );
}
