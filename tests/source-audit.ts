import { ESLint } from 'eslint';
import noNetwork from '../eslint-rules/no-network.js';

// Written in pieces so that this file passes its own audit.
const FORBIDDEN = [
  { what: 'middleman name', pattern: new RegExp(['mu', 'api'].join(''), 'i') },
  { what: 'Higgs-brand name', pattern: new RegExp(['higgs', 'field'].join(''), 'i') },
  { what: 'their brand colour', pattern: new RegExp(['d1', 'fe17'].join(''), 'i') },
];

const SCRIPT = /\.(?:js|mjs|cjs|ts|tsx)$/;

// A separate config: inline "eslint-disable" comments cannot hide anything here.
const eslint = new ESLint({
  overrideConfigFile: true,
  allowInlineConfig: false,
  overrideConfig: [
    {
      files: ['**/*.{js,mjs,cjs,ts,tsx}'],
      languageOptions: {
        parser: (await import('typescript-eslint')).default.parser as never,
        parserOptions: { ecmaFeatures: { jsx: true } },
      },
      plugins: { project: { rules: { 'no-network': noNetwork as never } } },
      rules: { 'project/no-network': 'error' },
    },
  ],
});

export function findForbidden(file: string, text: string): string[] {
  return FORBIDDEN.filter(({ pattern }) => pattern.test(file) || pattern.test(text)).map(
    ({ what }) => `${file}: ${what}`,
  );
}

export async function findNetworkCalls(file: string, text: string): Promise<string[]> {
  if (!SCRIPT.test(file) || file.startsWith('packages/core/net/')) return [];
  const [result] = await eslint.lintText(text, { filePath: file });
  return (result?.messages ?? []).map(({ line, message }) => `${file}:${line}: ${message}`);
}
