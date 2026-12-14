import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// base: './' so the build works when deployed to a GitHub Pages subdirectory.
// Two pages: index.html (James's homepage) and ai.html (the AI intro version).
export default defineConfig({
  base: './',
  server: {
    // Accept the preview host used by the sandbox environment.
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        ai: resolve(__dirname, 'ai.html'),
      },
    },
  },
});
