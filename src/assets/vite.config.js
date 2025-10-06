import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'robots.txt', 'logo.png', 'qr.png', 'favicon-192.png', 'favicon-512.png'],
      manifest: {
        name: 'My Billing System',
        short_name: 'BillingApp',
        theme_color: '#10B981',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/favicon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/favicon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      }
    })
  ],
  assetsInclude: ['**/*.png', '**/*.svg'],
});