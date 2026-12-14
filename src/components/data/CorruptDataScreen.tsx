// DATA-16: blocking screen when `blockweek:data` can't be read.
import { t } from '../../i18n/core';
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
    <div className="flex h-dvh items-center justify-center bg-canvas p-6 text-fg">
      <div
        role="alertdialog"
        aria-labelledby="corrupt-title"
        aria-describedby="corrupt-desc"
        className="anim-fade-in w-full max-w-lg rounded-2xl bg-surface p-6 shadow-pop"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-5 text-danger" aria-hidden />
          <h1 id="corrupt-title" className="text-lg font-semibold">
            {newer ? t('corrupt.newerTitle') : t('corrupt.title')}
          </h1>
        </div>
        <p id="corrupt-desc" className="mt-2 text-sm text-fg-2">
          {newer ? t('corrupt.newerBody') : t('corrupt.body')}
        </p>
        {loadError ? (
          <p className="mt-2 max-h-24 overflow-auto rounded bg-canvas p-2 font-mono text-xs text-fg-3">
            {loadError.message}
          </p>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className={btn} onClick={exportRawData}>
            {t('corrupt.exportRaw')}
          </button>
          <button type="button" className={btnDanger} onClick={() => setConfirm(true)}>
            {t('corrupt.reset')}
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t('corrupt.resetTitle')}
        description={t('corrupt.resetBody')}
        confirmLabel={t('corrupt.reset')}
        onConfirm={resetData}
      />
    </div>
  );
}
