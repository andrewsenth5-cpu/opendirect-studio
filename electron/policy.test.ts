import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_URL, isAppUrl, isLocalRequest, resolveAppFile } from './policy';

const uiDir = path.resolve('out/ui');

describe('isAppUrl', () => {
  it('accepts only the app address', () => {
    expect(isAppUrl(APP_URL)).toBe(true);
    expect(isAppUrl('app://studio/index.html#/settings')).toBe(true);
  });

  it.each([
    'https://example.com',
    'http://localhost:3000',
    'file:///C:/Windows/win.ini',
    'app://other/index.html',
    'app://studio.example.com/',
    'javascript:alert(1)',
    'about:blank',
    'not a url',
  ])('rejects %s', (url) => {
    expect(isAppUrl(url)).toBe(false);
  });
});

describe('isLocalRequest', () => {
  it.each([APP_URL, 'data:image/png;base64,AA==', 'blob:app://studio/1'])('allows %s', (url) => {
    expect(isLocalRequest(url)).toBe(true);
  });

  it.each(['https://example.com', 'http://127.0.0.1', 'wss://example.com', 'file:///C:/x'])(
    'blocks %s',
    (url) => {
      expect(isLocalRequest(url)).toBe(false);
    },
  );
});

describe('resolveAppFile', () => {
  it('finds files of the interface', () => {
    expect(resolveAppFile(APP_URL, uiDir)).toBe(path.join(uiDir, 'index.html'));
    expect(resolveAppFile('app://studio/assets/a%20b.js?v=1', uiDir)).toBe(
      path.join(uiDir, 'assets', 'a b.js'),
    );
  });

  it.each([
    'app://studio/',
    'app://studio/..%2f..%2fpackage.json',
    'app://studio/..%5c..%5cpackage.json',
    'app://studio/%E0%A4%A',
    'app://other/index.html',
    'https://studio/index.html',
  ])('rejects %s', (url) => {
    expect(resolveAppFile(url, uiDir)).toBeNull();
  });
});
