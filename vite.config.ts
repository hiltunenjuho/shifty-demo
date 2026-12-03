import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/',
  server: {
    watch: { ignored: ['**/api/**'] },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['shifty-mark.svg', 'shifty-192.png', 'shifty-512.png', 'shifty-maskable-512.png'],
      manifest: {
        name: 'Shifty — Cleaning Operations',
        short_name: 'Shifty',
        description: 'Plan cleaning shifts and handle the unexpected.',
        theme_color: '#f5eee4',
        background_color: '#f5eee4',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/shifty-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/shifty-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/shifty-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        runtimeCaching: [],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
