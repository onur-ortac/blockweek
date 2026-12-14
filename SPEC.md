# Blockweek — Product & Technical Specification (v1)

> **This file is the single source of truth for Blockweek.** `CLAUDE.md` and `ROADMAP.md` are derived from it. On any conflict, `SPEC.md` wins.
>
> Every rule has a stable ID (e.g. `STATUS-04`, `DROP-07`). Code comments, tests and roadmap prompts reference rules by ID instead of restating them. When a rule changes, edit it here; never renumber an existing ID (retire it and add a new one instead).

- **Spec version:** 1.0 (2026-12-06), pre-release additions decided in M7 (2026-12-07), v1.2 additions from daily use (section 20, 2026-12-12), mobile and release preparation decided for M11 and M12 (sections 20.7–20.8, 2026-12-13)
- **Status:** Approved for implementation.

---

## 0. Product

| ID      | Rule                                                                                                                                                                                                                                             |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| PROD-01 | **Name:** Blockweek. Repo and package name: `blockweek`. `package.json` has `"private": true` (the npm name is not published).                                                                                                                   |
| PROD-02 | **Purpose:** task management combined with weekly time-blocking, in a single page.                                                                                                                                                               |
| PROD-03 | **Core idea:** a task exists **once** in the task list and can become **many blocks** on the calendar. The sub-rows under a task in the list are another view of its calendar blocks, never separate data. List and calendar are always in sync. |
| PROD-04 | Public on GitHub, **MIT** license.                                                                                                                                                                                                               |
| PROD-05 | Everything is **English**: UI, code, comments, commits, README, docs. No i18n library. *(From M12: the UI is English and Turkish, without an i18n library; code and docs stay English, I18N-01.)*                                                                                                                                                           |
| PROD-06 | Single route (`/`). Desktop first. Mobile is not a v1 priority (see LAYOUT-*). *(From M11: a light phone layout and touch support, section 20.7.)*                                                                                                                                                                   |
| PROD-07 | All data stays in the user's browser (localStorage). No server, no account, no secrets in the repo. The data model is shaped so it can later move to Supabase.                                                                                   |

---

## 1. Tech stack

| ID       | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TECH-01  | **Vite + React + TypeScript** (`strict: true`). Pure client-side SPA. No SSR, no React Router.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| TECH-02  | **Tailwind CSS v4** via `@tailwindcss/vite`. Dark mode only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| TECH-03  | **dnd-kit** for all drag and drop (list reorder + list→calendar + calendar moves). Which dnd-kit API (classic `@dnd-kit/core` + `@dnd-kit/sortable`, or the newer API) is decided in M0 after checking the current stable release, then recorded here as TECH-03a.                                                                                                                                                                                                                                                                                                         |
| TECH-03a | **Decision (M0, 2026-12-06): classic `@dnd-kit/core` 6.3.1 + `@dnd-kit/sortable` 10.0.0 (+ `@dnd-kit/utilities`).** The newer `@dnd-kit/react` is still 0.x (0.5.3) with no stable release; the classic packages are stable and provide the `PointerSensor`, `KeyboardSensor`, `DndContext` and `useDroppable` APIs this spec relies on. Revisit when `@dnd-kit/react` reaches 1.0. Verified in `@dnd-kit/core` 6.3.1: `PointerSensor` activates only when `event.isPrimary && event.button === 0`, and a right-click cancels an active drag, so DROP-03 and DROP-11 hold. |
| TECH-04  | **Zustand** with `persist` middleware.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| TECH-05  | **date-fns** for formatting and calendar math, always with an explicit locale (`en-GB`, see FMT-01).                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| TECH-06  | **Radix UI** primitives (Popover, Dialog, ContextMenu, DropdownMenu, Tooltip). All visuals are Tailwind.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| TECH-07  | **lucide-react** icons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| TECH-08  | **sonner** for toasts (including the Undo action button).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| TECH-09  | **Zod** for import validation and persisted-state validation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| TECH-10  | IDs: `crypto.randomUUID()` (UUID v4, compatible with Supabase `uuid`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| TECH-11  | Ordering keys: `fractional-indexing` package (string keys).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| TECH-12  | Fonts: Geist Sans + Geist Mono via `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`. Hour labels and times use the mono font. **Decided in M7:** hour labels, calendar block times and day headers use Geist Sans with tabular figures instead (quieter, easier to read at small sizes); the mono font stays for the block popover time and the drop preview. **Revised in M7.5:** one family, the **system font** (`-apple-system`/SF Pro on macOS, Segoe UI on Windows); the Geist packages are removed. Times and numbers use tabular figures; two weights (400 regular, 500 medium) plus 600 for the app name and dialog titles. |
| TECH-13  | Animation: CSS transitions + dnd-kit animations only. No framer-motion. Durations, easings and reduced motion follow MOTION-* (section 13.1).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| TECH-14  | Tests: **Vitest** for pure logic (most tests). **Playwright** for 4–5 end-to-end smoke tests, running in CI from M4b (see TEST-*). No component tests (Testing Library).                                                                                                                                                                                                                                                                                                                                                                                                   |
| TECH-15  | Lint/format: ESLint flat config + `typescript-eslint` + Prettier + `prettier-plugin-tailwindcss`. No pre-commit hooks (no Husky); CI enforces.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| TECH-16  | npm, Node current LTS. Node version pinned in `.nvmrc` and `package.json` `engines`. Current stable versions installed in M0 and locked by `package-lock.json`.                                                                                                                                                                                                                                                                                                                                                                                                            |
| TECH-17  | CI: GitHub Actions runs lint, typecheck, unit tests, build (and Playwright from M4b) on every PR and on `main`.                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| TECH-18  | Deploy: **GitHub Pages** via GitHub Actions (`actions/upload-pages-artifact` + `actions/deploy-pages`). Vite `base: '/blockweek/'`. Build output `dist/`. Auto-deployed from `main` starting in M0, so base-path problems surface early. No Vercel.                                                                                                                                                                                                                                                                                                                        |
| TECH-19  | Git: Conventional Commits. One branch + one PR per milestone. No merge while CI is red. Dependabot runs monthly (npm + GitHub Actions).                                                                                                                                                                                                                                                                                                                                                                                                                                    |

---

## 2. Data model

### 2.1 Stores

| ID      | Rule                                                                                                                                                                                      |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DATA-01 | Two separate persisted stores: the **data store** (synced/exported data) and the **UI store** (device-only preferences). Only the data store goes into export files and, later, Supabase. |
| DATA-02 | localStorage keys: `blockweek:data` (data store), `blockweek:ui` (UI store), `blockweek:pre-import` (snapshot taken before an import, see IO-07).                                         |
| DATA-03 | **Derived state is never persisted.** Task status, block status, progress, actual-time totals and sub-rows are always computed by selectors.                                              |
| DATA-04 | Sub-rows in the task list are never stored. They are always derived from `scheduleEntries` (single source of truth).                                                                      |

### 2.2 Schema (data store)

```ts
type ISODate = string; // "YYYY-MM-DD", local calendar date, no time zone
type ISODateTime = string; // full ISO timestamp, e.g. new Date().toISOString()
type CategoryColor = 'sky' | 'cyan' | 'teal' | 'lime' | 'orange' | 'pink' | 'fuchsia' | 'stone';
type Priority = 'low' | 'medium' | 'high' | 'very-high';

interface Category {
  id: string;
  name: string;
  color: CategoryColor; // palette key, never a hex value (COLOR-06)
  order: string; // fractional index
  isSample: boolean;
}

interface Task {
  id: string;
  title: string;
  categoryId: string | null; // null = "Uncategorized"
  priority: Priority | null; // null = no priority (default)
  dueDate: ISODate | null;
  estimatedMinutes: number | null;
  notes: string;
  tags: string[];
  order: string; // fractional index, one global order (LIST-08)
  createdAt: ISODateTime;
  completedAt: ISODateTime | null; // authoritative ONLY when the task has no entries (STATUS-11)
  deferredAt: ISODateTime | null; // non-null = task was deferred
  deferredUntil: ISODate | null; // optional end of deferral (STATUS-14)
  archivedAt: ISODateTime | null;
  isSample: boolean;
}

interface ScheduleEntry {
  // a "block"
  id: string;
  taskId: string;
  date: ISODate | null; // null = unscheduled subtask (SUB-02); added in schemaVersion 2
  startMinute: number | null; // 0–1439 minutes after midnight; null = All-Day
  duration: number; // minutes, 15–1440, multiple of 15; kept even when All-Day
  completedAt: ISODateTime | null; // non-null = Done
  startedAt: ISODateTime | null; // non-null = manually started (In progress)
  actualMinutes: number | null;
  createdAt: ISODateTime;
  seriesId: string | null; // reserved for recurring tasks (v2); always null in v1
  label: string | null; // optional subtask name, e.g. "HW1" (DATA-18); added in schemaVersion 2
  order: string; // fractional index inside its task, drives 1.1, 1.2 numbering (SUB-01); added in schemaVersion 2
  weight: number | null; // optional share of the task in %, 1–100 (SUB-06); added in schemaVersion 2
}

interface DataState {
  schemaVersion: number; // starts at 1
  categories: Category[];
  tasks: Task[];
  scheduleEntries: ScheduleEntry[];
}
```

| ID      | Rule                                                                                                                                                                                |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DATA-05 | There is **no** stored task status and **no** `task.actualMinutes`. A task's actual time is the sum of its entries' `actualMinutes` (null entries ignored; null if all are null).   |
| DATA-06 | Dates are `"YYYY-MM-DD"`, times are `startMinute`, durations are minutes. No time zones are stored.                                                                                 |
| DATA-07 | `duration` is preserved when a block becomes All-Day, so it gets the same length if it is placed back on the hour grid.                                                             |
| DATA-08 | Minimum block duration **15 min**, maximum **1440 min**, always a multiple of 15.                                                                                                   |
| DATA-09 | Default duration of a new block: the task's `estimatedMinutes` (rounded up to a multiple of 15), otherwise **60**. Changing `estimatedMinutes` later never changes existing blocks. |
| DATA-10 | Deleting a category sets `categoryId = null` on its tasks ("Uncategorized").                                                                                                        |
| DATA-11 | Deleting a task deletes all of its entries.                                                                                                                                         |

### 2.3 UI store (device only, never exported)

| ID      | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DATA-12 | UI store fields: `gridVisible` (default `true`), `listView` (`'flat'` default \| `'grouped'`), `sortBy` (`'manual'` default \| `'priority'` \| `'dueDate'` \| `'created'`), `filters` (category ids, statuses, priorities, tags, `hideDeferred` default `false`), `collapsedGroups`, `collapsedTaskIds` (sub-rows), `completedSectionOpen` (default `false`), `lastExportAt`, `backupReminderSnoozedUntil`, `firstRunAt`, `sampleBannerDismissed`. **Added in M7:** `listPanelOpen` (default `true`, LAYOUT-07) and `blockDetails` (default `false`, CAL-17). Their schema defaults keep UI states stored before M7 valid, so no other preference is reset (DATA-15). **Added in M7.5:** `theme` (`'light'` \| `'dark'` \| `null`, default `null` = follow the system, THEME-04). *(From M9 also: `listScope`, `leftTab`, see section 20.)* **Added in M10:** `quickAddPriority` (`Priority \| null`, default `null`, PRIO-01) and `windowSizes` (default `{}`, RESIZE-04). Their schema defaults keep UI states stored before M10 valid (DATA-15). **Added in M11:** `mobileTab` (`'tasks'` \| `'calendar'`, default `'calendar'`, MOB-02). **Added in M12:** `language` (`'en'` \| `'tr'` \| `null`, default `null` = follow the browser, I18N-03) and, if the optional tour is built, `tourDone` (default `false`, TOUR-01). Their schema defaults keep older UI states valid (DATA-15). **Added after M12:** `desktopHintDismissed` (default `false`, MOB-15). |
| DATA-13 | The search query is not persisted.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| DATA-14 | The displayed week lives in the URL (`?week=YYYY-MM-DD`, the Monday of that week). Missing or invalid → current week. Week navigation updates it with `history.replaceState`. The week navigation (← → Today, range) is live from M2 because list sub-rows depend on the displayed week (decided in M2). |

### 2.4 Persistence and migration

| ID      | Rule                                                                                                                                                                                                                                                        |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DATA-15 | Each persisted store is validated with Zod on load. Older `schemaVersion` values are migrated by a chain of pure migration functions (`migrations[n]: (vN) => vN+1`), each with a test.                                                                     |
| DATA-16 | If `blockweek:data` fails validation, the app does not overwrite it: it shows a blocking error with "Export raw data" (downloads the raw string) and "Reset" (with confirmation). "Reset" starts with empty data, without sample data. A newer `schemaVersion` in storage shows the same screen with its own message (decided in M5). |
| DATA-17 | A failed write (`QuotaExceededError` or any storage error) is caught. The app shows a persistent error banner: "Couldn't save. Your latest changes are only in this tab." with an **Export now** button. The banner clears after the next successful write. Only data-store writes show the banner; a failed UI-store write is ignored (decided in M5). |
| DATA-18 | **Subtask label.** Each entry (block) can have its own optional name in `label` (trimmed, max 80 chars, empty → `null`). `null` means the block shows its task's title. The label belongs to the block only: it never changes the task title, and the task title never overwrites it. Added in `schemaVersion` 2; the v1→v2 migration sets `label: null` and `weight: null` on every entry and assigns `order` (SUB-01) (DATA-15). |

---

## 3. Time and dates

| ID      | Rule                                                                                                                                                                                                                                                                                 |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| TIME-01 | One **clock source** (`now`) in its own small store. It ticks once per minute, aligned to the start of the minute, and re-syncs immediately on `visibilitychange` (tab visible again) and on window focus.                                                                           |
| TIME-02 | All status selectors take `now` as a parameter (`blockStatus(entry, task, now)`), so they are pure and testable. Nothing reads `Date.now()` inside business logic.                                                                                                                   |
| TIME-03 | Date arithmetic on `ISODate` strings uses dedicated date-only helpers (`addDays`, `weekStart`, `isBefore`, `toISODate(now)`, …) that never go through a local `Date` at midnight, so DST changes cannot shift days. These helpers are fully unit tested, including DST-change weeks. |
| TIME-04 | Weeks start on **Monday** (config `weekStartsOn: 1`). The week key is the ISO date of the Monday.                                                                                                                                                                                    |
| TIME-05 | "Today" is the local calendar date of `now`.                                                                                                                                                                                                                                         |
| TIME-06 | A timed block's window is `[startMinute, startMinute + duration)` on its date. An All-Day block's window is the whole date, ending at 00:00 of the next day.                                                                                                                         |

---

## 4. Status model

### 4.1 Statuses

| ID        | Rule                                                                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| STATUS-01 | Statuses: **Backlog**, **Planned**, **In progress**, **Done**, **Overdue**, **Deferred**.                                                                 |
| STATUS-02 | **Backlog** = written down so it isn't forgotten; when/how is not decided yet (task has no blocks). **Planned** = the plan is set, only doing it remains. |
| STATUS-03 | Due date does **not** affect status. A past due date on an unfinished task only turns the due chip red (LIST-05).                                         |

### 4.2 Block status — `blockStatus(entry, task, now)`

Evaluated top to bottom; the first match wins.

| ID        | Order | Condition                                            | Block status                                           |
| --------- | ----- | ---------------------------------------------------- | ------------------------------------------------------ |
| STATUS-04 | 1     | `entry.completedAt != null`                          | **Done**                                               |
| STATUS-05 | 2     | Task is actively deferred (STATUS-14)                | **Deferred** (suppresses auto In progress and Overdue) |
| STATUS-06 | 3     | `entry.startedAt != null` (manual start)             | **In progress**                                        |
| STATUS-07 | 4     | Timed block and `now` is inside its window (TIME-06) | **In progress** (automatic)                            |
| STATUS-08 | 5     | Window has ended (All-Day: next day 00:00)           | **Overdue**                                            |
| STATUS-09 | 6     | Otherwise                                            | **Planned**                                            |

### 4.3 Task status — `taskStatus(task, entries, now)`

Archived tasks are excluded from the list and the calendar, so their status is only shown in the Archive.

| ID        | Rule                                                                                                                                                                                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| STATUS-10 | Precedence: **Done > Deferred > Overdue > In progress > Planned > Backlog**.                                                                                                                                                                                                                                                          |
| STATUS-11 | **Task without entries:** `completedAt != null` → Done; else actively deferred → Deferred; else Backlog.                                                                                                                                                                                                                              |
| STATUS-12 | **Task with entries** (all of its entries, all weeks): all blocks Done → Done; else actively deferred → Deferred; else any block Overdue → Overdue; else any block In progress **or** at least one block Done (partial progress) → In progress; else Planned. *(From M9: if every not-done entry is unscheduled, the result is Backlog instead of Planned, SUB-03.)* Partial progress uses the In progress colour (confirmed user decision). |
| STATUS-13 | `task.completedAt` is read only when the task has no entries. When a task gains its first entry or loses its last entry, `completedAt` is set to `null`. For a task with entries, "completed at" is derived as the latest `entry.completedAt`.                                                                                        |
| STATUS-14 | A task is **actively deferred** when `deferredAt != null` and (`deferredUntil == null` or today `<` `deferredUntil`). "Defer until 2026-11-05" ends at 2026-11-05 00:00. Expiry is derived; no write is needed.                                                                                                                       |
| STATUS-15 | **Status menu (task), decided in M7.** Clicking a task's status badge opens a menu of all statuses. Statuses stay derived (DATA-03): picking one runs the section 4 events that lead to it, as one undo step: Done = tick (EVT-06/07); reopen = untick (EVT-06/08); Planned for a task without blocks = **Schedule…** (LIST-20); In progress = Start on the earliest startable block today, else the latest earlier one (EVT-03); back from a manual start = Stop (EVT-04); Deferred = **Defer…** (EVT-09); out of Deferred = Undefer (EVT-10). An option is offered only if simulating its events really yields that status (at most two events); otherwise it is disabled with a short reason. **Overdue** is never picked; it comes from the clock (STATUS-08). **Backlog** is only reachable for tasks without blocks (deleting blocks is never a side effect). |
| STATUS-16 | **Status menu (block), decided in M7.** The same menu for one block, from its sub-row status and the block popover: Planned, In progress, Done, Deferred, Overdue, using tick/untick (EVT-01/02), Start/Stop (EVT-03/04) and Defer/Undefer of its task (marked "Applies to the whole task"). |

### 4.4 Events

| ID     | Event                                                                                                           | Effect                                                                                                                                                                                                                                                                                                                                                              |
| ------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EVT-01 | Tick a block                                                                                                    | `completedAt = now`, `startedAt = null`, `actualMinutes = duration` for a timed block, `null` for an All-Day block (editable later in the block popover).                                                                                                                                                                                                           |
| EVT-02 | Untick a block                                                                                                  | `completedAt = null`, `actualMinutes = null`. Status recomputes.                                                                                                                                                                                                                                                                                                    |
| EVT-03 | Start a block                                                                                                   | `startedAt = now`. Available only when the block is not Done, not deferred, not automatically In progress, and its date is **today or earlier**. No Start on future dates.                                                                                                                                                                                          |
| EVT-04 | Stop a block                                                                                                    | `startedAt = null`. "Stop" is shown **only** on manually started blocks; an automatically In progress block shows no Stop. A manual start never expires on its own.                                                                                                                                                                                                 |
| EVT-05 | Move / reschedule a block                                                                                       | `completedAt`, `startedAt` and `actualMinutes` are kept.                                                                                                                                                                                                                                                                                                            |
| EVT-06 | Tick a task **without** entries                                                                                 | `task.completedAt = now`. Untick → `null`.                                                                                                                                                                                                                                                                                                                          |
| EVT-07 | Tick a task **with** entries                                                                                    | Every not-done entry in **all weeks** gets `completedAt = now`, `startedAt = null`. Default `actualMinutes` (as EVT-01) is written **only** for entries dated today or earlier; future entries keep `actualMinutes = null`. Already-done entries are untouched. No confirmation dialog. A toast states the counts: "Completed 5 blocks (3 in future weeks) · Undo". |
| EVT-08 | Untick a task with entries                                                                                      | **All** entries get `completedAt = null`, `actualMinutes = null` (confirmed user decision). Toast: "Reopened 5 blocks · Undo".                                                                                                                                                                                                                                      |
| EVT-09 | Defer a task                                                                                                    | `deferredAt = now`, optional `deferredUntil`. Entries are not changed; they stay on the calendar with the Deferred look.                                                                                                                                                                                                                                            |
| EVT-10 | Undefer a task (manual)                                                                                         | `deferredAt = null`, `deferredUntil = null`. Past unfinished blocks become Overdue immediately. If any did, toast: "3 past blocks are now overdue".                                                                                                                                                                                                                 |
| EVT-11 | Deferred blocks can still be dragged, resized and ticked. If all are ticked the task is Done (Done > Deferred). |
| EVT-12 | Move to today (Overdue block only)                                                                              | **Timed block** stays timed: date = today, `startMinute` = first 15-min slot at or after `now` (round up, at minute precision: 10:15:30 → 10:15, decided in M1), duration kept; overlaps are allowed. If it would end after 24:00 it becomes All-Day on today (duration kept). **All-Day block** → All-Day on today. Same rule for a block that became overdue earlier today. The grid toggle never affects this result.  |

---

## 5. Hierarchy and sync

| ID      | Rule                                                                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SYNC-01 | Dragging a task from the list to the calendar creates a new entry. The task stays in the list; a sub-row appears under it. The same task can be dropped many times.            |
| SYNC-02 | Ticking a block on the calendar or its sub-row in the list is the same write (one record).                                                                                     |
| SYNC-03 | When all blocks of a task are Done, the task is Done (derived, STATUS-12) and moves to the Completed section.                                                                  |
| SYNC-04 | Deleting a sub-row deletes the block and vice versa (one record).                                                                                                              |
| SYNC-05 | Deleting a task asks for confirmation and deletes all of its blocks.                                                                                                           |
| SYNC-06 | Archived tasks: their blocks are hidden on the calendar (all weeks) but kept in the data. Done, non-archived tasks keep showing their blocks in past weeks with the Done look. |
| SYNC-07 | Any task can be archived (finished or not), from the row menu or bulk actions (LIST-14). Archiving hides all its blocks, including future ones.                                |

---

## 6. Left panel: task list

### 6.1 Row layout (two-line card row)

| ID      | Rule                                                                                                                                                                                                                                                                                                                                |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LIST-01 | Each task is a card row with a status stripe (left border + light tint, COLOR-*).                                                                                                                                                                                                                                                   |
| LIST-02 | **Line 1:** drag handle, checkbox, title, small text status badge (status is never conveyed by colour alone). The badge is a button that opens the status menu (STATUS-15) (decided in M7). |
| LIST-03 | **Line 2:** chips, only for fields that have a value: category (dot + name), priority flag, due date, estimate, progress (`2/5`), other-weeks badge (`+2 wk`), tags (max 2 shown, then `+3`). The tags chip shows 2 tags, then `+N` with N the number of remaining tags (decided in M2). |
| LIST-04 | Progress `done/total` counts entries in **all** weeks.                                                                                                                                                                                                                                                                              |
| LIST-05 | Due chip is red when the due date is before today and the task is not Done.                                                                                                                                                                                                                                                         |
| LIST-06 | `+N wk` badge: number of other weeks that contain entries of this task. It is **red** if any of those weeks contains an Overdue block. Click → navigates to the nearest week with an Overdue block, otherwise the nearest other week.                                                                                               |
| LIST-07 | **Sub-rows:** indented under the card, only entries of the **displayed week**, sorted by date then time (All-Day first within a day). Label format (FMT-02): `Mon 19 Oct · 14:00–15:00`, or `Mon 19 Oct · All day`. Each sub-row has its own checkbox and status stripe. Sub-rows are expanded by default and collapsible per task. The sub-row's status text opens the block status menu (STATUS-16) (decided in M7). *(From M9: sorted by subtask order and numbered, see SUB-01/SUB-02.)* |

### 6.2 Ordering, views, search, filter

| ID      | Rule                                                                                                                                                                                                                                                        |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LIST-08 | One global `order` (fractional index) for tasks. Reorder updates a single task's `order`.                                                                                                                                                                   |
| LIST-09 | **Sort by:** Manual (default), Priority, Due date, Created. Created sorts newest first; Priority sorts very high first, tasks without priority last; Due date sorts earliest first, no date last; ties use the global order (decided in M2). |
| LIST-10 | Drag-to-reorder is enabled **only** when sort = Manual, no search, no filter, and view = flat. Dragging from the list to the calendar is always enabled.                                                                                                    |
| LIST-11 | **Views:** Flat (default) or Grouped by category (headed, collapsible sections; Uncategorized last). Grouped view is a slice of the global order. In v1 grouped view supports collapse and list→calendar drag only, no reordering or moving between groups. |
| LIST-12 | **Search** matches title, notes and tags (case-insensitive). **Filters:** category, status, priority, tag, and "Hide deferred" (off by default). In v1 filters affect the list only. Inside one filter the values are OR, across filters AND; search and filters also apply to the Completed section (decided in M2). |

### 6.3 Add and edit

| ID      | Rule                                                                                                                                                                                                                                                                                                                                                              |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LIST-13 | **Quick add** row above the list: title + Enter, with a category picker beside it. New tasks get the first position in the global order. *(From M10: also a priority picker, PRIO-01.)*                                                                                                                                                                                                                          |
| LIST-14 | **Editing:** double-click the title to edit inline. Clicking a chip opens a small popover to edit that field. Each row has a `⋯` row menu (button, not right-click): **Details…**, **Schedule…**, **Duplicate**, **Defer… / Undefer**, **Archive**, **Delete**. "Details…" opens a task popover with all fields, including notes and actual time (read-only sum). |
| LIST-15 | **Priority:** None (default), Low, Medium, High, Very high. Shown as a small flag icon. *(From M10: also set when creating a task, PRIO-01…05.)*                                                                                                                                                                                                                                                                           |
| LIST-16 | **Estimate:** presets (15m, 30m, 1h, 2h, 3h, 4h) and free input (`90`, `1h30`, `1.5h`, `45m`).                                                                                                                                                                                                                                                                    |
| LIST-17 | **Tags:** free text, multiple, independent of category.                                                                                                                                                                                                                                                                                                           |
| LIST-18 | **Notes:** task level only (per-block notes are v2).                                                                                                                                                                                                                                                                                                              |
| LIST-19 | **Duplicate task** copies task fields only (new id, title + " (copy)", not completed, not deferred), placed right after the original. Blocks are not copied.                                                                                                                                                                                                      |
| LIST-20 | **Schedule… dialog:** day picker (displayed week ± navigation) + optional start time (15-min steps) + duration. Creates one entry. It is also the keyboard alternative to dragging onto the calendar.                                                                                                                                                             |
| LIST-24 | **Naming subtasks (DATA-18):** double-click a sub-row (or use its rename action) to edit its label inline; Enter saves, Esc cancels, empty clears it. A labelled sub-row shows the label first: `HW1 · Mon 19 Oct · 14:00–15:00`. The Schedule… dialog has an optional Label field. Search (LIST-12) also matches entry labels and shows the parent task. |

### 6.4 Completed and Archive

| ID      | Rule                                                                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| LIST-21 | *(Superseded by ORDER-03, ORDER-07 and ORDER-08 from M9: Done tasks stay in place for their week, then move to the Completed tab.)* Done tasks move to a **Completed** section at the bottom, collapsed by default. Rows there are not draggable (neither reorder nor to calendar). |
| LIST-22 | *(Moved to the Completed tab, ORDER-08.)* Completed section header: **Archive all**, **Delete all** (with confirmation). Each completed row: Archive, Delete. |
| LIST-23 | **Archive** drawer (from the `⋯` app menu): restore or permanently delete. No auto-archiving.                                                   |

---

## 7. Right panel: weekly calendar

### 7.1 Layout

| ID     | Rule                                                                                                                                                                                   |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CAL-01 | Real dated weeks. Top bar: ← → week navigation, **Today**, date range label. 7 columns Mon–Sun with day headers; today's column is highlighted. **Decided in M7:** a day header shows the weekday and the day number (the month is in the range label); today's number sits on a filled indigo mark and its column has a very light tint; past days are dimmed. **Today** and `T` go to the current week. |
| CAL-02 | **All-Day area** under the day headers, **sticky** while the hour grid scrolls. Min height ~96 px, grows with content up to ~35% of viewport height, then scrolls inside.              |
| CAL-03 | **Hour grid:** 24 h, 1-hour labels in 24-hour format, 15-minute snapping. On load the grid scrolls to ~07:00 (again when the grid is switched back on). One hour is 64 px high (decided in M3). **Changed in M7:** one hour is 72 px high so a 30-minute block fits its title and time. Hour labels sit centred on their line, without a 00:00 label.                                                                          |
| CAL-04 | **Now line:** red horizontal line in today's column, updated by the clock (TIME-01).                                                                                                   |
| CAL-05 | **Overlapping** timed blocks are laid out side by side (column-packing per overlap cluster, as in common calendar apps). The layout is a pure function, memoized per day, unit tested. **Decided in M7:** blocks keep a 2 px gap, and a block widens to the right over the columns that are free for its whole window instead of keeping a fixed 1/n width. |
| CAL-06 | **Grid toggle (G):** when off, the hour grid is hidden; each day column and its All-Day area become one surface showing a chip list. Timed chips show their time (`14:30–15:30`).      |
| CAL-07 | **Chip order** (All-Day area and grid-off columns): All-Day chips first by `createdAt`, then timed chips by `startMinute`, then `createdAt`. No manual ordering in v1.                 |
| CAL-08 | ~~Short blocks (15–30 min) show one line of text; a tooltip shows full details. Longer timed blocks show title, time range and status text (decided in M3).~~ **Replaced in M7:** what a block shows depends on the room it has. A block too low for two lines (15 min) shows one line: category dot, title and, when wide enough, its start time. Taller blocks show the title on as many lines as fit (up to 6) and then the time range, with the duration once the block is wide enough. Status is on the stripe and in the `aria-label` (COLOR-07), and as text with Show details (CAL-17). A block that cannot show everything fades out at its bottom edge and shows the full details in a tooltip.                                                                                                          |
| CAL-09 | If a block's date is after its task's due date, the block shows a small warning icon (tooltip: "After due date").                                                                      |
| CAL-10 | Blocks of archived tasks are hidden. Deferred blocks use the Deferred look (COLOR-*).                                                                                                  |
| CAL-17 | **Show details** (top bar toggle, `D`, decided in M7, device preference `blockDetails`): blocks and chips also show status, category, priority, due date (red when past and not done), tags and notes. Grid-off chips have no height limit, so everything shows there; timed blocks show what fits (CAL-08). |
| CAL-18 | **Subtask label on blocks (DATA-18):** a labelled block shows the label as its main text and the task title as smaller secondary text (short blocks, CAL-08: label only, full details in the tooltip). The block popover (CAL-11) has an editable Label field, and the right-click menu (CAL-14) gets **Rename…**. Duplicate, Alt-copy, copy to next week and Copy week keep the label; a new block dropped from the list starts with `label: null`. |

### 7.2 Block interactions

| ID     | Rule                                                                                                                                                                                                                                                                                          |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CAL-11 | **Click** a block → selects it (focus ring) and opens the block popover: task title, date/time, duration, status, Start/Stop (per EVT-03/04), actual minutes (editable when Done), task notes (read-only), Delete. The status in the popover opens the block status menu (STATUS-16) (decided in M7). |
| CAL-12 | Hover shows `×` (delete) and a checkbox on the block.                                                                                                                                                                                                                                         |
| CAL-13 | **Resize** from the bottom edge only, 15-min snap, min 15 min, stops at 24:00 (DROP-09). Implemented with dedicated pointer handlers, not dnd-kit. `Esc` cancels a resize in progress (decided in M4a). |
| CAL-14 | **Right-click menu** (block): Mark done / Mark not done · Start / Stop (only when allowed) · Move to today (only when Overdue) · Duplicate (same day, same time) · Copy to next week · Move to next week · Convert to all-day (timed only) · Go to task · Defer task / Undefer task · Delete. |
| CAL-15 | **Go to task** scrolls the list to the task row, expands it (its sub-rows, its group, or the Completed section) and highlights it briefly. If search or filters hide the row, a toast says so and nothing else changes (decided in M3).                                                                                                                                                                                                        |
| CAL-16 | **Delete** removes the block (this is also "unschedule"). If it was the task's last block, the task returns to Backlog. Undo toast.                                                                                                                                                           |

### 7.3 Copy and move between weeks

| ID      | Rule                                                                                                                                                                                                                                                                                                               |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| WEEK-01 | v1 has **no recurring tasks**. `seriesId` is reserved for v2, where recurring items will be a separate task type (routine/habit).                                                                                                                                                                                  |
| WEEK-02 | **Copy this week to next week** (button near week navigation): copies the displayed week's entries of tasks that are **active** (status Planned, In progress or Overdue; not Done, not archived, not deferred) to +7 days. Copies are not done, not started, `actualMinutes = null`; times and durations are kept. All of the week's entries of an active task are copied, including Done ones (decided in M1). |
| WEEK-03 | **Duplicate check** for every copy: skip if the target date already has an entry of the same task with the same slot. Same slot = both All-Day, or the same `startMinute`.                                                                                                                                         |
| WEEK-04 | **Copy to next week** (single block): same as WEEK-02/03 for one block. The active-task filter of WEEK-02 does not apply; only the duplicate check does (decided in M1).                                                                                                                                                                                                                                            |
| WEEK-05 | **Move to next week** (single block): date + 7 days, everything else kept (EVT-05).                                                                                                                                                                                                                                |
| WEEK-06 | Copy/move actions end with a toast stating counts ("Copied 12 blocks, skipped 2 duplicates · Undo").                                                                                                                                                                                                               |

---

## 8. Drag and drop

| ID      | Rule                                                                                                                                                                                                                                 |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| DROP-01 | One `DndContext` wraps both panels. Behaviour is chosen by the drop target: list (reorder), calendar All-Day cell of a day, calendar hour grid of a day, grid-off day column.                                                        |
| DROP-02 | Droppables are **one per day column** (plus one All-Day cell per day), never one per 15-min slot. The start minute is computed from the pointer's y position by a pure, tested `snapMinute(y, …)` function (15-min steps): the start of the 15-min slot under the pointer (round down), clamped to the day (decided in M1). While a drag is over the hour grid, a dashed preview shows the resulting slot and time range (decided in M4a). |
| DROP-03 | Pointer sensor `activationConstraint: { distance: 5 }` so click (popover) and drag do not conflict. Only the primary button starts a drag (verify with the installed dnd-kit version in M0).                                         |
| DROP-04 | **List task → calendar:** creates a new entry (SYNC-01) with the default duration (DATA-09). Grid on: dropped on an hour → timed at the snapped minute; dropped in the All-Day cell → All-Day. Grid off: dropped on a day → All-Day. A list card is dragged by its grip handle. When reordering is off (LIST-10) the same handle still drags to the calendar (decided in M4a). |
| DROP-05 | **Sub-row → calendar:** moves that entry (same as dragging the block itself). The whole sub-row is the drag handle; its checkbox and delete button still click (DROP-03) (decided in M4a). |
| DROP-06 | **Block → calendar, grid on:** to an hour slot → timed at the snapped minute (an All-Day block becomes timed with its kept duration); to an All-Day cell → All-Day (duration kept). A timed block can move to any time on any day.   |
| DROP-07 | **Block → calendar, grid off:** same day → time kept; another day → `startMinute = null` (All-Day), duration kept. A timed block keeps its time when the grid is toggled off and on.                                                 |
| DROP-08 | **Copy modifier:** holding **Alt/Option** at drop creates a copy instead of moving (copy is not done, not started, `actualMinutes = null`). Ctrl is not used (Ctrl+click is right-click on macOS).                                   |
| DROP-09 | **End-of-day overflow:** a timed drop that would end after 24:00 is pulled back: `startMinute = 1440 − duration`; duration is kept. Resize stops at 24:00.                                                                           |
| DROP-10 | Dropping a block onto the list is not supported in v1 (unschedule via Delete).                                                                                                                                                       |
| DROP-11 | Right-click never starts a drag. Touch drag and touch context menus are disabled in v1. The pointer sensor ignores `pointerType === "touch"` (decided in M4a). *(From M11: touch drag starts with a long press, MOB-05; touch context menus stay off, MOB-07.)* |
| DROP-12 | Completed rows (LIST-21) are not draggable. A Done task can still get new blocks via Alt-copy of an existing block; the task then reopens because its status is derived.                                                             |

---

## 9. Undo / redo

| ID      | Rule                                                                                                                                                                              |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UNDO-01 | One **snapshot-based** history for the data store: before each data mutation, the current `{categories, tasks, scheduleEntries}` is pushed to the undo stack. Max **20** entries. |
| UNDO-02 | **Undo:** `mod+Z`. **Redo:** `mod+Shift+Z`. Any new mutation clears the redo stack. Toast "Undo" buttons call the same undo. Toasts are shown for actions with a side effect (tick/untick with blocks, archive, delete, undefer with overdue blocks, schedule, bulk actions, category delete), not for a plain task tick (decided in M2). Drag-create, move and resize show no toast; the change is visible in place and `mod+Z` undoes it. A drop that leaves the block where it was records no undo step (decided in M4a). |
| UNDO-03 | Consecutive edits of the same field of the same item within one inline editing session count as one step.                                                                         |
| UNDO-04 | The history is not persisted: it resets on page reload, and it is cleared when another tab's change is rehydrated (IO-11).                                                        |
| UNDO-05 | While an input, textarea or contenteditable has focus, `mod+Z` is the browser's text undo, not the app's.                                                                         |
| UNDO-06 | Import is one undoable step ("Undo import" toast). The pre-import localStorage snapshot (IO-07) is kept separately and survives reload.                                           |
| UNDO-07 | UI-store changes (grid toggle, filters, view) are not part of the history.                                                                                                        |

---

## 10. Import, export, backups, sample data, tabs

| ID    | Rule                                                                                                                                                                                                                                                                                                                                      |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IO-01 | **Export JSON** downloads `blockweek-backup-YYYY-MM-DD.json` containing `{ app: "blockweek", schemaVersion, exportedAt, data: {categories, tasks, scheduleEntries} }`. Sets `ui.lastExportAt`.                                                                                                                                            |
| IO-02 | **Import JSON** validates with Zod (and migrates older `schemaVersion`). An invalid file shows an error and changes nothing. The error is a toast that names the reason (not JSON, not a Blockweek backup, newer version, damaged data). Only the export envelope of IO-01 is accepted (decided in M5). |
| IO-03 | Before importing, a confirm dialog shows a summary ("14 tasks, 38 blocks, 4 categories") and states that it **replaces** all current data, including sample data.                                                                                                                                                                         |
| IO-04 | Import replaces the data store completely.                                                                                                                                                                                                                                                                                                |
| IO-05 | After import: toast "Imported 14 tasks · Undo" (UNDO-06).                                                                                                                                                                                                                                                                                 |
| IO-06 | A file with a newer `schemaVersion` than the app supports is rejected with a clear message.                                                                                                                                                                                                                                               |
| IO-07 | Right before an import, the current data is written to `blockweek:pre-import` (one slot, overwritten each time). The `⋯` menu offers "Restore pre-import backup" while it exists. If the snapshot cannot be written (e.g. storage full), the import is cancelled and nothing changes. Restoring asks for confirmation with the backup's summary, is one undoable step and keeps the slot (decided in M5). |
| IO-08 | **Backup reminder:** if the data contains at least one non-sample task and `now − (lastExportAt ?? firstRunAt) ≥ 7 days` and not snoozed, show a dismissible banner: "Last backup was N days ago · Export now · Remind me later". "Remind me later" snoozes 3 days. The banner's × does the same as "Remind me later" (decided in M5). |
| IO-09 | **Sample data:** on first run (no `blockweek:data`), seed English demo categories, tasks and blocks in the current week, all with `isSample: true`, and show a "This is sample data · Clear sample data" banner. Clearing deletes only `isSample` items (and their entries). The action is also in the `⋯` menu while sample items exist. Sample blocks that have already ended when the data is seeded are ticked, so the demo starts without overdue items (decided in M5). |
| IO-10 | Dismissing the sample banner only hides it (`sampleBannerDismissed`); the menu item remains.                                                                                                                                                                                                                                              |
| IO-11 | **Multiple tabs:** on the `storage` event for `blockweek:data`, the tab rehydrates the data store from localStorage and clears its undo history. If two tabs edit at the same time, the last write wins (documented in README).                                                                                                           |
| IO-12 | Storage errors follow DATA-17.                                                                                                                                                                                                                                                                                                            |

---

## 11. Keyboard and selection

| ID     | Rule                                                                                                                                                                                                                             |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| KEY-01 | **Selection:** single selection, calendar blocks only. Clicking a block selects it (visible focus ring). `Esc` clears the selection.                                                                                             |
| KEY-02 | `Delete` and `Backspace` delete the selected block (Undo toast). They also work while the block popover is open (it opens on click), but not in text fields or other overlays (decided in M3). There is no delete shortcut for list rows in v1.                                                                                                                |
| KEY-03 | `N` focuses the quick-add row. `/` focuses search. `G` toggles the grid. `T` goes to today's week. `←` / `→` previous/next week. `Esc` closes the open popover/dialog, then clears selection. `mod+Z` / `mod+Shift+Z` undo/redo. **Added in M7:** `L` hides/shows the task list (LAYOUT-07), `D` toggles block details (CAL-17), `?` opens the shortcuts dialog (KEY-08). |
| KEY-04 | `mod` = Cmd on macOS, Ctrl elsewhere.                                                                                                                                                                                            |
| KEY-05 | Single-key shortcuts are disabled while an input, textarea or contenteditable has focus, and while a Radix overlay is open (except `Esc`).                                                                                       |
| KEY-06 | `←` / `→` are disabled during a drag and while a draggable has keyboard focus (they belong to the dnd-kit keyboard sensor).                                                                                                      |
| KEY-07 | Keyboard dragging onto the calendar grid is not built in v1; the Schedule… dialog (LIST-20) is the keyboard path. List reordering with the dnd-kit keyboard sensor is supported.                                                 |
| KEY-08 | `?` opens a **Keyboard shortcuts** dialog listing every shortcut (also in the `⋯` app menu). `mod` is shown as ⌘ on macOS and Ctrl elsewhere (decided in M7). |

---

## 12. App chrome and layout

| ID        | Rule                                                                                                                                                                                                                                          |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LAYOUT-01 | **Top bar.** Left: logo + "Blockweek". Center: ← → week navigation, Today, date range, "Copy week to next". Right: Grid toggle, Export JSON, Import JSON, `⋯` app menu. **Decided in M7:** a list-panel toggle (LAYOUT-07) comes before the logo; the right side adds **Show details** (CAL-17) after Grid. The logo is the lucide `CalendarRange` icon (ISC licence) in indigo-400; the same icon is the favicon (`public/favicon.svg`). *(From M12: Blockweek's own "stairs" logo replaces the lucide icon, LOGO-01…04.)* |
| LAYOUT-02 | **`⋯` app menu:** Manage categories, Archive, Clear sample data (while sample items exist), Restore pre-import backup (while it exists), About / GitHub link. There is no settings panel in v1; settings live in a config module (CONFIG-01). **Added in M7:** Keyboard shortcuts (KEY-08). |
| LAYOUT-03 | **Split:** fixed 35 / 65 (list / calendar). Draggable divider is v2. The list can be hidden (LAYOUT-07) (decided in M7). |
| LAYOUT-04 | Narrow windows (< ~1024 px): panels stack (list above calendar), each collapsible. The calendar still shows 7 days (horizontal scroll if needed). Tablet 3-day and phone 1-day views are v1.1. *(From M11: under 640 px a phone layout with tabs and a 1–3 day calendar replaces stacking, MOB-01…03.)* *(From M10: nothing overflows or overlaps at any supported width, RESP-01…08.)* |
| LAYOUT-05 | **Manage categories** dialog: add, rename, choose colour (8 palette keys), reorder, delete (DATA-10, with confirmation stating how many tasks become Uncategorized). Reordering uses up/down buttons (decided in M2). |
| LAYOUT-05a | **Categories in place (decided in M7):** every category picker (quick add, chip, Details) lists Uncategorized and the user's categories and ends with a **New category** field: type a name, optionally pick one of the 8 colours, Enter creates it and selects it (one undo step with the assignment). A new category starts with the first palette colour no category uses yet, else the least used one. "Edit categories and colours…" opens Manage categories. A category colour stays a dot, never a background (COLOR-03). |
| LAYOUT-06 | **Empty states:** no tasks at all; empty week on the calendar; search/filter with no results (with "Clear filters"); empty Completed section; empty Archive.                                                                                  |
| LAYOUT-07 | **Hide the task list (decided in M7):** a sidebar button left of the logo and `L` hide or show the list so the calendar takes the full width. The split animates its columns (`--duration-slow`, MOTION-02) while the list keeps its width and slides out; under reduced motion it switches at once. A hidden list is `inert`. The preference persists (`listPanelOpen`) and also drives the stacked layout's Tasks section (LAYOUT-04). |

---

## 13. Colour and visuals

| ID       | Rule                                                                                                                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| COLOR-01 | Minimal, colour is functional. **Revised in M7.5:** a dark and a light theme (section 13.2); surfaces come from theme tokens, not fixed zinc shades. |
| COLOR-02 | Status colours: **Backlog** slate · **Planned** indigo · **In progress** mustard `#D4A017` · **Done** green · **Overdue** red · **Deferred** muted violet/grey with a **dashed** border.                           |
| COLOR-03 | Status is shown as a **left border stripe + light background tint** on list cards, sub-rows and calendar blocks. Category = small dot + name. Priority = small flag icon. A category colour is never a background. |
| COLOR-04 | Mustard is never a text background. If a solid mustard badge is ever needed, its text is zinc-950.                                                                                                                 |
| COLOR-05 | Done and Deferred do **not** use opacity. Done: zinc-400 text + strikethrough. Deferred: zinc-400 text + dashed border. All text meets WCAG AA on its background.                                                  |
| COLOR-06 | Category palette (Tailwind `-400` shades), stored as keys: `sky`, `cyan`, `teal`, `lime`, `orange`, `pink`, `fuchsia`, `stone`.                                                                                    |
| COLOR-07 | Status is always also given as text (badge or `aria-label`), never by colour alone.                                                                                                                                |

### 13.1 Motion

Goal: minimal but soft, in the spirit of macOS. Motion explains a change (where something came from or went); it never decorates or delays work. Added on 2026-12-07 for milestone M4c.

| ID        | Rule |
| --------- | ---- |
| MOTION-01 | **Tokens** live in `src/index.css` (Tailwind v4 `@theme`) and are the only durations and easings used: `--duration-fast` **140 ms** (hover, press, colour, exit ghosts), `--duration-base` **200 ms** (popover, menu, tooltip, checkbox), `--duration-slow` **280 ms** (dialog, expand/collapse, week change, enter, drop settle), `--duration-move` **340 ms** (items gliding to a new place, list-panel split). Easing `--ease-out-soft: cubic-bezier(0.25, 1, 0.5, 1)` for entering and fading; `--ease-glide: cubic-bezier(0.32, 0.72, 0, 1)` for moving and resizing in place; `--ease-in-soft: cubic-bezier(0.4, 0, 1, 1)` for leaving. No easing overshoots: nothing bounces. Exits are shorter than entries (about 2/3). **Revised on 2026-12-07 (M8)**: slightly longer, softer timings; JS reads tokens in ms or s, because the production build minifies them to seconds. **Revised in M7.5:** adds `--ease-spring` (MOTION-16) and `--duration-fx` **620 ms** (FX-01). |
| MOTION-02 | Only `transform` and `opacity` are animated, plus colour/border/shadow transitions. No layout properties (`top`, `height`, `width`), except the CSS `grid-template-rows: 0fr → 1fr` technique for expand/collapse (MOTION-07). **Decided in M10:** a window being resized by the user changes its own `width`/`height` 1:1 with the pointer, without a transition (RESIZE-05). **Decided in M7:** the list-panel split (LAYOUT-07) may also animate `grid-template-columns`, the column counterpart of the MOTION-07 technique. **Decided in M8:** timed calendar blocks may transition `top`, `left`, `width` and `height` (MOTION-13), since they are absolutely positioned and lay out only themselves; the All-Day area may animate its own `height` while its content grows or shrinks (MOTION-07). |
| MOTION-03 | **Overlays** (Radix popover, context menu, dropdown, tooltip): enter with fade + scale 0.97 → 1 from the Radix transform origin; exit with fade only. **Dialogs**: fade the backdrop, content fades + scales 0.98 → 1. Driven by Radix `data-state` and CSS keyframes, no animation library (TECH-13). |
| MOTION-04 | **Hover and press**: buttons, rows, chips and blocks transition colour with `--duration-fast`. Buttons scale to 0.98 while pressed (0.97 from M7.5, MOTION-16). |
| MOTION-05 | **Drag and drop**: the drag overlay lifts (scale 1.02 + stronger shadow). On a successful drop the block settles into its new slot (FLIP: transform from the drop position to the final position, `--duration-slow`, `--ease-glide`). On cancel the overlay returns to its origin (dnd-kit drop animation). The drop preview (DROP-02) fades in. No transition runs while a block is being dragged or resized (CAL-13); resize stays 1:1 with the pointer. |
| MOTION-06 | **Status changes**: the checkbox tick pops in (scale 0.8 → 1); the strikethrough and status stripe/tint change with a colour transition. A Done task moving to the Completed section glides there, or fades out while the cards below close the gap when the section is closed (MOTION-12). |
| MOTION-07 | **Expand/collapse** (sub-rows, category groups, Completed section, banners appearing and leaving) animates height with `grid-template-rows` and fades the content, `--duration-slow`. The All-Day area eases from its old to its new height when chips come or go (Web Animations on one wrapper's `height`). |
| MOTION-08 | **Week change** (arrows, Today, `?week=`): the day columns cross-fade with a short 8 px slide in the direction of travel, `--duration-slow`. The grid scroll position is not animated. |
| MOTION-09 | **Now line** (CAL-04) moves with a linear `transform` transition between minute ticks instead of jumping. |
| MOTION-10 | **Reduced motion**: under `prefers-reduced-motion: reduce` all transforms and slides are removed; only opacity fades of at most `--duration-fast` remain, and drag drop/settle animations, MOTION-12 glides and MOTION-13 block glides are off. Implemented with one global CSS rule plus a check where JS configures dnd-kit. |
| MOTION-12 | **Items in place (FLIP, decided in M8):** task cards, sub-rows, calendar chips, categories and archived tasks glide (`transform`, `--duration-move`, `--ease-glide`) to their new place when data changes them: add, delete, reorder, sort, status, Done → Completed, undo. A new item fades in with a 0.985 → 1 scale; a removed item fades out where it was (a non-interactive copy above the layout, `--duration-fast`) while its neighbours close the gap. A nested item does not move twice with its parent. Not animated: the first render, a week or view change, typing a search (results keep up with the keyboard), an active drag, and more than 80 changes at once. Web Animations API, no library (TECH-13). |
| MOTION-13 | **Calendar blocks** glide to a new time, length or overlap column (`--duration-move`, `--ease-glide`). A drag-and-drop still lands with the MOTION-05 settle instead; resizing stays 1:1 with the pointer (CAL-13). A block that moves to another day glides there with MOTION-12. |
| MOTION-14 | **View changes**: turning the hour grid on or off cross-fades the day columns; "Show details" cross-fades each block's content; the week range in the top bar fades with the week. Hover controls on blocks and sub-rows fade in (`--duration-fast`). |
| MOTION-11 | Motion never blocks input: animations are interruptible, nothing waits for an animation to finish before the state changes, and PERF-01 still holds (no animation re-renders on the clock tick). |
| MOTION-15 | **Theme switch (M7.5):** the whole page cross-fades between themes (View Transitions API, `--duration-slow`), falling back to an instant switch; no single control fades on its own while the theme changes. Under reduced motion the switch is instant. |
| MOTION-16 | **Spring (M7.5):** things that arrive, move or respond to touch use `--ease-spring`, a damped spring (damping ratio 0.8, about 1.5 % overshoot) written as CSS `linear()` easing, with the soft curves as a fallback. This revises MOTION-01's "nothing bounces": the overshoot is small enough to read as settling, not bouncing. Used for overlay and dialog entry (scale; opacity still fades with `--ease-out-soft`), drawer entry, drop settle (MOTION-05), FLIP glides (MOTION-12), calendar block glides (MOTION-13), the checkbox tick and the press release. Colour and opacity never use it. **Micro feedback:** buttons scale to 0.97 while pressed and spring back; calendar blocks lift (stronger shadow) on hover and give to 0.985 while pressed. Nothing animates continuously. |

### 13.2 Theme (added in M7.5)

| ID       | Rule |
| -------- | ---- |
| THEME-01 | `data-theme="light" \| "dark"` on `<html>` selects the theme; Tailwind's `dark:` variant follows it. |
| THEME-02 | **Tokens.** Neutral colours are semantic tokens in `src/index.css` (`canvas`, `surface`, `fill`, `fill-2`, `fg`, `fg-2`, `fg-3`, `fg-4`, `line`, `line-2`, `grid`, `scrim`) plus text tokens for coloured text (`accent`, `danger`, `warn`, `success`, `progress`). Components use only tokens for neutrals; each token has a dark and a light value. Status stripes, swatches, tints and category dots keep their COLOR-02 / COLOR-06 hues in both themes. |
| THEME-03 | **Light values** keep every text token at WCAG AA (4.5:1) on `canvas`, `surface`, `fill` and the status tints; coloured text uses a darker shade of the same hue (e.g. mustard text `#8A6500`, accent indigo-600). Raised surfaces get a hairline shadow (`--shadow-card`) instead of a border. Status tints are a background image so they layer over the surface colour. |
| THEME-04 | **Switching.** A sun/moon button in the top bar (after Import JSON) switches between light and dark with one click and stores the choice in the UI store (`theme`). Until the user clicks it, the theme follows `prefers-color-scheme`, live. |
| THEME-05 | **No flash.** An inline script in `index.html` reads the stored choice (or the system setting) and sets `data-theme` before the first paint. Toasts follow the theme. |

### 13.3 Look (added in M7.5)

Goal: fewer things that feel more finished, in the spirit of macOS.

| ID      | Rule |
| ------- | ---- |
| LOOK-01 | **Surfaces, not lines.** Cards, blocks, dialogs, menus and chips have no outline border; they are rounded (cards and popovers `rounded-xl`, dialogs `rounded-2xl`, blocks `rounded-md`) and separated by spacing and surface colour. Hairlines remain only where they divide the layout (top bar, panel split, calendar grid at low contrast). The status stripe (COLOR-03) and the Deferred dashed border (COLOR-05) stay. |
| LOOK-02 | **Spacing scale** 4 / 8 / 12 / 16 / 24 px (Tailwind 1, 2, 3, 4, 6). Panels have 16 px padding, cards 12 px vertical padding and 12 px between them. Task-card chips are quiet metadata (no border or fill until hovered). |
| LOOK-03 | **Hierarchy.** One primary line per item (the title, medium weight); secondary information uses `fg-3`/`fg-4`. Toolbar buttons are borderless until hovered; toggles show their on state as a filled background; segmented controls show the chosen segment as a raised surface. A calendar block shows at most title, time and duration by default; everything else is in Show details (CAL-17) or the popover. |
| LOOK-04 | **Hover controls.** On task cards the drag handle and `⋯` menu appear on hover, keyboard focus or while their menu is open (always shown on touch screens). Sub-row and block controls keep MOTION-14. |
| LOOK-05 | **Translucency.** Floating layers (menus, popovers, tooltips, the drag overlay, the empty-week note) use a 90 % surface with a backdrop blur; dialog backdrops blur lightly. The top bar stays opaque: nothing scrolls beneath it. |

---

## 14. Formatting

| ID     | Rule                                                                                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FMT-01 | Locale fixed to **en-GB** (passed explicitly to date-fns), 24-hour time. Never the browser locale. *(From M12: the date-fns locale follows the chosen UI language, `enGB` or `tr`, I18N-05.)*                                                       |
| FMT-02 | Formats: day label `Mon 19 Oct`; time `14:00–15:00`; week range `19–25 Oct 2026` (across months `28 Sep – 4 Oct 2026`); durations `15m`, `1h`, `1h 30m`. A week across two years reads `28 Dec 2026 – 3 Jan 2027`. Native date inputs follow the browser format (decided in M2). |

---

## 15. Config module

| ID        | Rule                                                                                                                                                                                                                                                                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CONFIG-01 | A single `src/config.ts`: `weekStartsOn: 1`, `timeFormat: '24h'`, `locale: 'en-GB'`, `defaultBlockMinutes: 60`, `minBlockMinutes: 15`, `snapMinutes: 15`, `initialScrollHour: 7`, `backupReminderDays: 7`, `backupSnoozeDays: 3`, `toastDurationMs: 6000`, `undoLimit: 20`. Code reads these instead of literals. Changing `weekStartsOn` is not supported in v1 (no UI). *(From M12: `locale` is the default for English only; the active locale follows I18N-05. M11 adds `phoneMaxWidth`, `touchDragDelayMs`, `touchDragTolerancePx`; M12 adds `siteUrl`.)* |

---

## 16. Performance and accessibility

| ID      | Rule                                                                                                                                                     |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PERF-01 | The minute tick re-renders only components that read `now` (block status, row status, now line), not the whole tree. Use fine-grained Zustand selectors. |
| PERF-02 | Overlap layout and per-week entry lookups are memoized per day/week.                                                                                     |
| A11Y-01 | dnd-kit keyboard sensor for list reordering, `aria-label`s on icon buttons and blocks (title, time, status), visible focus rings everywhere.             |
| A11Y-02 | Popovers and dialogs are Radix (focus trap, Esc, return focus).                                                                                          |
| A11Y-03 | **Reflow (decided in M10):** at 200 % browser zoom on a 1280 px wide window the app is still usable without page-level horizontal scrolling (RESP-01, WCAG 1.4.10). |

---

## 17. Testing

| ID      | Rule                                                                                                                                                                                                                                                                                                                          |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TEST-01 | Business logic lives in pure modules (`src/domain/*`) with no React imports and is written **before** the UI. Unit tests reference rule IDs in their names, e.g. `it('STATUS-08: all-day block is overdue at next day 00:00')`.                                                                                               |
| TEST-02 | Required unit coverage: date helpers (TIME-03, incl. DST weeks), `blockStatus`, `taskStatus`, all EVT-* operations, DROP-* placement functions (snap, overflow, grid on/off), overlap layout (CAL-05), copy/move week (WEEK-_), move to today (EVT-12), undo/redo (UNDO-_), migrations and import validation (DATA-15, IO-*). |
| TEST-03 | Playwright smoke tests (CI from M4b): (1) drag a task from the list to the calendar and see the sub-row; (2) tick a block and see the sub-row ticked, then tick the last block and see the task in Completed; (3) export, clear, import, data restored; (4) reload keeps data; (5) Alt-drag copies a block. Because of IO-09, tests that need an empty app store empty data before the first load (decided in M5). |

---

## 18. Release

| ID     | Rule                                                                                                                                                                                                                              |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REL-01 | README (English): short description, demo GIF, feature list, live demo link, local setup, privacy note ("your data stays in your browser"), multi-tab note (IO-11), keyboard shortcuts, roadmap (recurring tasks, Supabase sync). *(Revised in M12: SHOW-04 sets the README contents; no roadmap of future features.)* |
| REL-02 | Repo root contains `SPEC.md`, `CLAUDE.md`, `ROADMAP.md`, `LICENSE` (MIT), `README.md`. The Turkish planning drafts are not committed.                                                                                             |

---

## 19. Scope

### v1 (this spec)

Everything above.

### v1.1 (next)

- Dragging tasks between groups to change category; reordering inside grouped view.
- Filters dimming non-matching calendar blocks.
- Right-click "New task here" on empty grid space.
- Right-click menu on list rows.
- "Set time…" and "Change duration" in the block right-click menu (the popover covers them in v1).
- Bulk "Move all to today" after undefer.
- Tablet (3-day) and phone (1-day + tabs) layouts, touch drag. *(Moved to M11 in a lighter form, section 20.7.)*
- Keyboard dragging on the calendar grid.
- Manual ordering of All-Day chips.
- Dropping a block onto the list to unschedule.

### v1.2 (from daily use)
- Subtask labels (DATA-18, LIST-24, CAL-18), execution order, subtask numbering, unscheduled subtasks and subtask weights (section 20.1–20.2) — M9.
- Priority when creating a task, responsive layout without overflow, and resizable windows (section 20.4–20.6) — M10.
- A larger UI redesign to make the app feel less crowded is planned but not decided yet; it is not specified here.
- A light mobile experience: phone layout with tabs, touch drag, touch targets, bottom sheets (section 20.7) — M11.
- Release preparation: README and demo media, first open with sample data, privacy note, link preview, English/Turkish UI, own logo, optional offline mode and tour (section 20.8) — M12.

**M12 is the last planned milestone.** Blockweek is a finished portfolio project and stays a weekly planner. Calendar integration, recurring tasks and notifications are out of scope, and the v2 list below is kept only as a record of ideas, not as a plan.

### v2

- Recurring tasks as a separate task type (routine/habit), with "this / following / all" edit scope (`seriesId`).
- Supabase sync and accounts.
- Per-block notes.
- Draggable split divider.
- Settings UI (Sunday start, 12-hour clock).

---

## 20. v1.2 additions (from daily use)

These rules were added after v1 shipped, from real use. Where they change a v1 rule, the v1 rule carries a pointer here.

### 20.1 Execution order

| ID | Rule |
|---|---|
| ORDER-01 | **Order number.** Every non-archived task shows a visible number (`1`, `2`, `3` …) at the start of line 1 (LIST-02). The number is the task's position in the global manual order (LIST-08), counted over non-archived tasks, scheduled or not. It is derived, never stored (DATA-03). The user sets it by drag-to-reorder (LIST-10) or keyboard reorder. |
| ORDER-02 | The number reflects the manual order even when the list is sorted by Priority, Due date or Created, searched or filtered, so a task keeps the same number in every view. |
| ORDER-03 | **Numbers never shift on completion.** A Done task stays in its place in the list with its number and the Done look (COLOR-05: zinc-400 text + strikethrough, no opacity). It does not move to a Completed section. Only reordering, archiving or deleting a task changes other tasks' numbers, plus the weekly hand-off in ORDER-07. Done rows can still be reordered but cannot be dragged to the calendar (DROP-12). |
| ORDER-07 | **Done tasks stay for their week.** A Done task stays in the main list (in place, Done look) while its derived completion date (STATUS-13) is in or after the displayed week. Once its week is over it leaves the main list and is found only in the **Completed** tab (ORDER-08), so a new week starts with fresh numbers. |
| ORDER-08 | **Completed tab.** The left panel has two tabs: **Tasks** (default) and **Completed**. Completed lists every Done, non-archived task, newest first, grouped by completion week (`7–13 Dec 2026`), with search. Each row: Reopen (untick, EVT-06/EVT-08), Archive, Delete. Header: **Archive all**, **Delete all** (with confirmation). Completed = done and kept; Archive (LIST-23) = put away by hand, done or not. The tab is stored in the UI store as `leftTab` (`'tasks'` default \| `'completed'`). This replaces the v1 Completed section (LIST-21/22). |
| ORDER-04 | **Next up.** The first task in order that is not Done and not actively deferred gets a "Next" highlight (accent ring + small "Next" label). Order is a suggestion only: any task can be started or ticked in any order. |
| ORDER-05 | **Progress header** above the list: `2/8 completed` plus a thin progress bar, counting non-archived tasks in the current scope. |
| ORDER-06 | **Scope toggle: All / Today.** *All* shows every task. *Today* shows tasks that have at least one entry dated today, and the header also shows `Today 3/5` (today's blocks done / today's blocks total). Numbers are the same in both scopes (ORDER-02). The scope is stored in the UI store as `listScope` (`'all'` default \| `'today'`). |

### 20.2 Subtasks

A task's entries are its subtasks: each block on the calendar and each sub-row in the list is one subtask.

| ID | Rule |
|---|---|
| SUB-01 | **Subtask numbering.** Subtasks are numbered with their task: `1.1`, `1.2`, `2.1` … The second part is the entry's position in `entry.order` (fractional index, inside its task), counted over all of the task's entries in all weeks. When the task's number changes, its subtask numbers follow. The number appears on the sub-row and on the calendar block before the label/title. The v1→v2 migration (DATA-15) gives existing entries an `order` sorted by date, then time (All-Day first), then `createdAt`. New entries are added at the end. Sub-rows can be dragged to reorder inside their task (same conditions as LIST-10). |
| SUB-02 | **Unscheduled subtasks.** An entry can have `date: null`. Pressing **Enter** in a sub-row's label field, or **Add subtask** in the row menu, creates a new unscheduled subtask under the task with the default duration (DATA-09) and puts its label field in edit mode. Unscheduled subtasks always show in the list (whatever week is displayed), never on the calendar, and are skipped by week copy/move. Dragging one to the calendar schedules it (DROP-05). Sub-rows are listed by subtask order: displayed-week entries and unscheduled entries. A subtask just created this way that is left with an empty label (Enter or Esc) is removed again, so repeated Enter never piles up empty rows (decided in M9). |
| SUB-03 | **Status of an unscheduled subtask:** Done if ticked; Deferred if the task is actively deferred; In progress if manually started (EVT-03 allows Start on unscheduled entries); otherwise **Backlog**. A task whose not-done entries are all unscheduled is Backlog, not Planned (STATUS-12). |
| SUB-04 | **Subtask estimate.** Each subtask's duration is editable from its sub-row (estimate presets, LIST-16). When a task has entries, its estimate chip shows the **sum** of its entries' durations (derived, e.g. `Σ 3h`); `task.estimatedMinutes` is kept only as the default duration for new blocks. |
| SUB-05 | **Auto-complete** is the existing rule: all subtasks Done → task Done; unticking any subtask reopens it (STATUS-12, EVT-02). The progress chip (LIST-03/04) is the per-task `2/3` counter. |
| SUB-06 | **Subtask weight (optional).** A subtask can say how much of its task it is, in `entry.weight` (whole number 1–100, `null` = not set). Set from the sub-row's weight chip or the block popover: quick picks **25 %**, **50 %**, **75 %**, or free input; clearing sets `null`. Weights are copied with the block (CAL-18). |
| SUB-07 | **Effective weights.** If no subtask of a task has a weight, the feature is off for that task (only the `2/3` count, SUB-05). If at least one has a weight: subtasks without a weight share the remainder `max(0, 100 − sum of set weights)` equally. If set weights already total 100 or more, unweighted subtasks count as 0. |
| SUB-08 | **Weighted progress bar.** When weights are on for a task, a thin progress bar sits under the task's card row showing `done weight / total effective weight` as a percentage (e.g. `65 %`), so it always reaches 100 % when every subtask is Done. The bar uses the In progress colour, Done colour at 100 %. |
| SUB-09 | **Weights not adding up.** If the effective total is not 100 (set weights over 100, or under 100 with no unweighted subtask to take the rest), the bar still works (it is normalised as in SUB-08) and a small warning chip shows `Weights: 120 %` with a tooltip. Nothing is blocked. |
| SUB-10 | Weighted progress is derived, never stored (DATA-03), computed by a pure function with tests. It does not change task status (STATUS-12). |

### 20.3 Completion feedback

| ID | Rule |
|---|---|
| FX-01 | **Completion fill (revised in M7.5, replaces the electric power-down effect).** When the user completes a task, sub-row or block, the element fills once from its leading edge in the Done colour (green, COLOR-02) and the fill dissolves into the resting Done tint: one calm movement, `--duration-fx` (620 ms), no sparks, flicker or bounce. The checkbox tick springs in (MOTION-16). Colours stay those of COLOR-02. |
| FX-02 | Built with CSS only (a `::after` layer animating `transform` and `opacity`; no new dependency). It never blocks input and never delays the data write; the write happens first, the effect is decoration (`playCompletionFx` in `src/motion.ts`). |
| FX-03 | It plays only for a direct user completion (checkbox, status menu, block menu). Bulk effects (EVT-07, import, undo/redo, multi-tab rehydrate) do not animate. Completing a task plays on its card only; ticking a block plays on that block and its sub-row together, since both show the same item. Reopening does not animate beyond the colour change. |
| FX-04 | `prefers-reduced-motion: reduce` → no sweep, only a `--duration-fast` fade of the fill. |

### 20.4 Priority when creating a task (decided in M10)

Priority already exists on every task (`task.priority`, LIST-15) but could only be set after the task was created, through its chip or Details. From M10 it is set in the same place as the category.

| ID | Rule |
|---|---|
| PRIO-01 | **Quick add priority picker.** The quick add row (LIST-13) has a priority picker between the category picker and **Add**: title · category · priority · Add. It offers the same values as LIST-15 (None, Low, Medium, High, Very high) and uses the same flag icon and colours as the priority chip (LIST-03). With None it is a quiet flag icon (`fg-4`, tooltip and `aria-label` "Priority for the new task"); with a value it shows the coloured flag and a short label (`Low`, `Med`, `High`, `V. high`). The chosen value is given to every task created from the row and stays selected after Enter, like the category; it persists on the device as `quickAddPriority` (DATA-12). |
| PRIO-02 | **Keyboard.** The picker is reachable with Tab from the title field and opens with Enter or Space; ↑ ↓ choose, Enter confirms, Esc closes without change and returns focus. Pressing Enter in the title field still creates the task at once. |
| PRIO-03 | **Same form everywhere.** In the Details popover (LIST-14) the priority field sits on the same row as the category field, with the same picker. The priority chip popover is unchanged. |
| PRIO-04 | **Data.** No schema change and no migration: `task.priority` exists since schemaVersion 1, and tasks created before M10 keep their value (usually `null` = None). Export and import are unchanged. Creating a task with a category and a priority is one undo step (UNDO-01). |
| PRIO-05 | **Sort and filter.** A new task with a priority is immediately subject to Sort by Priority (LIST-09) and the priority filter (LIST-12). If the list is sorted by Priority, the new task appears in its sorted place (MOTION-12 glide) instead of at the top; if an active filter hides it, a toast says "Task added, hidden by filters · Clear filters". The order number (ORDER-01) still comes from the global manual order, where a new task is first (LIST-13). |

### 20.5 Responsive layout (decided in M10)

Goal: nothing is cut off, overlaps or pushes the page sideways, at any window size the app supports. This tightens LAYOUT-04; the tablet 3-day and phone 1-day views stay in v1.1.

| ID | Rule |
|---|---|
| RESP-01 | **No page overflow.** From 360 px to 2560 px wide, and from 560 px high, the page itself never scrolls horizontally (`document.documentElement.scrollWidth <= innerWidth`). The only horizontal scroll allowed is inside the calendar's day area (RESP-05). No control, text or chip overlaps another or is clipped without an ellipsis. |
| RESP-02 | **Container queries, not only viewport breakpoints.** Panels size their content with CSS container queries (Tailwind v4 `@container`), because hiding the list (LAYOUT-07) or stacking (LAYOUT-04) changes their width independently of the window. Width thresholds live in `src/config.ts` (CONFIG-01) or as Tailwind container sizes, not as ad-hoc numbers in components. |
| RESP-03 | **Top bar stays one row** with a fixed height. When it runs out of room it gives way in this order: (1) "Copy week to next", Export JSON, Import JSON and Show details become icon-only buttons with `aria-label` and tooltip; (2) the date range shortens (`7–13 Dec 2026` → `7–13 Dec`); (3) Grid, Show details, Copy week to next, Export and Import move into the `⋯` app menu as items with their shortcuts. Week navigation (← → Today), the list toggle, the theme switch and the `⋯` menu are always visible. |
| RESP-04 | **Task list.** Task titles wrap to at most 2 lines, then end with an ellipsis (full title in a tooltip and the Details popover). The chips line (LIST-03) wraps onto further lines instead of overflowing; a category or tag chip truncates its name at a max width with an ellipsis. Hover controls (LOOK-04) reserve their space, so they never cover the title. Sub-row labels truncate first; the date and time part stays readable. The quick add row (title, category, priority, Add) keeps the title field at least 120 px wide: when narrower, the category and priority pickers become icon-only (dot / flag) and Add becomes a `+` icon button. |
| RESP-05 | **Calendar.** Day columns have a minimum width (`CAL_MIN_DAY_WIDTH`, about 96 px, in `src/config.ts`). Below 7 × that width the day area scrolls horizontally inside the calendar panel, with the time column and the day headers / All-Day area staying in place (sticky). A block's content follows its width as well as its height (CAL-08): a narrow block shows its title only, truncated, with full details in the tooltip; icons (warning, hover `×` and checkbox) never push the title out. |
| RESP-06 | **Toolbars and headers** (list toolbar, Tasks / Completed tabs, All / Today scope, progress header) wrap to a second line or collapse their least used controls into a **View options** menu when they do not fit; the search field shrinks to a minimum of 120 px before anything else wraps. |
| RESP-07 | **Overlays fit the window.** Popovers, menus, dialogs and drawers are never larger than the window: at most `100vw − 16 px` wide and `100dvh − 16 px` high, with their content scrolling inside. Radix popovers and menus use 8 px collision padding and flip or shift to stay on screen. Under 640 px wide, dialogs use the full width minus 8 px margins and the Archive drawer takes the full width. |
| RESP-08 | **Checked widths.** The layout is verified at 390, 768, 1024, 1280, 1440 and 1920 px wide (and at 200 % zoom, A11Y-03), in light and dark, with sample data plus a task with a very long title, many tags and a long category name. |

Implementation values (decided in M10): the top bar becomes icon-only below 1280 px, shortens the date below 820 px, folds into the `⋯` menu below 720 px and hides the app name (the logo stays) below 480 px (`topBar*` in `src/config.ts`). The list toolbar folds Sort and the view toggle into **View options** when the list panel is narrower than 24rem (Tailwind `@sm` container). The quick add row turns icon-only below a 28rem row (`@md`). A calendar block narrower than 6rem shows only its title on one line. A new task hidden by the search (not only by filters) gets the same PRIO-05 toast; **Clear filters** clears both.

### 20.6 Resizable windows (decided in M10)

| ID | Rule |
|---|---|
| RESIZE-01 | **Which windows.** These can be resized by the user: the task **Details** popover (LIST-14), the **block popover** (CAL-11), **Manage categories** (LAYOUT-05), the **Archive** drawer (LIST-23) and **Keyboard shortcuts** (KEY-08). Small single-purpose overlays (menus, tooltips, chip popovers, Schedule…, Defer…, confirmations) keep a fixed size. |
| RESIZE-02 | **How.** A popover or dialog has a resize grip in its bottom-right corner (a small diagonal-lines icon, shown on hover and keyboard focus, always on touch screens); the right-side Archive drawer resizes from its left edge (width only). Dragging changes width and height together; a popover keeps the corner nearest its anchor fixed and grows away from it, a centred dialog stays centred. Double-clicking the grip restores the default size. |
| RESIZE-03 | **Limits.** Minimum size is the window's default size (so nothing becomes too small to use); maximum is the window minus 16 px on each side (RESP-07). Content reflows with the size: lists and the notes field grow, the notes field fills extra height. |
| RESIZE-04 | **Remembered per window.** The last size of each window kind is stored on the device in the UI store as `windowSizes` (`{ details?, blockPopover?, categories?, archive?, shortcuts? }`, each `{ width, height }` in px; default `{}` = default sizes; never exported, DATA-01). On open the stored size is clamped to the current window (RESIZE-03). |
| RESIZE-05 | **Implementation.** Dedicated pointer handlers with pointer capture, like block resize (CAL-13), and no new dependency; CSS `resize` is not used. Resizing is 1:1 with the pointer, with no transition (MOTION-02, MOTION-11). Esc during a resize returns to the size before the drag and does not close the window. A resize is a UI change, not a data mutation, so it is not in the undo history. |
| RESIZE-06 | **Keyboard and accessibility.** The grip is a focusable button (`aria-label` "Resize window"); ← → ↑ ↓ change the size by 16 px (Shift: 64 px), Home restores the default size. Focus stays inside the window (A11Y-02). |
| RESIZE-07 | **Narrow windows.** Under 640 px wide, resizing is off and the windows follow RESP-07. |

Implementation values (decided in M10): default sizes are Details 320 × 480, block popover 288 × 240, Manage categories 448 × 360, Archive 448 wide and Keyboard shortcuts 448 × 420 px (`windowDefaults` in `src/config.ts`). A window whose natural height is below its default height keeps that natural height as its minimum, so it never jumps taller when grabbed. A popover's grip sits on the corner away from its anchor (it moves when the popover flips side), and a popover also stays within the room Radix measures on its side of the anchor.

### 20.7 Light mobile experience (decided in M11)

Goal: the app is comfortable on a phone without becoming a separate mobile app. Keep it light: the common paths work well by touch, rare edge cases are not chased. This replaces the v1.1 "Tablet (3-day) and phone (1-day + tabs) layouts, touch drag" item and revises DROP-11 and LAYOUT-04 for phones.

| ID | Rule |
|---|---|
| MOB-01 | **When.** The phone layout applies when the window is narrower than 640 px (`phoneMaxWidth` in `src/config.ts`, the same limit as RESIZE-07). Touch behaviour (MOB-05…08) follows the input, not the width: it applies wherever `pointer: coarse` / `pointerType === "touch"`, including tablets. From 640 px up the M10 layout (LAYOUT-04, RESP-*) is unchanged. |
| MOB-02 | **One column with tabs.** On a phone the list and the calendar are not stacked: a bottom tab bar with two tabs, **Tasks** and **Calendar**, shows one panel at a time and stays above the safe area (MOB-11). The chosen tab persists on the device (`mobileTab`, `'tasks'` \| `'calendar'`, default `'calendar'`, DATA-12). The list toggle (LAYOUT-07) is hidden on phones; switching tabs uses a short cross-fade (MOTION-*, none under reduced motion). |
| MOB-03 | **Calendar shows 1–3 days.** On a phone the calendar shows `clamp(1, floor(dayAreaWidth / CAL_MIN_DAY_WIDTH), 3)` day columns at a time (1 on a 360–390 px phone in portrait). The full week is still rendered and the day area scrolls sideways with scroll snap per day; the time column and the All-Day area stay sticky (RESP-05). On open it scrolls to today if today is in the displayed week, else to Monday. The day headers act as a compact week strip: tapping a day scrolls to it. Week navigation (← → Today) is unchanged. |
| MOB-04 | **Scheduling a task from the phone list.** Because the list and calendar are on separate tabs, a task is scheduled from the Tasks tab with **Schedule…** (LIST-20), which on a phone opens as a bottom sheet (MOB-09) and defaults to today (or the day last shown on the Calendar tab) at the next free hour. Dragging from the list to the calendar is not needed on phones. On tablets with both panels visible, list → calendar drag works by touch (MOB-05). |
| MOB-05 | **Touch drag (revises DROP-11).** Touch drags are enabled with a long press: dnd-kit `TouchSensor` (or the pointer sensor for `pointerType === "touch"`) with `activationConstraint: { delay: 300, tolerance: 8 }` (`touchDragDelayMs`, `touchDragTolerancePx` in `src/config.ts`). A finger that moves more than the tolerance before the delay scrolls normally, so scrolling and dragging never fight. The dragged item lifts (MOTION lift) and a short haptic tick is sent where `navigator.vibrate` exists. Mouse behaviour stays DROP-03 (`distance: 5`, primary button). Works for: list reorder, sub-row reorder, moving a block, moving a block to another day by dragging to the screen edge (auto-scroll of the day area). |
| MOB-06 | **Touch resize.** A block's bottom resize handle (CAL-13) gets a 44 px tall touch hit area (MOB-08) that extends below the block; resizing by touch starts at once on that handle (no long press) and blocks page scrolling while active (`touch-action: none` on the handle only). |
| MOB-07 | **No hover on touch.** Every control that appears on hover has a touch path: hover-only controls (LOOK-04, MOTION-14, the RESIZE-02 grip) are always visible on `hover: none`. The right-click context menus of blocks and the Alt-drag copy (DROP-*) have no touch gesture; the block popover (CAL-11, opened by a tap) and the `⋯` menus offer the same actions (Duplicate, Copy to…, Delete, Status). Tooltips do not open on tap; anything a tooltip says is also reachable from a tap (popover or `aria-label`). |
| MOB-08 | **Touch targets.** On coarse pointers every interactive element has a hit area of at least 44 × 44 px (WCAG 2.5.5 / Apple HIG). The visible control may stay smaller; the extra area comes from padding or an invisible `::before` extension, without overlapping a neighbouring target. Checkbox, chips, sub-row controls, week navigation, tab bar, menu items and the quick add buttons are covered. |
| MOB-09 | **Windows on a phone.** Under 640 px: the Details popover (LIST-14), the block popover (CAL-11), Schedule… and the chip pickers open as **bottom sheets** (full width, rounded top corners, max `90dvh`, content scrolls inside, drag-down or tap on the backdrop closes); Manage categories, Archive and Keyboard shortcuts open **full screen** with a close button in the header. Nothing is resizable on a phone (RESIZE-07). Menus stay menus (RESP-07). Built on the existing Radix primitives with CSS, no new dependency. |
| MOB-10 | **Top bar on a phone.** One row (RESP-03 order, `⋯` menu holds the rest). Week navigation and the date range stay visible; the date range uses the short form. |
| MOB-11 | **Safe areas.** `viewport-fit=cover` in the viewport meta; the top bar, the bottom tab bar, bottom sheets and toasts pad with `env(safe-area-inset-*)`, so nothing sits under the notch, the home indicator or rounded corners, in portrait and landscape. |
| MOB-12 | **On-screen keyboard.** Layout heights use `dvh`, not `vh`. The viewport meta has `interactive-widget=resizes-content`; where that is not supported (iOS Safari), the focused field is kept visible with `scrollIntoView({ block: 'nearest' })` after `visualViewport` resizes. A bottom sheet with a text field moves up with the keyboard; the tab bar hides while the keyboard is open. |
| MOB-13 | **No zoom on focus (iOS).** Every text input, textarea and select has a computed font size of at least 16 px on coarse pointers, so iOS Safari does not zoom in when it is focused. Pinch zoom stays allowed: the viewport meta never sets `maximum-scale` or `user-scalable=no` (A11Y). |
| MOB-14 | **Checked on.** Playwright projects with device emulation (`iPhone 13` / WebKit and `Pixel 7` / Chromium, `hasTouch`) plus a manual check on at least one real phone (iOS Safari or Android Chrome), listed in the PR. Edge cases outside the common paths (multi-finger gestures, very small landscape phones under 560 px high, split-screen on tablets) are not in scope. |
| MOB-15 | **Best on a desktop (decided after M12).** Blockweek is desktop-first; the phone layout is a lighter view. On a phone (MOB-01) an info banner under the top bar says so and points to **Schedule…** (MOB-04): "Best on a desktop. On a phone, plan tasks with Schedule… in their menu." It has a close button; closing it is remembered on the device (`desktopHintDismissed`, default `false`, DATA-12). One info banner at a time on a phone: the hint waits while the tour is open (TOUR-01), and the sample banner (SHOW-02) waits while the hint is shown. Never shown from 640 px up. |

Implementation values (decided in M11): with `CAL_MIN_DAY_WIDTH` (96 px) the MOB-03 formula gives 3 days on a 360–390 px phone, so the phone uses its own minimum day width, `phoneMinDayWidth: 180` (and `phoneMaxDays: 3`): 1 day at 360–390 px, 2 at 412–539 px, 3 in landscape. On a phone Schedule… starts at the next free full hour (today after the current hour, other days from `initialScrollHour`) and falls back to All day when nothing fits. Bottom sheets close with a tap on the backdrop (no drag-down gesture). On touch screens a popover does not focus its first field on open, so the keyboard opens only on a tap. The 44 px hit areas come from a `pointer: coarse` minimum size on controls; checkboxes keep their look and get an invisible 44 px extension with margins.

### 20.8 Release preparation (decided in M12)

Goal: the app can be shown to other people as a finished portfolio project: it explains itself on first open, looks right when its link is shared, speaks English and Turkish, and has its own logo. Blockweek stays a weekly planner: calendar sync, recurring tasks and notifications are out of scope (section 19). The live address stays the GitHub Pages URL; there is no custom domain. The indigo accent and every existing colour stay as they are.

#### First open and sample data

| ID | Rule |
|---|---|
| SHOW-01 | **First open shows the app working (extends IO-09).** The sample data shows the main ideas at a glance in the current week: 3 categories, 6–8 tasks with mixed priorities and statuses (one In progress, one Done with the completion look, one Deferred, one Backlog), a task with labelled and weighted subtasks (SUB-*), blocks spread over several days, and one All-Day item. It is seeded in the active language (I18N-05) and is never re-translated afterwards. *Decided in M12:* the week of a student with an exam and a side project: categories School, Side project, Personal; "Study for the Algorithms final" (Very high, labelled subtasks Graphs 40 % / Dynamic programming 40 % / Past exams 20 % on Mon, Wed, Thu, the first always ticked, so it is In progress), "Algorithms final" (All-Day on Friday), "Add dark mode to my side project" (two evening blocks and an unscheduled "Polish and ship" subtask, so it stays In progress late in the week), "Update my portfolio site" (Backlog), "Send the internship application" (Done), "Gym", "Tidy my room" (Deferred) and "Plan next week" (Sunday evening). Blocks of a deferred task are not auto-ticked. The texts live in `src/i18n` (`sample.*`). |
| SHOW-02 | **"Start with my own data".** The sample banner reads "This is sample data. Your data stays only in this browser." with two actions: **Start with my own data** (primary: clears every `isSample` item, dismisses the banner and focuses quick add, one undoable step with an Undo toast) and **Keep exploring** (hides the banner like IO-10). The `⋯` menu item from IO-09 stays. Real tasks added before clearing are kept (only `isSample` items go). |
| SHOW-03 | **Privacy note in the app.** The `⋯` menu has **About Blockweek**: a small dialog with the logo, version, one-line description, the privacy note ("Your data stays only in this browser. No account, no server, no tracking. Clearing your browser data deletes it, so export a backup now and then."), the GitHub link and the MIT licence. The same privacy sentence is in the README. The app sets no cookies and loads no analytics or third-party scripts. |

#### README and demo

| ID | Rule |
|---|---|
| SHOW-04 | **README (revises REL-01).** English, in this order: name + logo + one-line pitch; live demo link; hero screenshot; **Why I built it** (short, first person, from the "Why" notes in ROADMAP.md, for the owner to review); **Features** (short bullets with one screenshot or GIF per main idea: task ↔ blocks, drag to plan, status colours, subtasks and order, light/dark, phone layout, TR/EN); **Privacy** (SHOW-03); **Technical decisions** (local-first with no backend, pure domain logic with rule-ID tests, derived state never stored, dnd-kit choice, Zustand with versioned migrations, spec-driven milestones with Claude Code: links to SPEC.md and ROADMAP.md); keyboard shortcuts; local setup; multi-tab note (IO-11); licence. No roadmap of future features (the project is finished by design). A short Turkish summary sits at the end under **Türkçe**. |
| SHOW-05 | **Screenshots are reproducible.** A Playwright script (`npm run media`, not part of CI) opens the app with a fixed clock and the sample data and saves the README images to `docs/media/`: desktop 1440 × 900 light and dark, phone 390 × 844, and one feature crop per Features bullet. Images are PNG, optimised, each under ~300 KB. |
| SHOW-06 | **Demo scene.** The same script has a `demo` scenario that records a video (Playwright `recordVideo`, 1280 × 800, about 20–30 s) with a fixed clock: add a task with category and priority → drag it to the calendar → resize the block → tick it (completion fill) → open the Tasks/Completed tabs → switch to dark → switch to Türkçe. Pointer movements are slowed so they read on video. Converting the video to a GIF for the README is a manual step (ffmpeg is not a project dependency); the GIF is under ~5 MB. |

#### Link preview

| ID | Rule |
|---|---|
| SHOW-07 | **Meta tags.** `index.html` has a description and Open Graph / Twitter tags: `og:title` "Blockweek", `og:description` (one English sentence: weekly planner where a task becomes many calendar blocks, data stays in the browser), `og:type` `website`, `og:url` and `og:image` as absolute GitHub Pages URLs (crawlers need absolute URLs), `og:image:width` 1200, `og:image:height` 630, `og:image:alt`, `og:locale` `en_GB` with `og:locale:alternate` `tr_TR`, `twitter:card` `summary_large_image`, plus `theme-color` for light and dark and `apple-touch-icon`. Tags are static English (crawlers do not run JavaScript). The page URL comes from one constant (`siteUrl` in `src/config.ts` and a Vite `%SITE_URL%` replacement), so a later domain change is one edit. |
| SHOW-08 | **Social preview image.** `public/og-image.png`, 1200 × 630, under ~300 KB: the logo and "Blockweek" with the one-line pitch on the left, a cropped screenshot of the week on the right, on the dark canvas colour with the indigo accent. It is generated from `public/og-image.svg` (plus a screenshot) by the SHOW-05 script, so it can be redrawn. The same image is set as the repository's social preview on GitHub (manual step, listed in the PR). |

#### Languages

| ID | Rule |
|---|---|
| I18N-01 | **English and Turkish (revises PROD-05).** The UI is available in English and Turkish. Code, comments, commits, SPEC, ROADMAP and the README (SHOW-04) stay English. No i18n library: a small typed module in `src/i18n/` (no new dependency, CLAUDE.md rule 8). |
| I18N-02 | **All UI text in translation files.** Every user-visible string (labels, `aria-label`s, tooltips, toasts, menus, dialogs, empty states, banners, errors, the keyboard shortcuts dialog, the document `<title>`) lives in `src/i18n/en.ts`; `src/i18n/tr.ts` is typed as the same shape (`satisfies Messages`), so a missing or extra key fails the typecheck. Components get text through a `t('key', params)` helper / `useT()` hook; no string literals for UI text in components (checked with a lint rule or a unit test that scans `src/components`). Interpolation uses named params (`{count}`); plurals use `Intl.PluralRules` with `one` / `other` forms. |
| I18N-03 | **Default language.** The stored choice wins; otherwise the first entry of `navigator.languages` whose primary subtag is `tr` or `en` decides; otherwise English. The choice persists on the device as `language` (`'en'` \| `'tr'` \| `null`, default `null` = follow the browser, DATA-12). `<html lang>` follows the active language, set before the first paint by the THEME-05 inline script. |
| I18N-04 | **Language switch.** The `⋯` app menu has **Language** with **English** and **Türkçe** (each name in its own language, the current one checked). Switching applies at once, without a reload and without changing any data. *Decided in M12:* the app tree re-renders in the new language (it is keyed by the language), so open menus and popovers close; data and the undo history are untouched. Durations typed in Turkish (`1 sa 30 dk`) are accepted by the LIST-16 parser. |
| I18N-05 | **Dates and numbers (revises FMT-01, CONFIG-01 `locale`).** date-fns uses `enGB` or `tr` to match the active language; the week still starts on Monday and time stays 24-hour in both. Formats keep the FMT-02 shapes in each language (`Pzt 19 Eki`, `19–25 Eki 2026`); durations use `15 dk`, `1 sa`, `1 sa 30 dk` in Turkish. Percentages use `Intl.NumberFormat` (`%65` in Turkish). Turkish upper/lower case uses `toLocaleUpperCase('tr')` (İ/ı). |
| I18N-06 | **User data is never translated.** Task titles, labels, notes, tags and category names stay as typed. Only sample data is created in the active language (SHOW-01). Export and import files are language-independent. Keyboard shortcuts keep the same keys in both languages. |
| I18N-07 | **Turkish terms.** One term per concept, used everywhere: Task = Görev, Subtask = Alt görev, Block = Blok, Category = Kategori, Priority = Öncelik, Due date = Son tarih, Backlog = Beklemede, Planned = Planlandı, In progress = Sürüyor, Done = Tamamlandı, Overdue = Gecikti, Deferred = Ertelendi, Archive = Arşiv, Completed (tab) = Tamamlananlar, Export / Import = Dışa aktar / İçe aktar, Undo = Geri al, Week = Hafta, Today = Bugün, All-Day = Tüm gün. The owner reviews the Turkish texts in the PR. |
| I18N-08 | **Layout holds in both languages.** Turkish strings are often longer; the RESP-08 widths and the phone layout (MOB-*) are checked in Turkish too, and nothing overflows (RESP-01). |

#### Logo

| ID | Rule |
|---|---|
| LOGO-01 | **The "stairs" mark (revises LAYOUT-01; drawing chosen by the owner in M12).** Blockweek's own logo replaces the lucide `CalendarRange` icon: one thick zigzag line climbing like a staircase from bottom left to top right, right–up–right–up–right–up, three steps (a week getting built step by step). One colour, square corners, no text inside. Source path on the 16 × 16 grid: `M1 14.5H5.5V10.5H9.5V6.5H13.5V1`, stroke 3, miter joins. It is our own drawing, MIT like the rest of the repo; the lucide attribution comment goes away from the favicon. |
| LOGO-02 | **Legible at 16 px.** Drawn on a 16 × 16 grid with whole-pixel edges (a 3 px stroke centred on half pixels), 4 px treads and risers, so each step still reads in a 16 px browser tab and in the 20 px top bar. |
| LOGO-03 | **Colour.** In the app the logo uses the accent token (indigo-400 in dark, indigo-600 in light, THEME-02) via `currentColor`. The favicon uses indigo-500 (`#6366F1`), which reads on both light and dark browser tabs. No new colour is introduced. |
| LOGO-04 | **Files.** `src/components/Logo.tsx` (inline SVG, `currentColor`, `aria-hidden` next to the app name), `public/favicon.svg`, `public/apple-touch-icon.png` (180 × 180, logo on the canvas colour with padding), `public/logo.svg` (for the README and SHOW-08), and the mark inside `public/og-image.svg`. All are generated from or match one source SVG path. |

#### Optional (only if time is left)

These are optional parts of M12. If they are left out, the milestone is still done; they are not carried to a later milestone.

| ID | Rule |
|---|---|
| PWA-01 | **Works offline (optional).** A `manifest.webmanifest` (name, short name, `start_url` and `scope` `/blockweek/`, `display: standalone`, theme and background colours, icons 192 / 512 and maskable, from LOGO-04) and a small hand-written service worker that precaches the built app shell and serves it cache-first, so the app opens without a network after one visit. No new dependency without asking first (a Vite PWA plugin would be one). *Not built in M12 (owner's decision).* |
| PWA-02 | **Updates.** When a new build is deployed, the service worker waits; the app shows a toast "A new version is available · Reload". The service worker never caches or touches localStorage data. |
| TOUR-01 | **First-use tour (optional).** On the first open, after the sample data is shown, a 3-step guide in small anchored popovers: (1) "Write a task here" at quick add; (2) "Drag it onto the week to plan it" at the calendar (on a phone: "Tap Schedule… to plan it"); (3) "Tick a block when it's done. Everything stays in your browser." at a sample block. Next / Skip on every step, Esc skips. It is shown once (`tourDone`, default `false`, DATA-12) and can be replayed from the `⋯` menu (**Show tour**). Translated (I18N-02), reduced motion respected, no new dependency. *Decided in M12:* it opens on its own only while sample data exists (the first open), so people upgrading with their own data are not interrupted; **Show tour** replays it at any time. On a phone, steps 1–2 bring the Tasks tab forward and step 3 the Calendar tab, and step 2 reads "Tap Schedule… in a task's menu to plan it". A step whose target is missing shows its card at the bottom centre. |
