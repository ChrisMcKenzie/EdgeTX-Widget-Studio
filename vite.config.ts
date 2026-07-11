import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// GitHub Pages serves from /<repo>/ — override with VITE_BASE_PATH if needed.
const base = (globalThis as { process?: { env?: Record<string, string> } }).process?.env
  ?.VITE_BASE_PATH ?? '/EdgeTX-Widget-Studio/'

export default defineConfig({
  base,
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
