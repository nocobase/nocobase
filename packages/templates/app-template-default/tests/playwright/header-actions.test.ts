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
    const demo = await look(page.getByRole('button', { name: 'Demo' }));
    const [width, height] = demo.size.split('x').map(Number);
    // A bare icon is a little narrower than a bordered button, and as tall.
    const size = `${width * 0.9}x${height}`;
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
      expect(await look(page.getByRole('button', { name }))).toMatchObject({
        border: true,
        ground: true,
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

test('a phone keeps a 99+ count whole and clear of the next icon beside an open More', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(fixture);
  await expect(page.getByText('99+')).toHaveCount(2);
  const more = page.getByRole('button', { name: 'More actions' });
  for (const open of [false, true]) {
    if (open) await more.click();
    await expect(more).toHaveAttribute('aria-expanded', String(open));
    const bar = await page.getByTestId('header-actions').evaluate((element) => {
      const box = (target: Element) => target.getBoundingClientRect();
      const [inbox, moreButton, demo] = element.querySelectorAll('button');
      const badges = [
        ...element.querySelectorAll<HTMLElement>(
          '[data-slot="header-action-badge"]',
        ),
      ];
      const [first] = badges;
      // The count ignores the pointer; let it be hit to read what is drawn on top at its right end.
      first.style.pointerEvents = 'auto';
      const { right, top, height } = box(first);
      const onTop = document.elementFromPoint(right - 3, top + height / 2);
      first.style.pointerEvents = '';
      return {
        countOnTop: onTop === first,
        // The ring in the background color around a count is 2px wide.
        counts: badges.map((badge) => box(badge).right + 2),
        nextIcons: [moreButton, demo].map(
          (button) => box(button.querySelector('svg')!).left,
        ),
        dots: Math.min(
          ...[...moreButton.querySelectorAll('circle')].map(
            // Half the dot's stroke lies outside its box.
            (dot) => box(dot).left - 1,
          ),
        ),
        gap: box(moreButton).left - box(inbox).right,
        pinnedGap: box(demo).left - box(moreButton).right,
      };
    });
    expect(bar.countOnTop).toBe(true);
    expect(bar.gap).toBe(0);
    expect(bar.pinnedGap).toBeGreaterThan(4);
    expect(bar.counts[0]).toBeLessThan(bar.dots);
    expect(bar.counts[1]).toBeLessThan(bar.nextIcons[1]);
  }
});
