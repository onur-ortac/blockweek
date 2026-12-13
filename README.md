# Blockweek

Task list and weekly time-blocking calendar in one page. A task lives once in the list and can have many blocks on the calendar. Everything runs in your browser and your data never leaves it.

**Live demo:** https://onur-ortac.github.io/blockweek/

## Features

- **One task, many blocks.** Plan a task across several days; the list shows a sub-row for each block.
- **Weekly calendar** with an All-Day area, a 24-hour grid, a now line and overlap layout. Turn the grid off for a simple chip list per day.
- **Drag and drop** from the list to the calendar, move blocks, resize from the bottom edge, and Alt/Option-drop to copy.
- **Automatic status** (Backlog, Planned, In progress, Done, Overdue, Deferred) derived from blocks and the clock. It is never stored. Click a status badge to change it: the menu runs the action that leads there (tick, start, stop, defer, schedule) and explains when a status cannot be picked.
- **Week actions:** copy or move a week to the next one, move a block to today, defer and undefer.
- **Your own categories** with a colour each, created right from the category picker.
- **Readable blocks:** title, time and duration by default; **Show details** (`D`) adds status, category, priority, due date, tags and notes. Hide the task list (`L`) to give the calendar the full width.
- **Execution order:** every task has a number that stays put through sorting, filtering and completion, the next task to do is highlighted, and the list header shows `2/8 completed` with an All / Today switch.
- **Subtasks:** each block is a numbered subtask (`1.1`, `1.2`) with an optional name such as HW1, its own duration (the task shows the `Σ` total) and an optional weight, so a weighted progress bar shows real progress. Plan subtasks before they are scheduled and drag them onto the calendar later.
- **List tools:** priorities, due dates, estimates, search, filters, sorting, grouped view, a Completed tab grouped by week, and Archive.
- **Undo and redo** (20 steps) for every change.
- **Data safety:** JSON export and import with validation, a pre-import backup, a backup reminder, and clear storage-error handling.
- Light and dark themes (follows the system until you pick one with the sun/moon button), calm spring motion that respects `prefers-reduced-motion`, and a layout that stacks on narrow windows.

## Keyboard shortcuts

`mod` is Cmd on macOS and Ctrl elsewhere. Single-key shortcuts are off while you type in a field or while a dialog or menu is open.

| Key                     | Action                                                     |
| ----------------------- | ---------------------------------------------------------- |
| `N`                     | Focus quick add                                            |
| `/`                     | Focus search                                               |
| `G`                     | Toggle the hour grid                                       |
| `D`                     | Show details on calendar blocks                            |
| `L`                     | Hide or show the task list                                 |
| `?`                     | Show all keyboard shortcuts                                |
| `T`                     | Go to today's week                                         |
| `←` / `→`               | Previous / next week                                       |
| `Delete` / `Backspace`  | Delete the selected block                                  |
| `Esc`                   | Close the open popover or dialog, then clear the selection |
| `mod+Z` / `mod+Shift+Z` | Undo / redo                                                |

Tasks can be reordered with the keyboard in the list. To schedule without a mouse, use **Schedule…** in the task's `⋯` menu.

## Your data

- Everything is stored in this browser's localStorage. Nothing is sent anywhere, and there are no accounts or analytics.
- Use **Export JSON** for backups. **Import JSON** replaces all data; a pre-import backup is kept and can be restored from the `⋯` menu.
- Clearing site data or switching browsers or devices means starting empty, so export now and then. Blockweek reminds you after a week.
- **Multiple tabs:** a tab picks up changes made in another tab. If two tabs edit at the same time, the last write wins, and the undo history is reset when another tab's changes arrive.

## Local setup

```bash
nvm use        # Node version from .nvmrc
npm ci
npm run dev
```

Other commands: `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`.

Built with Vite, React, TypeScript, Tailwind CSS v4, dnd-kit, Zustand, Zod and Radix UI. See [`SPEC.md`](SPEC.md) for the full specification and [`ROADMAP.md`](ROADMAP.md) for how it was built.

## Roadmap

- **v1.1:** dragging between categories, calendar filters, "New task here" on the grid, tablet and phone layouts, keyboard dragging on the calendar.
- **v2:** recurring tasks (routines and habits), Supabase sync and accounts, per-block notes, a draggable split divider, and a settings UI.

## License

MIT
