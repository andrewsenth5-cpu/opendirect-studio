// Builds the app and opens it. There is no dev server: the window is loaded
// the same way as in the installed app, so the same security rules apply.
import { spawn } from 'node:child_process';
import path from 'node:path';
import electron from 'electron';
import { buildAll } from './build.mjs';

await buildAll();

const child = spawn(electron, ['.', ...process.argv.slice(2)], {
  cwd: path.join(import.meta.dirname, '..'),
  stdio: 'inherit',
});
child.on('exit', (code) => process.exit(code ?? 0));
