import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.test.{ts,tsx}', 'tools/**/*.test.ts'],
    // The aging fixtures are local-calendar math (PR #19 fix): pin the
    // process timezone exactly like the legacy smoke suite did.
    env: { TZ: 'America/New_York' },
  },
})