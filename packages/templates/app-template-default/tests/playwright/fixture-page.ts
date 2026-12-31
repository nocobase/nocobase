/// <reference lib="dom" />
import {
  test as base,
  type BrowserContextOptions,
  type Page,
} from '@playwright/test';

// Keep Vite's module graph loaded. Only static fixtures with a fresh React tree
// and memory router per mount can share a page. Browser history tests use separate pages.
export function fixtureTest(url: string, options: BrowserContextOptions = {}) {
  return base.extend<Record<never, never>, { fixturePage: Page }>({
    fixturePage: [
      async ({ browser }, run) => {
        const page = await browser.newPage(options);
        await page.goto(url);
        await page.locator('#root > *').first().waitFor({ state: 'attached' });
        await run(page);
        await page.close();
      },
      { scope: 'worker' },
    ],
    page: async ({ fixturePage }, run) => {
      await fixturePage.setViewportSize(
        options.viewport ?? { width: 1280, height: 720 },
      );
      await run(fixturePage);
    },
  });
}

export async function showFixture(page: Page, search = '') {
  await page.evaluate((query) => {
    history.replaceState(null, '', location.pathname + query);
    window.dispatchEvent(new Event('remount'));
  }, search);
}
