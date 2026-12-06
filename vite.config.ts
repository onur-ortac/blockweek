/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// TECH-18: served from https://<user>.github.io/blockweek/
export default defineConfig({
  base: '/blockweek/',
  plugins: [react(), tailwindcss()],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // TIME-03: run date tests in a zone with DST changes.
    env: { TZ: 'Europe/London' },
  },
});
