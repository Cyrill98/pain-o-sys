import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const dirname = path.dirname(fileURLToPath(import.meta.url));
// Read VITE_* variables from the repo-root .env (shared with the API).
const envDir = path.resolve(dirname, '../..');

const SAND = '#e5e7e3';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, '');
  const apiPort = env.API_PORT ?? '3000';

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // Our own service worker (src/sw.ts): offline shell + push notifications.
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        // Ask before switching to a new version, so nobody loses a half-filled form.
        registerType: 'prompt',
        injectRegister: false,
        // Icons are generated from public/icon.svg (see pwa-assets.config.ts).
        pwaAssets: { config: true, overrideManifestIcons: true },
        manifest: {
          name: 'PakManCat',
          short_name: 'PakManCat',
          description:
            'Try paint colors on your walls and request a quote. / Cuba warna cat pada dinding anda dan minta sebut harga.',
          lang: 'en',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait',
          background_color: SAND,
          theme_color: SAND,
          shortcuts: [{ name: 'Request a quote', short_name: 'Quote', url: '/request' }],
        },
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff2}'],
          // Not for every visitor: the wall model's library and the painter's own pages are
          // cached the first time they are used (see src/sw.ts).
          globIgnores: [
            '**/assets/transformers.web-*.js',
            '**/assets/Admin*.js',
            // Font subsets English and Malay don't use; fetched only if a character needs one.
            '**/assets/*-{latin-ext,vietnamese}-*.woff2',
          ],
        },
        // The service worker only runs in production builds (`npm run build` + `npm start`).
        devOptions: { enabled: false },
      }),
    ],
    envDir,
    resolve: {
      alias: { '@': path.resolve(dirname, 'src') },
    },
    build: {
      // Keep small fonts as files: the security policy (apps/api) blocks `data:` fonts.
      assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': `http://localhost:${apiPort}`,
      },
    },
  };
});
