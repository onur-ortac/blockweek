// MOTION-07: height animation with grid-template-rows 0fr -> 1fr; content stays
// mounted until the close transition ends. Nothing waits for it (MOTION-11).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { durationMs, prefersReducedMotion } from '../../motion';

export function Collapse({
  open,
  children,
  className = '',
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}) {
  // `shown` drives the CSS state, `mounted` keeps children around while closing.
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(open);
  const [settled, setSettled] = useState(open);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Derived state: opening mounts the content during render.
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    clearTimeout(timer.current);
    if (open) {
      // One frame at 0fr first, so the open transition runs for freshly mounted content.
      const raf = requestAnimationFrame(() => setShown(true));
      timer.current = setTimeout(() => setSettled(true), durationMs('slow') + 20);
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer.current);
      };
    }
    const wait = prefersReducedMotion() ? 0 : durationMs('slow') + 20;
    timer.current = setTimeout(() => {
      setMounted(false);
      setShown(false);
      setSettled(false);
    }, wait);
    return () => clearTimeout(timer.current);
  }, [open]);

  if (!mounted && !open) return null;
  return (
    <div
      className={`collapse ${className}`}
      data-open={shown && open}
      data-settled={settled && open}
      aria-hidden={!open}
      inert={!open}
    >
      <div className="collapse-inner">{children}</div>
    </div>
  );
}
