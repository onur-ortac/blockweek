// CAL-05 overlap layout and CAL-07 chip order. Pure; callers memoize per day (PERF-02).
import type { ScheduleEntry } from './schema';

export interface OverlapSlot {
  /** 0-based column inside the overlap cluster. */
  column: number;
  /** Number of columns in the cluster. */
  columns: number;
  /** Columns the block may fill, from `column` to the right, before it meets another block (CAL-05). */
  span: number;
}

type TimedEntry = Pick<ScheduleEntry, 'id' | 'startMinute' | 'duration' | 'createdAt'>;

/**
 * CAL-05: column packing per overlap cluster. A cluster is a maximal run of
 * transitively overlapping blocks; each block takes the first column that is
 * free at its start. A block then widens to the right over the columns that are
 * free for its whole window, so space is not wasted. All-Day entries are ignored.
 */
export function overlapLayout(entries: readonly TimedEntry[]): Map<string, OverlapSlot> {
  const timed = entries
    .filter((e): e is TimedEntry & { startMinute: number } => e.startMinute !== null)
    .sort(
      (a, b) =>
        a.startMinute - b.startMinute ||
        b.duration - a.duration ||
        a.createdAt.localeCompare(b.createdAt) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );

  const result = new Map<string, OverlapSlot>();
  let cluster: { id: string; column: number; start: number; end: number }[] = [];
  let columnEnds: number[] = [];
  let clusterEnd = -1;

  const flush = () => {
    const columns = columnEnds.length;
    for (const item of cluster) {
      let span = 1;
      while (
        item.column + span < columns &&
        !cluster.some(
          (o) => o.column === item.column + span && o.start < item.end && item.start < o.end,
        )
      ) {
        span++;
      }
      result.set(item.id, { column: item.column, columns, span });
    }
    cluster = [];
    columnEnds = [];
  };

  for (const e of timed) {
    const end = e.startMinute + e.duration;
    if (e.startMinute >= clusterEnd) flush();
    let column = columnEnds.findIndex((colEnd) => colEnd <= e.startMinute);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(end);
    } else {
      columnEnds[column] = end;
    }
    cluster.push({ id: e.id, column, start: e.startMinute, end });
    clusterEnd = Math.max(clusterEnd, end);
  }
  flush();
  return result;
}

/** CAL-07: All-Day chips first by createdAt, then timed chips by startMinute, then createdAt. */
export function compareChips(
  a: Pick<ScheduleEntry, 'startMinute' | 'createdAt'>,
  b: Pick<ScheduleEntry, 'startMinute' | 'createdAt'>,
): number {
  if (a.startMinute === null && b.startMinute !== null) return -1;
  if (a.startMinute !== null && b.startMinute === null) return 1;
  if (a.startMinute !== null && b.startMinute !== null && a.startMinute !== b.startMinute) {
    return a.startMinute - b.startMinute;
  }
  return Date.parse(a.createdAt) - Date.parse(b.createdAt);
}

export function sortChips<T extends Pick<ScheduleEntry, 'startMinute' | 'createdAt'>>(
  entries: readonly T[],
): T[] {
  return [...entries].sort(compareChips);
}
