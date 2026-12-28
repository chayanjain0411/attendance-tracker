import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/attendance-tracker/',
  plugins: [
    react(),
    tailwindcss(),
    // Builds sw.js, which stores the whole app on the device so it opens without internet.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // registered in src/main.tsx
      manifest: false, // public/manifest.json
      workbox: {
        globPatterns: ['**/*.{html,js,css,svg,png,json}'],
        importScripts: ['/notification-click.js'],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
})
