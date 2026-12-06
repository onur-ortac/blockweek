// Right panel placeholder until M3.
import { formatWeekRange } from '../domain/format';
import { useWeekStore } from '../store/weekStore';

export function CalendarPlaceholder() {
  const week = useWeekStore((s) => s.week);
  return (
    <section
      aria-label="Calendar"
      className="flex h-full items-center justify-center border-l border-zinc-800 text-center text-sm text-zinc-400"
    >
      <p>
        Weekly calendar for {formatWeekRange(week)}
        <br />
        coming soon.
      </p>
    </section>
  );
}
