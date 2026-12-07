// Section 11: keyboard shortcuts. The decision is made by the pure resolveShortcut.
import { useEffect } from 'react';
import { resolveShortcut } from '../domain/keys';
import { useClockStore } from '../store/clockStore';
import { useDataStore } from '../store/dataStore';
import { useDragStore } from '../store/dragStore';
import { useFocusStore } from '../store/focusStore';
import { useOverlayStore } from '../store/overlayStore';
import { useUiStore } from '../store/uiStore';
import { useWeekStore } from '../store/weekStore';
import { deleteEntryAndDeselect } from './actions';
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

/** Tooltips are not overlays in the KEY-05 sense; the block popover is told apart (KEY-02). */
function overlayState(): { open: boolean; onlyBlockPopover: boolean } {
  const overlays = [...document.querySelectorAll(OVERLAY_SELECTOR)].filter(
    (el) => el.querySelector('[role="tooltip"]') === null && el.getAttribute('role') !== 'tooltip',
  );
  return {
    open: overlays.length > 0,
    onlyBlockPopover:
      overlays.length > 0 &&
      overlays.every(
        (el) =>
          el.matches('[data-block-popover]') || el.querySelector('[data-block-popover]') !== null,
      ),
  };
}

/** KEY-06: arrows are off during a drag and while a draggable has keyboard focus. */
const arrowsBlocked = () =>
  useDragStore.getState().dragging ||
  document.activeElement?.closest('[aria-roledescription]') != null;

export function useShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const editing = isEditing(document.activeElement ?? e.target);
      const overlay = overlayState();
      const shortcut = resolveShortcut(e, {
        editing,
        overlayOpen: overlay.open,
        onlyBlockPopoverOpen: overlay.onlyBlockPopover,
        arrowsBlocked: arrowsBlocked(),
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
        case 'toggle-list':
          e.preventDefault();
          useUiStore.getState().toggleListPanel();
          break;
        case 'toggle-details':
          e.preventDefault();
          useUiStore.getState().toggleBlockDetails();
          break;
        case 'show-help':
          e.preventDefault();
          useOverlayStore.getState().setShortcutsOpen(true);
          break;
        case 'go-today':
          e.preventDefault();
          useWeekStore.getState().goToToday(useClockStore.getState().now);
          break;
        case 'prev-week':
          e.preventDefault();
          useWeekStore.getState().shiftWeek(-1);
          break;
        case 'next-week':
          e.preventDefault();
          useWeekStore.getState().shiftWeek(1);
          break;
        case 'delete-selected': {
          const id = useFocusStore.getState().selectedEntryId;
          if (id === null) break;
          e.preventDefault();
          deleteEntryAndDeselect(id);
          break;
        }
        case 'escape':
          // Radix closes an open popover/dialog first (it prevents default); then the selection.
          if (!overlay.open && !editing) useFocusStore.getState().clearSelection();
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
