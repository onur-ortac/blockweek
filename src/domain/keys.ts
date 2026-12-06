// Section 11: keyboard shortcut resolution (KEY-03, KEY-04, KEY-05, UNDO-05). Pure.

export type Shortcut =
  'focus-quick-add' | 'focus-search' | 'toggle-grid' | 'undo' | 'redo' | 'escape';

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
  if (ctx.editing || ctx.overlayOpen) return null;
  if (e.metaKey || e.ctrlKey || e.altKey) return null;

  switch (key) {
    case 'n':
      return 'focus-quick-add';
    case '/':
      return 'focus-search';
    case 'g':
      return 'toggle-grid';
    default:
      return null;
  }
}
