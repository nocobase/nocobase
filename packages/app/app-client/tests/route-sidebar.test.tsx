import { render, renderHook, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { createAppClientConfig } from '../src/config.js';
import {
  NavigationSelectionProvider,
  RouteSidebarContext,
  useNavigationSelection,
  useNavigationSelectionValue,
  useRouteSidebarActive,
} from '../src/index.js';
import {
  defineAppRoutes,
  defineClientPlugin,
  defineClientPlugins,
  definePersonalSettingsRoutes,
  defineSystemSettingsRoutes,
  resolveAppClientContributions,
  type AppClientRouteDefinition,
  type AppClientRouteSidebar,
} from '../src/plugins.js';
import { defineAppRuntime, resolveAppRuntime } from '../src/runtime/index.js';

const load = async () => ({ default: () => null });

function center(
  sidebar: true | AppClientRouteSidebar,
  extra: readonly AppClientRouteDefinition[] = [],
): AppClientRouteDefinition {
  return {
    name: 'center',
    path: '/center',
    auth: 'required',
    authz: 'skip',
    navigation: { title: 'Center' },
    sidebar,
    componentLoader: load,
    children: [
      {
        name: 'center-tasks',
        navigation: { title: 'Tasks' },
        children: [
          {
            name: 'center-pending',
            path: 'pending',
            navigation: { title: 'Pending' },
            componentLoader: load,
          },
        ],
      },
      {
        name: 'center-new',
        path: 'new',
        navigation: { title: 'New', visibility: 'optional' },
        componentLoader: load,
      },
      ...extra,
    ],
  };
}

function resolve(...routes: readonly AppClientRouteDefinition[]) {
  return resolveAppClientContributions([
    {
      packageName: '@example/app',
      source: 'application',
      routes: defineAppRoutes([
        {
          name: 'admin',
          path: '/admin-page',
          auth: 'required',
          authz: 'skip',
          navigation: { title: 'Admin' },
          componentLoader: load,
        },
      ]),
    },
    { packageName: '@example/center', routes: defineAppRoutes(routes) },
  ]).routes;
}

describe('route sidebar declarations', () => {
  it('normalizes sidebar: true to an empty sidebar', () => {
    const [, route] = resolve(center(true));
    expect(route?.sidebar).toEqual({});
    expect(Object.isFrozen(route?.sidebar)).toBe(true);
  });

  it('qualifies bare, app: and package-qualified route IDs', () => {
    const [, route] = resolve(
      center({
        primaryAction: { routeId: 'center-new', title: 'Start' },
        footerItems: [
          { routeId: 'app:admin' },
          { routeId: '@example/center:center-pending' },
        ],
        backLabel: 'Leave',
      }),
    );
    expect(route?.sidebar).toEqual({
      primaryAction: { routeId: '@example/center:center-new', title: 'Start' },
      footerItems: [
        { routeId: '@example/app:admin' },
        { routeId: '@example/center:center-pending' },
      ],
      backLabel: 'Leave',
    });
  });

  it('keeps an action in place as the primary action, without a page behind it', () => {
    const useAction = () => ({ onSelect: () => undefined });
    const [, route] = resolve(
      center({ primaryAction: { title: 'Compose', useAction } }),
    );
    expect(route?.sidebar?.primaryAction).toEqual({
      title: 'Compose',
      useAction,
    });
  });

  it.each([
    [{ routeId: 'center-new', title: 'Compose', useAction: () => undefined }],
    [{ title: 'Compose', useAction: 'compose' }],
    [{ useAction: () => undefined }],
  ])('rejects the malformed primary action %j', (primaryAction) => {
    expect(() =>
      resolve(
        center({
          primaryAction:
            primaryAction as unknown as AppClientRouteSidebar['primaryAction'],
        }),
      ),
    ).toThrow(/sidebar primaryAction .*(not both|hook function|title)/);
  });

  it('keeps contentLoader by reference without calling it', () => {
    let calls = 0;
    const contentLoader = async () => {
      calls += 1;
      return { default: () => null };
    };
    const [, route] = resolve(center({ contentLoader }));
    expect(route?.sidebar?.contentLoader).toBe(contentLoader);
    expect(calls).toBe(0);
  });

  it('rejects a contentLoader that is not a function', () => {
    expect(() =>
      resolve(
        center({
          contentLoader:
            'folders' as unknown as AppClientRouteSidebar['contentLoader'],
        }),
      ),
    ).toThrow(
      'Client route "@example/center:center" sidebar contentLoader must be a function.',
    );
  });

  it('rejects sidebar on settings routes', () => {
    const settingsPage = {
      name: 'prefs',
      path: 'prefs',
      sidebar: true,
      componentLoader: load,
    } as const;
    expect(() => defineSystemSettingsRoutes([settingsPage])).toThrow(
      'cannot declare sidebar in defineSystemSettingsRoutes()',
    );
    expect(() => definePersonalSettingsRoutes([settingsPage])).toThrow(
      'cannot declare sidebar in definePersonalSettingsRoutes()',
    );
  });

  it('rejects a sidebar nested in another, including through parent', () => {
    expect(() =>
      resolve(
        center(true, [
          {
            name: 'center-inner',
            path: 'inner',
            sidebar: true,
            componentLoader: load,
          },
        ]),
      ),
    ).toThrow('inside "@example/center:center"');
    expect(() =>
      resolveAppClientContributions([
        {
          packageName: '@example/center',
          routes: defineAppRoutes([center(true)]),
        },
        {
          packageName: '@example/pro',
          routes: defineAppRoutes([
            {
              name: 'pro-group',
              parent: '@example/center:center',
              navigation: { title: 'Pro' },
              sidebar: true,
              children: [{ name: 'pro', path: 'pro', componentLoader: load }],
            },
          ]),
        },
      ]),
    ).toThrow('already declares one');
  });

  it('rejects a sidebar outside the signed-in shell', () => {
    expect(() =>
      resolve({
        ...center(true),
        auth: 'optional',
      } as AppClientRouteDefinition),
    ).toThrow('requires auth "required"');
    expect(() =>
      resolve({ ...center(true), layout: 'none' } as AppClientRouteDefinition),
    ).toThrow('requires auth "required"');
  });

  it('lets another package join the sidebar with parent, without a path segment', () => {
    const routes = resolveAppClientContributions([
      {
        packageName: '@example/center',
        routes: defineAppRoutes([center(true)]),
      },
      {
        packageName: '@example/pro',
        routes: defineAppRoutes([
          {
            name: 'delegation',
            parent: '@example/center:center',
            navigation: { title: 'Delegation', order: 100 },
            children: [
              {
                name: 'delegations',
                path: 'delegations',
                navigation: { title: 'Delegations' },
                componentLoader: load,
              },
            ],
          },
        ]),
      },
    ]).routes;
    const joined = routes[0]?.children?.at(-1);
    expect(joined?.id).toBe('@example/pro:delegation');
    expect(joined?.children?.[0]?.path).toBe('/center/delegations');
  });
});

describe('route sidebar targets at start-up', () => {
  const runtimeWith = (
    sidebar: AppClientRouteSidebar,
    excludedRouteIds?: readonly string[],
  ) =>
    resolveAppRuntime(
      defineAppRuntime({
        packageName: '@example/app',
        createAppConfig: createAppClientConfig,
        plugins: defineClientPlugins([
          defineClientPlugin({
            packageName: '@example/center',
            routes: defineAppRoutes([
              center(sidebar, [
                {
                  name: 'center-untitled',
                  path: 'untitled',
                  componentLoader: load,
                },
              ]),
            ]),
          })(),
        ]),
        ...(excludedRouteIds ? { excludedRouteIds } : {}),
      }),
      { rawConfig: {} },
    );

  it('accepts existing pages', async () => {
    const runtime = await runtimeWith({
      primaryAction: { routeId: 'center-new' },
      footerItems: [{ routeId: 'center-untitled', title: 'Untitled' }],
    });
    expect(runtime.routes[0]?.sidebar?.primaryAction).toEqual({
      routeId: '@example/center:center-new',
    });
  });

  it('asks no target page of an action in place', async () => {
    const useAction = () => undefined;
    const runtime = await runtimeWith({
      primaryAction: { title: 'Compose', useAction },
    });
    expect(runtime.routes[0]?.sidebar?.primaryAction).toEqual({
      title: 'Compose',
      useAction,
    });
  });

  it('rejects missing routes and route groups', async () => {
    await expect(
      runtimeWith({ primaryAction: { routeId: 'center-missing' } }),
    ).rejects.toThrow(
      'references missing route "@example/center:center-missing"',
    );
    await expect(
      runtimeWith({ footerItems: [{ routeId: 'center-tasks' }] }),
    ).rejects.toThrow(
      'cannot target route group "@example/center:center-tasks"',
    );
  });

  it('accepts a page the application excluded', async () => {
    const runtime = await runtimeWith(
      { primaryAction: { routeId: 'center-new' } },
      ['@example/center:center-new'],
    );
    expect(
      runtime.routes[0]?.children?.map((route) => route.name),
    ).not.toContain('center-new');
  });

  it('requires a title when the target page declares none', async () => {
    await expect(
      runtimeWith({ footerItems: [{ routeId: 'center-untitled' }] }),
    ).rejects.toThrow('needs a title');
  });

  it('merges plugin sidebarFooter contributions into the target sidebar sorted by order', () => {
    const resolved = resolveAppClientContributions([
      {
        packageName: '@example/center',
        routes: [
          defineAppRoutes([
            center({
              footerItems: [
                { routeId: 'center-admin', title: 'Admin', order: 100 },
              ],
            }),
          ]),
          defineSystemSettingsRoutes([
            {
              name: 'center-admin',
              path: '/center-admin',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Admin' },
              componentLoader: load,
            },
          ]),
        ],
      },
      {
        packageName: '@example/center-pro',
        routes: [
          defineAppRoutes([
            {
              name: 'center-rules',
              parent: '@example/center:center',
              path: 'rules',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Rules' },
              sidebarFooter: true,
              componentLoader: load,
            },
          ]),
          defineSystemSettingsRoutes([
            {
              name: 'center-pro-tools',
              path: '/center-tools',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Tools' },
              sidebarFooter: {
                sidebarRouteId: '@example/center:center',
                title: 'nav.tools',
                order: 200,
              },
              componentLoader: load,
            },
          ]),
        ],
      },
    ]);
    const centerRoute = resolved.routes.find(
      (route) => route.id === '@example/center:center',
    );
    expect(centerRoute?.sidebar?.footerItems).toEqual([
      { routeId: '@example/center-pro:center-rules' },
      {
        routeId: '@example/center:center-admin',
        title: 'Admin',
        order: 100,
      },
      {
        routeId: '@example/center-pro:center-pro-tools',
        title: 'nav.tools',
        namespace: '@example/center-pro',
        order: 200,
      },
    ]);
  });

  it('rejects invalid sidebarFooter declarations', () => {
    expect(() =>
      resolveAppClientContributions([
        {
          packageName: '@example/center',
          routes: defineAppRoutes([
            {
              name: 'loose',
              path: '/loose',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Loose' },
              sidebarFooter: true,
              componentLoader: load,
            },
          ]),
        },
      ]),
    ).toThrow(/outside a route sidebar/);

    expect(() =>
      resolveAppClientContributions([
        {
          packageName: '@example/center',
          routes: defineAppRoutes([
            {
              name: 'plain',
              path: '/plain',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Plain' },
              componentLoader: load,
            },
            {
              name: 'extra',
              path: '/extra',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Extra' },
              sidebarFooter: { sidebarRouteId: 'plain' },
              componentLoader: load,
            },
          ]),
        },
      ]),
    ).toThrow(/does not declare sidebar/);

    expect(() =>
      resolveAppClientContributions([
        {
          packageName: '@example/center',
          routes: defineAppRoutes([
            center({ footerItems: [{ routeId: 'center-rules' }] }, [
              {
                name: 'center-rules',
                path: 'rules',
                navigation: { title: 'Rules' },
                sidebarFooter: true,
                componentLoader: load,
              },
            ]),
          ]),
        },
      ]),
    ).toThrow(/more than once/);
  });

  it('skips sidebarFooter when its target sidebar route was excluded', () => {
    const resolved = resolveAppClientContributions(
      [
        {
          packageName: '@example/center',
          routes: defineAppRoutes([center(true)]),
        },
        {
          packageName: '@example/center-pro',
          routes: defineSystemSettingsRoutes([
            {
              name: 'center-pro-tools',
              path: '/center-tools',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'Tools' },
              sidebarFooter: { sidebarRouteId: '@example/center:center' },
              componentLoader: load,
            },
          ]),
        },
      ],
      { excludedRouteIds: ['@example/center:center'] },
    );
    expect(
      resolved.routes.find((r) => r.id === '@example/center:center'),
    ).toBeUndefined();
  });
});

describe('route sidebar hooks', () => {
  function Selected(): ReactElement {
    return (
      <output data-testid='selected'>
        {useNavigationSelectionValue() ?? 'url'}
      </output>
    );
  }
  function Detail({ id }: { readonly id: string | undefined }): null {
    useNavigationSelection(id);
    return null;
  }

  it('declares, replaces and clears the selection', () => {
    function Harness({
      id,
      mounted,
    }: {
      readonly id?: string;
      readonly mounted: boolean;
    }): ReactElement {
      return (
        <NavigationSelectionProvider>
          <Selected />
          {mounted ? <Detail id={id} /> : null}
        </NavigationSelectionProvider>
      );
    }
    const view = render(<Harness mounted id='center-pending' />);
    expect(screen.getByTestId('selected').textContent).toBe('center-pending');
    view.rerender(<Harness mounted id='center-mine' />);
    expect(screen.getByTestId('selected').textContent).toBe('center-mine');
    view.rerender(<Harness mounted id={undefined} />);
    expect(screen.getByTestId('selected').textContent).toBe('url');
    view.rerender(<Harness mounted id='center-done' />);
    view.rerender(<Harness mounted={false} />);
    expect(screen.getByTestId('selected').textContent).toBe('url');
  });

  it('does nothing without a provider', () => {
    function Lonely(): ReactElement {
      useNavigationSelection('center-pending');
      return <Selected />;
    }
    render(<Lonely />);
    expect(screen.getByTestId('selected').textContent).toBe('url');
  });

  it('reports the active route sidebar only inside its provider', () => {
    expect(
      renderHook(() => useRouteSidebarActive()).result.current,
    ).toBeUndefined();
    expect(
      renderHook(() => useRouteSidebarActive(), {
        wrapper: ({ children }) => (
          <RouteSidebarContext.Provider value='@example/center:center'>
            {children}
          </RouteSidebarContext.Provider>
        ),
      }).result.current,
    ).toBe('@example/center:center');
  });
});
