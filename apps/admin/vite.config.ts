import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// The admin site calls the API at /v1 on its own origin. In development Vite forwards those
// requests to the API; in Docker, nginx does (infra/admin.nginx.conf). Same origin, so no CORS.
export default defineConfig({
  plugins: [react()],
  resolve: {
    // The shared contract compiles to CommonJS for the API; the browser takes its TypeScript
    // source directly, so the admin site always matches the API it was built with.
    alias: {
      '@bjj/shared': fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url)),
    },
  },
  server: {
    port: 5174,
    proxy: { '/v1': process.env.ADMIN_API_URL ?? 'http://localhost:3000' },
    // The drill preview draws with the app's own pose model, in apps/kmp/drills.
    fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] },
  },
});
