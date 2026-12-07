import { describe, expect, it } from 'vitest';
import { makeCategory } from '../test/fixtures';
import { nextCategoryColor } from './categoryColor';

describe('LAYOUT-05a: colour of a new category', () => {
  it('starts with the first palette colour', () => {
    expect(nextCategoryColor([])).toBe('sky');
  });

  it('skips colours that are already used', () => {
    const used = [makeCategory({ color: 'sky' }), makeCategory({ color: 'teal' })];
    expect(nextCategoryColor(used)).toBe('cyan');
  });

  it('reuses the least used colour once all are taken', () => {
    const all = [
      'sky',
      'cyan',
      'teal',
      'lime',
      'orange',
      'pink',
      'fuchsia',
      'stone',
      'sky',
    ] as const;
    expect(nextCategoryColor(all.map((color) => makeCategory({ color })))).toBe('cyan');
  });
});
