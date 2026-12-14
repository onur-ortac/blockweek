<h1>
  <img src="public/logo.svg" alt="" width="36" height="36" align="left" />
  &nbsp;Blockweek
</h1>

A weekly planner where one task becomes many blocks on your calendar.

**Live demo:** https://onur-ortac.github.io/blockweek/ (opens with a sample week; nothing to sign up for)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/desktop-dark.png" />
  <img src="docs/media/desktop-light.png" alt="Blockweek: the task list on the left and the week on the right, with coloured time blocks" />
</picture>

## Why I built it

<!-- DRAFT for the owner to review: written from the "Why" notes in ROADMAP.md. -->

I plan my weeks in time blocks, and every tool I tried made me choose: a to-do list that does not know when I will do things, or a calendar that does not know what I am working on. A task such as "AutoCAD homework" never fits in one sitting. I drop it on the calendar three or four times, each block needs its own name (HW1, HW2…), and I want to see how much of the whole task is really done.

So I built the planner I wanted: the task lives once in a list, and every block of it on the calendar is a subtask with its own name, duration and weight. Then I kept using it every day and fixed what got in the way, from a "do this first" number to a phone layout, because people open a link on their phone first.

## Features

- **One task, many blocks.** A task lives once in the list; each block on the calendar is a numbered subtask (`1.1`, `1.2`) with an optional name, its own duration and an optional weight, so the progress bar shows real progress.

  <img src="docs/media/feature-subtasks.png" alt="A task card with three named, weighted subtasks and a progress bar at 80 %" width="420" />

- **Drag to plan.** Drag a task onto the week, move or resize blocks, Alt-drag to copy, tick a block when it is done.

  <img src="docs/media/demo.gif" alt="Adding a task, dragging it onto Friday, resizing it, ticking it, then switching to dark mode and Turkish" width="720" />

- **Status from the clock.** Backlog, Planned, In progress, Done, Overdue and Deferred are worked out from the blocks and the time, never stored. Click a status to change it; the menu runs the steps that lead there and says why a status cannot be picked.

  <img src="docs/media/feature-status.png" alt="The status menu of a task, with hints under the statuses that cannot be picked" width="420" />

- **Order and focus.** Every task has a number that stays put through sorting and filtering, the next task is highlighted, and the header shows `2/8 completed` with an All / Today switch. Finished tasks move to a Completed tab grouped by week.
- **Light and dark.** Follows the system until you pick one with the sun/moon button.
- **On your phone.** Blockweek is desktop-first; the phone gets a lighter view: one column with Tasks and Calendar tabs, 1 to 3 days side by side, Schedule… instead of dragging from the list, long press to move blocks, bottom sheets.

  <img src="docs/media/phone-calendar.png" alt="The calendar on a phone" width="220" /> <img src="docs/media/phone-tasks.png" alt="The task list on a phone" width="220" />

- **English and Turkish.** Follows your browser; switch in the `⋯` menu. Dates, durations and percentages follow the language.

  <img src="docs/media/desktop-light-tr.png" alt="Blockweek in Turkish" width="720" />

- **And the rest:** categories with colours, priorities, due dates, tags, search and filters, week copy and move, undo and redo (20 steps), keyboard shortcuts and a 3-step guide on first open.

## Privacy

Your data stays only in this browser. No account, no server, no tracking. Clearing your browser data deletes it, so export a backup now and then.

Blockweek sets no cookies and loads no analytics or third-party scripts. **Export JSON** makes a backup and **Import JSON** restores one (a pre-import backup is kept and can be restored from the `⋯` menu); the app reminds you when your last backup is a week old.

## Technical decisions

- **Local-first, no backend.** Everything lives in `localStorage`, so the app is a static site on GitHub Pages and works without an account. The cost is one device per dataset; export and import cover moving it.
- **Pure domain logic with rule-ID tests.** Status, drop placement, overlap layout, week copy, undo and migrations are pure functions in [`src/domain`](src/domain) that take `now` as a parameter. Their unit tests are named after the spec rules they check (`STATUS-12`, `DROP-04`, …), so a failing test points at a rule.
- **Derived state is never stored.** Task and block status, progress, sub-rows and totals are computed on render. Only facts (dates, ticks, deferrals) are saved, so the data can never disagree with itself.
- **dnd-kit** for drag and drop: one library for list reordering, list-to-calendar drops, resizing, touch long press and keyboard reordering.
- **Zustand with versioned migrations.** Separate stores for data (persisted, exported, undoable) and device preferences; stored data carries a schema version and is migrated and validated with Zod on load and import.
- **No i18n library.** A small typed module in [`src/i18n`](src/i18n): the Turkish file must have exactly the keys of the English one (the typecheck fails otherwise), and a unit test fails if a component contains UI text.
- **Spec-driven milestones with Claude Code.** I wrote the rules first in [`SPEC.md`](SPEC.md), split the work into milestones in [`ROADMAP.md`](ROADMAP.md), and built each milestone in one session with [Claude Code](https://claude.com/claude-code), Anthropic's AI coding agent, as one branch and one pull request. I made the product and design decisions and reviewed every PR; Claude wrote most of the code and tests against the spec. Open questions were answered in the spec before code was written, so the spec is the record of every decision.

## Keyboard shortcuts

`mod` is Cmd on macOS and Ctrl elsewhere. Single-key shortcuts are off while you type in a field or while a dialog or menu is open. Press `?` in the app for the full list.

| Key                     | Action                                                     |
| ----------------------- | ---------------------------------------------------------- |
| `N`                     | New task (focus quick add)                                 |
| `/`                     | Search                                                     |
| `G`                     | Hour grid on or off                                        |
| `D`                     | Show details on calendar blocks                            |
| `L`                     | Hide or show the task list                                 |
| `T`                     | Go to today                                                |
| `←` / `→`               | Previous / next week                                       |
| `Delete` / `Backspace`  | Delete the selected block                                  |
| `Esc`                   | Close the open popover or dialog, then clear the selection |
| `mod+Z` / `mod+Shift+Z` | Undo / redo                                                |
| `?`                     | All keyboard shortcuts                                     |

## Local setup

```bash
nvm use        # Node version from .nvmrc
npm ci
npm run dev
```

Other commands: `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, and `npm run media` to regenerate the screenshots, the social preview and the demo video with a fixed clock.

Built with Vite, React, TypeScript, Tailwind CSS v4, dnd-kit, Zustand, Zod and Radix UI.

## Multiple tabs

A tab picks up changes made in another tab. If two tabs edit at the same time, the last write wins, and the undo history is reset when another tab's changes arrive.

## License

[MIT](LICENSE)

## Türkçe

Blockweek, bir görevin takviminde birçok bloğa dönüştüğü haftalık bir planlayıcı. Görev listede bir kez durur; takvimdeki her bloğu kendi adı, süresi ve ağırlığı olan bir alt görevdir. Durumlar (Beklemede, Planlandı, Sürüyor, Tamamlandı, Gecikti, Ertelendi) bloklardan ve saatten hesaplanır. Masaüstü öncelikli tasarlandı; telefonda daha sade bir görünümle çalışır (görevler menüdeki Planla… ile planlanır), açık ve koyu tema vardır, arayüz Türkçe ve İngilizce kullanılabilir (tarayıcı diline göre açılır, `⋯` menüsünden değiştirilir).

Verilerin yalnızca bu tarayıcıda kalır: hesap yok, sunucu yok, takip yok. Tarayıcı verilerini temizlersen silinir, o yüzden arada bir JSON olarak yedek al.

Proje, önce kuralları [`SPEC.md`](SPEC.md) dosyasına yazıp işi [`ROADMAP.md`](ROADMAP.md) içindeki aşamalara bölerek, her aşamayı Claude Code ile ayrı bir dal ve PR olarak geliştirerek yapıldı. Canlı demo: https://onur-ortac.github.io/blockweek/
