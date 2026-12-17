// Builds the window, the main process and the preload script into out/.
import path from 'node:path';
import { build } from 'vite';

const root = path.join(import.meta.dirname, '..');

export async function buildAll() {
  const ui = path.join(root, 'packages/ui/vite.config.ts');
  const electron = path.join(root, 'electron/vite.config.ts');
  await build({ configFile: ui, logLevel: 'warn' });
  await build({ configFile: electron, mode: 'main', logLevel: 'warn' });
  await build({ configFile: electron, mode: 'preload', logLevel: 'warn' });
}

if (process.argv[1] === import.meta.filename) await buildAll();
