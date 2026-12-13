// SHOW-05 / SHOW-06: `npm run media` regenerates the README images, the social
// preview and the demo video. Not part of CI.
import { defineConfig } from '@playwright/test';

const PORT = 4174;

export default defineConfig({
  testDir: 'scripts/media',
  workers: 1,
  timeout: 120_000,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}/blockweek/`,
    timezoneId: 'Europe/London',
    locale: 'en-GB',
    // A local Chrome can be used instead of Playwright's: PW_CHANNEL=chrome npm run media
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/blockweek/`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
