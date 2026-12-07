// COLOR-06 / LAYOUT-05a: the colour a new category starts with.
import type { Category, CategoryColor } from './schema';

export const CATEGORY_PALETTE: readonly CategoryColor[] = [
  'sky',
  'cyan',
  'teal',
  'lime',
  'orange',
  'pink',
  'fuchsia',
  'stone',
];

/** The first palette colour no category uses yet; once all are used, the least used one. */
export function nextCategoryColor(categories: readonly Pick<Category, 'color'>[]): CategoryColor {
  const counts = new Map<CategoryColor, number>(CATEGORY_PALETTE.map((c) => [c, 0]));
  for (const c of categories) counts.set(c.color, (counts.get(c.color) ?? 0) + 1);
  let best: CategoryColor = CATEGORY_PALETTE[0]!;
  for (const c of CATEGORY_PALETTE) if (counts.get(c)! < counts.get(best)!) best = c;
  return best;
}
