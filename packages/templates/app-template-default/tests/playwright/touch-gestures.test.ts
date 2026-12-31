import { fixtureTest, showFixture } from './fixture-page';
import {
  expect,
  test as base,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';

const applicationUrl = process.env.APP_URL?.replace(/\/$/, '');
base.skip(!applicationUrl, 'Set APP_URL to the running application entry.');

const mobile = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  locale: 'en-US',
};
base.use(mobile);

/** Moves one real finger, slowly and resting before letting go unless it is a flick. Returns the panel's travel. */
async function drag(
  page: Page,
  from: { x: number; y: number },
  by: { x?: number; y?: number },
  { flick = false, panel }: { flick?: boolean; panel?: Locator } = {},
): Promise<{ x: number; y: number }> {
  const client = await page.context().newCDPSession(page);
  // Preserve the gesture timeline even when the CDP round trips stall under load.
  const steps = flick ? 4 : 10;
  const interval = flick ? 10 : 20;
  const duration = steps * interval + (flick ? 0 : 150);
  const start = Date.now() - duration;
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
  const before = await panel?.boundingBox();
  await send(0, 'touchStart', [from]);
  for (let step = 1; step <= steps; step += 1) {
    await send(step * interval, 'touchMove', [
      {
        x: from.x + ((by.x ?? 0) * step) / steps,
        y: from.y + ((by.y ?? 0) * step) / steps,
      },
    ]);
  }
  // Measuring would pause a flick.
  const moved = flick ? before : await panel?.boundingBox();
  await send(duration, 'touchEnd', []);
  await client.detach();
  return {
    x: (moved?.x ?? 0) - (before?.x ?? 0),
    y: (moved?.y ?? 0) - (before?.y ?? 0),
  };
}

/** Waits for the opening animation, which moves the panel too. */
async function opened(panel: Locator): Promise<void> {
  await panel.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  );
}

/** Drags a panel from just inside its header, by `ratio` of its size, towards the edge it slid in from. */
async function dragOut(
  page: Page,
  panel: Locator,
  side: 'left' | 'right' | 'bottom',
  ratio: number,
  flick = false,
) {
  await opened(panel);
  const box = (await panel.boundingBox())!;
  const from = {
    x: side === 'left' ? box.x + box.width - 20 : box.x + 20,
    y: box.y + 20,
  };
  const by =
    side === 'bottom'
      ? { y: box.height * ratio }
      : { x: box.width * ratio * (side === 'left' ? -1 : 1) };
  return drag(page, from, by, { flick, panel });
}

const test = fixtureTest(
  `${applicationUrl}/tests/fixtures/touch-gestures.html`,
  mobile,
);
test.describe('drawers', () => {
  for (const side of ['right', 'left', 'bottom'] as const) {
    test(`a ${side} sheet follows the finger, slides back and closes`, async ({
      page,
    }) => {
      await showFixture(page);
      const open = page.getByRole('button', { name: `Open ${side}` });
      await open.tap();
      const panel = page.getByRole('dialog', { name: `Panel ${side}` });
      const moved = await dragOut(page, panel, side, 0.3);
      expect(Math.abs(moved.x) + Math.abs(moved.y)).toBeGreaterThan(40);
      await expect(panel).toHaveCSS('transform', 'none');
      await expect(panel).toBeVisible();
      await dragOut(page, panel, side, 0.7);
      await expect(panel).toHaveCount(0);
      // A quick flick closes long before half way.
      await open.tap();
      await dragOut(page, panel, side, 0.3, true);
      await expect(panel).toHaveCount(0);
    });
  }

  test('a drag asks before it drops unsaved input, and a save locks it', async ({
    page,
  }) => {
    await showFixture(page);
    await page.getByRole('link', { name: 'Edit order' }).tap();
    const panel = page.getByRole('dialog', { name: 'Edit order' });
    const name = panel.getByRole('textbox', { name: 'Name' });
    await name.fill('Changed');
    await dragOut(page, panel, 'right', 0.7);
    const question = page.getByRole('alertdialog');
    await question.getByRole('button', { name: 'Keep editing' }).tap();
    await expect(panel).toHaveCSS('transform', 'none');
    await expect(name).toHaveValue('Changed');

    await panel.getByRole('button', { name: 'Save' }).tap();
    await dragOut(page, panel, 'right', 0.7);
    await expect(panel).toHaveCSS('transform', 'none');
    await expect(panel).toBeVisible();
    await expect(question).toHaveCount(0);
    // Complete the pending save only after checking that the drag was ignored.
    await page.evaluate(() => window.dispatchEvent(new Event('order-saved')));
    await expect(panel).toHaveCount(0);
  });

  test('a drag over a picker closes only the picker, and discarding closes the form', async ({
    page,
  }) => {
    await showFixture(page);
    await page.getByRole('link', { name: 'Edit order' }).tap();
    const form = page.getByRole('dialog', { name: 'Edit order' });
    await form.getByRole('textbox', { name: 'Name' }).fill('Changed');
    await form.getByRole('button', { name: 'Choose' }).tap();
    const picker = page.getByRole('dialog', { name: 'Choose a department' });
    await picker.getByRole('button', { name: 'Product' }).tap();
    await dragOut(page, picker, 'bottom', 0.7);
    await expect(picker).toHaveCount(0);
    await expect(form.getByText('Picked: Product')).toBeVisible();
    await expect(form.getByRole('textbox', { name: 'Name' })).toHaveValue(
      'Changed',
    );
    await dragOut(page, form, 'right', 0.7);
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Discard' })
      .tap();
    await expect(form).toHaveCount(0);
  });

  test('a drag on content that scrolls sideways scrolls it', async ({
    page,
  }) => {
    await showFixture(page);
    await page.getByRole('link', { name: 'Edit order' }).tap();
    const panel = page.getByRole('dialog', { name: 'Edit order' });
    await opened(panel);
    const wide = panel.getByTestId('wide');
    await wide.evaluate((element) => {
      element.scrollLeft = 300;
    });
    const box = (await wide.boundingBox())!;
    const from = { x: box.x + 20, y: box.y + 40 };
    await drag(page, from, { x: 250 });
    expect(await wide.evaluate((element) => element.scrollLeft)).toBeLessThan(
      200,
    );
    // Not at its edge either, where it has nothing left to scroll.
    await wide.evaluate((element) => {
      element.scrollLeft = 0;
    });
    await drag(page, from, { x: 250 });
    await expect(panel).toHaveCSS('transform', 'none');
    await expect(panel).toBeVisible();
  });
});

base.describe('on a computer', () => {
  base.use({
    viewport: { width: 1280, height: 800 },
    hasTouch: false,
    isMobile: false,
  });

  base('a mouse still selects text', async ({ page }) => {
    await page.goto(`${applicationUrl}/tests/fixtures/touch-gestures.html`);
    await page.getByRole('button', { name: 'Open right' }).click();
    const panel = page.getByRole('dialog', { name: 'Panel right' });
    await opened(panel);
    const box = (await panel.getByText('Plain text').boundingBox())!;
    await page.mouse.move(box.x + 26, box.y + 8);
    await page.mouse.down();
    await page.mouse.move(box.x + 160, box.y + 8, { steps: 8 });
    expect(await page.evaluate(() => String(getSelection()))).not.toBe('');
    await expect(panel).toHaveCSS('transform', 'none');
    await page.mouse.up();
    await expect(panel).toBeVisible();
  });
});

const messages = Array.from({ length: 25 }, (_, index) => ({
  id: `message-${index}`,
  deliveryId: `delivery-${index}`,
  notificationId: `notification-${index}`,
  title: `Message ${index}`,
  body: 'Please read the notes.',
  target: null,
  kind: null,
  category: null,
  readAt: null as string | null,
  // Newest first, as the server lists them.
  createdAt: new Date(Date.UTC(2026, 9, 1, 8, -index)).toISOString(),
  updatedAt: '2026-10-01T08:00:00.000Z',
}));

base.describe('views of the running application', () => {
  const { E2E_USERNAME: username = '', E2E_PASSWORD: password = '' } =
    process.env;
  base.skip(
    !username || !password,
    'Set E2E_USERNAME and E2E_PASSWORD to a development account.',
  );

  let state: Awaited<ReturnType<BrowserContext['storageState']>>;
  base.beforeAll(async ({ browser }) => {
    const page = await browser.newPage(mobile);
    await page.goto(`${applicationUrl}/login?redirect=%2Fchat`);
    await page.locator('input').first().fill(username);
    await page.locator('input[type=password]').fill(password);
    await page.keyboard.press('Enter');
    await page.waitForURL(`${applicationUrl}/chat`);
    state = await page.context().storageState();
    await page.close();
  });
  base.use({
    storageState: async ({ browser: _browser }, run) => run(state),
  });

  base(
    'history.back() returns from an inbox message to the list, where it was',
    async ({ page }) => {
      const inbox = messages.map((item) => ({ ...item }));
      await page.route('**/api/notificationInApp/messages?*', (route) => {
        const query = new URL(route.request().url()).searchParams;
        const data =
          query.get('unreadOnly') === 'true'
            ? inbox.filter((item) => !item.readAt)
            : inbox;
        return route.fulfill({ json: { data, meta: { total: data.length } } });
      });
      await page.route(
        '**/api/notificationInApp/messages/*/markRead',
        (route) => {
          const id = new URL(route.request().url()).pathname.split('/').at(-2);
          const item = inbox.find((message) => message.id === id)!;
          item.readAt = new Date().toISOString();
          return route.fulfill({ json: { data: item } });
        },
      );
      await page.goto(`${applicationUrl}/chat`);
      await page.getByRole('button', { name: /^Inbox/ }).tap();
      await page
        .getByRole('dialog')
        .getByRole('link')
        .or(page.getByRole('button', { name: /open inbox|view all/i }))
        .last()
        .tap();
      await expect(page).toHaveURL(/\/inbox$/);
      await page.getByRole('tab', { name: /^Unread/ }).tap();
      await expect(page).toHaveURL(/view=unread$/);
      const list = page.locator('[data-inbox-item]');
      const row = list.filter({ hasText: 'Message 20' });
      await row.evaluate((element) => element.scrollIntoView({ block: 'end' }));
      const place = (await row.boundingBox())!.y;
      const marked = page.waitForResponse(
        '**/api/notificationInApp/messages/message-20/markRead',
      );
      await row.getByRole('button').first().tap();
      await expect(page).toHaveURL(/view=unread&item=/);
      expect((await marked).ok()).toBe(true);

      await page.evaluate(() => history.back());
      await expect(page).toHaveURL(/\/inbox\?view=unread$/);
      // The opened row stays in Unread, read, where it was.
      await expect(row).toBeVisible();
      await expect(row.getByText('Unread', { exact: true })).toHaveCount(0);
      expect(Math.abs((await row.boundingBox())!.y - place)).toBeLessThan(2);
      // The detail left no second list behind: filtering replaced the entry, so Back leaves the inbox.
      await page.evaluate(() => history.back());
      await expect(page).toHaveURL(/\/chat$/);
    },
  );

  for (const how of ['history.back()', 'a swipe']) {
    base(
      `${how} returns from the Agent panel's history list to the conversation, then closes`,
      async ({ page }) => {
        await page.goto(`${applicationUrl}/settings/users`);
        const step = async (): Promise<void> => {
          if (how === 'a swipe')
            await drag(page, { x: 60, y: 500 }, { x: 290 });
          else await page.evaluate(() => history.back());
        };
        // The phone header keeps two actions inline and moves extras into More.
        await expect(
          page.getByRole('button', { name: 'New user' }),
        ).toBeVisible();
        const more = page.getByRole('button', { name: 'More actions' });
        if (await more.isVisible()) await more.tap();
        await page.getByRole('button', { name: 'Open chat' }).tap();
        const panel = page.getByTestId('chat-panel');
        await panel.getByTestId('chat-history-button').tap();
        const arrow = panel.getByTestId('chat-history-back');
        await expect(arrow).toBeVisible();
        await opened(panel);
        await step();
        await expect(arrow).toBeHidden();
        await expect(panel.getByTestId('chat-history-button')).toBeVisible();
        await opened(panel);
        await step();
        await expect(panel).toBeHidden();
        await expect(page).toHaveURL(/\/settings\/users$/);
      },
    );
  }
});
