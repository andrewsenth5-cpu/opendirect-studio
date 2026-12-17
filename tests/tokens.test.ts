import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(path.join(import.meta.dirname, '..', file), 'utf8');

const colors = new Map(
  [...read('packages/ui/src/tokens.css').matchAll(/(--color-[\w-]+): (#[\da-f]{6});/g)].map(
    ([, name, value]) => [name!, value!.toUpperCase()],
  ),
);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(first: string, second: string): number {
  const [dark, light] = [first, second]
    .map((name) => luminance(colors.get(`--color-${name}`)!))
    .sort((a, b) => a - b);
  return (light! + 0.05) / (dark! + 0.05);
}

describe('colour tokens', () => {
  it('match the table in SPEC.md', () => {
    const table = [...read('SPEC.md').matchAll(/^\| `(--color-[\w-]+)` \| `(#[\dA-F]{6})` \|/gm)];
    expect(table.length).toBeGreaterThan(0);
    expect(colors).toEqual(new Map(table.map(([, name, value]) => [name, value])));
  });

  it.each([
    ['text', 'bg'],
    ['text-muted', 'bg'],
    ['text-muted', 'surface-2'],
    ['accent', 'bg'],
    ['on-accent', 'accent'],
    ['danger', 'surface-2'],
    ['warning', 'surface-2'],
  ])('%s on %s is readable', (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });
});
