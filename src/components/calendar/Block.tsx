// One calendar block: a positioned block on the hour grid (CAL-03/05), or a chip
// in the All-Day area and the grid-off columns (CAL-06/07). Draggable (DROP-06/07)
// and, when timed, resizable from the bottom edge (CAL-13).
import { t } from '../../i18n/core';
import { useDraggable } from '@dnd-kit/core';
import { Flag, TriangleAlert, X } from 'lucide-react';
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
  sameBlock,
  type DayBlock,
} from '../../domain/calendarModel';
import { toISODate } from '../../domain/dates';
import {
  formatDayLabel,
  formatDuration,
  formatEntryLabel,
  formatTimeRange,
} from '../../domain/format';
import type { OverlapSlot } from '../../domain/layout';
import { resizeByPixels } from '../../domain/placement';
import { blockStatus } from '../../domain/status';
import { isSettling, prefersReducedMotion, takeSettleOffset } from '../../motion';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { useFocusStore } from '../../store/focusStore';
import { useUiStore } from '../../store/uiStore';
import { PRIORITY_FLAG, PRIORITY_LABEL } from '../categoryStyles';
import { deleteEntryAndDeselect, toggleEntry } from '../actions';
import { DeferDialog } from '../dialogs/DeferDialog';
import { pointerListener, type DragData } from '../dndIds';
import { TaskCheckbox } from '../list/TaskCheckbox';
import { STATUS_STYLES, type StatusStyle } from '../statusStyles';
import { iconBtn, tooltipContent } from '../ui/styles';
import { ResizablePopoverContent } from '../ui/ResizablePopover';
import { BlockMenu } from './BlockMenu';
import { BlockPopover } from './BlockPopover';
import { useCoarsePointer } from '../ui/usePhone';
import { CategoryDot } from './CategoryDot';

interface Props {
  block: DayBlock;
  variant: 'timed' | 'chip';
  /** Timed variant only. */
  slot?: OverlapSlot;
}

const MIN_VISIBLE_PX = 14;

function BlockImpl({ block, variant, slot }: Props) {
  const { entry, task } = block;
  // PERF-01: re-renders only when this block's status changes, not on every tick.
  const status = useClockStore((s) => blockStatus(entry, task, s.now));
  const selected = useFocusStore((s) => s.selectedEntryId === entry.id);
  const select = useFocusStore((s) => s.select);
  const [popoverOpen, setPopoverOpen] = useState(false);
  // CAL-18: Rename… opens the popover with the Label field focused.
  const [renaming, setRenaming] = useState(false);
  // CAL-17: "Show details" adds every task field to the block.
  const details = useUiStore((s) => s.blockDetails);
  const contentRef = useRef<HTMLDivElement>(null);
  const [clipped, setClipped] = useState(false);
  const [deferOpen, setDeferOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // MOB-07: no touch context menu; the popover and its ⋯ menu offer the same actions.
  const coarse = useCoarsePointer();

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
    if (!el || prefersReducedMotion() || !isSettling(entry.id)) return;
    // The settle replaces the MOTION-13 glide: jump to the new slot, then settle from the drop.
    el.style.transition = 'none';
    requestAnimationFrame(() => el.style.removeProperty('transition'));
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
  // CAL-08: how many 16 px text lines the block has room for decides its layout.
  // Inside the 2 px gap and 1 px borders: 16 px title lines, a 14 px time line, 2–4 px padding.
  const innerPx = blockHeight(duration) - 4;
  const short = timed && innerPx < 30;
  const lines = timed ? Math.max(1, Math.min(6, Math.floor((innerPx - 18) / 16))) : 3;
  // CAL-18 / SUB-01: the label and the subtask number join the accessible name.
  const named = `${task.title}${entry.label !== null ? ` ${entry.label}` : ''}`;
  const ariaLabel = `${task.title}${entry.label !== null ? `, ${entry.label}` : ''}${block.number ? `, ${t('block.subtaskNumber', { number: block.number })}` : ''}, ${formatEntryLabel(entry)}, ${style.label}`;

  // CAL-08 / CAL-17: when a timed block cannot show everything, it fades out at
  // the bottom and the tooltip shows the rest.
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el || !timed) {
      setClipped(false);
      return;
    }
    const measure = () => setClipped(el.scrollHeight > el.clientHeight + 1);
    measure();
    // Column widths change with the list panel (LAYOUT-07) and the window.
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [timed, details, duration, task, entry]);
  const showTooltip = short || clipped;

  const open = () => {
    select(entry.id);
    setRenaming(false);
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
    // DROP-03: primary mouse button. MOB-06: touch resizes at once from the handle.
    if (e.button !== 0 || entry.startMinute === null) return;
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
    const { column, columns, span } = slot ?? { column: 0, columns: 1, span: 1 };
    // CAL-05: side by side with a 2 px gap; a block widens over free columns.
    position = {
      top: blockTop(entry.startMinute) + 1,
      height: Math.max(blockHeight(duration) - 2, MIN_VISIBLE_PX),
      left: `calc(${(column / columns) * 100}% + 2px)`,
      width: `calc(${(span / columns) * 100}% - 4px)`,
    };
  }

  const titleClass = `strike-fade ${
    done ? 'is-done text-fg-3' : deferred ? 'text-fg-3' : 'text-fg'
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
      data-fx={`entry:${entry.id}`}
      data-flip-key={`entry:${entry.id}`}
      data-flip={timed ? 'presence' : undefined}
      style={position}
      onClick={open}
      onKeyDown={onKeyDown}
      onContextMenu={() => select(entry.id)}
      className={`group cursor-pointer overflow-hidden rounded-md border-l-[3px] bg-surface text-xs shadow-card outline-none pointer-coarse:overflow-visible ${timed ? `block-glide ${resizing ? 'no-glide' : ''}` : 'motion-fast'} hover-lift focus-visible:outline-2 focus-visible:outline-indigo-400 ${style.stripe} ${
        timed ? 'absolute' : 'relative'
      } ${selected ? 'outline-2 outline-indigo-400' : ''} ${isDragging ? 'opacity-40' : ''} ${
        resizing ? 'z-30 select-none' : ''
      }`}
    >
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-0 rounded-[inherit] ${style.tint}`}
      />
      {/* MOTION-14: "Show details" cross-fades the block's content. */}
      <div
        key={details ? 'details' : 'compact'}
        ref={contentRef}
        className={`anim-fade-in @container relative h-full overflow-hidden ${clipped ? 'block-fade' : ''}`}
      >
        <BlockContent
          block={block}
          style={style}
          duration={duration}
          timed={timed}
          short={short}
          lines={lines}
          details={details}
          titleClass={titleClass}
        />
      </div>

      {timed ? (
        <div
          aria-hidden
          data-resize-handle=""
          title={t('block.resizeTip')}
          className="absolute inset-x-0 bottom-0 z-10 h-1.5 cursor-ns-resize touch-none pointer-coarse:-bottom-[22px] pointer-coarse:h-11"
          // MOB-06: the handle's touch never starts a long-press drag of the block.
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={onResizeDown}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeUp}
          onPointerCancel={onResizeCancel}
          onClick={(e) => e.stopPropagation()}
        >
          <span className="absolute top-[14px] left-1/2 hidden h-1 w-6 -translate-x-1/2 rounded-full bg-fg-4/50 pointer-coarse:block" />
        </div>
      ) : null}

      {/* CAL-12: hover controls */}
      <div
        className="hover-reveal absolute top-0.5 right-0.5 flex items-center gap-1 rounded bg-surface p-0.5"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <TaskCheckbox
          checked={done}
          onToggle={() => toggleEntry(entry.id, done)}
          label={done ? t('sub.untick', { name: named }) : t('sub.tick', { name: named })}
        />
        <button
          type="button"
          className={`${iconBtn} size-4`}
          aria-label={t('sub.delete', { name: named })}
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
            <ContextMenu.Trigger asChild disabled={coarse}>
              <Tooltip.Trigger asChild>
                <Popover.Anchor asChild>{body}</Popover.Anchor>
              </Tooltip.Trigger>
            </ContextMenu.Trigger>
            <Popover.Portal>
              <ResizablePopoverContent
                kind="blockPopover"
                data-block-popover=""
                className="w-72"
                side="right"
                align="start"
                sideOffset={6}
                collisionPadding={8}
                onCloseAutoFocus={(e) => {
                  e.preventDefault();
                  ref.current?.focus();
                }}
              >
                <BlockPopover
                  block={block}
                  status={status}
                  focusLabel={renaming}
                  onClose={() => setPopoverOpen(false)}
                  onDefer={() => {
                    setPopoverOpen(false);
                    setDeferOpen(true);
                  }}
                />
              </ResizablePopoverContent>
            </Popover.Portal>
          </Popover.Root>
          {showTooltip ? (
            <Tooltip.Portal>
              <Tooltip.Content side="top" sideOffset={4} className={tooltipContent}>
                <p className="font-medium">
                  {block.number ? <span className="text-fg-3">{block.number} </span> : null}
                  {entry.label ?? task.title}
                </p>
                {entry.label !== null ? <p className="text-fg-2">{task.title}</p> : null}
                <p className="text-fg-2 tabular-nums">{formatEntryLabel(entry)}</p>
                <p className="text-fg-3">
                  {formatDuration(entry.duration)} · {style.label}
                </p>
                {block.afterDue ? <p className="text-warn">{t('block.afterDue')}</p> : null}
                {details && task.notes.trim() !== '' ? (
                  <p className="mt-1 line-clamp-6 whitespace-pre-line text-fg-2">{task.notes}</p>
                ) : null}
              </Tooltip.Content>
            </Tooltip.Portal>
          ) : null}
        </Tooltip.Root>
        <BlockMenu
          block={block}
          status={status}
          onDefer={() => setDeferOpen(true)}
          onRename={() => {
            select(entry.id);
            setRenaming(true);
            // After the context menu has closed and handed back focus.
            requestAnimationFrame(() => setPopoverOpen(true));
          }}
        />
      </ContextMenu.Root>
      {deferOpen ? <DeferDialog task={task} onOpenChange={setDeferOpen} /> : null}
    </>
  );
}

const clamp = (n: number): React.CSSProperties => ({
  display: '-webkit-box',
  WebkitLineClamp: n,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

interface ContentProps {
  block: DayBlock;
  style: StatusStyle;
  duration: number;
  timed: boolean;
  short: boolean;
  /** Title lines that fit in a timed block (CAL-08). */
  lines: number;
  details: boolean;
  titleClass: string;
}

/**
 * CAL-08 / CAL-17: what a block shows. By default the title, time and duration;
 * with "Show details" also status, category, priority, due date, tags and notes.
 */
function BlockContent({
  block,
  style,
  duration,
  timed,
  short,
  lines,
  details,
  titleClass,
}: ContentProps) {
  const { entry, task, category, afterDue, number } = block;
  // CAL-18: a labelled block shows the label first and the task title as secondary text.
  const main = entry.label ?? task.title;
  const secondary = entry.label !== null ? task.title : null;
  // RESP-05: a narrow block gives all its room to the title.
  const num = number ? (
    <span className="shrink-0 text-[11px] leading-4 font-normal text-fg-3 tabular-nums @max-[6rem]:hidden">
      {number}
    </span>
  ) : null;
  // Re-renders once a day, not on every tick (PERF-01).
  const today = useClockStore((s) => toISODate(s.now));
  const dot = category ? <CategoryDot color={category.color} /> : null;
  const time =
    timed && entry.startMinute !== null
      ? formatTimeRange(entry.startMinute, duration)
      : chipTime(entry);
  const warn = afterDue ? (
    <TriangleAlert
      className="size-3 shrink-0 self-center text-warn"
      aria-label={t('block.afterDue')}
      role="img"
    />
  ) : null;

  // Default chips (All-Day area, grid off) and short timed blocks: one line.
  if (!details && (short || !timed)) {
    const start = timed ? time?.split('–')[0] : null;
    return (
      <div className={`flex h-full min-w-0 items-center gap-1.5 ${timed ? 'px-1.5' : 'px-2 py-1'}`}>
        {!timed && time ? (
          <span className="shrink-0 text-[11px] text-fg-3 tabular-nums @max-[6rem]:hidden">
            {time}
          </span>
        ) : null}
        {dot ? <span className="flex @max-[6rem]:hidden">{dot}</span> : null}
        {num}
        <span className={`min-w-0 truncate text-[12px] leading-4 font-medium ${titleClass}`}>
          {main}
        </span>
        {start ? (
          <span className="hidden shrink-0 text-[11px] text-fg-3 tabular-nums @[7.5rem]:inline">
            {start}
          </span>
        ) : null}
        {warn}
        <span className="sr-only">{style.label}</span>
      </div>
    );
  }

  const small = 'text-[11px] leading-4';
  return (
    <div className={`flex min-w-0 flex-col ${lines < 2 ? 'px-1.5 py-px' : 'px-2 py-0.5'}`}>
      <div className="flex min-w-0 items-start gap-1.5">
        {/* In a narrow side-by-side block the dot gives its room to the title. */}
        {dot ? <span className="hidden h-4 items-center @[6rem]:flex">{dot}</span> : null}
        {num}
        <span
          className={`min-w-0 flex-1 overflow-hidden text-[12.5px] leading-4 font-medium break-normal text-ellipsis @max-[6rem]:block! @max-[6rem]:whitespace-nowrap ${titleClass}`}
          style={details ? undefined : clamp(secondary && lines > 1 ? lines - 1 : lines)}
        >
          {main}
        </span>
        {warn}
      </div>
      {secondary ? (
        <span className="truncate text-[11px] leading-[14px] text-fg-2 @max-[6rem]:hidden">
          {secondary}
        </span>
      ) : null}
      <span className="truncate text-[11px] leading-[14px] text-fg-3 tabular-nums @max-[6rem]:hidden">
        {time}
        {/* The duration joins the time once the block is wide enough. */}
        <span className={time ? 'hidden @[9.5rem]:inline' : ''}>
          {time ? ' · ' : ''}
          {formatDuration(duration)}
        </span>
      </span>
      {details ? (
        <>
          <span className={`${small} text-fg-3`}>{style.label}</span>
          {category || task.priority ? (
            <span
              className={`${small} flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-fg-2`}
            >
              {category ? <span className="truncate">{category.name}</span> : null}
              {task.priority ? (
                <span className="flex items-center gap-1">
                  <Flag className={`size-3 ${PRIORITY_FLAG[task.priority]}`} aria-hidden />
                  {PRIORITY_LABEL[task.priority]}
                </span>
              ) : null}
            </span>
          ) : null}
          {task.dueDate ? (
            <span
              className={`${small} ${task.dueDate < today && entry.completedAt === null ? 'text-danger' : 'text-fg-3'}`}
            >
              {t('chip.dueShort', { date: formatDayLabel(task.dueDate) })}
            </span>
          ) : null}
          {task.tags.length > 0 ? (
            <span className={`${small} break-words text-fg-3`}>{task.tags.join(' · ')}</span>
          ) : null}
          {task.notes.trim() !== '' ? (
            <span
              className={`${small} mt-0.5 border-t border-line pt-1 whitespace-pre-line text-fg-2`}
            >
              {task.notes}
            </span>
          ) : null}
        </>
      ) : (
        <span className="sr-only">{style.label}</span>
      )}
    </div>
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
