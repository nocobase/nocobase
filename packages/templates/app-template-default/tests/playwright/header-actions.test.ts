/// <reference lib="dom" />
import { expect, test, type Locator } from '@playwright/test';

const applicationUrl = process.env.APP_URL;
test.skip(!applicationUrl, 'Set APP_URL to the running application entry.');
const fixture = `${applicationUrl?.replace(/\/$/, '')}/tests/fixtures/header-actions.html`;

/** Whether a button draws its border and its ground, and its size. */
async function look(button: Locator) {
  return button.evaluate((element) => {
    // Colors change with a transition; read where they end.
    for (const animation of element.getAnimations()) animation.finish();
    const css = getComputedStyle(element);
    const drawn = (color: string) => {
      const context = document.createElement('canvas').getContext('2d')!;
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return context.getImageData(0, 0, 1, 1).data[3] > 0;
    };
    const { width, height } = element.getBoundingClientRect();
    return {
      border: drawn(css.borderTopColor),
      ground: drawn(css.backgroundColor),
      size: `${width}x${height}`,
    };
  });
}

for (const mode of ['light', 'dark']) {
  const url = mode === 'dark' ? `${fixture}?dark` : fixture;

  test(`${mode}: a phone draws the ordinary actions and More as bare icons until they open`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto(url);
    const inbox = page.getByRole('button', { name: 'Inbox' });
    const more = page.getByRole('button', { name: 'More actions' });
    await expect(more).toBeVisible();
    const { size } = await look(page.getByRole('button', { name: 'Demo' }));
    for (const button of [inbox, more]) {
      expect(await look(button)).toEqual({
        border: false,
        ground: false,
        size,
      });
      await button.click();
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      expect(await look(button)).toEqual({ border: false, ground: true, size });
    }
    // Those inside More and beside the account menu keep their own look.
    for (const name of ['Settings', 'Demo']) {
      expect(await look(page.getByRole('button', { name }))).toEqual({
        border: true,
        ground: true,
        size,
      });
    }
  });

  test(`${mode}: the current page's button keeps its border and ground on a phone`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto(`${fixture}?current${mode === 'dark' ? '&dark' : ''}`);
    const inbox = page.getByRole('button', { name: 'Inbox' });
    await expect(inbox).toBeVisible();
    expect(await look(inbox)).toMatchObject({ border: true, ground: true });
  });

  test(`${mode}: a wider screen keeps every button's border and ground`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto(url);
    for (const name of ['Inbox', 'Assistant', 'Settings', 'Demo']) {
      const button = page.getByRole('button', { name });
      await expect(button).toBeVisible();
      expect(await look(button)).toMatchObject({ border: true, ground: true });
    }
  });
}

test('a phone keeps a 99+ count clear of the next button', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto(fixture);
  await expect(page.getByText('99+')).toHaveCount(2);
  const edges = await page.getByTestId('header-actions').evaluate((bar) =>
    [...bar.querySelectorAll('[data-slot="header-action-badge"]')].map(
      (badge) => {
        const { left, right } = badge.getBoundingClientRect();
        const next = [...bar.querySelectorAll('button')].find(
          (button) =>
            !button.contains(badge) &&
            button.getBoundingClientRect().left > left,
        )!;
        const icon = next.querySelector('svg')!;
        return {
          right,
          next: next.getBoundingClientRect().left,
          icon: icon.getBoundingClientRect().left,
        };
      },
    ),
  );
  expect(edges).toHaveLength(2);
  for (const { right, icon } of edges) expect(right).toBeLessThan(icon);
});
