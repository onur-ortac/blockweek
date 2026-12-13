SPEC.md is the single source of truth; on conflict SPEC.md wins.

# Blockweek

Task list + weekly time-blocking calendar in one page. A task lives once in the list and can have many blocks on the calendar; list sub-rows are derived from blocks. Fully client-side, data in localStorage.

## Stack

Vite + React + TypeScript (strict) · Tailwind CSS v4 (`@tailwindcss/vite`) · dnd-kit · Zustand (+ persist) · date-fns (en-GB) · Radix UI · lucide-react · sonner · Zod · fractional-indexing · Vitest · Playwright · ESLint + Prettier. Deployed to GitHub Pages (`base: '/blockweek/'`).

## Commands

```bash
npm ci              # install
npm run dev         # dev server
npm run build       # typecheck + production build to dist/
npm run lint        # eslint
npm run typecheck   # tsc --noEmit
npm test            # vitest run
npm run test:e2e    # playwright (from M4b)
```

## Layout

- `src/domain/` — pure business logic (status, events, drop placement, overlap layout, week copy, undo, date helpers, migrations). No React imports.
- `src/store/` — Zustand stores: data (persisted, exported), ui (persisted, device-only), clock (`now`, not persisted).
- `src/components/` — UI.
- `src/config.ts` — all tunable constants (CONFIG-01).
- `tests/e2e/` — Playwright smoke tests.

## Non-negotiable rules

1. Read the SPEC sections relevant to your milestone before writing code. Reference rule IDs (e.g. `STATUS-08`) in tests and in comments where a rule is implemented. Do not restate rules in code comments.
2. Never persist derived state (task/block status, progress, sub-rows, totals) — DATA-03.
3. Business logic goes in `src/domain/` as pure functions with unit tests, written before the UI that uses it. Functions that depend on time take `now` as a parameter — TIME-02.
4. Never do date arithmetic on `"YYYY-MM-DD"` strings via local `Date` objects; use the date helpers — TIME-03.
5. Data store and UI store stay separate; only the data store is exported — DATA-01.
6. Every data mutation goes through the store actions so the undo history captures it — UNDO-01.
7. Code, comments, commits and docs are English. Conventional Commits. From M12 the UI is English and Turkish: UI text lives only in `src/i18n/` (I18N-02), never as literals in components.
8. Don't add dependencies that SPEC.md does not list without asking first.
9. If the spec is unclear or seems wrong, stop and ask; don't invent behaviour. If a decision is made, it goes into SPEC.md.
10. A milestone is done when lint, typecheck, tests and build pass locally and in CI.
