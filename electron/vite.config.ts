import { builtinModules } from 'node:module';
import { defineConfig } from 'vite';

const external = ['electron', ...builtinModules, ...builtinModules.map((name) => `node:${name}`)];

// The main process is an ES module. The preload script runs in the sandbox,
// where only CommonJS works, so it is built separately with `--mode preload`.
export default defineConfig(({ mode }) => {
  const isPreload = mode === 'preload';
  return {
    root: import.meta.dirname,
    build: {
      outDir: '../out/electron',
      emptyOutDir: !isPreload,
      target: 'node24',
      minify: false,
      lib: {
        entry: isPreload ? 'preload.ts' : 'main.ts',
        formats: [isPreload ? 'cjs' : 'es'],
        fileName: () => (isPreload ? 'preload.cjs' : 'main.js'),
      },
      rollupOptions: { external },
    },
  };
});
