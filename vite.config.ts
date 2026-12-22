import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error plain JS module shared with the standalone server
import { apiMiddleware } from './server/api.mjs';

/** Mounts the built-in API (server/api.mjs) inside the dev and preview servers. */
function apiPlugin(): Plugin {
  return {
    name: 'normalnoodle-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => apiMiddleware(req, res, next));
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => apiMiddleware(req, res, next));
    },
  };
}

export default defineConfig({
  plugins: [react(), apiPlugin()],
  server: { host: '0.0.0.0', port: 3001, strictPort: true },
  preview: { host: '0.0.0.0', port: 3001, strictPort: true },
});
