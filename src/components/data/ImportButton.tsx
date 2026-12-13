// IO-02 / IO-03: pick a file, validate it, confirm the replace.
import { Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { formatSummary, parseImportFile } from '../../domain/io';
import { ConfirmDialog } from '../ui/Modal';
import { btnGhost } from '../ui/styles';
import { importData } from './ioActions';

type Pending = Extract<ReturnType<typeof parseImportFile>, { ok: true }>;

export function ImportButton() {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const result = parseImportFile(await file.text());
    if (!result.ok) {
      toast.error("Couldn't import this file", { description: result.message });
      return;
    }
    setPending(result);
  };

  return (
    <>
      <button
        type="button"
        className={btnGhost}
        title="Import JSON"
        onClick={() => input.current?.click()}
      >
        <Upload className="size-4" aria-hidden />
        <span className="max-xl:sr-only">Import JSON</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Import file"
        onChange={(e) => void onFile(e)}
      />
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title="Replace all data?"
        description={
          pending
            ? `The file contains ${formatSummary(pending.summary)}. Importing replaces all current data, including sample data. A backup of your current data is kept and can be restored from the ⋯ menu.`
            : ''
        }
        confirmLabel="Replace data"
        onConfirm={() => {
          if (pending) importData(pending.data, pending.summary);
          setPending(null);
        }}
      />
    </>
  );
}
