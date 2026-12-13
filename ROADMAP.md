# Blockweek — Roadmap (v1)

Derived from `SPEC.md`. On conflict, `SPEC.md` wins.

Each milestone is one Claude Code session, one branch and one PR. A milestone is done when its **Done when** list is true and CI is green. Start each session by pasting the milestone's prompt.

| Milestone | Branch           | Summary                                                        |
| --------- | ---------------- | -------------------------------------------------------------- |
| M0        | `m0-scaffold`    | Project scaffold, tooling, CI, GitHub Pages deploy             |
| M1        | `m1-domain`      | Data model, stores, pure logic, unit tests                     |
| M2        | `m2-task-list`   | Left panel: task list                                          |
| M3        | `m3-calendar`    | Right panel: calendar (no drag yet)                            |
| M4a       | `m4a-dnd-core`   | Drag list→calendar, move, resize                               |
| M4b       | `m4b-dnd-extras` | Alt-copy, week copy/move, context menu, Playwright             |
| M4c       | `m4c-motion` | Motion and polish: soft macOS-like transitions, reduced motion |
| M5        | `m5-data-safety` | Import/export, backups, sample data, multi-tab, storage errors |
| M6        | `m6-polish`      | Empty states, a11y, responsive stacking, README, release       |
| M7        | `m7-prerelease-features` | Status menu, own categories in place, readable blocks + Show details, hideable list, shortcuts dialog, favicon (rules marked "decided in M7" in SPEC.md) |
| M8        | `m8-fluid-motion`        | Softer timings, items glide in place (FLIP), calendar block glides, All-Day growth, banner and view transitions (MOTION-12 … MOTION-14, rules marked "decided in M8" in SPEC.md) |
| M7.5      | `m7-5-ui-light-mode`       | UI pass in the spirit of macOS (borderless surfaces, spacing, hierarchy, system font), light mode with one-click switch, spring motion, completion fill (sections 13.1–13.3, FX-01…04) |
| M9        | `m9-labels-order-subtasks` | Subtask labels, execution order (1, 2, 1.1, 1.2), unscheduled subtasks, weights, Completed tab (v1.2, section 20.1–20.2) |
| M10       | `m10-priority-responsive`  | Priority picker when creating a task, responsive layout without overflow, resizable windows (v1.2, section 20.4–20.6) |
| M11       | `m11-mobile-light`         | Light mobile experience: phone tabs, 1–3 day calendar, touch drag, 44 px targets, bottom sheets, safe areas, keyboard (section 20.7) |
| M12       | `m12-release-prep`         | Release preparation: README and demo media, sample data first open, privacy note, link preview, TR/EN, own logo; optional offline and tour (section 20.8). Last planned milestone |

---

## M0 — Scaffold

**Scope:** TECH-01…19, REL-02 (files only).

**Done when**

- Vite + React + TS strict app renders "Blockweek" on a dark background with Geist fonts.
- Tailwind v4, ESLint flat config, Prettier (+ tailwind plugin), Vitest with one passing test.
- `.nvmrc`, `engines`, `package-lock.json`, `"private": true`, MIT `LICENSE`, `src/config.ts` (CONFIG-01).
- GitHub Actions: CI (lint, typecheck, test, build) and Pages deploy from `main`. The deployed URL loads with correct asset paths.
- Dependabot config (monthly, npm + actions).
- dnd-kit API choice checked and written into SPEC.md as TECH-03a; DROP-03 (primary-button-only drag) verified for that version.

**Prompt**

```
Read CLAUDE.md and SPEC.md (sections 0, 1, 15, 18). Implement milestone M0 from ROADMAP.md on branch m0-scaffold.

1. Scaffold a Vite + React + TypeScript (strict) app with the tooling in TECH-01..19. Install current stable versions; lock them with package-lock.json; pin Node LTS in .nvmrc and engines.
2. Check the current stable dnd-kit release. Decide between classic @dnd-kit/core + @dnd-kit/sortable and the newer API, explain the choice in 3-4 lines, and add it to SPEC.md as TECH-03a. Confirm whether only the primary mouse button starts a drag (DROP-03).
3. Add src/config.ts exactly as CONFIG-01.
4. Add CI and GitHub Pages deploy workflows (TECH-17, TECH-18) and Dependabot (TECH-19).
5. Render a minimal dark page with the Blockweek name using Geist (TECH-12).

Don't build any features yet. Finish with lint, typecheck, test and build passing, then open a PR.
```

---

## M1 — Domain logic

**Scope:** DATA-_, TIME-_, STATUS-_, EVT-_, SYNC-_, DROP-02/04/06/07/08/09 placement functions, CAL-05, CAL-07, WEEK-_, UNDO-*, TEST-01/02. No UI beyond what already exists.

**Done when**

- Types and Zod schemas for both stores; migration framework with a v1 baseline.
- Date helpers with DST tests.
- `blockStatus`, `taskStatus`, progress, actual-time sum.
- Store actions for every EVT-* and SYNC-* operation, CRUD for tasks/entries/categories, fractional ordering.
- Pure placement functions: `snapMinute`, drop placement for grid on/off, overflow pull-back, resize clamp.
- Overlap layout, chip ordering, copy/move week with duplicate check, move to today.
- Snapshot undo/redo (20 steps) wired into the data store.
- Clock store (TIME-01).
- Unit tests named with rule IDs for everything in TEST-02.

**Prompt**

```
Read CLAUDE.md and SPEC.md sections 2, 3, 4, 5, 7.3, 8, 9 and 17. Implement milestone M1 from ROADMAP.md on branch m1-domain.

Build only pure logic and stores, no UI:
- src/domain: types, Zod schemas, migrations, date helpers (TIME-03), blockStatus/taskStatus (STATUS-*), event operations (EVT-*, SYNC-*), drop placement and snapping (DROP-02, 04, 06-09), overlap layout (CAL-05), chip order (CAL-07), week copy/move (WEEK-*), move to today (EVT-12).
- src/store: data store (persisted to blockweek:data), ui store (blockweek:ui), clock store (TIME-01), snapshot undo/redo (UNDO-*).

Every function that needs the current time takes `now` as a parameter. Write Vitest tests first or alongside, named with rule IDs, covering all of TEST-02 including DST weeks. If any rule is ambiguous, stop and ask me before choosing. Finish with all checks green and open a PR.
```

---

## M2 — Task list

**Scope:** LIST-_, LAYOUT-01 (top bar shell), LAYOUT-02 (menu shell), LAYOUT-03, LAYOUT-05, COLOR-_, FMT-*, KEY-03/04/05 (list-related keys), UNDO-02/05 toasts.

**Done when**

- Two-panel shell with top bar and `⋯` menu (items can be stubs until their milestone).
- Card rows, chips, status badge, sub-rows from entries of the displayed week, `+N wk` badge.
- Quick add, inline title edit, chip popovers, row `⋯` menu, Details popover, Schedule… dialog, Duplicate, Defer/Undefer, Archive, Delete with confirm.
- Sort, search, filters, flat/grouped view, Completed section, Archive drawer, Manage categories.
- Reorder by drag in flat manual mode (LIST-10), keyboard reorder.
- Undo toasts via sonner; `mod+Z` / `mod+Shift+Z`.

**Prompt**

```
Read CLAUDE.md and SPEC.md sections 6, 12, 13, 14, 11 and 9. Implement milestone M2 from ROADMAP.md on branch m2-task-list.

Build the app shell (top bar, ⋯ app menu, 35/65 split) and the full left-panel task list using the M1 stores and domain functions. Don't put business logic in components; if you need new logic, add it to src/domain with tests. Calendar panel can be a placeholder. Drag from list to calendar is M4a; only list reordering (LIST-10) is in this milestone. Finish with all checks green and open a PR.
```

---

## M3 — Calendar

**Scope:** CAL-01…12, CAL-14 (menu UI only, actions that exist), CAL-15, CAL-16, DATA-14, KEY-01/02/03 (calendar keys), PERF-*.

**Done when**

- Week navigation with `?week=` URL param, Today, date range.
- Sticky All-Day area, 24 h grid, scroll to 07:00, now line, today highlight.
- Blocks rendered with status colours, overlap layout, short-block tooltip, due-date warning icon.
- Grid toggle with chip-list mode and correct chip order.
- Block selection, popover, hover `×` and checkbox, Delete/Backspace, Go to task.
- Minute tick re-renders only time-dependent parts.

**Prompt**

```
Read CLAUDE.md and SPEC.md sections 7.1, 7.2, 11, 13, 16 and DATA-14. Implement milestone M3 from ROADMAP.md on branch m3-calendar.

Build the weekly calendar panel without drag and drop and without resize (those are M4a). Use the overlap layout and chip ordering functions from M1. Keep re-renders from the clock tick narrow (PERF-01). Finish with all checks green and open a PR.
```

---

## M4a — Drag and drop core

**Scope:** DROP-01…07, DROP-09…12, CAL-13, KEY-06.

**Done when**

- One DndContext across both panels; droppables per day column and per All-Day cell.
- List task → calendar creates a block (grid on and off), sub-row → calendar moves the block.
- Moving blocks inside the calendar in both grid modes, overflow pull-back.
- Bottom-edge resize with snapping and 24:00 clamp.
- Click vs drag separated (distance 5), right-click never drags.
- List reorder still works alongside calendar drops.

**Prompt**

```
Read CLAUDE.md and SPEC.md section 8, CAL-13 and KEY-06. Implement milestone M4a from ROADMAP.md on branch m4a-dnd-core.

Wire drag and drop using the placement functions from M1 (don't re-implement snapping or placement in components). Use one DndContext for both panels, one droppable per day column plus one per All-Day cell, and compute the minute from pointer y. Implement resize with dedicated pointer handlers, not dnd-kit. Test manually in the browser for each DROP rule and list what you verified in the PR description. Finish with all checks green and open a PR.
```

---

## M4b — Drag extras, week actions, Playwright

**Scope:** DROP-08, CAL-14 (all actions), EVT-12 UI, WEEK-02…06, LAYOUT-01 (Copy week button), TEST-03.

**Done when**

- Alt/Option drop copies.
- Full block right-click menu: Mark done, Start/Stop rules, Move to today, Duplicate, Copy to next week, Move to next week, Convert to all-day, Go to task, Defer/Undefer, Delete.
- "Copy week to next" with counts toast and Undo.
- Playwright configured; the five smoke tests in TEST-03 pass locally and in CI (export/import test can be marked `fixme` until M5).

**Prompt**

```
Read CLAUDE.md and SPEC.md sections 7.2, 7.3, DROP-08, EVT-03/04/12 and TEST-03. Implement milestone M4b from ROADMAP.md on branch m4b-dnd-extras.

Add Alt/Option copy on drop, the complete block context menu, Copy week to next week, Move/Copy to next week, with toasts and undo. Set up Playwright and write the TEST-03 smoke tests; add them to CI. Finish with all checks green and open a PR.
```

---

## M4c — Motion and polish

**Scope:** MOTION-01…11, TECH-13. CSS only (keyframes, transitions, Radix `data-state`, dnd-kit drop animation); no new dependencies.

**Done when**

- Motion tokens (durations, easings) are defined once in `src/index.css` and used everywhere; no ad-hoc durations.
- Popovers, menus, tooltips and dialogs animate in and out (MOTION-03).
- Hover/press transitions on buttons, rows, chips and blocks (MOTION-04).
- Drag overlay lift, drop settle, cancel return, preview fade-in; nothing animates during drag or resize (MOTION-05).
- Checkbox pop, status colour and strikethrough transitions (MOTION-06).
- Sub-rows, groups, Completed section and All-Day area expand/collapse smoothly (MOTION-07).
- Week change cross-fade/slide (MOTION-08) and a smoothly moving now line (MOTION-09).
- With `prefers-reduced-motion: reduce` only short fades remain (MOTION-10), checked in the browser with emulation.
- No dropped frames when dragging on a week with ~50 blocks; PERF-01 still holds.

**Prompt**

```
Read CLAUDE.md and SPEC.md section 13.1 (MOTION-*), TECH-13, section 8 and PERF-*. Implement milestone M4c from ROADMAP.md on branch m4c-motion.

Add the motion tokens to src/index.css and apply them per MOTION-01..11 with CSS only (keyframes, transitions, Radix data-state attributes, dnd-kit dropAnimation). Animate only transform and opacity (plus colours, and grid-template-rows for collapse). Keep drag and resize 1:1 with the pointer. Support prefers-reduced-motion. Don't change behaviour or add dependencies. Check every item in the browser (also with reduced motion emulated) and list what you verified in the PR description. Finish with all checks green and open a PR.
```

---

## M5 — Data safety

**Scope:** IO-*, DATA-15/16/17, LAYOUT-02 items (Clear sample data, Restore pre-import backup), UNDO-04/06.

**Done when**

- Export and import with Zod validation, migration, summary confirm, replace, Undo import, pre-import snapshot and restore.
- Backup reminder banner with snooze.
- Sample data seeding, banner, clear action.
- Multi-tab rehydrate with undo reset.
- Corrupt-data screen and storage-error banner with Export now.
- Export/import Playwright test enabled.

**Prompt**

```
Read CLAUDE.md and SPEC.md section 10, DATA-15..17 and UNDO-04/06. Implement milestone M5 from ROADMAP.md on branch m5-data-safety.

Build import/export, backups, sample data, multi-tab sync and storage error handling. Put validation, migration and summary logic in src/domain with unit tests. Test quota errors by mocking localStorage.setItem in unit tests. Enable the export/import Playwright test. Finish with all checks green and open a PR.
```

---

## M6 — Polish and release

**Scope:** LAYOUT-04, LAYOUT-06, A11Y-*, COLOR-05/07 audit, REL-01.

**Done when**

- All empty states.
- Narrow-window stacking with collapsible panels.
- Accessibility pass: aria-labels, focus rings, contrast check against COLOR-05.
- README with demo GIF, live link, shortcuts, privacy and multi-tab notes, roadmap.
- Version 1.0.0 tagged; live demo updated.

**Prompt**

```
Read CLAUDE.md and SPEC.md sections 12, 13, 16 and 18. Implement milestone M6 from ROADMAP.md on branch m6-polish.

Add empty states, narrow-window stacking, and do an accessibility and contrast pass. Write the README (REL-01). List anything in SPEC.md v1 that is still missing or behaves differently. Finish with all checks green and open a PR.
```

---

## M9 — Subtasks, labels and execution order

**Why:** found in daily use. A task such as "AutoCAD HW" is dropped on the calendar many times and each block needs its own name (HW1, HW2, …). Tasks need a visible "do this first" number that does not reset when something is finished; subtasks are numbered with their task, can be planned before they are scheduled, and can carry a weight so the task shows real progress.

**Scope:** DATA-18, LIST-24, CAL-18, ORDER-01…08, SUB-01…10, LIST-07 / LIST-21 / LIST-22 / STATUS-12 / DATA-12 changes noted in SPEC, DATA-15 (v1→v2 migration), IO-* (old files still import).

**Done when**
- `schemaVersion` 2: `entry.label`, `entry.order`, `entry.weight` added and `entry.date` nullable; tested v1→v2 migration; v1 export files import cleanly.
- Subtask labels: inline rename on sub-rows (`Label · date · time`), Label field in the Schedule… dialog and block popover, **Rename…** in the block menu, label shown on blocks; copies keep the label; search matches labels.
- Order numbers on every task, stable across sort/search/filter and across completion; Next highlight; `2/8 completed` header; All / Today scope with `Today 3/5`.
- Done tasks stay in place for their week, then leave the main list; **Tasks / Completed** tabs replace the v1 Completed section.
- Subtask numbers `1.1`, `1.2` on sub-rows and blocks; sub-row reorder inside a task.
- Unscheduled subtasks: Enter / Add subtask creates one, shown only in the list, drag to calendar schedules it; Backlog rules (SUB-03).
- Per-subtask duration and the `Σ` total chip.
- Subtask weights with 25/50/75 quick picks and free input; weighted progress bar under the task; warning chip when weights don't total 100.
- All label/order/weight edits are undoable (UNDO-01).
- Unit tests for the migration, numbering, unscheduled status, effective weights (none set, some set, over 100, under 100), and label-preserving copies. Playwright: drop a task twice, rename blocks to HW1 and HW2, set 25 % on one, tick it, reload, labels and the bar persist.

**Prompt**
```
Read CLAUDE.md and SPEC.md rules DATA-15, DATA-18, LIST-02, LIST-07, LIST-08, LIST-10, LIST-12, LIST-21..24, CAL-11, CAL-14, CAL-18, STATUS-12, STATUS-13, DROP-05, DROP-12, DATA-12, section 10 and section 20.1-20.2. Implement milestone M9 from ROADMAP.md on branch m9-labels-order-subtasks.

Start in src/domain: the schemaVersion 2 migration, derived order and subtask numbers, status for unscheduled entries, effective weights and weighted progress, week copy/move skipping unscheduled entries and keeping label and weight, all with tests. Add undoable store actions for label, order and weight. Then the UI: subtask labels, number column, Next highlight, progress header, All/Today scope, Tasks/Completed tabs, sub-row numbering and reorder, Add subtask / Enter, per-subtask duration with the sum chip, weight chip with 25/50/75 picks, and the weighted progress bar. Numbers and progress are derived, never stored. This is a large milestone: commit in logical steps. Finish with all checks green and open a PR.
```

---

## M7.5 — UI pass and light mode

**Why:** two people found the UI a little cramped. The aim is the macOS feel of "fewer things that feel finished": more air, fewer lines, one clear focus per item, calm motion, and a light theme next to the dark one. Colours, status hues and the accent stay as they are. Done after M9 (it builds on it), numbered 7.5 because it revisits the M7/M8 look.

**Scope:** THEME-01…05, LOOK-01…05, MOTION-01 / MOTION-04 / MOTION-15 / MOTION-16, FX-01…04, TECH-12, COLOR-01, DATA-12 (`theme`).

**Done when**
- Every neutral colour comes from a theme token; no component uses fixed zinc classes. Light values pass WCAG AA for all text tokens on canvas, surface, fill and status tints.
- A sun/moon button switches light and dark with one click; the first visit follows the system setting live; the choice persists and applies before the first paint (no flash).
- Cards, blocks, chips, toolbar buttons, dialogs and menus are borderless and rounded; spacing follows 4/8/12/16/24; drag handle and `⋯` on task cards show on hover/focus.
- One font family (system font, SF Pro on macOS); Geist packages removed.
- Arrivals and moves use the spring easing; buttons give when pressed; blocks lift on hover; nothing animates continuously.
- Completing a task, sub-row or block plays the completion fill once; bulk changes and undo do not; reduced motion keeps only a short fade.
- Floating layers use a light blur; the top bar stays opaque.
- Unit tests for theme resolution and the stored preference; Playwright: system light → switch to dark → reload stays dark. Lint, typecheck, tests, e2e and build green.

**Prompt**

```
Read CLAUDE.md and SPEC.md sections 12, 13 (13.1–13.3), 20.3 and DATA-12. Implement milestone M7.5 from ROADMAP.md on branch m7-5-ui-light-mode.

Start with the colour tokens and the light/dark switch, then the look (borderless surfaces, spacing, hierarchy, hover controls, system font), then motion (spring easing, press and lift feedback, completion fill), and finally the blur on floating layers. Keep every colour hue as it is. Commit in logical steps. Finish with all checks green and open a PR with before/after screenshots.
```

---

## M10 — Priority on create, responsive layout, resizable windows

**Why:** found in daily use. Priority could only be set after a task was created, while the category can be chosen right in the quick add row. In some window sizes things do not fit: buttons, chips and titles get cut off or push the page sideways. Some windows (Details, Manage categories, Archive) are too small for longer content and should be resizable.

**Scope:** PRIO-01…05, RESP-01…08, RESIZE-01…07, A11Y-03, LIST-13 / LIST-15 / LAYOUT-04 / MOTION-02 changes noted in SPEC, DATA-12 (`quickAddPriority`, `windowSizes`), CONFIG-01 (`CAL_MIN_DAY_WIDTH`).

**Done when**
- The quick add row has a priority picker next to the category picker; the chosen priority is applied to new tasks, stays selected after Enter and persists (`quickAddPriority`); keyboard-only creation with a priority works. The Details popover shows category and priority on one row. No data migration (PRIO-04); older UI states load with the new defaults.
- A new task respects Sort by Priority and the priority filter (toast when a filter hides it); creating with category and priority is one undo step.
- Every overflow spot found in an audit at the RESP-08 widths is fixed and listed in the PR with before/after screenshots: no page-level horizontal scroll from 360 to 2560 px, the top bar stays one row and gives way in the RESP-03 order, titles and chips truncate or wrap instead of overflowing, list toolbars wrap or collapse, the calendar scrolls its day area with sticky time column and headers below the minimum day width, and every overlay fits the window.
- Details, block popover, Manage categories, Archive and Keyboard shortcuts can be resized by pointer and keyboard within their limits, remember their size per window kind (`windowSizes`), double-click / Home restores the default, and resizing is off under 640 px.
- Unit tests for the size clamping and the stored-size defaults; Playwright: (1) create a task with High priority from quick add, reload, the flag persists; (2) at 390, 1024 and 1440 px the page has no horizontal overflow and the top bar fits; (3) resize the Details popover, close, reopen, the size is kept. Lint, typecheck, tests, e2e and build green.

**Prompt**
```
Read CLAUDE.md and SPEC.md rules DATA-12, DATA-15, LIST-03, LIST-09, LIST-12, LIST-13, LIST-14, LIST-15, LAYOUT-01..07, CAL-08, CAL-11, CAL-13, MOTION-02, MOTION-11, A11Y-02, A11Y-03, CONFIG-01 and section 20.4-20.6. Implement milestone M10 from ROADMAP.md on branch m10-priority-responsive.

1. Priority on create (PRIO-*): add the priority picker to quick add, reusing the existing priority editor; add `quickAddPriority` to the UI store with a schema default; put category and priority on one row in Details.
2. Responsive (RESP-*): first audit the app at the RESP-08 widths with long sample content and list every overflow, overlap or clipping spot. Then fix them with container queries, truncation and wrapping, the top bar give-way order, the calendar minimum day width with sticky headers, and overlay size limits. Add the Playwright overflow check.
3. Resizable windows (RESIZE-*): build one reusable resize grip with pointer and keyboard handlers (no new dependency), put the size clamping in a pure, tested function, store sizes in `windowSizes`, and apply it to the five windows in RESIZE-01.

Commit in logical steps. Finish with all checks green and open a PR with before/after screenshots.

---

## M11 — Light mobile experience

**Why:** people open the live link on their phones first. Today the phone gets the stacked desktop layout: 7 squeezed days, hover-only controls, small targets, popovers that do not fit and no touch drag. M11 makes the common paths comfortable by touch while staying light: no separate mobile app and no chasing of rare edge cases.

**Scope:** MOB-01…14, DROP-11 / LAYOUT-04 / PROD-06 / RESIZE-07 changes noted in SPEC, DATA-12 (`mobileTab`), CONFIG-01 (`phoneMaxWidth`, `touchDragDelayMs`, `touchDragTolerancePx`), RESP-01 / RESP-05 / RESP-07 on phones.

**Done when**
- Under 640 px the app is one column with a **Tasks / Calendar** bottom tab bar; the tab persists (`mobileTab`); the list toggle is hidden; from 640 px up the M10 layout is unchanged.
- The phone calendar shows 1–3 days, scrolls sideways with per-day snap, keeps the time column and All-Day area sticky, opens on today, and the day headers jump to a day.
- **Schedule…** on a phone opens as a bottom sheet with today / the next free hour as default; scheduling from the Tasks tab works end to end.
- Touch drag with a long press (300 ms, 8 px tolerance) works for list reorder, sub-row reorder and moving blocks (also to another day with edge auto-scroll); a quick swipe still scrolls; mouse drag is unchanged (DROP-03). Block resize by touch works from the enlarged handle.
- Every hover-only control is visible on touch screens; every right-click / Alt-drag action is reachable from the block popover or a `⋯` menu.
- Every interactive element has a 44 × 44 px hit area on coarse pointers, without overlapping hit areas.
- Details, block popover, Schedule… and chip pickers are bottom sheets on a phone; Manage categories, Archive and Keyboard shortcuts are full screen; nothing is resizable under 640 px.
- Safe areas respected (`viewport-fit=cover`, `env(safe-area-inset-*)`); `dvh` heights; the focused field stays visible above the on-screen keyboard; no iOS zoom on focus (inputs ≥ 16 px on coarse pointers) and pinch zoom still allowed.
- Unit tests for the visible-day count and the scroll-to-today target. Playwright mobile projects (iPhone 13 / WebKit, Pixel 7 / Chromium, `hasTouch`): (1) no horizontal page overflow at 360 and 390 px and the tab bar switches panels; (2) long-press drag moves a block to another time and the change persists after reload; (3) schedule a task from the Tasks tab with the bottom sheet and see it on the Calendar tab; (4) every visible control on the Tasks tab has a hit area of at least 44 px. Manual check on one real phone listed in the PR with screenshots. Lint, typecheck, tests, e2e and build green.

**Prompt**
```
Read CLAUDE.md and SPEC.md rules PROD-06, DATA-12, LAYOUT-04, LAYOUT-07, LIST-20, CAL-11, CAL-13, DROP-03, DROP-11, LOOK-04, MOTION-14, RESP-01..08, RESIZE-07, CONFIG-01 and section 20.7. Implement milestone M11 from ROADMAP.md on branch m11-mobile-light.

Keep it light: make the common paths good by touch and do not chase edge cases (MOB-14).

1. Pure logic first in src/domain with tests: the visible-day count (MOB-03), the scroll-to-today target and the Schedule… default slot on a phone (MOB-04).
2. Layout: the phone breakpoint from src/config.ts, the Tasks / Calendar bottom tab bar with `mobileTab` in the UI store (schema default), the 1–3 day calendar with scroll snap and sticky time column / All-Day area, the compact top bar.
3. Touch: enable touch drag with a long-press activation constraint (MOB-05) without changing mouse behaviour, the enlarged touch resize handle, hover controls visible on `hover: none`, touch paths for right-click and Alt-drag actions, 44 px hit areas on coarse pointers.
4. Windows: bottom sheets and full-screen dialogs under 640 px, built on the existing Radix primitives with CSS (no new dependency).
5. Viewport: viewport-fit=cover and interactive-widget in the viewport meta, safe-area padding, dvh heights, keyboard handling, 16 px inputs on coarse pointers.
6. Add the Playwright mobile projects and the four tests, then check on a real phone.

Commit in logical steps. Finish with all checks green and open a PR with phone screenshots (light and dark) and the list of real-device checks.
```

---

## M12 — Release preparation

**Why:** Blockweek is a portfolio project, and M12 is its last planned milestone. Someone who opens the link should understand the app in seconds, see it working with sample data, know their data stays private, see a proper preview when the link is shared, use it in English or Turkish, and recognise it by its own logo. It stays a weekly planner: no calendar sync, recurring tasks or notifications, no custom domain, and no colour changes.

**Scope:** SHOW-01…08, I18N-01…08, LOGO-01…04, PWA-01…02 and TOUR-01 (optional), PROD-05 / LAYOUT-01 / FMT-01 / CONFIG-01 / REL-01 / IO-09 changes noted in SPEC, DATA-12 (`language`, `tourDone`), section 19 (out of scope).

**Done when**
- First open shows rich sample data in the active language (SHOW-01); the banner offers **Start with my own data** (clears sample items, focuses quick add, undoable) and **Keep exploring**.
- **About Blockweek** in the `⋯` menu shows the privacy note, version, GitHub link and licence; no cookies, analytics or third-party scripts.
- Every UI string comes from `src/i18n/en.ts` / `tr.ts`; `tr.ts` has exactly the keys of `en.ts` (typecheck); no UI string literals left in components (lint rule or unit test). The language follows the browser by default, can be switched in the `⋯` menu without reload, persists (`language`) and sets `<html lang>` before the first paint. Dates, durations and percentages follow the language (I18N-05); Turkish uses the I18N-07 terms. Nothing overflows in Turkish at the RESP-08 widths and on a phone.
- The "stairs" logo is in the top bar, favicon, apple touch icon, README and social image, reads at 16 px, uses the accent colour (no new colour) and the lucide `CalendarRange` logo and its attribution are gone.
- `index.html` has the SHOW-07 meta tags with absolute GitHub Pages URLs from `siteUrl`; `public/og-image.png` (1200 × 630) exists; a shared link shows the preview (checked with a link preview validator, screenshot in the PR).
- `npm run media` produces the README screenshots and the demo video with a fixed clock; the demo GIF is in `docs/media/`.
- The README follows SHOW-04 (pitch, live link, screenshots, Why I built it, Features, Privacy, Technical decisions, shortcuts, setup, multi-tab note, licence, Türkçe summary) with no future-feature roadmap.
- Optional, only if time is left: offline mode (PWA-01…02) and the 3-step tour (TOUR-01). If done, they are translated and tested; if not, the PR says so and nothing else depends on them.
- Unit tests for language resolution (stored choice, `navigator.languages`, fallback), plural and interpolation helpers, key parity of en/tr, and Turkish date/duration formats. Playwright: (1) a browser with `tr-TR` opens in Turkish, switch to English, reload stays English; (2) first open with sample data → Start with my own data → empty list, Undo brings the samples back; (3) the page head has `og:image` with an absolute URL. Lint, typecheck, tests, e2e and build green.

**Prompt**
```
Read CLAUDE.md and SPEC.md rules PROD-05, DATA-12, LAYOUT-01, LAYOUT-02, IO-09, IO-10, FMT-01, FMT-02, CONFIG-01, THEME-02, THEME-05, REL-01, REL-02, section 19 and section 20.8. Implement milestone M12 from ROADMAP.md on branch m12-release-prep.

1. Languages (I18N-*): build the small typed i18n module (no new dependency) with `t()` / `useT()`, plurals and interpolation, language resolution with tests and `language` in the UI store; extend the THEME-05 inline script to set `<html lang>`. Move every UI string into src/i18n/en.ts, write src/i18n/tr.ts with the I18N-07 terms, switch date-fns locales and duration formats by language, add the guard against UI string literals in components, and add the language switch to the ⋯ menu. Check the layout in Turkish at the RESP-08 widths and on a phone.
2. First open (SHOW-01..03): richer sample data in both languages, the new sample banner with Start with my own data / Keep exploring, and the About Blockweek dialog with the privacy note.
3. Logo (LOGO-*): draw the stairs mark on a 16 × 16 grid (3 or 4 blocks, whichever reads better at 16 px), add Logo.tsx, favicon.svg, logo.svg and apple-touch-icon.png, and remove the lucide logo.
4. Link preview (SHOW-07..08): siteUrl in src/config.ts, the meta tags in index.html, og-image.svg and the generated og-image.png.
5. Media and README (SHOW-04..06): the `npm run media` Playwright script for screenshots and the demo video, then the README. Draft "Why I built it" from the Why notes in ROADMAP.md and mark it for the owner to review.
6. Only if time is left: offline mode (PWA-01..02, ask before adding any dependency) and the first-use tour (TOUR-01).

Commit in logical steps. Finish with all checks green and open a PR with screenshots in both languages, the social preview, the logo at 16/32/180 px, and the manual steps for the owner (set the GitHub social preview image, convert the demo video to a GIF if not done, review the Turkish texts and "Why I built it").
```
