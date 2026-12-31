import { renderHook } from '@testing-library/react';
import { createElement, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { ClientApplicationContext } from '../src/application-context.js';
import type { ClientApplication } from '../src/application.js';
import { createAppClientConfig } from '../src/config.js';
import { useUserMenuItems } from '../src/hooks.js';
import {
  defineAppRoutes,
  defineClientPlugin,
  defineClientPlugins,
} from '../src/plugins.js';
import { defineAppRuntime, resolveAppRuntime } from '../src/runtime/index.js';
import {
  defineUserMenuItemOverrides,
  defineUserMenuItems,
  type AppClientUserMenuItemProps,
} from '../src/user-menu-items.js';

const CliEntry = ({ closeMenu }: AppClientUserMenuItemProps): ReactElement =>
  createElement('button', { onClick: closeMenu }, 'Use in agent');
const CliOverlay = (): ReactElement => createElement('div', null, 'CLI dialog');
const CustomEntry = ({ closeMenu }: AppClientUserMenuItemProps): ReactElement =>
  createElement('button', { onClick: closeMenu }, 'Custom');
const Replacement = ({ closeMenu }: AppClientUserMenuItemProps): ReactElement =>
  createElement('button', { onClick: closeMenu }, 'Replaced');

const agentsPlugin = defineClientPlugin<{ readonly cliEntry?: boolean }>({
  packageName: '@example/agents',
  userMenuItems: (options) =>
    options.cliEntry === false
      ? []
      : [
          {
            name: 'agents.cli',
            order: 10,
            component: CliEntry,
            overlay: CliOverlay,
          },
        ],
});

async function runtimeWith(
  options: Partial<Parameters<typeof defineAppRuntime>[0]> = {},
) {
  return resolveAppRuntime(
    defineAppRuntime({
      packageName: '@example/app',
      createAppConfig: createAppClientConfig,
      plugins: defineClientPlugins([agentsPlugin()]),
      ...options,
    }),
    { rawConfig: {} },
  );
}

describe('user menu items', () => {
  it('orders application and plugin items, preserves overlays, and applies overrides', async () => {
    const runtime = await runtimeWith({
      userMenuItems: [{ name: 'host.docs', order: 5, component: CustomEntry }],
    });
    expect(runtime.userMenuItems?.map((item) => item.name)).toEqual([
      'host.docs',
      'agents.cli',
    ]);
    expect(runtime.userMenuItems?.[1]?.overlay).toBe(CliOverlay);

    const overridden = await runtimeWith({
      userMenuItems: [{ name: 'host.docs', order: 5, component: CustomEntry }],
      userMenuItemOverrides: [
        { name: 'host.docs', hidden: true },
        { name: 'agents.cli', component: Replacement, order: 1 },
      ],
    });
    expect(overridden.userMenuItems?.map((item) => item.name)).toEqual([
      'agents.cli',
    ]);
    expect(overridden.userMenuItems?.[0]?.component).toBe(Replacement);
    expect(overridden.userMenuItems?.[0]?.overlay).toBe(CliOverlay);
  });

  it('exposes registered items via useUserMenuItems and returns empty outside an app', async () => {
    expect(renderHook(() => useUserMenuItems()).result.current).toEqual([]);

    const runtime = await runtimeWith();
    const wrapper = ({ children }: { readonly children?: ReactElement }) =>
      createElement(
        ClientApplicationContext.Provider,
        { value: { runtime } as ClientApplication },
        children,
      );
    const { result } = renderHook(() => useUserMenuItems(), { wrapper });
    expect(result.current.map((item) => item.name)).toEqual(['agents.cli']);
  });

  it('rejects duplicate names, invalid overrides, and missing override targets', async () => {
    await expect(
      runtimeWith({
        userMenuItems: [{ name: 'agents.cli', component: CustomEntry }],
      }),
    ).rejects.toThrow('already registered');

    await expect(
      runtimeWith({
        userMenuItemOverrides: [{ name: 'missing', hidden: true }],
      }),
    ).rejects.toThrow('missing user menu item');

    expect(() =>
      defineUserMenuItems([{ name: 'bad name!', component: CustomEntry }]),
    ).toThrow('unsupported characters');

    expect(() =>
      defineUserMenuItemOverrides([
        // @ts-expect-error cannot combine hidden and replacement
        { name: 'agents.cli', hidden: true, order: 2 },
      ]),
    ).toThrow('cannot both hide the item and replace it');
    expect(() =>
      defineUserMenuItems([
        { name: 'docs', component: CustomEntry, visibility: 'hidden' as never },
      ]),
    ).toThrow(
      'User menu item "docs" visibility must be "default" or "optional".',
    );
    expect(() =>
      defineUserMenuItems([
        { name: 'docs', component: CustomEntry, routeId: ' ' },
      ]),
    ).toThrow('User menu item "docs" routeId must not be empty.');
  });

  it('keeps an optional visibility and resolves page targets against the host, dropping excluded ones', async () => {
    const page = async () => ({ default: CustomEntry });
    const routes = defineAppRoutes([
      { name: 'docs', path: '/docs', authz: 'skip', componentLoader: page },
      { name: 'help', path: '/help', authz: 'skip', componentLoader: page },
    ]);
    const runtime = await runtimeWith({
      routes,
      userMenuItems: [
        {
          name: 'host.docs',
          component: CustomEntry,
          routeId: ' app:docs ',
          visibility: 'optional',
        },
        { name: 'host.help', component: CustomEntry, routeId: 'app:help' },
      ],
    });
    expect(
      runtime.userMenuItems?.map(({ name, routeId, visibility }) => [
        name,
        routeId,
        visibility,
      ]),
    ).toEqual([
      ['host.docs', '@example/app:docs', 'optional'],
      ['host.help', '@example/app:help', undefined],
      ['agents.cli', undefined, undefined],
    ]);
    const excluded = await runtimeWith({
      routes,
      excludedRouteIds: ['@example/app:docs'],
      userMenuItems: [
        { name: 'host.docs', component: CustomEntry, routeId: 'app:docs' },
      ],
    });
    expect(excluded.userMenuItems?.map(({ name }) => name)).toEqual([
      'agents.cli',
    ]);
  });

  it.each([
    ['app:typo', 'references missing route "@example/app:typo"'],
    ['app:group', 'cannot target route group "@example/app:group"'],
  ])('rejects the page target %s', async (routeId, error) => {
    await expect(
      runtimeWith({
        routes: defineAppRoutes([
          {
            name: 'group',
            navigation: { title: 'Group' },
            children: [
              {
                name: 'page',
                path: '/page',
                authz: 'skip',
                componentLoader: async () => ({ default: CustomEntry }),
              },
            ],
          },
        ]),
        userMenuItems: [{ name: 'host.link', component: CustomEntry, routeId }],
      }),
    ).rejects.toThrow(`User menu item "host.link" ${error}.`);
  });
});
