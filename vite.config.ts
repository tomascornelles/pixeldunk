import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

// PixelDunk — configuración base de Vite con Vitest
// Stack: React + TypeScript + Phaser 3 + Zustand + Dexie + Vitest + Playwright
export default defineConfig({
  plugins: [
    react(),
    // Polyfills para Dexie / IndexedDB en entornos de prueba (Vitest/jsdom)
    nodePolyfills({
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    minify: 'esbuild',
  },
  server: {
    port: 5173,
    open: true,
  },
});
