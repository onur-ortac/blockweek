// COLOR-02 / COLOR-03 / COLOR-05: status as left stripe + light tint, never opacity.
// THEME-03: the tint is a background image, so it layers over the card's surface colour.
import type { Status } from '../domain/schema';

export interface StatusStyle {
  label: string;
  /** Left border stripe (+ dashed outline for Deferred); other edges stay borderless. */
  stripe: string;
  /** Light background tint. */
  tint: string;
  /** Text badge (COLOR-07: status is always also text). */
  badge: string;
  /** Small solid mark in the status menu, echoing the stripe. */
  swatch: string;
}

export const STATUS_STYLES: Record<Status, StatusStyle> = {
  backlog: {
    label: 'Backlog',
    stripe: 'border-l-slate-400',
    tint: 'bg-linear-to-r from-slate-400/10 to-slate-400/10',
    badge: 'bg-slate-400/15 text-fg-2',
    swatch: 'bg-slate-400',
  },
  planned: {
    label: 'Planned',
    stripe: 'border-l-indigo-400',
    tint: 'bg-linear-to-r from-indigo-400/10 to-indigo-400/10',
    badge: 'bg-indigo-400/15 text-accent',
    swatch: 'bg-indigo-400',
  },
  'in-progress': {
    label: 'In progress',
    stripe: 'border-l-[#D4A017]',
    tint: 'bg-linear-to-r from-[#D4A017]/10 to-[#D4A017]/10',
    badge: 'bg-[#D4A017]/15 text-progress',
    swatch: 'bg-[#D4A017]',
  },
  done: {
    label: 'Done',
    stripe: 'border-l-green-500',
    tint: 'bg-linear-to-r from-green-500/10 to-green-500/10',
    badge: 'bg-green-500/15 text-success',
    swatch: 'bg-green-500',
  },
  overdue: {
    label: 'Overdue',
    stripe: 'border-l-red-500',
    tint: 'bg-linear-to-r from-red-500/10 to-red-500/10',
    badge: 'bg-red-500/15 text-danger',
    swatch: 'bg-red-500',
  },
  deferred: {
    label: 'Deferred',
    stripe: 'border border-dashed border-line-2 border-l-violet-400',
    tint: 'bg-linear-to-r from-violet-400/10 to-violet-400/10',
    badge: 'border border-dashed border-violet-400 text-fg-3',
    swatch: 'bg-violet-400',
  },
};

export const STATUS_ORDER: Status[] = [
  'backlog',
  'planned',
  'in-progress',
  'overdue',
  'deferred',
  'done',
];

/** The badge colours without its fill, for compact badges inside rows and blocks. */
export function badgeText(status: Status): string {
  return STATUS_STYLES[status].badge
    .split(' ')
    .filter((c) => !c.startsWith('bg-'))
    .join(' ');
}
