// Shared Tailwind class strings. THEME-02: colours are semantic tokens that
// follow the theme. LOOK-01: borderless, rounded, grouped surfaces.
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400';

/** A soft filled button (dialogs, panels). */
export const btn = `motion-fast press inline-flex items-center justify-center gap-2 rounded-lg bg-fill px-3 py-1.5 text-sm text-fg hover:bg-fill-2 disabled:cursor-not-allowed disabled:text-fg-4 disabled:hover:bg-fill ${focusRing}`;

/** LOOK-03: a toolbar button; no fill until hovered or pressed on. */
export const btnGhost = `motion-fast press inline-flex items-center justify-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-fg-2 hover:bg-fill hover:text-fg aria-pressed:bg-fill aria-pressed:text-fg disabled:cursor-not-allowed disabled:text-fg-4 ${focusRing}`;

export const btnPrimary = `motion-fast press inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-fill-2 disabled:text-fg-3 ${focusRing}`;

export const btnDanger = `motion-fast press inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 ${focusRing}`;

export const iconBtn = `motion-fast press inline-flex size-7 items-center justify-center rounded-md text-fg-3 hover:bg-fill hover:text-fg disabled:cursor-not-allowed disabled:text-fg-4 ${focusRing}`;

export const input = `motion-fast w-full rounded-lg bg-fill px-3 py-1.5 text-sm text-fg placeholder:text-fg-4 ${focusRing}`;

/** LOOK-01 / LOOK-05: floating panels are borderless with a hairline shadow and a light blur. */
const floating = 'bg-surface/90 shadow-pop backdrop-blur-xl backdrop-saturate-150';

/** RESP-07: an overlay never grows past the window minus 8 px on each side; it scrolls inside. */
const fitWindow = 'max-w-[calc(100vw-16px)] max-h-[calc(100dvh-16px)] overflow-y-auto';
/** A popover also stays inside the room Radix measured on its side of the anchor. */
const fitPopover =
  'max-w-[calc(100vw-16px)] max-h-[min(calc(100dvh-16px),var(--radix-popover-content-available-height))] overflow-y-auto';

export const popoverContent = `anim-overlay z-50 w-64 rounded-xl ${floating} p-3 text-sm text-fg ${fitPopover}`;

/** RESIZE-01: a resizable popover; its body scrolls, so the grip stays in its corner. */
export const resizablePopover = `anim-overlay group/win relative z-50 flex flex-col overflow-hidden rounded-xl ${floating} text-sm text-fg max-w-[calc(100vw-16px)] max-h-[min(calc(100dvh-16px),var(--radix-popover-content-available-height))]`;

export const menuContent = `anim-overlay z-50 min-w-44 rounded-xl ${floating} p-1 text-sm text-fg ${fitWindow}`;

export const menuItem =
  'motion-fast flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[disabled]:text-fg-4 data-[highlighted]:bg-fill';

export const label = 'mb-1 block text-xs font-medium text-fg-3';

export const tooltipContent = `anim-overlay z-50 max-w-64 rounded-lg ${floating} px-2 py-1.5 text-xs text-fg`;

/** LOOK-04: secondary controls on a task card show on hover, focus or while their menu is open. */
export const cardReveal =
  'opacity-0 transition-opacity duration-(--duration-fast) group-hover/card:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100';
