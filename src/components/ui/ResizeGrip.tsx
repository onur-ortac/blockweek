// RESIZE-02 / RESIZE-06: the resize grip, a focusable button.
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { focusRing } from './styles';

/**
 * `anchored`: a popover; the corner nearest its anchor stays, the grip sits on the far corner.
 * `centered`: a centred dialog; it grows on both sides, so the size changes twice as fast.
 * `left-edge`: the right-side drawer; width only, from its left edge.
 */
export type ResizeMode = 'anchored' | 'centered' | 'left-edge';

export function ResizeGrip({
  mode,
  top,
  left,
  ...handlers
}: {
  mode: ResizeMode;
  top: boolean;
  left: boolean;
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: () => void;
  onDoubleClick: () => void;
  onKeyDown: (e: ReactKeyboardEvent<HTMLElement>) => void;
}) {
  if (mode === 'left-edge') {
    return (
      <button
        type="button"
        aria-label="Resize window"
        title="Drag to resize. Double-click for the default size"
        className={`resize-grip group/grip absolute inset-y-0 left-0 z-10 flex w-2 cursor-ew-resize touch-none items-center justify-center ${focusRing}`}
        {...handlers}
      >
        <span className="h-10 w-1 rounded-full bg-line-2 opacity-0 transition-opacity group-hover/grip:opacity-100 group-hover/win:opacity-100 group-focus-visible/grip:opacity-100 pointer-coarse:opacity-100" />
      </button>
    );
  }
  const corner = `${top ? 'top-0' : 'bottom-0'} ${left ? 'left-0' : 'right-0'}`;
  const nwse = top === left;
  return (
    <button
      type="button"
      aria-label="Resize window"
      title="Drag to resize. Double-click for the default size"
      className={`resize-grip absolute z-10 flex size-5 touch-none items-center justify-center rounded-md text-fg-4 opacity-0 transition-opacity group-hover/win:opacity-100 hover:text-fg-2 focus-visible:opacity-100 pointer-coarse:opacity-100 ${corner} ${nwse ? 'cursor-nwse-resize' : 'cursor-nesw-resize'} ${focusRing}`}
      {...handlers}
    >
      <svg
        viewBox="0 0 10 10"
        className={`size-2.5 ${top ? '-scale-y-100' : ''} ${left ? '-scale-x-100' : ''}`}
        aria-hidden
      >
        <path
          d="M9 3 3 9M9 6.5 6.5 9"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
