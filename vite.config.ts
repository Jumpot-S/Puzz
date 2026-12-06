import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const base = process.env.BASE_PATH || '/';

// เสียงระดับอนุบาลเก็บไว้ตั้งแต่ติดตั้ง ระดับอื่นเก็บเมื่อเล่นหรือกดดาวน์โหลด
const json = (f: string) => JSON.parse(readFileSync(new URL(`./src/content/${f}`, import.meta.url), 'utf8'));
const kinder = new Set<string>([
  ...json('words.json').filter((w: { level: string }) => w.level === 'K').map((w: { id: string }) => w.id),
  ...json('thai-letters.json').consonants.map((c: { id: string }) => c.id),
  ...Object.keys(json('phrases.json')).map((k) => `ui_${k}`),
]);
const kinderAudio = Object.entries(json('audio-manifest.json') as Record<string, number>)
  .filter(([key]) => kinder.has(key.split('/')[1]))
  .map(([key, size]) => ({ url: `audio/${key}.mp3`, revision: String(size) }));

export default defineConfig({
  base,
  build: { target: ['es2019', 'safari13'] },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      manifest: {
        name: 'สวนคำ WordGarden',
        short_name: 'สวนคำ',
        description: 'เกมฝึกเขียนและฟัง ไทย-อังกฤษ อนุบาล ถึง ป.6',
        lang: 'th',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#12664f',
        background_color: '#fdf8e8',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        additionalManifestEntries: kinderAudio,
        globIgnores: ['**/*-{cyrillic,vietnamese}*'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // ย้ายจากแอปเวอร์ชันเก่า: ให้ตัวใหม่เข้าควบคุมทันที (ถอดสองบรรทัดนี้ได้เมื่อไม่มีเครื่องที่ใช้ของเก่าแล้ว)
        skipWaiting: true,
        clientsClaim: true,
        importScripts: ['cleanup-old-cache.js'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/audio/'),
            handler: 'CacheFirst',
            options: { cacheName: 'audio-packs' },
          },
        ],
      },
    }),
  ],
});
