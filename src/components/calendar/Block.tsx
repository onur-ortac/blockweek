// One calendar block: a positioned block on the hour grid (CAL-03/05), or a chip
// in the All-Day area and the grid-off columns (CAL-06/07).
import { TriangleAlert, X } from 'lucide-react';
import { ContextMenu, Popover, Tooltip } from 'radix-ui';
import { memo, useRef, useState, type KeyboardEvent } from 'react';
import {
  blockHeight,
  blockTop,
  chipTime,
  isShortBlock,
  sameBlock,
  type DayBlock,
} from '../../domain/calendarModel';
import { formatDuration, formatEntryLabel, formatTimeRange } from '../../domain/format';
import type { OverlapSlot } from '../../domain/layout';
import { blockStatus } from '../../domain/status';
import { useClockStore } from '../../store/clockStore';
import { useFocusStore } from '../../store/focusStore';
import { deleteEntryAndDeselect, toggleEntry } from '../actions';
import { DeferDialog } from '../dialogs/DeferDialog';
import { TaskCheckbox } from '../list/TaskCheckbox';
import { STATUS_STYLES } from '../statusStyles';
import { iconBtn, popoverContent } from '../ui/styles';
import { BlockMenu } from './BlockMenu';
import { BlockPopover } from './BlockPopover';
import { CategoryDot } from './CategoryDot';

interface Props {
  block: DayBlock;
  variant: 'timed' | 'chip';
  /** Timed variant only. */
  slot?: OverlapSlot;
}

const MIN_VISIBLE_PX = 14;

function BlockImpl({ block, variant, slot }: Props) {
  const { entry, task, category, afterDue } = block;
  // PERF-01: re-renders only when this block's status changes, not on every tick.
  const status = useClockStore((s) => blockStatus(entry, task, s.now));
  const selected = useFocusStore((s) => s.selectedEntryId === entry.id);
  const select = useFocusStore((s) => s.select);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [deferOpen, setDeferOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const style = STATUS_STYLES[status];
  const done = status === 'done';
  const deferred = status === 'deferred';
  const timed = variant === 'timed' && entry.startMinute !== null;
  const short = timed && isShortBlock(entry.duration);
  const time = chipTime(entry);
  const ariaLabel = `${task.title}, ${formatEntryLabel(entry)}, ${style.label}`;

  const open = () => {
    select(entry.id);
    setPopoverOpen(true);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  };

  let position: React.CSSProperties | undefined;
  if (timed && entry.startMinute !== null) {
    const { column, columns } = slot ?? { column: 0, columns: 1 };
    position = {
      top: blockTop(entry.startMinute),
      height: Math.max(blockHeight(entry.duration) - 2, MIN_VISIBLE_PX),
      left: `calc(${(column / columns) * 100}% + 1px)`,
      width: `calc(${100 / columns}% - 2px)`,
    };
  }

  const titleClass = done
    ? 'text-zinc-400 line-through'
    : deferred
      ? 'text-zinc-400'
      : 'text-zinc-100';

  const body = (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      data-entry-id={entry.id}
      style={position}
      onClick={open}
      onKeyDown={onKeyDown}
      onContextMenu={() => select(entry.id)}
      className={`group cursor-pointer overflow-hidden rounded border border-l-4 bg-zinc-950 text-xs outline-none focus-visible:outline-2 focus-visible:outline-indigo-400 ${style.stripe} ${
        timed ? 'absolute' : 'relative'
      } ${selected ? 'outline-2 outline-indigo-400' : ''}`}
    >
      <span aria-hidden className={`pointer-events-none absolute inset-0 ${style.tint}`} />
      <div
        className={`relative flex min-w-0 gap-1 px-1.5 py-0.5 ${
          timed && !short ? 'h-full flex-col' : 'items-center'
        }`}
      >
        <div className="flex min-w-0 items-center gap-1">
          {!timed && time ? (
            <span className="shrink-0 font-mono text-[11px] text-zinc-300">{time}</span>
          ) : null}
          {category ? <CategoryDot color={category.color} /> : null}
          <span className={`min-w-0 flex-1 truncate ${titleClass}`}>{task.title}</span>
          {afterDue ? (
            <TriangleAlert
              className="size-3 shrink-0 text-amber-300"
              aria-label="After due date"
              role="img"
            />
          ) : null}
        </div>
        {timed && !short ? (
          <>
            <span className="font-mono text-[11px] text-zinc-300">
              {formatTimeRange(entry.startMinute!, entry.duration)}
            </span>
            <span className="text-[11px] text-zinc-400">{style.label}</span>
          </>
        ) : null}
        {!timed ? <span className="sr-only">{style.label}</span> : null}
      </div>

      {/* CAL-12: hover controls */}
      <div
        className="absolute top-0.5 right-0.5 hidden items-center gap-1 rounded bg-zinc-900 p-0.5 group-focus-within:flex group-hover:flex"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <TaskCheckbox
          checked={done}
          onToggle={() => toggleEntry(entry.id, done)}
          label={`${done ? 'Untick' : 'Tick'} block ${task.title}`}
        />
        <button
          type="button"
          className={`${iconBtn} size-4`}
          aria-label={`Delete block ${task.title}`}
          onClick={() => deleteEntryAndDeselect(entry.id)}
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <ContextMenu.Root>
        <Tooltip.Root>
          <Popover.Root open={popoverOpen} onOpenChange={setPopoverOpen}>
            <ContextMenu.Trigger asChild>
              <Tooltip.Trigger asChild>
                <Popover.Anchor asChild>{body}</Popover.Anchor>
              </Tooltip.Trigger>
            </ContextMenu.Trigger>
            <Popover.Portal>
              <Popover.Content
                data-block-popover=""
                className={`${popoverContent} w-72`}
                side="right"
                align="start"
                sideOffset={6}
                collisionPadding={8}
                onCloseAutoFocus={(e) => {
                  e.preventDefault();
                  ref.current?.focus();
                }}
              >
                <BlockPopover block={block} status={status} onClose={() => setPopoverOpen(false)} />
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
          {short ? (
            <Tooltip.Portal>
              <Tooltip.Content
                side="top"
                sideOffset={4}
                className="z-50 max-w-64 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 shadow-xl"
              >
                <p className="font-medium">{task.title}</p>
                <p className="font-mono text-zinc-300">{formatEntryLabel(entry)}</p>
                <p className="text-zinc-400">
                  {formatDuration(entry.duration)} · {style.label}
                </p>
                {afterDue ? <p className="text-amber-300">After due date</p> : null}
              </Tooltip.Content>
            </Tooltip.Portal>
          ) : null}
        </Tooltip.Root>
        <BlockMenu block={block} status={status} onDefer={() => setDeferOpen(true)} />
      </ContextMenu.Root>
      {deferOpen ? <DeferDialog task={task} onOpenChange={setDeferOpen} /> : null}
    </>
  );
}

export const Block = memo(
  BlockImpl,
  (a, b) =>
    a.variant === b.variant &&
    a.slot?.column === b.slot?.column &&
    a.slot?.columns === b.slot?.columns &&
    sameBlock(a.block, b.block),
);
