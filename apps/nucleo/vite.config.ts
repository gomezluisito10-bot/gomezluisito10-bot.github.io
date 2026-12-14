import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Built into the portfolio's static site at /work/nucleo/, so every path is relative.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: '../../work/nucleo', emptyOutDir: true, assetsDir: 'assets' },
  test: { environment: 'node', include: ['test/**/*.test.{ts,tsx}'] }
});
