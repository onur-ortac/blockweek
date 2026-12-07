# Blockweek

Task list and weekly time-blocking calendar in one page. All data stays in your browser.

Work in progress — see `SPEC.md` and `ROADMAP.md`. Full README arrives in M6 (REL-01).

## Local setup

```bash
nvm use        # Node version from .nvmrc
npm ci
npm run dev
```

## Your data

- Everything is stored in this browser's localStorage. Nothing is sent anywhere.
- Use **Export JSON** for backups; **Import JSON** replaces all data (a pre-import backup is kept and can be restored from the `⋯` menu).
- **Multiple tabs:** a tab picks up changes made in another tab. If two tabs edit at the same time, the last write wins.
