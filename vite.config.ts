/// <reference types="vitest/config" />
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// During local development the browser talks to our own dev proxy server
// (which holds the Anthropic API key) instead of calling the model directly.
// In production on Vercel, /api/* is served by the serverless function.
export default defineConfig({
  plugins: [react() as any],
  server: {
    proxy: {
      '/api': {
        target: process.env.SERVER_ORIGIN ?? 'http://localhost:8788',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './vitest.setup.ts',
    css: true,
  },
})
