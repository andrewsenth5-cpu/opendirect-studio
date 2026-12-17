import { readFile } from 'node:fs/promises';
import { app, protocol, type Session } from 'electron';
import {
  APP_SCHEME,
  CONTENT_SECURITY_POLICY,
  contentType,
  isAppUrl,
  isLocalRequest,
  resolveAppFile,
} from './policy';

/** Must run before the app is ready. */
export function registerAppScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: APP_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
}

export function serveInterface(session: Session, uiDir: string): void {
  session.protocol.handle(APP_SCHEME, async ({ url }) => {
    const file = resolveAppFile(url, uiDir);
    const body = file && (await readFile(file).catch(() => null));
    if (!body) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(body), {
      headers: {
        'Content-Type': contentType(file),
        'Content-Security-Policy': CONTENT_SECURITY_POLICY,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  });
}

/** The window itself never reaches the network and gets no system permissions. */
export function lockSession(session: Session): void {
  session.webRequest.onBeforeRequest(({ url }, callback) => {
    callback({ cancel: !isLocalRequest(url) });
  });
  session.setPermissionCheckHandler(() => false);
  session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
}

/** Windows stay on the app's own pages and cannot open others. */
export function blockForeignPages(): void {
  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-attach-webview', (event) => event.preventDefault());
    contents.on('will-frame-navigate', (event) => {
      if (!isAppUrl(event.url)) event.preventDefault();
    });
    contents.on('will-redirect', (event) => {
      if (!isAppUrl(event.url)) event.preventDefault();
    });
  });
}
