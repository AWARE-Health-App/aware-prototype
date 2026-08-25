/**
 * AWARE Health Frontend — Vite Configuration
 *
 * Key config:
 *  - @tailwindcss/vite plugin replaces the old postcss + tailwind.config.js approach (v4)
 *  - Proxy: /api/* → http://backend:8000 (in Docker) or http://localhost:8000 (direct)
 *    This means the frontend never makes cross-origin requests to the API.
 */

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // TailwindCSS v4: no postcss config or tailwind.config.js needed
  ],

  base: '/~achapin1/TestWebpage/',

  build: {
    outDir: 'dist',
    sourcemap: true, // Enable source maps for debugging
  },
})
