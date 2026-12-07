// A11Y-02: Radix dialogs (focus trap, Esc, return focus).
import { AlertDialog, Dialog } from 'radix-ui';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { btn, btnDanger, iconBtn } from './styles';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** `right` renders a side drawer. */
  side?: 'center' | 'right';
  children: ReactNode;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  side = 'center',
  children,
}: ModalProps) {
  const position =
    side === 'right'
      ? 'inset-y-0 right-0 w-full max-w-md border-l'
      : 'left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border';
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-backdrop fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content
          className={`${side === 'right' ? 'anim-drawer' : 'anim-dialog'} fixed z-50 flex max-h-[90vh] flex-col border-zinc-700 bg-zinc-900 p-4 text-zinc-100 shadow-2xl ${position}`}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="mt-0.5 text-sm text-zinc-400">
                  {description}
                </Dialog.Description>
              ) : null}
            </div>
            <Dialog.Close className={iconBtn} aria-label="Close">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface ConfirmProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: ConfirmProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="anim-backdrop fixed inset-0 z-[60] bg-black/60" />
        <AlertDialog.Content className="anim-dialog fixed top-1/2 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-zinc-700 bg-zinc-900 p-4 text-zinc-100 shadow-2xl">
          <AlertDialog.Title className="text-base font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-1 text-sm text-zinc-400">
            {description}
          </AlertDialog.Description>
          <div className="mt-4 flex justify-end gap-2">
            <AlertDialog.Cancel className={btn}>Cancel</AlertDialog.Cancel>
            <AlertDialog.Action className={btnDanger} onClick={onConfirm}>
              {confirmLabel}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
