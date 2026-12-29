/// <reference lib="dom" />
import { expect, test, type Locator, type Page } from '@playwright/test';

const applicationUrl = process.env.APP_URL;
test.skip(!applicationUrl, 'Set APP_URL to the running application entry.');
const fixture = `${applicationUrl?.replace(/\/$/, '')}/tests/fixtures/navigation-badges.html`;

/** Each row's label, count and expand button edges, and whether the label is cut short. */
async function rows(page: Page) {
  return page
    .getByRole('navigation', { name: 'Menu' })
    .locator('[data-sidebar="menu-item"]')
    .evaluateAll((items) =>
      items.map((item) => {
        const button = item.querySelector(
          ':scope > [data-slot="sidebar-menu-button"]',
        )!;
        const label = button.querySelector(':scope > span:last-child')!;
        const badge = item.querySelector(
          ':scope > [data-slot="sidebar-menu-badge"]',
        );
        const action = item.querySelector(
          ':scope > [data-slot="sidebar-menu-action"]',
        );
        const edges = (element: Element | null) => {
          if (!element) return null;
          const { left, right } = element.getBoundingClientRect();
          return { left, right };
        };
        return {
          name: button.getAttribute('aria-label') ?? label.textContent,
          label: edges(label)!,
          badge: edges(badge),
          action: edges(action),
          truncated: label.scrollWidth > label.clientWidth,
        };
      }),
    );
}

test('keeps a long label clear of the count and the expand button', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(fixture);
  await expect(
    page.getByRole('link', { name: /· 99\+|· 120/ }).first(),
  ).toBeVisible();
  let previous = '';
  await expect
    .poll(async () => {
      const current = JSON.stringify(await rows(page));
      const stable = current === previous;
      previous = current;
      return stable;
    })
    .toBe(true);
  const result = await rows(page);
  expect(result).toHaveLength(3);
  for (const row of result) {
    expect(row.truncated, row.name ?? '').toBe(true);
    if (row.badge) expect(row.label.right).toBeLessThanOrEqual(row.badge.left);
    if (row.action) {
      expect(row.label.right).toBeLessThanOrEqual(row.action.left);
      if (row.badge)
        expect(row.badge.right).toBeLessThanOrEqual(row.action.left);
    }
  }
  expect(result.filter((row) => row.badge && row.action)).toHaveLength(1);
  expect(result.filter((row) => !row.badge && row.action)).toHaveLength(1);
});

test('keeps a long settings category name on one line beside its fold arrow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(fixture);
  const category = page
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('button', { name: /^Personal messages/ });
  await expect(category).toBeVisible();
  const result = await category.evaluate((button) => {
    const label = button.querySelector(':scope > span')!;
    const arrow = button.querySelector(':scope > svg:last-child')!;
    return {
      oneLine: label.getBoundingClientRect().height <= button.clientHeight,
      truncated: label.scrollWidth > label.clientWidth,
      labelRight: label.getBoundingClientRect().right,
      arrowLeft: arrow.getBoundingClientRect().left,
    };
  });
  expect(result.oneLine).toBe(true);
  expect(result.truncated).toBe(true);
  expect(result.labelRight).toBeLessThanOrEqual(result.arrowLeft);
});

for (const locale of ['en-US', 'fa-IR'])
  test(`lines up the rows, counts and arrows of every menu level in ${locale}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${fixture}?locale=${locale}`);
    const menu = page.getByRole('navigation', { name: 'Levels' });
    await expect(menu.getByRole('link', { name: '线缆' })).toBeVisible();
    const result = await menu
      .locator(
        ':is([data-sidebar="menu-button"], [data-sidebar="menu-sub-button"], [data-sidebar="group-label"])',
      )
      .evaluateAll((buttons) =>
        buttons.map((button) => {
          const item = button.parentElement!;
          const label = button.querySelector(':scope > span')!;
          const action = item.querySelector(
            ':scope > [data-slot="sidebar-menu-action"]',
          );
          const count =
            item.querySelector(':scope > [data-slot="sidebar-menu-badge"]') ??
            button.querySelector('[data-slot="navigation-sub-badge"]');
          const arrow =
            action?.querySelector('svg') ??
            button.querySelector(':scope > span + svg:last-child');
          const rtl = getComputedStyle(button).direction === 'rtl';
          const end = (element: Element | null | undefined) =>
            element
              ? Math.round(
                  element.getBoundingClientRect()[rtl ? 'left' : 'right'],
                )
              : null;
          return {
            name: label.textContent,
            end: end(button),
            count: end(count),
            arrow: end(arrow),
            truncated: label.scrollWidth > label.clientWidth,
            centered: getComputedStyle(label).textAlign === 'center',
          };
        }),
      );
    expect(result).toHaveLength(12);
    expect(result.filter((row) => row.centered)).toEqual([]);
    expect(result.filter((row) => row.truncated)).toEqual([]);
    const columns = (values: readonly (number | null)[]) =>
      new Set(values.filter((value) => value !== null)).size;
    expect(columns(result.map((row) => row.end))).toBe(1);
    expect(columns(result.map((row) => row.arrow))).toBe(1);
    // A count beside an arrow sits before it, so only the other rows share the column.
    expect(
      columns(result.map((row) => (row.arrow === null ? row.count : null))),
    ).toBe(1);
    expect(result.filter((row) => row.arrow !== null)).toHaveLength(5);
  });

for (const width of [1440, 390])
  test(`lines up the settings search with the menu at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(fixture);
    if (width < 768)
      await page
        .getByRole('button', { name: 'Open navigation', exact: true })
        .click();
    const search = page.locator('[data-slot="settings-search"]');
    const row = page
      .getByRole('navigation', { name: 'Settings' })
      .getByRole('button', { name: /^Personal messages/ });
    const start = (locator: Locator) =>
      locator.evaluate((element) =>
        Math.round(element.getBoundingClientRect().left),
      );
    // Read again until the phone's sheet has slid in.
    await expect(async () => {
      const icon = await start(row.locator('svg').first());
      const text = await start(row.locator('span').first());
      expect(icon).toBeGreaterThan(0);
      expect(await start(search.locator('svg').first())).toBe(icon);
      const searchText = await search.locator('input').evaluate((input) => {
        const { borderInlineStartWidth, paddingInlineStart } =
          getComputedStyle(input);
        return Math.round(
          input.getBoundingClientRect().left +
            parseFloat(borderInlineStartWidth) +
            parseFloat(paddingInlineStart),
        );
      });
      expect(searchText).toBe(text);
    }).toPass({ timeout: 5_000 });
  });
