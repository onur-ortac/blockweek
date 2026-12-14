// TOUR-01: what each step of the first-use guide points at. Pure.
export type TourStep = 0 | 1 | 2;
export type TourTarget = 'quick-add' | 'calendar' | 'first-task' | 'sample-block';

/** Step 2 points at the calendar; on a phone, where tasks are planned with Schedule…, at a task. */
export function tourTarget(step: TourStep, phone: boolean): TourTarget {
  if (step === 0) return 'quick-add';
  if (step === 1) return phone ? 'first-task' : 'calendar';
  return 'sample-block';
}

/** TOUR-01: the guide opens on its own while sample data exists, or when replayed. */
export function isTourOpen(s: { tourDone: boolean; hasSample: boolean; replay: boolean }): boolean {
  return !s.tourDone && (s.hasSample || s.replay);
}
