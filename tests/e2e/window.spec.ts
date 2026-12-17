import { expect, test } from './app';

test('the app opens a window with its name', async ({ window }) => {
  await expect(window).toHaveTitle('OpenDirect Studio');
});
