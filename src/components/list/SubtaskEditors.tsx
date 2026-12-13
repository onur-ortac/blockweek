// SUB-04 / SUB-06: per-subtask duration and weight editors, shared by the
// sub-row chips and the block popover.
import { t } from '../../i18n/core';
import { Popover } from 'radix-ui';
import { useState, type ReactNode } from 'react';
import { ESTIMATE_PRESETS, parseEstimate } from '../../domain/estimate';
import { formatDuration } from '../../domain/format';
import { normalizeDuration } from '../../domain/placement';
import type { ScheduleEntry } from '../../domain/schema';
import { parseWeight, WEIGHT_PRESETS } from '../../domain/subtasks';
import { useDataStore } from '../../store/dataStore';
import { btn, focusRing, input, popoverContent } from '../ui/styles';

export const subChip = `motion-fast press inline-flex shrink-0 items-center rounded-md px-1.5 py-px text-[11px] text-fg-3 tabular-nums hover:bg-fill hover:text-fg ${focusRing}`;

/** SUB-04: presets (LIST-16) and free input; snapped to 15 minutes (DATA-08). */
export function DurationEditor({
  entry,
  onDone,
}: {
  entry: Pick<ScheduleEntry, 'id' | 'duration'>;
  onDone?: () => void;
}) {
  const setEntryDuration = useDataStore((s) => s.setEntryDuration);
  const [text, setText] = useState(formatDuration(entry.duration));
  const parsed = parseEstimate(text);
  const invalid = parsed === null;
  const apply = (minutes: number) => {
    setEntryDuration(entry.id, minutes);
    onDone?.();
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1">
        {ESTIMATE_PRESETS.map((m) => (
          <button
            key={m}
            type="button"
            className={`${btn} px-2 py-1 text-xs ${entry.duration === m ? 'border-indigo-400' : ''}`}
            aria-pressed={entry.duration === m}
            onClick={() => apply(m)}
          >
            {formatDuration(m)}
          </button>
        ))}
      </div>
      <input
        aria-label={t('field.duration')}
        aria-invalid={invalid}
        placeholder="90, 1h30, 1.5h, 45m"
        className={`${input} ${invalid ? 'border-red-500' : ''}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && parsed !== null) apply(parsed);
        }}
        onBlur={() => {
          if (parsed !== null && normalizeDuration(parsed) !== entry.duration) apply(parsed);
        }}
      />
      {invalid ? (
        <p className="text-xs text-danger" role="alert">
          {t('field.durationHelp')}
        </p>
      ) : null}
    </div>
  );
}

/** SUB-06: 25 / 50 / 75 % quick picks, free input 1–100, Clear. */
export function WeightEditor({
  entry,
  onDone,
}: {
  entry: Pick<ScheduleEntry, 'id' | 'weight'>;
  onDone?: () => void;
}) {
  const setEntryWeight = useDataStore((s) => s.setEntryWeight);
  const [text, setText] = useState(entry.weight === null ? '' : String(entry.weight));
  const parsed = parseWeight(text);
  const apply = (weight: number | null) => {
    setEntryWeight(entry.id, weight);
    onDone?.();
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1">
        {WEIGHT_PRESETS.map((w) => (
          <button
            key={w}
            type="button"
            className={`${btn} px-2 py-1 text-xs ${entry.weight === w ? 'border-indigo-400' : ''}`}
            aria-pressed={entry.weight === w}
            onClick={() => apply(w)}
          >
            {w} %
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input
          aria-label={t('weight.field')}
          aria-invalid={!parsed.ok}
          inputMode="numeric"
          placeholder="1–100"
          className={`${input} ${parsed.ok ? '' : 'border-red-500'}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && parsed.ok) apply(parsed.weight);
          }}
          onBlur={() => {
            if (parsed.ok && parsed.weight !== entry.weight) apply(parsed.weight);
          }}
        />
        {entry.weight !== null ? (
          <button type="button" className={btn} onClick={() => apply(null)}>
            {t('common.clear')}
          </button>
        ) : null}
      </div>
      {parsed.ok ? (
        <p className="text-xs text-fg-3">{t('weight.help')}</p>
      ) : (
        <p className="text-xs text-danger" role="alert">
          {t('weight.invalid')}
        </p>
      )}
    </div>
  );
}

/** A chip that opens one of the editors above. */
export function ChipPopover({
  label,
  className = '',
  chip,
  children,
}: {
  label: string;
  className?: string;
  chip: ReactNode;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={`${subChip} ${className}`}
        aria-label={label}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {chip}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-sheet=""
          collisionPadding={8}
          className={popoverContent}
          sideOffset={4}
          align="end"
        >
          {children(() => setOpen(false))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
