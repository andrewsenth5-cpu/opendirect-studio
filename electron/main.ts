import path from 'node:path';
import { app, BrowserWindow } from 'electron';
import { APP_NAME } from '@opendirect/core';

const OUT_DIR = path.join(import.meta.dirname, '..');

function createWindow(): void {
  const window = new BrowserWindow({
    title: APP_NAME,
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    webPreferences: {
      preload: path.join(OUT_DIR, 'electron', 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  window.once('ready-to-show', () => window.show());
  void window.loadFile(path.join(OUT_DIR, 'ui', 'index.html'));
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Not a top-level await: Electron fires 'ready' only after this module has loaded.
void app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
