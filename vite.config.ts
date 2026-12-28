import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({command}) => {
  // Use /ABBA/ for GitHub Pages builds, and / for AI Studio / local dev preview
  const isGitHubPages =
    command === 'build' &&
    (process.env.GITHUB_PAGES === 'true' || process.env.GITHUB_ACTIONS === 'true');
  const BASE_PATH = isGitHubPages ? '/ABBA/' : '/';

  return {
    base: BASE_PATH,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        base: BASE_PATH,
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'assets/school-logo.jpg',
          'assets/producer-photo.jpg',
        ],
        manifest: {
          id: BASE_PATH,
          name: 'Aadrash Result Management System',
          short_name: 'Aadrash RMS',
          description: 'Offline-first School Result Management System with IndexedDB, Firebase Cloud Sync, 35% Grading, Printable Grade Sheets, and Student Portal.',
          theme_color: '#0B2545',
          background_color: '#F3F6FA',
          display: 'standalone',
          start_url: BASE_PATH,
          scope: BASE_PATH,
          icons: [
            {src: `${BASE_PATH}pwa-192x192.png`, sizes: '192x192', type: 'image/png', purpose: 'any'},
            {src: `${BASE_PATH}pwa-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'any'},
            {src: `${BASE_PATH}pwa-maskable-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable'},
          ],
        },
        workbox: {
          navigateFallback: `${BASE_PATH}index.html`,
          navigateFallbackDenylist: [/\/result\.html/],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,woff,woff2}'],
          globIgnores: ['**/assets/aistudio/**', '**/404.html', '**/Aadrash_Result_Full_App.html'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365},
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365},
                cacheableResponse: {statuses: [0, 200]},
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so bundled/unbundled asset URLs resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          result: path.resolve(__dirname, 'result.html'),
        },
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
