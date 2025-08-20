import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'FitLog Pro',
        short_name: 'FitLog',
        description: 'Personal fitness tracking app with AI coach',
        theme_color: '#1E3A8A',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.openai\.com\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
            },
          },
        ],
      },
    })
  ],
  // Safari compatibility settings
  server: {
    host: '0.0.0.0', // Allow access from any interface
    port: 3002,
    strictPort: true,
    cors: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
    hmr: {
      port: 3002,
      host: '192.168.0.94',
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
      },
      '/images': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
      }
    },
  },
  define: {
    'global': 'globalThis',
  },
  resolve: {
    alias: {
      '@tensorflow/tfjs-core/dist/test_util': '/dev/null',
      '@tensorflow/tfjs-core/test_util': '/dev/null'
    }
  },
  optimizeDeps: {
    exclude: ['@tensorflow/tfjs-core/dist/test_util'],
    include: [
      '@tensorflow/tfjs-core',
      '@tensorflow/tfjs-backend-webgl',
      '@tensorflow-models/pose-detection'
    ]
  },
  build: {
    rollupOptions: {
      external: [
        '@tensorflow/tfjs-core/dist/test_util',
        '@tensorflow/tfjs-core/test_util'
      ]
    },
    commonjsOptions: {
      exclude: ['@tensorflow/tfjs-core/dist/test_util']
    }
  }
})
