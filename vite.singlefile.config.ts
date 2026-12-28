import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

function fileToDataUrl(absPath: string, mime: string): string | null {
  if (!fs.existsSync(absPath)) return null;
  const buf = fs.readFileSync(absPath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'embed-aadrash-assets-in-singlefile',
      transformIndexHtml(html) {
        const publicDir = path.resolve(__dirname, 'public');
        const embedded: Record<string, string> = {};

        const assetsToEmbed: Array<{key: string; relPath: string; mime: string}> = [
          {key: 'assets/school-logo.jpg', relPath: 'assets/school-logo.jpg', mime: 'image/jpeg'},
          {key: 'assets/producer-photo.jpg', relPath: 'assets/producer-photo.jpg', mime: 'image/jpeg'},
          {key: 'icon.svg', relPath: 'icon.svg', mime: 'image/svg+xml'},
          {
            key: 'assets/aistudio/see-grading-system_9640a314.png',
            relPath: 'assets/aistudio/see-grading-system_9640a314.png',
            mime: 'image/png',
          },
        ];

        for (const item of assetsToEmbed) {
          const dataUrl = fileToDataUrl(path.join(publicDir, item.relPath), item.mime);
          if (dataUrl) embedded[item.key] = dataUrl;
        }

        const safeJson = JSON.stringify(embedded).replace(/</g, '\\u003c');
        const iconDataUrl = embedded['icon.svg'];

        let nextHtml = html;
        if (iconDataUrl) {
          nextHtml = nextHtml.replace(
            /<link\s+rel="icon"[^>]*>/i,
            `<link rel="icon" type="image/svg+xml" href="${iconDataUrl}" />`
          );
        }
        nextHtml = nextHtml.replace(/<link\s+rel="apple-touch-icon"[^>]*>\s*/i, '');
        nextHtml = nextHtml.replace(
          '<head>',
          `<head>\n    <script>window.__AADRASH_EMBEDDED_ASSETS__=${safeJson};</script>`
        );
        return nextHtml;
      },
    },
    viteSingleFile({
      removeViteModuleLoader: true,
    }),
  ],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    outDir: 'standalone',
    emptyOutDir: true,
    copyPublicDir: false,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 5000,
  },
});
