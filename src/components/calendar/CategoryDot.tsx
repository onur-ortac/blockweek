import type { CategoryColor } from '../../domain/schema';
import { CATEGORY_DOT } from '../categoryStyles';

export function CategoryDot({ color }: { color: CategoryColor }) {
  return <span className={`size-2 shrink-0 rounded-full ${CATEGORY_DOT[color]}`} aria-hidden />;
}
