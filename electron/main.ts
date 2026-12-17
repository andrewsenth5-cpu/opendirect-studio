import path from 'node:path';
import { app, BrowserWindow, Menu, session } from 'electron';
import { APP_NAME } from '@opendirect/core';
import tokens from '../packages/ui/src/tokens.css?raw';
import { APP_URL } from './policy';
import { blockForeignPages, lockSession, registerAppScheme, serveInterface } from './security';

const OUT_DIR = path.join(import.meta.dirname, '..');
const BACKGROUND = /--color-bg:\s*([^;]+);/.exec(tokens)?.[1];

function createWindow(): void {
  const window = new BrowserWindow({
    title: APP_NAME,
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    // Seen while the window is being resized.
    backgroundColor: BACKGROUND,
    webPreferences: {
      preload: path.join(OUT_DIR, 'electron', 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      // Chromium would download dictionaries from the network.
      spellcheck: false,
    },
  });
  window.once('ready-to-show', () => window.show());
  void window.loadURL(APP_URL);
}

function setMenu(): void {
  // On macOS copy and paste only work through the menu. Elsewhere it is not needed.
  const menu =
    process.platform === 'darwin'
      ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
      : null;
  Menu.setApplicationMenu(menu);
}

registerAppScheme();
blockForeignPages();

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Not a top-level await: Electron fires 'ready' only after this module has loaded.
void app.whenReady().then(() => {
  setMenu();
  lockSession(session.defaultSession);
  serveInterface(session.defaultSession, path.join(OUT_DIR, 'ui'));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
