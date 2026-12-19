import { renderHook } from '@testing-library/react';
import { createElement, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { ClientApplicationContext } from '../src/application-context.js';
import type { ClientApplication } from '../src/application.js';
import { createAppClientConfig } from '../src/config.js';
import { useUserMenuItems } from '../src/hooks.js';
import { defineClientPlugin, defineClientPlugins } from '../src/plugins.js';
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
  });
});
