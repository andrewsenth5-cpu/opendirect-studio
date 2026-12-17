import path from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Runs the project's real ESLint config on samples that break each rule.
const root = path.join(import.meta.dirname, '..');
const eslint = new ESLint({ cwd: root });

async function rulesBroken(file: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: path.join(root, file) });
  return (result?.messages ?? []).map((message) => message.ruleId ?? message.message);
}

const component = (jsx: string) => `export const Probe = () => ${jsx};\n`;

describe('network access', () => {
  const samples = [
    "await fetch('https://example.com');",
    "await globalThis.fetch('https://example.com');",
    "await window['fetch']('https://example.com');",
    "new WebSocket('wss://example.com');",
    'new XMLHttpRequest();',
    "navigator.sendBeacon('/x');",
    "import https from 'node:https';\nhttps.get('https://example.com');",
    "import { request } from 'http';\nrequest('http://example.com');",
    "await import('node:net');",
    "import { net } from 'electron';\nnet.request('https://example.com');",
  ];

  it.each(samples)('is rejected outside core/net: %s', async (code) => {
    expect(await rulesBroken('electron/probe.ts', `${code}\n`)).toContain('project/no-network');
  });

  it.each(['packages/ui/src/Probe.tsx', 'packages/core/engine/probe.ts', 'scripts/probe.mjs'])(
    'is rejected in %s',
    async (file) => {
      expect(await rulesBroken(file, "await fetch('/x');\n")).toContain('project/no-network');
    },
  );

  it('is allowed in core/net', async () => {
    expect(await rulesBroken('packages/core/net/probe.ts', "await fetch('/x');\n")).toEqual([]);
  });

  it('does not react to a local function with the same name', async () => {
    const code = 'const fetch = (id: string) => id;\nfetch("a");\n';
    expect(await rulesBroken('electron/probe.ts', code)).toEqual([]);
  });
});

describe('interface text', () => {
  it.each([
    '<p>Сгенерировать</p>',
    '<p>Generate</p>',
    "<p>{'Generate'}</p>",
    '<p>{`Total: ${1}`}</p>',
    "<p>{Math.random() > 1 ? 'Yes' : null}</p>",
    '<input placeholder="Describe the image" />',
    "<button aria-label={'Close'} />",
  ])('is rejected in JSX: %s', async (jsx) => {
    expect(await rulesBroken('packages/ui/src/Probe.tsx', component(jsx))).toContain(
      'project/no-literal-text',
    );
  });

  it.each(['<p className="p-4">{String(\'app.name\')}</p>', '<p>≈ $1.16</p>'])(
    'allows keys, classes and numbers: %s',
    async (jsx) => {
      expect(await rulesBroken('packages/ui/src/Probe.tsx', component(jsx))).toEqual([]);
    },
  );
});

describe('colours', () => {
  it.each([
    "<p style={{ color: '#0ABAB5' }} />",
    "<p style={{ background: 'red' }} />",
    '<p className="bg-[#fff]" />',
    '<p className="text-white" />',
    '<p className="hover:bg-cyan-400" />',
    '<path fill="black" />',
    '<p style={{ boxShadow: `0 0 4px rgba(0,0,0,0.5)` }} />',
  ])('are rejected in components: %s', async (jsx) => {
    expect(await rulesBroken('packages/ui/src/Probe.tsx', component(jsx))).toContain(
      'project/no-raw-colors',
    );
  });

  it.each([
    'a { color: #fff; }',
    'a { background: rgb(0 0 0 / 50%); }',
    'a { border: 1px solid white; }',
    ':root { --x: #123456; }',
    'a { @apply bg-red-500; }',
  ])('are rejected in styles: %s', async (code) => {
    expect(await rulesBroken('packages/ui/src/probe.css', `${code}\n`)).toContain(
      'project/no-raw-colors-css',
    );
  });

  it('are allowed as tokens', async () => {
    const jsx = component('<p className="bg-surface-1 text-accent" />');
    expect(await rulesBroken('packages/ui/src/Probe.tsx', jsx)).toEqual([]);
    expect(
      await rulesBroken('packages/ui/src/probe.css', 'a { color: var(--color-text); }\n'),
    ).toEqual([]);
  });
});

describe('package borders', () => {
  it('keeps electron out of the core', async () => {
    const code = "import { app } from 'electron';\napp.quit();\n";
    expect(await rulesBroken('packages/core/probe.ts', code)).toContain('no-restricted-imports');
  });

  it('keeps system modules out of the window', async () => {
    const code = "import fs from 'node:fs';\nfs.readdirSync('.');\n";
    expect(await rulesBroken('packages/ui/src/probe.ts', code)).toContain('no-restricted-imports');
  });
});
