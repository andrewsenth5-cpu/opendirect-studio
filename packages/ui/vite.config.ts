import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '../../out/ui',
    emptyOutDir: true,
    // Inlined assets become data: URLs, which the window policy does not allow everywhere.
    assetsInlineLimit: 0,
  },
});
