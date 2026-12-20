import { expect, it } from 'vitest';
import { matchRouteTree } from '../src/menu/route-match.js';
import {
  defineAppRoutes,
  resolveAppClientContributions,
  applyClientRouteComponentOverrides,
  type AppClientRouteDefinition,
} from '../src/plugins.js';
const componentLoader = async () => ({ default: () => null });
it('resolves nested pages and pathless navigation groups as trees', () => {
  const result = resolveAppClientContributions([
    {
      packageName: 'example',
      routes: defineAppRoutes([
        {
          name: 'business',
          navigation: { title: 'Business' },
          children: [
            {
              name: 'orders',
              path: '/orders',
              navigation: { title: 'Orders' },
              authz: {
                resource: { type: 'page', id: 'orders' },
                action: 'access',
              },
              componentLoader,
              children: [
                {
                  name: 'detail',
                  path: ':orderId',
                  authz: 'skip',
                  componentLoader,
                },
              ],
            },
          ],
        },
      ]),
    },
  ]);
  expect(result.routes[0]?.children?.[0]).toMatchObject({
    id: 'example:orders',
    path: '/orders',
    children: [{ id: 'example:detail', path: '/orders/:orderId' }],
  });
});
it('overrides nested pages without losing their children', () => {
  const result = resolveAppClientContributions([
    {
      packageName: 'example',
      routes: defineAppRoutes([
        {
          name: 'orders',
          path: '/orders',
          authz: { resource: { type: 'page', id: 'orders' }, action: 'access' },
          componentLoader,
          children: [
            {
              name: 'detail',
              path: ':orderId',
              authz: 'skip',
              componentLoader,
            },
          ],
        },
      ]),
    },
  ]);
  expect(
    applyClientRouteComponentOverrides(result.routes, [
      { routeId: 'example:detail', componentLoader },
    ])[0]?.children,
  ).toHaveLength(1);
});
it('rejects dynamic menu links and changed child authentication', () => {
  expect(() =>
    resolveAppClientContributions([
      {
        packageName: 'example',
        routes: defineAppRoutes([
          {
            name: 'detail',
            path: '/orders/:id',
            navigation: { title: 'Detail' },
            authz: {
              resource: { type: 'page', id: 'detail' },
              action: 'access',
            },
            componentLoader,
          },
        ]),
      },
    ]),
  ).toThrow(/navigation/i);
  expect(() =>
    resolveAppClientContributions([
      {
        packageName: 'example',
        routes: defineAppRoutes([
          {
            name: 'orders',
            path: '/orders',
            authz: {
              resource: { type: 'page', id: 'orders' },
              action: 'access',
            },
            componentLoader,
            children: [
              {
                name: 'detail',
                path: ':id',
                auth: 'optional',
                authz: 'skip',
                componentLoader,
              },
            ],
          },
        ]),
      },
    ]),
  ).toThrow(/auth/i);
});

it('rejects duplicate app names and conflicting child paths across groups', () => {
  const group = (name: string, childName: string, path: string) => ({
    name,
    navigation: { title: name },
    children: [
      {
        name: childName,
        path,
        authz: { resource: { type: 'page', id: childName }, action: 'access' },
        componentLoader,
      },
    ],
  });
  expect(() =>
    resolveAppClientContributions([
      {
        packageName: 'example',
        routes: defineAppRoutes([
          group('one', 'same', '/one'),
          group('two', 'same', '/two'),
        ]),
      },
    ]),
  ).toThrow(/duplicate client route name/);
  expect(() =>
    resolveAppClientContributions([
      {
        packageName: 'example',
        routes: defineAppRoutes([
          group('one', 'first', '/records/:id'),
          group('two', 'second', '/records/:recordId'),
        ]),
      },
    ]),
  ).toThrow(/conflicts/);
});

it('freezes recursive declarations and rejects overrides of groups', () => {
  const declaration = defineAppRoutes([
    {
      name: 'group',
      navigation: { title: 'Group' },
      children: [
        {
          name: 'page',
          path: '/page',
          authz: { resource: { type: 'page', id: 'page' }, action: 'access' },
          componentLoader,
        },
      ],
    },
  ]);
  expect(Object.isFrozen(declaration.routes[0]?.children?.[0])).toBe(true);
  expect(Object.isFrozen(declaration.routes[0]?.navigation)).toBe(true);
  const result = resolveAppClientContributions([
    { packageName: 'example', routes: declaration },
  ]);
  expect(() =>
    applyClientRouteComponentOverrides(result.routes, [
      { routeId: 'example:group', componentLoader },
    ]),
  ).toThrow(/group/);
});

it('resolves multiple navigation groups without changing descendant authentication or identity', () => {
  const result = resolveAppClientContributions([
    {
      packageName: 'example',
      routes: defineAppRoutes([
        {
          name: 'outer',
          auth: 'optional',
          navigation: { title: 'Outer' },
          children: [
            {
              name: 'inner',
              path: 'catalog',
              navigation: { title: 'Inner' },
              children: [
                { name: 'page', path: 'items', authz: 'skip', componentLoader },
              ],
            },
          ],
        },
      ]),
    },
  ]);
  expect(result.routes[0]?.children?.[0]?.children?.[0]).toMatchObject({
    id: 'example:page',
    path: '/catalog/items',
    auth: 'optional',
  });
});

it('preserves the parent and sibling loaders when overriding a nested page', async () => {
  const original = () => null;
  const replacement = () => null;
  const result = resolveAppClientContributions([
    {
      packageName: 'example',
      routes: defineAppRoutes([
        {
          name: 'parent',
          path: '/parent',
          authz: { resource: { type: 'page', id: 'parent' }, action: 'access' },
          componentLoader: async () => ({ default: original }),
          children: [
            { name: 'child', path: 'child', authz: 'skip', componentLoader },
          ],
        },
      ]),
    },
  ]);
  const overridden = applyClientRouteComponentOverrides(result.routes, [
    {
      routeId: 'example:child',
      componentLoader: async () => ({ default: replacement }),
    },
  ]);
  expect((await overridden[0]!.componentLoader!()).default).toBe(original);
  expect((await overridden[0]!.children![0]!.componentLoader!()).default).toBe(
    replacement,
  );
  expect(overridden[0]?.children?.[0]?.path).toBe('/parent/child');
});

it('names a child page through breadcrumb without putting it in a menu', () => {
  const result = resolveAppClientContributions([
    {
      packageName: 'example',
      routes: defineAppRoutes([
        {
          name: 'orders',
          path: '/orders',
          navigation: { title: 'Orders' },
          authz: { resource: { type: 'page', id: 'orders' }, action: 'access' },
          componentLoader,
          children: [
            // A menu entry needs a static path, so a detail page can only name itself through `breadcrumb`.
            {
              name: 'detail',
              path: ':orderId',
              breadcrumb: { title: 'Order detail' },
              authz: 'skip',
              componentLoader,
            },
            {
              name: 'preview',
              path: 'preview',
              authz: 'skip',
              componentLoader,
            },
          ],
        },
      ]),
    },
  ]);
  const orders = result.routes[0];

  // A menu entry is not a trail entry: declaring only `navigation` keeps the route out of the breadcrumb.
  expect(orders?.breadcrumb).toBeUndefined();
  expect(orders?.children?.[0]).toMatchObject({
    path: '/orders/:orderId',
    breadcrumb: { title: 'Order detail' },
  });
  expect(orders?.children?.[0]?.navigation).toBeUndefined();
  // Structure that names no destination carries no breadcrumb, which is how a consumer tells the two apart.
  expect(orders?.children?.[1]?.breadcrumb).toBeUndefined();
});

it('keeps the menu title and the breadcrumb title independent', () => {
  const result = resolveAppClientContributions([
    {
      packageName: 'example',
      routes: defineAppRoutes([
        {
          name: 'orders',
          path: '/orders',
          breadcrumb: { title: 'All orders' },
          navigation: { title: 'Orders' },
          authz: { resource: { type: 'page', id: 'orders' }, action: 'access' },
          componentLoader,
        },
      ]),
    },
  ]);

  expect(result.routes[0]).toMatchObject({
    breadcrumb: { title: 'All orders' },
    navigation: { title: 'Orders' },
  });
});

it('rejects a blank title', () => {
  expect(() =>
    resolveAppClientContributions([
      {
        packageName: 'example',
        routes: defineAppRoutes([
          {
            name: 'orders',
            path: '/orders',
            breadcrumb: { title: '  ' },
            authz: {
              resource: { type: 'page', id: 'orders' },
              action: 'access',
            },
            componentLoader,
          },
        ]),
      },
    ]),
  ).toThrow(/must define a non-empty title/);
});

it('rejects an empty breadcrumb title', () => {
  expect(() =>
    resolveAppClientContributions([
      {
        packageName: 'example',
        routes: defineAppRoutes([
          {
            name: 'orders',
            path: '/orders',
            breadcrumb: { title: '' },
            navigation: { title: 'Orders' },
            authz: {
              resource: { type: 'page', id: 'orders' },
              action: 'access',
            },
            componentLoader,
          },
        ]),
      },
    ]),
  ).toThrow(/must define a non-empty title/);
});

/** A center page with a pathless heading group over its lists, a detail page and an optional default child. */
function center(extra: { readonly defaultChild?: string } = {}) {
  return resolveAppClientContributions([
    {
      packageName: 'example',
      routes: defineAppRoutes([
        {
          name: 'center',
          path: '/center',
          authz: 'skip',
          ...extra,
          componentLoader,
          children: [
            {
              name: 'lists',
              navigation: { title: 'Lists' },
              children: [
                { name: 'pending', path: 'pending', componentLoader },
                { name: 'done', path: 'done', componentLoader },
              ],
            },
            { name: 'item', path: ':id', componentLoader },
          ],
        },
      ]),
    },
  ]).routes;
}
it('matches a pathless group only through its children, never at its parent address alone', () => {
  const ids = (pathname: string) =>
    matchRouteTree(center(), pathname)?.map(({ route }) => route.id);
  expect(ids('/center')).toEqual(['example:center']);
  expect(ids('/center/pending')).toEqual([
    'example:center',
    'example:lists',
    'example:pending',
  ]);
  expect(ids('/center/7')).toEqual(['example:center', 'example:item']);
});
it('resolves a default child to a descendant page and rejects any other target', () => {
  expect(center({ defaultChild: 'pending' })[0]?.defaultChild).toEqual({
    routeId: 'example:pending',
    path: '/center/pending',
  });
  expect(center()[0]).not.toHaveProperty('defaultChild');
  expect(() => center({ defaultChild: 'missing' })).toThrow(
    'Client route "example:center" defaultChild "example:missing" must name a descendant of the route.',
  );
  expect(() =>
    resolveAppClientContributions([
      {
        packageName: 'example',
        routes: defineAppRoutes([
          { name: 'home', path: '/home', authz: 'skip', componentLoader },
          {
            name: 'center',
            path: '/center',
            authz: 'skip',
            defaultChild: 'home',
            componentLoader,
            children: [{ name: 'pending', path: 'pending', componentLoader }],
          },
        ]),
      },
    ]),
  ).toThrow('defaultChild "example:home" must name a descendant of the route.');
  expect(() => center({ defaultChild: 'item' })).toThrow(
    'defaultChild "example:item" must be a page with a static path other than "/center".',
  );
  expect(() => center({ defaultChild: 'lists' })).toThrow(
    'defaultChild "example:lists" must be a page',
  );
  expect(() =>
    resolveAppClientContributions([
      {
        packageName: 'example',
        routes: defineAppRoutes([
          {
            name: 'section',
            navigation: { title: 'Section' },
            defaultChild: 'pending',
            children: [
              {
                name: 'pending',
                path: '/pending',
                authz: 'skip',
                componentLoader,
              },
            ],
          },
        ]),
      },
    ]),
  ).toThrow(
    'Client route group "example:section" cannot declare defaultChild without an address of its own.',
  );
  // A group with an address of its own may send it to a page below.
  const [section] = resolveAppClientContributions([
    {
      packageName: 'example',
      routes: defineAppRoutes([
        {
          name: 'section',
          path: '/section',
          navigation: { title: 'Section' },
          defaultChild: 'overview',
          children: [
            {
              name: 'overview',
              path: 'overview',
              authz: 'skip',
              componentLoader,
            },
          ],
        },
      ]),
    },
  ]).routes;
  expect(section?.defaultChild?.path).toBe('/section/overview');
});

/** A section group at `/section` with an overview page below it, plus extra routes inside the group and beside it. */
function section(
  options: {
    readonly defaultChild?: string;
    readonly inside?: readonly AppClientRouteDefinition[];
    readonly beside?: readonly AppClientRouteDefinition[];
  } = {},
) {
  return resolveAppClientContributions([
    {
      packageName: 'example',
      routes: defineAppRoutes([
        ...(options.beside ?? []),
        {
          name: 'section',
          path: '/section',
          navigation: { title: 'Section' },
          ...(options.defaultChild
            ? { defaultChild: options.defaultChild }
            : {}),
          children: [
            ...(options.inside ?? []),
            {
              name: 'overview',
              path: 'overview',
              authz: 'skip',
              componentLoader,
            },
          ],
        },
      ]),
    },
  ]).routes;
}
const sectionHome = (path: string): AppClientRouteDefinition => ({
  name: 'section-home',
  path,
  authz: 'skip',
  componentLoader,
});
it('keeps a default child from taking an address a page already serves', () => {
  // A group declaring `path: '/'` under a page sits at the page's address, which stays the page's.
  expect(() =>
    resolveAppClientContributions([
      {
        packageName: 'example',
        routes: defineAppRoutes([
          {
            name: 'center',
            path: '/center',
            authz: 'skip',
            componentLoader,
            children: [
              {
                name: 'lists',
                path: '/',
                navigation: { title: 'Lists' },
                defaultChild: 'pending',
                children: [
                  { name: 'pending', path: 'pending', componentLoader },
                ],
              },
            ],
          },
        ]),
      },
    ]),
  ).toThrow(
    'Client route group "example:lists" cannot declare defaultChild without an address of its own.',
  );
  // A home page at the group's address, inside the group or beside it, conflicts with its redirect.
  expect(() =>
    section({ defaultChild: 'overview', inside: [sectionHome('/')] }),
  ).toThrow(
    'Client route path "/section" from plugin "example" conflicts with route "example:section"',
  );
  expect(() =>
    section({ defaultChild: 'overview', beside: [sectionHome('/section')] }),
  ).toThrow(
    'Client route path "/section" from plugin "example" conflicts with route "example:section-home"',
  );
});
it('lets a plain group share its address with a home page', () => {
  const ids = (routes: ReturnType<typeof section>) =>
    matchRouteTree(routes, '/section')?.map(({ route }) => route.id);
  expect(ids(section({ inside: [sectionHome('/')] }))).toEqual([
    'example:section',
    'example:section-home',
  ]);
  expect(ids(section({ beside: [sectionHome('/section')] }))).toEqual([
    'example:section-home',
  ]);
});
