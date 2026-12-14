/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };
import { config } from './src/config.ts';

// TECH-18: served from https://<user>.github.io/blockweek/
export default defineConfig({
  base: '/blockweek/',
  plugins: [
    react(),
    tailwindcss(),
    // SHOW-07: one constant for the live address; crawlers need absolute URLs.
    {
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', config.siteUrl),
    },
  ],
  // SHOW-03: the version shown in About Blockweek.
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // TIME-03: run date tests in a zone with DST changes.
    env: { TZ: 'Europe/London' },
  },
});
