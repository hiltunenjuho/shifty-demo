import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/shifty-demo/',
  server: {
    watch: { ignored: ['**/api/**'] },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['shifty-mark.svg'],
      manifest: {
        name: 'Shifty — Cleaning Operations',
        short_name: 'Shifty',
        description: 'Plan cleaning shifts and handle the unexpected.',
        theme_color: '#f5eee4',
        background_color: '#f5eee4',
        display: 'standalone',
        orientation: 'any',
        start_url: '/shifty-demo/',
        scope: '/shifty-demo/',
        icons: [
          { src: '/shifty-demo/shifty-mark.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
          { src: '/shifty-demo/shifty-mark.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' },
          { src: '/shifty-demo/shifty-mark.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/shifty-demo/index.html',
        runtimeCaching: [],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
