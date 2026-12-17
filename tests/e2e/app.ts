import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { _electron, test as base, type ElectronApplication, type Page } from '@playwright/test';

// Opens the built app with a temporary profile, so tests never touch the user's data.
export const test = base.extend<{ app: ElectronApplication; window: Page }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured argument
  app: async ({}, use) => {
    const profile = await mkdtemp(path.join(os.tmpdir(), 'opendirect-e2e-'));
    const app = await _electron.launch({
      args: [path.join(import.meta.dirname, '../..'), `--user-data-dir=${profile}`],
    });
    await use(app);
    await app.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5 });
  },
  window: async ({ app }, use) => {
    await use(await app.firstWindow());
  },
});

export { expect } from '@playwright/test';
