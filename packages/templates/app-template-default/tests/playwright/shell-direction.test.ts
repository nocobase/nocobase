/// <reference lib="dom" />
import {
  expect,
  test,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';

const applicationUrl = process.env.APP_URL?.replace(/\/$/, '');
test.skip(!applicationUrl, 'Set APP_URL to the running application entry.');

const locales = [
  { locale: 'en-US', dir: 'ltr' },
  { locale: 'fa-IR', dir: 'rtl' },
] as const;

/** The element's distance from the window's start and end edges, and its border widths there. */
function place(locator: Locator) {
  return locator.evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const width = document.documentElement.clientWidth;
    const rtl = document.documentElement.dir === 'rtl';
    return {
      start: Math.round(rtl ? width - right : left),
      end: Math.round(rtl ? left : width - right),
      width: Math.round(right - left),
      borderStart: parseFloat(style.borderInlineStartWidth),
      borderEnd: parseFloat(style.borderInlineEndWidth),
    };
  });
}

/** Waits until the element has stopped moving. */
async function settled(locator: Locator): Promise<void> {
  let previous = '';
  await expect
    .poll(async () => {
      const current = JSON.stringify(await place(locator));
      const same = current === previous;
      previous = current;
      return same;
    })
    .toBe(true);
}

async function swipe(page: Page, by: number): Promise<void> {
  const client = await page.context().newCDPSession(page);
  const start = Date.now() - 400;
  const send = (
    elapsed: number,
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    touchPoints: { x: number; y: number }[],
  ) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints,
      timestamp: (start + elapsed) / 1000,
    });
  await send(0, 'touchStart', [{ x: 195, y: 20 }]);
  for (let step = 1; step <= 10; step += 1)
    await send(step * 20, 'touchMove', [{ x: 195 + (by * step) / 10, y: 20 }]);
  await send(400, 'touchEnd', []);
  await client.detach();
}

test.describe('the navigation drawer', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  for (const { locale, dir } of locales)
    test(`opens at the start edge and is swiped back out through it (${dir})`, async ({
      page,
    }) => {
      await page.goto(
        `${applicationUrl}/tests/fixtures/navigation-badges.html?locale=${locale}`,
      );
      await page
        .getByRole('button', { name: 'Open navigation', exact: true })
        .tap();
      const drawer = page.getByRole('dialog', { name: 'Navigation' });
      await settled(drawer);
      expect(await place(drawer)).toMatchObject({
        start: 0,
        borderStart: 0,
        borderEnd: 1,
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(390);
      const out = dir === 'rtl' ? 1 : -1;
      await swipe(page, -160 * out);
      await settled(drawer);
      expect((await place(drawer)).start).toBe(0);
      await swipe(page, 180 * out);
      await expect(drawer).toHaveCount(0);
    });
});

test.describe('the running application', () => {
  const { E2E_USERNAME: username = '', E2E_PASSWORD: password = '' } =
    process.env;
  test.skip(
    !username || !password,
    'Set E2E_USERNAME and E2E_PASSWORD to a development account.',
  );

  let state: Awaited<ReturnType<BrowserContext['storageState']>>;
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await page.goto(`${applicationUrl}/login`);
    await page.locator('input').first().fill(username);
    await page.locator('input[type=password]').fill(password);
    await page.keyboard.press('Enter');
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
    state = await page.context().storageState();
    await page.close();
  });
  test.use({
    storageState: async ({ browser: _browser }, run) => run(state),
  });

  /** Opens a page in the given sidebar variant. The template offers no right-to-left language, so `dir` is set here. */
  async function open(page: Page, dir: string, variant = 'sidebar') {
    await page.route(`${applicationUrl}/settings/users`, async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        /"sidebarVariant":"\w+"/u,
        `"sidebarVariant":"${variant}"`,
      );
      await route.fulfill({ response, body });
    });
    await page.goto(`${applicationUrl}/settings/users`);
    await page.getByRole('heading', { name: 'Users' }).waitFor();
    await page.evaluate((value) => {
      document.documentElement.dir = value;
    }, dir);
  }

  for (const { dir } of locales) {
    for (const variant of ['sidebar', 'floating', 'inset'])
      test(`keeps the ${variant} sidebar beside the page, expanded and collapsed (${dir})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await open(page, dir, variant);
        const sidebar = page.locator('[data-slot="sidebar-container"]');
        const content = page.locator('[data-slot="sidebar-inset"]');
        await expect(
          page.locator(`[data-slot="sidebar"][data-variant="${variant}"]`),
        ).toBeAttached();
        for (const state of ['Collapse', 'Expand']) {
          await settled(sidebar);
          const side = await place(sidebar);
          const inner = await place(content);
          expect(side.start).toBe(0);
          expect(side.borderStart).toBe(0);
          expect(side.borderEnd).toBe(variant === 'sidebar' ? 1 : 0);
          // No overlap and no blank strip: at most the card's own margin, and the primitive's 2px on a collapsed card.
          expect(inner.start - side.width).toBeGreaterThanOrEqual(-2);
          expect(inner.start - side.width).toBeLessThanOrEqual(8);
          expect(inner.end).toBeLessThanOrEqual(8);
          await page
            .getByRole('button', { name: `${state} navigation`, exact: true })
            .click();
        }
      });

    for (const [mode, width] of [
      ['docked', 1440],
      ['floating', 1100],
    ] as const)
      test(`keeps the ${mode} Agent panel at the end edge and resizes it from its inner edge (${dir})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await open(page, dir);
        await page.getByRole('button', { name: 'Open chat' }).click();
        const panel = page.getByTestId('chat-panel');
        await expect(panel).toHaveAttribute('data-mode', mode);
        await settled(panel);
        const before = await place(panel);
        expect(before).toMatchObject({ end: 0, borderStart: 1, borderEnd: 0 });
        if (mode === 'docked')
          expect((await place(page.locator('main'))).end).toBe(before.width);

        const inwards = dir === 'rtl' ? 1 : -1;
        const handle = page.getByTestId('chat-panel-resize');
        const box = (await handle.boundingBox())!;
        const x = box.x + box.width / 2;
        await page.mouse.move(x, 400);
        await page.mouse.down();
        await page.mouse.move(x + 60 * inwards, 400, { steps: 4 });
        await page.mouse.up();
        expect((await place(panel)).width).toBe(before.width + 60);
        await handle.press(dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft');
        expect((await place(panel)).width).toBe(before.width + 76);
        await handle.press(dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
        expect((await place(panel)).width).toBe(before.width + 60);
      });
  }
});
