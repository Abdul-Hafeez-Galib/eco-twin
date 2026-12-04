/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { marked } from 'marked';
import type { Plugin } from 'vite';

/**
 * Publishes docs/MODEL.md as /model.html, so anyone (judges included) can read every formula, assumption
 * and source from the app, whether or not the code repository is public.
 */
function modelPage(): Plugin {
  return {
    name: 'model-page',
    configureServer(server) {
      server.middlewares.use('/model.html', (_req, res) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(renderModelPage());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'model.html', source: renderModelPage() });
    },
  };
}

function renderModelPage(): string {
  const body = marked.parse(readFileSync('docs/MODEL.md', 'utf8'), { async: false });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Salt model · Eco Twin</title><link rel="icon" href="icon.svg">
<style>
body{margin:0;background:#f6f3ec;color:#1c2623;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:860px;margin:0 auto;padding:24px 18px 64px}
a{color:#255e4e}h1{font-size:1.7rem;line-height:1.25}h2{margin-top:2em;border-top:1px solid #e3dccd;padding-top:1em}
table{border-collapse:collapse;width:100%;display:block;overflow-x:auto;font-size:.92rem}
th,td{border:1px solid #e3dccd;padding:6px 8px;text-align:start;vertical-align:top}th{background:#ece6d8}
code{background:#ece6d8;padding:1px 5px;border-radius:5px;font-size:.9em}pre{background:#ece6d8;padding:12px;border-radius:10px;overflow-x:auto}
pre code{padding:0;background:none}.back{display:inline-block;margin-bottom:12px;font-weight:600;text-decoration:none}
@media (prefers-color-scheme:dark){body{background:#151b19;color:#e6ece9}a{color:#8fcfb8}th{background:#24302c}th,td,h2{border-color:#2c3834}code,pre{background:#24302c}}
</style></head><body><main><a class="back" href="./">← Eco Twin</a>${body}</main></body></html>`;
}

// BASE_PATH is set by the deploy workflow (e.g. /eco-twin/ on GitHub Pages).
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    modelPage(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Eco Twin',
        short_name: 'Eco Twin',
        description: 'Soil salinity simulator and community environment reports for Al Dhafra.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#f6f3ec',
        theme_color: '#2f5d50',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-maskable.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
          {
            urlPattern: /^https:\/\/tiles\.openfreemap\.org\/.*/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'map-tiles', expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
        ],
      },
    }),
  ],
  // three.js and MapLibre are large by nature; each only loads on its own page.
  build: { chunkSizeWarningLimit: 900 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
