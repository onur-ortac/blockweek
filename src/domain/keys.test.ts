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
