// Shared Tailwind class strings (COLOR-01: dark, zinc surfaces).
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400';

export const btn = `inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:text-zinc-500 disabled:hover:bg-zinc-900 ${focusRing}`;

export const btnPrimary = `inline-flex items-center justify-center gap-1.5 rounded-md bg-indigo-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 ${focusRing}`;

export const btnDanger = `inline-flex items-center justify-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 ${focusRing}`;

export const iconBtn = `inline-flex size-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:text-zinc-600 ${focusRing}`;

export const input = `w-full rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 ${focusRing}`;

export const popoverContent =
  'z-50 w-64 rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-sm text-zinc-100 shadow-xl';

export const menuContent =
  'z-50 min-w-44 rounded-lg border border-zinc-700 bg-zinc-900 p-1 text-sm text-zinc-100 shadow-xl';

export const menuItem =
  'flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[disabled]:text-zinc-500 data-[highlighted]:bg-zinc-800';

export const label = 'mb-1 block text-xs font-medium text-zinc-400';
