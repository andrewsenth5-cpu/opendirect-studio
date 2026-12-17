import path from 'node:path';

// The window is served from its own address instead of file://, so that the
// Content-Security-Policy can rely on 'self' and nothing else on disk is reachable.
export const APP_SCHEME = 'app';
export const APP_ORIGIN = `${APP_SCHEME}://studio`;
export const APP_URL = `${APP_ORIGIN}/index.html`;

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

const CONTENT_TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

// Schemes that never leave the computer.
const LOCAL_PROTOCOLS = new Set([`${APP_SCHEME}:`, 'blob:', 'data:', 'devtools:']);

function parse(url: string): URL | null {
  return URL.canParse(url) ? new URL(url) : null;
}

export function isAppUrl(url: string): boolean {
  const parsed = parse(url);
  return parsed !== null && `${parsed.protocol}//${parsed.host}` === APP_ORIGIN;
}

export function isLocalRequest(url: string): boolean {
  const parsed = parse(url);
  return parsed !== null && LOCAL_PROTOCOLS.has(parsed.protocol);
}

/** Maps an app:// address to a file of the built interface, or null if it points elsewhere. */
export function resolveAppFile(url: string, uiDir: string): string | null {
  const parsed = parse(url);
  if (!parsed || !isAppUrl(url)) return null;
  let pathname: string;
  try {
    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    return null;
  }
  const file = path.resolve(uiDir, `.${pathname}`);
  return file.startsWith(path.resolve(uiDir) + path.sep) ? file : null;
}

export function contentType(file: string): string {
  return CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
}
