// COLOR-06: category palette keys → Tailwind -400 shades. A category colour is
// only ever a dot, never a background (COLOR-03).
import type { CategoryColor, Priority } from '../domain/schema';

export const CATEGORY_DOT: Record<CategoryColor, string> = {
  sky: 'bg-sky-400',
  cyan: 'bg-cyan-400',
  teal: 'bg-teal-400',
  lime: 'bg-lime-400',
  orange: 'bg-orange-400',
  pink: 'bg-pink-400',
  fuchsia: 'bg-fuchsia-400',
  stone: 'bg-stone-400',
};

export const CATEGORY_COLORS = Object.keys(CATEGORY_DOT) as CategoryColor[];

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  'very-high': 'Very high',
};

/** PRIO-01: the quick add picker's short label. */
export const PRIORITY_SHORT: Record<Priority, string> = {
  low: 'Low',
  medium: 'Med',
  high: 'High',
  'very-high': 'V. high',
};

export const PRIORITY_ORDER: Priority[] = ['low', 'medium', 'high', 'very-high'];

/** LIST-15: flag colour by priority. */
export const PRIORITY_FLAG: Record<Priority, string> = {
  low: 'text-fg-3',
  medium: 'text-sky-400',
  high: 'text-orange-400',
  'very-high': 'text-rose-400 fill-rose-400',
};
