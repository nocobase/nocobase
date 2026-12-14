import { describe, expect, it } from 'vitest';

import {
  grantsOfTypes,
  ownedGrants,
  tabOwnership,
  tabsFor,
  withOwnedGrants,
  withTabGrants,
} from '../../../client/settings/tab-grants.js';

const report = { type: 'example.report', id: 'sales' } as const;
const orders = { type: 'settings', id: 'orders' } as const;

describe('permission tabs for roles and API keys', () => {
  it('shows a tab for roles unless it says otherwise, and for keys only with the types it edits', () => {
    const tabs = [
      { key: 'members-only' },
      {
        key: 'both',
        targets: ['role', 'apiKey'] as const,
        resourceTypes: ['example.report'],
      },
      { key: 'key-without-types', targets: ['apiKey'] as const },
    ];
    expect(tabsFor(tabs, 'role').map((tab) => tab.key)).toEqual([
      'members-only',
      'both',
    ]);
    expect(tabsFor(tabs, 'apiKey').map((tab) => tab.key)).toEqual(['both']);
  });

  it('preserves sibling grants when two tabs edit different resources of one type', () => {
    const grant = (id: string) => ({
      resource: { type: 'composite', id },
      actions: [{ action: 'view' }],
    });
    const own = grant('multiApp.applications');
    const sibling = grant('deployment.instances');
    const owns = (resource: typeof own.resource) =>
      resource.id === own.resource.id;
    const grants = [own, sibling];
    expect(grantsOfTypes(grants, ['composite'], owns)).toEqual([own]);
    expect(withTabGrants(grants, ['composite'], [sibling], owns)).toEqual([
      sibling,
    ]);
  });

  it('gives a tab the grants of its types and takes back only those', () => {
    const grants = [
      { resource: orders, actions: [{ action: 'read' }] },
      { resource: report, actions: [{ action: 'view' }] },
    ];
    expect(grantsOfTypes(grants, ['example.report'])).toEqual([grants[1]]);
    expect(
      withTabGrants(
        grants,
        ['example.report'],
        [
          {
            resource: report,
            actions: [{ action: 'view' }, { action: 'export' }],
          },
          // Another type a tab does not own is ignored.
          { resource: orders, actions: [{ action: 'update' }] },
        ],
      ),
    ).toEqual([
      grants[0],
      { resource: report, actions: [{ action: 'view' }, { action: 'export' }] },
    ]);
    // A tab clearing its types removes their grants.
    expect(withTabGrants(grants, ['example.report'], [])).toEqual([grants[0]]);
  });
});

describe('what an extension tab owns', () => {
  const view = (id: string) => ({
    resource: { type: 'resource', id },
    actions: [{ action: 'view' }],
  });
  const grants = [view('orders'), view('portal.quotes'), view('users')];
  const surfaces: Record<string, string> = {
    orders: 'app',
    'portal.quotes': 'portal:supplier',
    users: 'settings',
  };
  const surfaceOf = (id: string) => surfaces[id];

  it('gives a tab the unified resources of its surfaces only, and keeps the others when it clears them', () => {
    const owns = tabOwnership(
      { resourceTypes: ['portal'], surfaces: ['portal:*'] },
      surfaceOf,
    );
    expect(ownedGrants(grants, owns)).toEqual([view('portal.quotes')]);
    expect(withOwnedGrants(grants, owns, [])).toEqual([
      view('orders'),
      view('users'),
    ]);
    // Declaring the shared type itself does not take the application's or the settings' resources either.
    const shared = tabOwnership(
      { resourceTypes: ['resource'], surfaces: ['portal:*'] },
      surfaceOf,
    );
    expect(withOwnedGrants(grants, shared, [])).toEqual([
      view('orders'),
      view('users'),
    ]);
    expect(
      ownedGrants(
        grants,
        tabOwnership({ resourceTypes: ['resource'] }, surfaceOf),
      ),
    ).toEqual([]);
  });

  it('keeps tabs registered by resource type working', () => {
    const owns = tabOwnership({ resourceTypes: ['example.report'] }, surfaceOf);
    const mixed = [
      { resource: report, actions: [{ action: 'read' }] },
      ...grants,
    ];
    expect(ownedGrants(mixed, owns)).toEqual([mixed[0]]);
    expect(withOwnedGrants(mixed, owns, [])).toEqual(grants);
  });
});
