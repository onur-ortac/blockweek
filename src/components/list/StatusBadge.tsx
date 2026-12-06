import type { Status } from '../../domain/schema';
import { STATUS_STYLES } from '../statusStyles';

/** COLOR-07: status is always also given as text. */
export function StatusBadge({ status }: { status: Status }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={`shrink-0 rounded border px-1.5 py-px text-[11px] leading-4 font-medium ${s.badge}`}
    >
      {s.label}
    </span>
  );
}
