import { describe, expect, it } from 'vitest';
import { resolveShortcut, type KeyContext, type KeyInput } from './keys';

const key = (k: string, over: Partial<KeyInput> = {}): KeyInput => ({
  key: k,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...over,
});
const ctx = (over: Partial<KeyContext> = {}): KeyContext => ({
  editing: false,
  overlayOpen: false,
  isMac: true,
  ...over,
});

describe('KEY-03: single keys', () => {
  it('N, / and G', () => {
    expect(resolveShortcut(key('n'), ctx())).toBe('focus-quick-add');
    expect(resolveShortcut(key('N'), ctx())).toBe('focus-quick-add');
    expect(resolveShortcut(key('/'), ctx())).toBe('focus-search');
    expect(resolveShortcut(key('g'), ctx())).toBe('toggle-grid');
    expect(resolveShortcut(key('x'), ctx())).toBeNull();
  });

  it('KEY-08: L toggles the list panel, D block details, ? shows the shortcuts', () => {
    expect(resolveShortcut(key('l'), ctx())).toBe('toggle-list');
    expect(resolveShortcut(key('d'), ctx())).toBe('toggle-details');
    expect(resolveShortcut(key('?', { shiftKey: true }), ctx())).toBe('show-help');
    expect(resolveShortcut(key('?', { shiftKey: true }), ctx({ editing: true }))).toBeNull();
    expect(resolveShortcut(key('l'), ctx({ overlayOpen: true }))).toBeNull();
  });

  it('KEY-05: disabled while editing or while an overlay is open, except Esc', () => {
    expect(resolveShortcut(key('n'), ctx({ editing: true }))).toBeNull();
    expect(resolveShortcut(key('/'), ctx({ overlayOpen: true }))).toBeNull();
    expect(resolveShortcut(key('Escape'), ctx({ editing: true, overlayOpen: true }))).toBe(
      'escape',
    );
  });

  it('single keys ignore modifier combinations (e.g. Cmd+N)', () => {
    expect(resolveShortcut(key('n', { metaKey: true }), ctx())).toBeNull();
    expect(resolveShortcut(key('g', { altKey: true }), ctx())).toBeNull();
  });
});

describe('KEY-04 / UNDO-02 / UNDO-05: undo and redo', () => {
  it('mod is Cmd on macOS and Ctrl elsewhere', () => {
    expect(resolveShortcut(key('z', { metaKey: true }), ctx())).toBe('undo');
    expect(resolveShortcut(key('z', { ctrlKey: true }), ctx())).toBeNull();
    expect(resolveShortcut(key('z', { ctrlKey: true }), ctx({ isMac: false }))).toBe('undo');
    expect(resolveShortcut(key('z', { metaKey: true }), ctx({ isMac: false }))).toBeNull();
  });

  it('shift makes it redo', () => {
    expect(resolveShortcut(key('Z', { metaKey: true, shiftKey: true }), ctx())).toBe('redo');
  });

  it('UNDO-05: browser text undo while a text field has focus', () => {
    expect(resolveShortcut(key('z', { metaKey: true }), ctx({ editing: true }))).toBeNull();
  });

  it('still works with an overlay open', () => {
    expect(resolveShortcut(key('z', { metaKey: true }), ctx({ overlayOpen: true }))).toBe('undo');
  });
});

describe('KEY-03: calendar keys', () => {
  it('T, left and right arrows', () => {
    expect(resolveShortcut(key('t'), ctx())).toBe('go-today');
    expect(resolveShortcut(key('ArrowLeft'), ctx())).toBe('prev-week');
    expect(resolveShortcut(key('ArrowRight'), ctx())).toBe('next-week');
  });

  it('KEY-05: off while editing or while an overlay is open', () => {
    expect(resolveShortcut(key('t'), ctx({ editing: true }))).toBeNull();
    expect(resolveShortcut(key('ArrowLeft'), ctx({ overlayOpen: true }))).toBeNull();
  });

  it('KEY-06: arrows are off while a draggable has focus, T still works', () => {
    expect(resolveShortcut(key('ArrowLeft'), ctx({ arrowsBlocked: true }))).toBeNull();
    expect(resolveShortcut(key('ArrowRight'), ctx({ arrowsBlocked: true }))).toBeNull();
    expect(resolveShortcut(key('t'), ctx({ arrowsBlocked: true }))).toBe('go-today');
  });

  it('modifier combinations are not shortcuts', () => {
    expect(resolveShortcut(key('t', { metaKey: true }), ctx())).toBeNull();
    expect(resolveShortcut(key('ArrowLeft', { altKey: true }), ctx())).toBeNull();
  });
});

describe('KEY-02: delete the selected block', () => {
  it('Delete and Backspace', () => {
    expect(resolveShortcut(key('Delete'), ctx())).toBe('delete-selected');
    expect(resolveShortcut(key('Backspace'), ctx())).toBe('delete-selected');
  });

  it('KEY-05: not while editing, not while another overlay is open', () => {
    expect(resolveShortcut(key('Delete'), ctx({ editing: true }))).toBeNull();
    expect(resolveShortcut(key('Backspace'), ctx({ overlayOpen: true }))).toBeNull();
  });

  it('works while only the block popover is open, other single keys do not', () => {
    const c = ctx({ overlayOpen: true, onlyBlockPopoverOpen: true });
    expect(resolveShortcut(key('Delete'), c)).toBe('delete-selected');
    expect(resolveShortcut(key('t'), c)).toBeNull();
  });
});
