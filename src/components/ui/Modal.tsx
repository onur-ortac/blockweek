// A11Y-02: Radix dialogs (focus trap, Esc, return focus).
import { t } from '../../i18n/core';
import { AlertDialog, Dialog } from 'radix-ui';
import { X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { WindowKind } from '../../domain/schema';
import { useResizableWindow } from './useResizableWindow';
import { btn, btnDanger, iconBtn } from './styles';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** `right` renders a side drawer. */
  side?: 'center' | 'right';
  /** RESIZE-01: the window kind, when the user can resize it. */
  resize?: WindowKind;
  children: ReactNode;
}

export function Modal({ open, onOpenChange, ...content }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-backdrop fixed inset-0 z-40 bg-scrim backdrop-blur-[2px]" />
        {content.resize ? (
          <ResizableModalContent {...content} resize={content.resize} />
        ) : (
          <ModalContent {...content} />
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type ContentProps = Omit<ModalProps, 'open' | 'onOpenChange'>;

/** Mounted only while open, so the resize hook runs only then. */
function ResizableModalContent(props: ContentProps & { resize: WindowKind }) {
  const { attach, style, grip } = useResizableWindow(
    props.resize,
    props.side === 'right' ? 'left-edge' : 'centered',
  );
  return <ModalContent {...props} attach={attach} style={style} grip={grip} />;
}

function ModalContent({
  title,
  description,
  side = 'center',
  children,
  attach,
  style,
  grip,
}: ContentProps & {
  attach?: (el: HTMLElement | null) => void;
  style?: CSSProperties;
  grip?: ReactNode;
}) {
  // RESP-07: never larger than the window; full width minus 8 px margins under 640 px.
  const position =
    side === 'right'
      ? 'inset-y-0 right-0 w-full max-w-md border-l border-line max-sm:max-w-none'
      : 'left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl max-h-[min(90vh,calc(100dvh-16px))] max-sm:w-[calc(100%-16px)]';
  return (
    <Dialog.Content
      ref={attach}
      style={style}
      // MOB-09: on a phone, resizable windows open full screen, the others as bottom sheets.
      data-phone-window={side === 'right' || grip !== undefined ? 'full' : 'sheet'}
      className={`${side === 'right' ? 'anim-drawer' : 'anim-dialog'} group/win fixed z-50 flex flex-col bg-surface p-6 text-fg shadow-pop ${style ? 'max-h-none' : ''} ${position}`}
      {...(description ? {} : { 'aria-describedby': undefined })}
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
          {description ? (
            <Dialog.Description className="mt-0.5 text-sm text-fg-3">
              {description}
            </Dialog.Description>
          ) : null}
        </div>
        <Dialog.Close className={iconBtn} aria-label={t('common.close')}>
          <X className="size-4" />
        </Dialog.Close>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      {grip}
    </Dialog.Content>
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
        <AlertDialog.Overlay className="anim-backdrop fixed inset-0 z-[60] bg-scrim backdrop-blur-[2px]" />
        <AlertDialog.Content className="anim-dialog fixed top-1/2 left-1/2 z-[60] max-h-[calc(100dvh-16px)] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-surface p-6 text-fg shadow-pop max-sm:w-[calc(100%-16px)]">
          <AlertDialog.Title className="text-base font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-1 text-sm text-fg-3">
            {description}
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel className={btn}>{t('common.cancel')}</AlertDialog.Cancel>
            <AlertDialog.Action className={btnDanger} onClick={onConfirm}>
              {confirmLabel}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
