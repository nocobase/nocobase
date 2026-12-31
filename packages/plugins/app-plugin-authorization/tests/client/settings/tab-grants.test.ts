import { describe, expect, it } from 'vitest';

import {
  ownedGrants,
  tabOwnership,
  tabsFor,
  withOwnedGrants,
} from '../../../client/settings/tab-grants.js';

const report = { type: 'example.report', id: 'sales' } as const;

describe('permission tabs for roles and API keys', () => {
  it('shows a tab for roles unless it says otherwise, and for keys only with the types or surfaces it edits', () => {
    const tabs = [
      { key: 'members-only' },
      {
        key: 'both',
        targets: ['role', 'apiKey'] as const,
        resourceTypes: ['example.report'],
      },
      { key: 'key-without-types', targets: ['apiKey'] as const },
      {
        key: 'portal',
        targets: ['role', 'apiKey'] as const,
        surfaces: ['portal:*'],
      },
    ];
    expect(tabsFor(tabs, 'role').map((tab) => tab.key)).toEqual([
      'members-only',
      'both',
      'portal',
    ]);
    expect(tabsFor(tabs, 'apiKey').map((tab) => tab.key)).toEqual([
      'both',
      'portal',
    ]);
  });

  it('preserves sibling grants when two tabs edit different resources of one type', () => {
    const grant = (id: string) => ({
      resource: { type: 'composite', id },
      actions: [{ action: 'view' }],
    });
    const own = grant('multiApp.applications');
    const sibling = grant('deployment.instances');
    const owns = tabOwnership(
      {
        resourceTypes: ['composite'],
        ownsResource: (resource) => resource.id === own.resource.id,
      },
      () => undefined,
    );
    const grants = [own, sibling];
    expect(ownedGrants(grants, owns)).toEqual([own]);
    expect(withOwnedGrants(grants, owns, [sibling])).toEqual([sibling]);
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
