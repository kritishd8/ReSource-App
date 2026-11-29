import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: "/index.html",
      },
      devOptions: {
        enabled: true
      },
      includeAssets: ['favicon.svg', 'robots.txt'],
      manifest: {
        name: 'ReSource',
        short_name: 'ReSource',
        start_url: '/',
        display: 'standalone',
        background_color: '#006b60',
        theme_color: '#006b60',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ],
        orientation: 'portrait',
        shortcuts: [
          {
            name: 'Create Listing',
            short_name: 'Create',
            description: 'Create a new listing',
            url: '/listing/create',
            icons: [
              { src: '/shortcut-create_listing.png', sizes: '96x96' }
            ]
          },
          {
            name: 'My Profile',
            short_name: 'Profile',
            url: '/profile',
            icons: [
              { src: '/shortcut-profile.png', sizes: '96x96' }
            ]
          },
          {
            name: 'Leaderboard',
            short_name: 'Leaderboard',
            url: '/leaderboard',
            icons: [
              { src: '/shortcut-leaderboard.png', sizes: '96x96' }
            ]
          }
        ]
      }
    })
  ],
})
