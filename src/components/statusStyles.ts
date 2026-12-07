// COLOR-02 / COLOR-03 / COLOR-05: status as left stripe + light tint, never opacity.
import type { Status } from '../domain/schema';

export interface StatusStyle {
  label: string;
  /** Left border stripe (+ dashed outline for Deferred). */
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
    stripe: 'border-l-slate-400 border-zinc-800',
    tint: 'bg-slate-400/10',
    badge: 'border-slate-500 text-slate-300',
    swatch: 'bg-slate-400',
  },
  planned: {
    label: 'Planned',
    stripe: 'border-l-indigo-400 border-zinc-800',
    tint: 'bg-indigo-400/10',
    badge: 'border-indigo-500 text-indigo-300',
    swatch: 'bg-indigo-400',
  },
  'in-progress': {
    label: 'In progress',
    stripe: 'border-l-[#D4A017] border-zinc-800',
    tint: 'bg-[#D4A017]/10',
    badge: 'border-[#D4A017] text-[#D4A017]',
    swatch: 'bg-[#D4A017]',
  },
  done: {
    label: 'Done',
    stripe: 'border-l-green-500 border-zinc-800',
    tint: 'bg-green-500/10',
    badge: 'border-green-600 text-green-400',
    swatch: 'bg-green-500',
  },
  overdue: {
    label: 'Overdue',
    stripe: 'border-l-red-500 border-zinc-800',
    tint: 'bg-red-500/10',
    badge: 'border-red-500 text-red-300',
    swatch: 'bg-red-500',
  },
  deferred: {
    label: 'Deferred',
    stripe: 'border-dashed border-zinc-600 border-l-violet-400',
    tint: 'bg-violet-400/10',
    badge: 'border-dashed border-violet-400 text-zinc-400',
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
