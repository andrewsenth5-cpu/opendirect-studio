import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findForbidden, findNetworkCalls } from './source-audit';

const root = path.join(import.meta.dirname, '..');

// Documents explain the rules and the project's history, so they may name these things.
const DOCUMENTS = /^(?:docs\/|[^/]+\.md$|LICENSE$)/;
const BINARY = /\.(?:png|ico|icns|webp|jpe?g|mp4|webm|mp3|wav)$/;

// Tests that start a local server or prove that a call is blocked. They are not shipped.
const NETWORK_TESTS = new Set(['tests/e2e/window.spec.ts']);

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
  cwd: root,
  encoding: 'utf8',
})
  .split('\n')
  .filter((file) => file && !DOCUMENTS.test(file) && existsSync(path.join(root, file)));

const read = (file: string) =>
  BINARY.test(file) ? '' : readFileSync(path.join(root, file), 'utf8');

describe('source audit', () => {
  it('looks at the whole project', () => {
    expect(files).toEqual(
      expect.arrayContaining([
        'electron/main.ts',
        'packages/core/index.ts',
        'packages/ui/src/App.tsx',
        'packages/ui/messages/ru.json',
        'package.json',
      ]),
    );
  });

  it('finds no forbidden names or colours', () => {
    expect(files.flatMap((file) => findForbidden(file, read(file)))).toEqual([]);
  });

  it('finds no network calls outside core/net', async () => {
    const found = await Promise.all(
      files
        .filter((file) => !NETWORK_TESTS.has(file))
        .map((file) => findNetworkCalls(file, read(file))),
    );
    expect(found.flat()).toEqual([]);
  });
});

describe('the audit itself', () => {
  it.each([
    ['name of the middleman', `const host = 'api.${'MU'}${'api'}.ai';`],
    ['forbidden brand', `// like ${'Higgs'}${'field'}`],
    ['forbidden colour', `a { color: #${'D1'}${'FE17'}; }`],
  ])('catches the %s', (_name, text) => {
    expect(findForbidden('electron/probe.ts', text)).toHaveLength(1);
  });

  it('catches a forbidden name in a file name', () => {
    expect(findForbidden(`packages/core/${'mu'}${'api'}.ts`, '')).toHaveLength(1);
  });

  it('catches a network call hidden behind a comment', async () => {
    const code = "// eslint-disable-next-line\nawait fetch('https://example.com');\n";
    expect(await findNetworkCalls('electron/probe.ts', code)).toHaveLength(1);
    expect(await findNetworkCalls('packages/ui/src/Probe.tsx', code)).toHaveLength(1);
    expect(await findNetworkCalls('packages/core/net/probe.ts', code)).toEqual([]);
  });
});
