// IO-02 / IO-03: pick a file, validate it, confirm the replace.
import { t } from '../../i18n/core';
import { Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { formatSummary, parseImportFile } from '../../domain/io';
import { ConfirmDialog } from '../ui/Modal';
import { btnGhost } from '../ui/styles';
import { IMPORT_INPUT_ID, importData } from './ioActions';

type Pending = Extract<ReturnType<typeof parseImportFile>, { ok: true }>;

export function ImportButton({
  showLabel = false,
  hidden = false,
}: {
  showLabel?: boolean;
  hidden?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const result = parseImportFile(await file.text());
    if (!result.ok) {
      toast.error(t('io.couldNotImportFile'), { description: result.message });
      return;
    }
    setPending(result);
  };

  return (
    <>
      {hidden ? null : (
        <button
          type="button"
          className={btnGhost}
          title={t('io.importJson')}
          aria-label={showLabel ? undefined : t('io.importJson')}
          onClick={() => input.current?.click()}
        >
          <Upload className="size-4" aria-hidden />
          {showLabel ? <span>{t('io.importJson')}</span> : null}
        </button>
      )}
      <input
        id={IMPORT_INPUT_ID}
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label={t('io.importFile')}
        onChange={(e) => void onFile(e)}
      />
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title={t('io.replaceTitle')}
        description={
          pending ? t('io.replaceBody', { summary: formatSummary(pending.summary) }) : ''
        }
        confirmLabel={t('io.replaceConfirm')}
        onConfirm={() => {
          if (pending) importData(pending.data, pending.summary);
          setPending(null);
        }}
      />
    </>
  );
}
