// TOUR-01: a 3-step first-use guide in small anchored cards. Shown once while
// the sample data is on screen; replayed from the ⋯ menu (Show tour).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { hasSampleData } from '../domain/sample';
import { isTourOpen, tourTarget, type TourStep } from '../domain/tour';
import { t } from '../i18n/core';
import { useDataStore } from '../store/dataStore';
import { useOverlayStore } from '../store/overlayStore';
import { useUiStore } from '../store/uiStore';
import { QUICK_ADD_ID } from './list/QuickAdd';
import { btn, btnPrimary } from './ui/styles';
import { usePhone } from './ui/usePhone';

const STEPS: TourStep[] = [0, 1, 2];
const CARD_WIDTH = 272;
const GAP = 10;

const SELECTORS: Record<ReturnType<typeof tourTarget>, string> = {
  'quick-add': `#${QUICK_ADD_ID}`,
  calendar: '[data-testid="calendar-scroller"]',
  'first-task': '[data-task-id]',
  // A timed block reads better than an All-Day chip; any block will do otherwise.
  'sample-block': '[data-entry-id][data-flip="presence"], [data-entry-id]',
};

interface Placement {
  target: DOMRect;
  top: number;
  left: number;
}

function place(el: Element): Placement {
  const target = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const left = Math.min(Math.max(8, target.left), vw - CARD_WIDTH - 8);
  // Below the target when it fits, else above it, else inside the top of it.
  const below = target.bottom + GAP;
  const top =
    below + 150 < vh
      ? below
      : target.top - GAP - 150 > 0
        ? target.top - GAP - 150
        : target.top + GAP;
  return { target, top, left };
}

/** Without a target (for example no blocks yet) the card sits at the bottom centre. */
function fallback(): Placement {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return {
    target: new DOMRect(0, 0, 0, 0),
    top: vh - 180,
    left: Math.max(8, (vw - CARD_WIDTH) / 2),
  };
}

export function Tour() {
  const tourDone = useUiStore((s) => s.tourDone);
  const setTourDone = useUiStore((s) => s.setTourDone);
  const setMobileTab = useUiStore((s) => s.setMobileTab);
  const hasSample = useDataStore(hasSampleData);
  const replay = useOverlayStore((s) => s.tourReplay);
  const phone = usePhone();
  const [step, setStep] = useState<TourStep>(0);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // Shown on its own only while the sample data is there (the first open).
  const open = isTourOpen({ tourDone, hasSample, replay });
  const target = tourTarget(step, phone);

  const finish = useCallback(() => {
    setTourDone(true);
    useOverlayStore.getState().setTourReplay(false);
    setStep(0);
  }, [setTourDone]);

  // MOB-02: on a phone the step's panel is brought to the front first.
  useEffect(() => {
    if (open && phone) setMobileTab(target === 'sample-block' ? 'calendar' : 'tasks');
  }, [open, phone, target, setMobileTab]);

  useLayoutEffect(() => {
    if (!open) return;
    let frame = 0;
    const update = () => {
      const el = [...document.querySelectorAll(SELECTORS[target])].find(
        (e) => e.getClientRects().length > 0,
      );
      setPlacement(el ? place(el) : fallback());
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    schedule();
    // Content can move (lists render, the calendar scrolls); follow it briefly and on resize.
    const timer = setInterval(schedule, 400);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [open, target]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        finish();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, finish]);

  useEffect(() => {
    if (open && placement) nextRef.current?.focus({ preventScroll: true });
    // Focus moves only when the step changes, not on every re-placement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step, placement !== null]);

  if (!open || !placement) return null;
  const last = step === STEPS.length - 1;
  const { target: box } = placement;
  const text =
    step === 0
      ? t('tour.step1')
      : step === 1
        ? phone
          ? t('tour.step2Phone')
          : t('tour.step2')
        : t('tour.step3');

  return (
    <>
      {/* The anchor ring; it never catches the pointer. */}
      <div
        aria-hidden
        hidden={box.width === 0}
        className="anim-fade-in pointer-events-none fixed z-40 rounded-lg ring-2 ring-indigo-400 ring-offset-2 ring-offset-canvas"
        style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
      />
      <div
        key={step}
        role="dialog"
        aria-label={t('tour.label', { step: step + 1, count: STEPS.length })}
        aria-describedby="tour-text"
        className="anim-fade-in fixed z-50 flex flex-col gap-3 rounded-xl bg-surface p-3 text-sm text-fg shadow-pop"
        style={{ top: placement.top, left: placement.left, width: CARD_WIDTH }}
      >
        <p id="tour-text" className="text-fg-2">
          {text}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-xs text-fg-4 tabular-nums">
            {step + 1}/{STEPS.length}
          </span>
          <button type="button" className={`${btn} ml-auto px-2.5 py-1 text-xs`} onClick={finish}>
            {t('tour.skip')}
          </button>
          <button
            ref={nextRef}
            type="button"
            className={`${btnPrimary} px-2.5 py-1 text-xs`}
            onClick={() => (last ? finish() : setStep((s) => (s + 1) as TourStep))}
          >
            {last ? t('tour.done') : t('tour.next')}
          </button>
        </div>
      </div>
    </>
  );
}
