import { createApp } from '../../client/app.js';
import { createAppClientConfig } from '@nocobase/app-client';
import { defineClientPlugins } from '@nocobase/app-client/plugins';
import {
  defineAppRuntime,
  resolveAppRuntime,
} from '@nocobase/app-client/runtime';
import { describe, expect, it } from 'vitest';

import { DefaultClientServiceProvider } from '../../client/service-provider.ts';

describe('application title', () => {
  it('uses the configured title during the application lifecycle', async () => {
    const previousTitle = 'Host title';
    document.title = previousTitle;
    const app = await createTestApp('Configured application');

    await app.start();

    expect(document.title).toBe('Configured application');

    await app.shutdown();
    expect(document.title).toBe(previousTitle);
  });

  it('falls back to NocoBase for a blank configured title', async () => {
    const previousTitle = 'Host title';
    document.title = previousTitle;
    const app = await createTestApp('   ');

    await app.start();

    expect(document.title).toBe('NocoBase');

    await app.shutdown();
    expect(document.title).toBe(previousTitle);
  });
});

it('replaces the page icons with the configured favicon while the application runs', async () => {
  document.head.innerHTML =
    '<link rel="icon" href="/assets/favicon.ico" sizes="32x32" /><link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />';
  const app = await createTestApp('Acme', {
    favicon: 'https://cdn.example/acme.ico',
  });

  await app.start();

  expect(
    [...document.querySelectorAll('link[rel~="icon"]')].map((link) =>
      link.getAttribute('href'),
    ),
  ).toEqual(['https://cdn.example/acme.ico']);

  await app.shutdown();
  expect(
    [...document.querySelectorAll('link[rel~="icon"]')].map((link) =>
      link.getAttribute('href'),
    ),
  ).toEqual(['/assets/favicon.ico', '/assets/favicon.svg']);
});

async function createTestApp(title: string, app: Record<string, unknown> = {}) {
  const runtime = await resolveAppRuntime(
    defineAppRuntime({
      packageName: '@example/app',
      createAppConfig: createAppClientConfig,
      serviceProviders: [DefaultClientServiceProvider],
      reactProviders: [],
      routes: [],
      plugins: defineClientPlugins([]),
    }),
    { rawConfig: { app: { title, ...app } } },
  );
  return createApp(runtime);
}
