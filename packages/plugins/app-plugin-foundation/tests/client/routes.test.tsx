import type { AppProductEdition } from '@nocobase/app-client';
import {
  applyClientRouteComponentOverrides,
  pageAccess,
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';

import plugin, {
  type FoundationClientPluginOptions,
} from '../../client/plugin.js';

afterEach(() => {
  document.getElementById('nocobase-runtime-config')?.remove();
});

function flatten(
  routes: readonly AppClientRegisteredRoute[],
): AppClientRegisteredRoute[] {
  return routes.flatMap((route) => [route, ...flatten(route.children ?? [])]);
}

function pluginRoutes(
  options?: FoundationClientPluginOptions,
): AppClientRegisteredRoute[] {
  const registration = plugin(options);
  return flatten(
    resolveAppClientContributions([
      {
        packageName: registration.packageName,
        routes: registration.routes,
      },
    ]).routes,
  ).filter((route) => route.packageName === registration.packageName);
}

function writePublicConfig(publicConfig: Record<string, unknown>): void {
  const script = document.createElement('script');
  script.id = 'nocobase-runtime-config';
  script.type = 'application/json';
  script.textContent = JSON.stringify({
    version: 1,
    config: {},
    public: publicConfig,
  });
  document.head.append(script);
}

describe('plugins routes', () => {
  it('registers the plugins page in System settings behind the plugins page grant', () => {
    const page = pluginRoutes().find(({ name }) => name === 'plugins');
    expect(page).toMatchObject({
      id: '@nocobase/app-plugin-foundation:plugins',
      path: '/settings/plugins',
      auth: 'required',
      authz: pageAccess('settings.plugins'),
      navigation: { title: 'nav.plugins' },
    });
  });

  it.each([
    '/settings/foundation',
    '/settings/capabilities',
    '/settings/capabilities/:entryId',
  ])('sends %s to the plugins page', async (path) => {
    const route = pluginRoutes().find((item) => item.path === path);
    expect(route).toMatchObject({ authz: 'skip' });
    expect(route?.navigation).toBeUndefined();
    const { default: Redirect } = await route!.componentLoader!();
    function Location() {
      const location = useLocation();
      return createElement('p', null, location.pathname + location.search);
    }
    render(
      createElement(
        MemoryRouter,
        {
          initialEntries: [path.replace(':entryId', 'users') + '?from=old'],
        },
        createElement(
          Routes,
          null,
          createElement(Route, {
            path,
            element: createElement(Redirect),
          }),
          createElement(Route, {
            path: '/settings/plugins',
            element: createElement(Location),
          }),
        ),
      ),
    );
    expect(
      await screen.findByText('/settings/plugins?from=old'),
    ).toBeInTheDocument();
  });

  it('lets an application replace the whole page by its route id', async () => {
    const MyPlugins = () => null;
    const routes = applyClientRouteComponentOverrides(
      resolveAppClientContributions([
        {
          packageName: '@nocobase/app-plugin-foundation',
          routes: plugin().routes,
        },
      ]).routes,
      [
        {
          routeId: '@nocobase/app-plugin-foundation:plugins',
          componentLoader: async () => ({ default: MyPlugins }),
        },
      ],
    );
    const page = flatten(routes).find(({ name }) => name === 'plugins');
    expect((await page!.componentLoader!()).default).toBe(MyPlugins);
  });

  it('registers Edition and support only when the application edition is Community', () => {
    const community = pluginRoutes({ edition: 'ce' }).find(
      ({ name }) => name === 'edition',
    );
    expect(community).toMatchObject({
      id: '@nocobase/app-plugin-foundation:edition',
      path: '/settings/edition',
      auth: 'required',
      authz: pageAccess('settings.edition'),
      navigation: {
        title: 'nav.edition',
        description: 'nav.editionDescription',
        order: 900,
      },
      breadcrumb: { title: 'nav.edition' },
    });

    for (const edition of ['pro', 'ee', undefined] as (
      AppProductEdition | undefined
    )[]) {
      expect(
        pluginRoutes(edition ? { edition } : undefined).find(
          ({ name }) => name === 'edition',
        ),
      ).toBeUndefined();
    }
  });

  it.each([
    [{ app: { edition: 'ce' } }, true],
    [{ app: { edition: 'pro' } }, false],
    [{ app: { edition: 'ee' } }, false],
    [{ app: {} }, false],
    [{}, false],
  ])(
    'reads the published app edition %j when plugin() takes no options',
    (publicConfig, expected) => {
      writePublicConfig(publicConfig);
      const edition = pluginRoutes().find(({ name }) => name === 'edition');
      expect(Boolean(edition)).toBe(expected);
    },
  );
});
