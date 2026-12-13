// LIST-20: Schedule… dialog, the keyboard alternative to dragging onto the calendar.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { addDays, minuteOfDay, toISODate, weekDays, type ISODate } from '../../domain/dates';
import { nextFreeHour } from '../../domain/mobile';
import { lastPhoneDay } from '../calendar/phoneDay';
import { usePhone } from '../ui/usePhone';
import { parseEstimate } from '../../domain/estimate';
import {
  formatDayLabel,
  formatDuration,
  formatEntryLabel,
  formatMinute,
  formatWeekRange,
} from '../../domain/format';
import { defaultDuration, normalizeDuration, placeDrop } from '../../domain/placement';
import { LABEL_MAX_LENGTH } from '../../domain/schema';
import type { Task } from '../../domain/schema';
import { config } from '../../config';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useWeekStore } from '../../store/weekStore';
import { undoToast } from '../actions';
import { btn, btnPrimary, iconBtn, input, label } from '../ui/styles';
import { Modal } from '../ui/Modal';

const TIMES = Array.from({ length: 1440 / config.snapMinutes }, (_, i) => i * config.snapMinutes);

export function ScheduleDialog({
  task,
  onOpenChange,
}: {
  task: Pick<Task, 'id' | 'title' | 'estimatedMinutes'>;
  onOpenChange: (open: boolean) => void;
}) {
  const displayedWeek = useWeekStore((s) => s.week);
  const now = useClockStore((s) => s.now);
  const createEntry = useDataStore((s) => s.createEntry);
  const today = toISODate(now);

  const phone = usePhone();
  const [week, setWeek] = useState(displayedWeek);
  const [date, setDate] = useState<ISODate>(() => {
    const days = weekDays(displayedWeek);
    // MOB-04: on a phone, the day last shown on the Calendar tab comes first.
    const shown = phone ? lastPhoneDay() : null;
    if (shown !== null && days.includes(shown)) return shown;
    return days.includes(today) ? today : displayedWeek;
  });
  // MOB-04: on a phone the start defaults to the next free hour of that day.
  const [start, setStart] = useState<'all-day' | string>(() => {
    if (!phone) return 'all-day';
    const free = nextFreeHour(
      useDataStore.getState().scheduleEntries,
      date,
      defaultDuration(task),
      today,
      minuteOfDay(now),
    );
    return free === null ? 'all-day' : String(free);
  });
  const [durationText, setDurationText] = useState(formatDuration(defaultDuration(task)));
  // LIST-24: optional subtask label.
  const [labelText, setLabelText] = useState('');

  const minutes = parseEstimate(durationText);
  const invalid = minutes === null;

  const shiftWeek = (weeks: number) => {
    const next = addDays(week, weeks * 7);
    setWeek(next);
    setDate(addDays(date, weeks * 7));
  };

  const submit = () => {
    if (minutes === null) return;
    const duration = normalizeDuration(minutes);
    const placement = placeDrop(
      { kind: 'task', duration },
      start === 'all-day'
        ? { kind: 'all-day', date }
        : { kind: 'grid', date, minute: Number(start) },
    );
    createEntry({
      taskId: task.id,
      date,
      startMinute: placement.startMinute,
      duration,
      label: labelText,
    });
    undoToast(
      `Scheduled ${formatEntryLabel({ date, startMinute: placement.startMinute, duration })}`,
    );
    onOpenChange(false);
  };

  return (
    <Modal open onOpenChange={onOpenChange} title="Schedule…" description={task.title}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className={label}>Day</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className={iconBtn}
                aria-label="Previous week"
                onClick={() => shiftWeek(-1)}
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="text-xs text-fg-2">{formatWeekRange(week)}</span>
              <button
                type="button"
                className={iconBtn}
                aria-label="Next week"
                onClick={() => shiftWeek(1)}
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1" role="group" aria-label="Day">
            {weekDays(week).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={d === date}
                aria-label={formatDayLabel(d)}
                className={`${btn} flex-col px-1 py-1 text-xs ${d === date ? 'border-indigo-400 bg-indigo-500/20' : ''} ${d === today ? 'font-semibold' : ''}`}
                onClick={() => setDate(d)}
              >
                {formatDayLabel(d).slice(0, 3)}
                <span className="text-fg-3">{Number(d.slice(8))}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="schedule-start">
              Start time
            </label>
            <select
              id="schedule-start"
              className={input}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            >
              <option value="all-day">All day</option>
              {TIMES.map((m) => (
                <option key={m} value={m}>
                  {formatMinute(m)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={label} htmlFor="schedule-duration">
              Duration
            </label>
            <input
              id="schedule-duration"
              className={`${input} ${invalid ? 'border-red-500' : ''}`}
              aria-invalid={invalid}
              value={durationText}
              onChange={(e) => setDurationText(e.target.value)}
            />
          </div>
        </div>
        {invalid ? (
          <p className="text-xs text-danger" role="alert">
            Use minutes (90) or hours (1h30, 1.5h, 45m).
          </p>
        ) : (
          <p className="text-xs text-fg-3">
            Blocks are {formatDuration(normalizeDuration(minutes))} long (rounded up to 15 minutes).
          </p>
        )}

        <div>
          <label className={label} htmlFor="schedule-label">
            Label <span className="font-normal text-fg-4">(optional)</span>
          </label>
          <input
            id="schedule-label"
            className={input}
            maxLength={LABEL_MAX_LENGTH}
            placeholder="e.g. HW1"
            value={labelText}
            onChange={(e) => setLabelText(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className={btn} onClick={() => onOpenChange(false)}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={invalid}>
            Schedule
          </button>
        </div>
      </form>
    </Modal>
  );
}
