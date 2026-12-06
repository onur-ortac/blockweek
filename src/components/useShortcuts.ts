// Section 11: keyboard shortcuts. The decision is made by the pure resolveShortcut.
import { useEffect } from 'react';
import { resolveShortcut } from '../domain/keys';
import { useDataStore } from '../store/dataStore';
import { useUiStore } from '../store/uiStore';
import { SEARCH_ID } from './list/ListToolbar';
import { QUICK_ADD_ID } from './list/QuickAdd';

const isMac = () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

function isEditing(target: EventTarget | null): boolean {
  const el = target instanceof HTMLElement ? target : null;
  if (!el) return false;
  return (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable
  );
}

const OVERLAY_SELECTOR =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [data-radix-popper-content-wrapper]';

export function useShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const shortcut = resolveShortcut(e, {
        editing: isEditing(document.activeElement ?? e.target),
        overlayOpen: document.querySelector(OVERLAY_SELECTOR) !== null,
        isMac: isMac(),
      });
      switch (shortcut) {
        case 'focus-quick-add':
          e.preventDefault();
          document.getElementById(QUICK_ADD_ID)?.focus();
          break;
        case 'focus-search':
          e.preventDefault();
          document.getElementById(SEARCH_ID)?.focus();
          break;
        case 'toggle-grid':
          e.preventDefault();
          useUiStore.getState().toggleGrid();
          break;
        case 'undo':
          e.preventDefault();
          useDataStore.getState().undo();
          break;
        case 'redo':
          e.preventDefault();
          useDataStore.getState().redo();
          break;
        default:
          break;
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
}
