// Section 11: keyboard shortcut resolution (KEY-03, KEY-04, KEY-05, UNDO-05). Pure.

export type Shortcut =
  | 'focus-quick-add'
  | 'focus-search'
  | 'toggle-grid'
  | 'toggle-list'
  | 'toggle-details'
  | 'show-help'
  | 'go-today'
  | 'prev-week'
  | 'next-week'
  | 'delete-selected'
  | 'undo'
  | 'redo'
  | 'escape';

export interface KeyInput {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

export interface KeyContext {
  /** An input, textarea or contenteditable has focus. */
  editing: boolean;
  /** A Radix popover, menu or dialog is open. */
  overlayOpen: boolean;
  /** KEY-04: Cmd on macOS, Ctrl elsewhere. */
  isMac: boolean;
  /** KEY-06: a drag is running or a draggable has keyboard focus. */
  arrowsBlocked?: boolean;
  /**
   * The only open overlay is the block popover. Delete/Backspace still act on
   * the selected block then (KEY-02), the other single keys stay off.
   */
  onlyBlockPopoverOpen?: boolean;
}

export function resolveShortcut(e: KeyInput, ctx: KeyContext): Shortcut | null {
  const key = e.key.toLowerCase();

  if (key === 'escape') return 'escape';

  const mod = ctx.isMac ? e.metaKey : e.ctrlKey;
  if (mod && key === 'z' && !e.altKey) {
    // UNDO-05: text fields keep the browser's own undo.
    if (ctx.editing) return null;
    return e.shiftKey ? 'redo' : 'undo';
  }

  // KEY-05: single-key shortcuts are off while typing or while an overlay is open.
  if (ctx.editing) return null;
  if (e.metaKey || e.ctrlKey || e.altKey) return null;
  if (ctx.onlyBlockPopoverOpen && (key === 'delete' || key === 'backspace')) {
    return 'delete-selected';
  }
  if (ctx.overlayOpen) return null;

  switch (key) {
    case 'n':
      return 'focus-quick-add';
    case '/':
      return 'focus-search';
    case 'g':
      return 'toggle-grid';
    case 'l':
      return 'toggle-list';
    case 'd':
      return 'toggle-details';
    case '?':
      return 'show-help';
    case 't':
      return 'go-today';
    case 'delete':
    case 'backspace':
      return 'delete-selected';
    case 'arrowleft':
      return ctx.arrowsBlocked ? null : 'prev-week';
    case 'arrowright':
      return ctx.arrowsBlocked ? null : 'next-week';
    default:
      return null;
  }
}
