// eslint-disable-next-line project/no-network -- a local server that counts unwanted requests
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test } from './app';

let server: Server;
let address: string;
let hits: string[];

test.beforeAll(async () => {
  server = createServer((request, response) => {
    hits.push(request.url ?? '');
    response.end('outside');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
test.beforeEach(() => {
  hits = [];
});
test.afterAll(() => {
  server.close();
});

test('shows the app name on the themed background', async ({ window }) => {
  await expect(window).toHaveTitle('OpenDirect Studio');
  await expect(window.getByRole('heading')).toHaveText('OpenDirect Studio');
  await expect(window.locator('body')).toHaveCSS('background-color', 'rgb(7, 26, 26)');
});

test('does not open outside pages', async ({ app, window }) => {
  await expect(window.getByRole('heading')).toBeVisible();
  const home = window.url();
  expect(home).toBe('app://studio/index.html');

  await window.evaluate((url) => {
    location.href = `${url}/navigate`;
  }, address);
  await window.evaluate((url) => open(`${url}/popup`), address);
  await window.evaluate((url) => {
    for (const target of ['_self', '_blank']) {
      const link = document.createElement('a');
      link.href = `${url}/link${target}`;
      link.target = target;
      document.body.append(link);
      link.click();
    }
    const frame = document.createElement('iframe');
    frame.src = `${url}/frame`;
    document.body.append(frame);
  }, address);
  await window.waitForTimeout(500);

  expect(window.url()).toBe(home);
  // Not a locator: Playwright keeps waiting for the navigation that was cancelled.
  expect(await window.evaluate(() => document.querySelector('h1')?.textContent)).toBe(
    'OpenDirect Studio',
  );
  expect(app.windows()).toHaveLength(1);
  expect(hits).toEqual([]);
});

test('does not load anything from outside', async ({ window }) => {
  const results = await window.evaluate(async (url) => {
    const load = (tag: 'img' | 'script') =>
      new Promise<string>((resolve) => {
        const element = document.createElement(tag);
        element.onload = () => resolve('loaded');
        element.onerror = () => resolve('blocked');
        element.src = `${url}/${tag}`;
        document.body.append(element);
      });
    // eslint-disable-next-line project/no-network -- proves that the call is blocked
    const request = fetch(`${url}/fetch`).then(
      () => 'loaded',
      () => 'blocked',
    );
    return Promise.all([load('img'), load('script'), request]);
  }, address);

  expect(results).toEqual(['blocked', 'blocked', 'blocked']);
  expect(hits).toEqual([]);
});

test('blocks outside requests even without the page policy', async ({ app }) => {
  const result = await app.evaluate(async ({ BrowserWindow }, url) => {
    const probe = new BrowserWindow({ show: false });
    const outcome = await probe.loadURL(url).then(
      () => 'loaded',
      () => 'blocked',
    );
    probe.destroy();
    return outcome;
  }, `${address}/direct`);

  expect(result).toBe('blocked');
  expect(hits).toEqual([]);
});

test('the page has no access to the system', async ({ window }) => {
  const found = await window.evaluate(() =>
    ['require', 'process', 'module', 'Buffer'].filter((name) => name in globalThis),
  );
  expect(found).toEqual([]);
});
