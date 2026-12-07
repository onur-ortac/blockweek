// One calendar block: a positioned block on the hour grid (CAL-03/05), or a chip
// in the All-Day area and the grid-off columns (CAL-06/07). Draggable (DROP-06/07)
// and, when timed, resizable from the bottom edge (CAL-13).
import { useDraggable } from '@dnd-kit/core';
import { TriangleAlert, X } from 'lucide-react';
import { ContextMenu, Popover, Tooltip } from 'radix-ui';
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  PX_PER_MINUTE,
  blockHeight,
  blockTop,
  chipTime,
  isShortBlock,
  sameBlock,
  type DayBlock,
} from '../../domain/calendarModel';
import { formatDuration, formatEntryLabel, formatTimeRange } from '../../domain/format';
import type { OverlapSlot } from '../../domain/layout';
import { resizeByPixels } from '../../domain/placement';
import { blockStatus } from '../../domain/status';
import { prefersReducedMotion, takeSettleOffset } from '../../motion';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useFocusStore } from '../../store/focusStore';
import { deleteEntryAndDeselect, toggleEntry } from '../actions';
import { DeferDialog } from '../dialogs/DeferDialog';
import { pointerListener, type DragData } from '../dndIds';
import { TaskCheckbox } from '../list/TaskCheckbox';
import { STATUS_STYLES } from '../statusStyles';
import { iconBtn, popoverContent, tooltipContent } from '../ui/styles';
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

  // CAL-13: resize with dedicated pointer handlers; `resizeTo` is the live preview.
  const [resizeTo, setResizeTo] = useState<number | null>(null);
  const resizeStart = useRef<{ y: number; duration: number } | null>(null);
  const resizing = resizeTo !== null;

  // DROP-06 / DROP-07: pointer only (KEY-07); Enter/Space open the popover.
  const dragData: DragData = { type: 'entry', entryId: entry.id, title: task.title };
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: `block:${entry.id}`,
    data: dragData,
    disabled: resizing,
  });
  const setRefs = useCallback(
    (el: HTMLDivElement | null) => {
      ref.current = el;
      setNodeRef(el);
    },
    [setNodeRef],
  );

  // MOTION-05: settle from the drop point after a drag-and-drop landed this block here.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const rect = el.getBoundingClientRect();
    const offset = takeSettleOffset(entry.id, rect.left, rect.top);
    if (!offset) return;
    el.style.setProperty('--settle-x', `${offset.x}px`);
    el.style.setProperty('--settle-y', `${offset.y}px`);
    el.classList.add('anim-settle');
    el.addEventListener('animationend', () => el.classList.remove('anim-settle'), { once: true });
  });

  useEffect(() => {
    if (!resizing) return;
    // Esc cancels the resize.
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      resizeStart.current = null;
      setResizeTo(null);
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [resizing]);

  const style = STATUS_STYLES[status];
  const done = status === 'done';
  const deferred = status === 'deferred';
  const timed = variant === 'timed' && entry.startMinute !== null;
  const duration = resizeTo ?? entry.duration;
  const short = timed && isShortBlock(duration);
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

  const resizeDuration = (e: PointerEvent) => {
    const start = resizeStart.current;
    if (!start || entry.startMinute === null) return null;
    return resizeByPixels(entry.startMinute, start.duration, e.clientY - start.y, PX_PER_MINUTE);
  };
  const onResizeDown = (e: PointerEvent<HTMLDivElement>) => {
    // DROP-03 / DROP-11: primary mouse button only, no touch.
    if (e.button !== 0 || e.pointerType === 'touch' || entry.startMinute === null) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeStart.current = { y: e.clientY, duration: entry.duration };
    setResizeTo(entry.duration);
  };
  const onResizeMove = (e: PointerEvent) => {
    const next = resizeDuration(e);
    if (next !== null) setResizeTo(next);
  };
  const onResizeUp = (e: PointerEvent) => {
    const next = resizeDuration(e);
    resizeStart.current = null;
    setResizeTo(null);
    if (next !== null && next !== entry.duration) {
      useDataStore.getState().setEntryDuration(entry.id, next);
    }
  };
  const onResizeCancel = () => {
    resizeStart.current = null;
    setResizeTo(null);
  };

  let position: React.CSSProperties | undefined;
  if (timed && entry.startMinute !== null) {
    const { column, columns } = slot ?? { column: 0, columns: 1 };
    position = {
      top: blockTop(entry.startMinute),
      height: Math.max(blockHeight(duration) - 2, MIN_VISIBLE_PX),
      left: `calc(${(column / columns) * 100}% + 1px)`,
      width: `calc(${100 / columns}% - 2px)`,
    };
  }

  const titleClass = `strike-fade ${
    done ? 'is-done text-zinc-400' : deferred ? 'text-zinc-400' : 'text-zinc-100'
  }`;

  const body = (
    <div
      ref={setRefs}
      {...pointerListener(listeners)}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      data-entry-id={entry.id}
      style={position}
      onClick={open}
      onKeyDown={onKeyDown}
      onContextMenu={() => select(entry.id)}
      className={`group cursor-pointer overflow-hidden rounded border border-l-4 bg-zinc-950 text-xs motion-fast outline-none focus-visible:outline-2 focus-visible:outline-indigo-400 ${style.stripe} ${
        timed ? 'absolute' : 'relative'
      } ${selected ? 'outline-2 outline-indigo-400' : ''} ${isDragging ? 'opacity-40' : ''} ${
        resizing ? 'z-30 select-none' : ''
      }`}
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
              {formatTimeRange(entry.startMinute!, duration)}
            </span>
            <span className="text-[11px] text-zinc-400">{style.label}</span>
          </>
        ) : null}
        {!timed ? <span className="sr-only">{style.label}</span> : null}
      </div>

      {timed ? (
        <div
          aria-hidden
          data-resize-handle=""
          title="Drag to change the duration"
          className="absolute inset-x-0 bottom-0 z-10 h-1.5 cursor-ns-resize"
          onPointerDown={onResizeDown}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeUp}
          onPointerCancel={onResizeCancel}
          onClick={(e) => e.stopPropagation()}
        />
      ) : null}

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
              <Tooltip.Content side="top" sideOffset={4} className={tooltipContent}>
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
