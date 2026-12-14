// MOB-01: the phone layout follows the window width; touch behaviour follows the input.
import { useEffect, useSyncExternalStore } from 'react';
import { isPhoneWidth } from '../../domain/mobile';
import { useViewport } from './useViewport';

export function usePhone(): boolean {
  return isPhoneWidth(useViewport().width);
}

const coarseQuery = () => window.matchMedia('(pointer: coarse)');

/** MOB-01: a touch screen is the main input (phones and tablets). */
export function useCoarsePointer(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const q = coarseQuery();
      q.addEventListener('change', onChange);
      return () => q.removeEventListener('change', onChange);
    },
    () => coarseQuery().matches,
    () => false,
  );
}

const isTextField = (el: Element | null): el is HTMLElement =>
  el instanceof HTMLElement &&
  (el.isContentEditable ||
    el.tagName === 'TEXTAREA' ||
    (el.tagName === 'INPUT' &&
      !['checkbox', 'radio', 'button', 'submit', 'range', 'color', 'file'].includes(
        (el as HTMLInputElement).type,
      )));

const subscribeFocus = (onChange: () => void) => {
  document.addEventListener('focusin', onChange);
  document.addEventListener('focusout', onChange);
  return () => {
    document.removeEventListener('focusin', onChange);
    document.removeEventListener('focusout', onChange);
  };
};

/**
 * MOB-12: while a text field has focus on a phone the on-screen keyboard is
 * open. Where the browser does not resize the layout for it (iOS Safari), the
 * focused field is kept in view when the visual viewport shrinks.
 */
export function useOnScreenKeyboard(enabled: boolean): boolean {
  const focused = useSyncExternalStore(
    subscribeFocus,
    () => isTextField(document.activeElement),
    () => false,
  );
  useEffect(() => {
    if (!enabled) return;
    const keepVisible = () => {
      const el = document.activeElement;
      if (isTextField(el)) el.scrollIntoView({ block: 'nearest' });
    };
    window.visualViewport?.addEventListener('resize', keepVisible);
    return () => window.visualViewport?.removeEventListener('resize', keepVisible);
  }, [enabled]);
  return enabled && focused;
}
