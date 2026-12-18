import { copyFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  appType: 'spa',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'spa-fallback-404',
      apply: 'build',
      closeBundle() {
        const indexPath = fileURLToPath(new URL('./dist/index.html', import.meta.url))
        const fallbackPath = fileURLToPath(new URL('./dist/404.html', import.meta.url))
        copyFileSync(indexPath, fallbackPath)
      },
    },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      // jsPDF loads these only for its HTML renderer. Billora draws PDFs directly.
      external: ['html2canvas', 'dompurify'],
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/tests/setup.ts',
    css: false,
    testTimeout: 15000,
  },
})
