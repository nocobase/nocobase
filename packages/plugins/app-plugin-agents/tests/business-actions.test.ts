/**
 * The business actions agents work with when the application wires none of its own: read from what plugins register
 * with the authorization plugin, offered to every agent where the plugin says so, and held within the person's roles.
 */
import type { AppAuthorization } from '@nocobase/app-plugin-authorization';
import { ResourceItems, type ResourceRef } from '@nocobase/authorization/core';
import { describe, expect, it } from 'vitest';

import { createAgentActionCatalog } from '../server/core/agents/actions.js';
import {
  AGENTS_VIEW_ACTION,
  RUN_SELF_ACTION,
  createCallerGate,
} from '../server/core/callers/index.js';
import {
  businessActionGate,
  businessActions,
  installBusinessActionFallbacks,
} from '../server/providers/business-actions.js';

const deals = new ResourceItems();
deals.add({
  id: 'crm.deals',
  title: { key: 'deals', ns: 'crm' },
  actions: [
    { name: 'view', title: { key: 'view', ns: 'crm' }, agentDefault: true },
    { name: 'comment', agentDefault: true },
    { name: 'export' },
    { name: 'delete', humanOnly: { key: 'deleteHuman', ns: 'crm' } },
  ],
});
const reports = new ResourceItems();
reports.add({ id: 'reports.sales', title: 'Sales', actions: ['view'] });
// A type the plugin files under Business by its default section, with no placement of its own.
const books = new ResourceItems();
books.add({
  id: 'books.loans',
  title: 'Loans',
  actions: [{ name: 'view', agentDefault: true }],
});

/** Bob's roles grant these; a key scope narrows them further. */
const grants: Record<string, readonly string[]> = {
  bob: ['crm.deals/view', 'crm.deals/delete', 'crm.deals/export'],
};

/** The parts of the application's authorization the fallback reads. */
function authorization(): AppAuthorization {
  const sections: Record<string, { parent?: string }> = {
    business: {},
    crm: { parent: 'business' },
    administration: {},
    'business.other': { parent: 'business' },
    'administration.other': { parent: 'administration' },
  };
  const defaults: Record<string, string> = { books: 'business' };
  const placements: Record<string, string> = {
    'crm:crm.deals': 'crm',
    // Placed outside Business: a settings-like resource, not offered.
    'reports:reports.sales': 'administration',
  };
  return {
    resourceTypes: {
      list: () => [
        { type: 'crm', actions: [], recordAccess: false, items: deals },
        { type: 'reports', actions: [], recordAccess: false, items: reports },
        { type: 'books', actions: [], recordAccess: false, items: books },
        { type: 'composite', actions: [], recordAccess: false },
      ],
    },
    ui: {
      sections: {
        get: (name: string) => sections[name],
        isSubsection: (name: string) => sections[name]?.parent !== undefined,
        other: (parent: string) => `${parent}.other`,
      },
      defaultSectionOf: (type: string) => defaults[type],
      placementOf: (resource: ResourceRef) => {
        const section = placements[`${resource.type}:${resource.id}`];
        return section ? { section } : undefined;
      },
    },
    subjects: { resolveFor: () => Promise.resolve([]) },
    for: (identity: {
      principal: { id: string };
      keyScope?: { allows(resource: ResourceRef, action: string): boolean };
    }) => ({
      can: ({ resource, action }: { resource: ResourceRef; action: string }) =>
        Promise.resolve(
          (grants[identity.principal.id] ?? []).includes(
            `${resource.id}/${action}`,
          ) &&
            (identity.keyScope?.allows(resource, action) ?? true),
        ),
    }),
  } as unknown as AppAuthorization;
}

describe('business actions from the authorization plugin', () => {
  it('offers the actions of businesses placed under Business, the default and human-only ones marked', () => {
    expect(
      businessActions(authorization()).map((entry) => entry.option),
    ).toEqual([
      {
        key: 'crm.deals/view',
        group: 'crm.deals',
        groupTitle: { key: 'deals', ns: 'crm' },
        title: { key: 'view', ns: 'crm' },
        defaultOn: true,
      },
      {
        key: 'crm.deals/comment',
        group: 'crm.deals',
        groupTitle: { key: 'deals', ns: 'crm' },
        defaultOn: true,
      },
      {
        key: 'crm.deals/export',
        group: 'crm.deals',
        groupTitle: { key: 'deals', ns: 'crm' },
      },
      {
        key: 'crm.deals/delete',
        group: 'crm.deals',
        groupTitle: { key: 'deals', ns: 'crm' },
        grantable: false,
        reason: { key: 'deleteHuman', ns: 'crm' },
      },
      // Filed under Business by its type's default section, as the permission workspace lists it.
      {
        key: 'books.loans/view',
        group: 'books.loans',
        groupTitle: { key: 'Loans', ns: '' },
        defaultOn: true,
      },
    ]);
  });

  it('lets a person hold what their roles grant, and a run only what every agent has within them', async () => {
    const authz = authorization();
    const catalog = createAgentActionCatalog();
    catalog.fallback(() => businessActions(authz).map((entry) => entry.option));
    expect(catalog.defaults()).toEqual([
      'crm.deals/view',
      'crm.deals/comment',
      'books.loans/view',
    ]);
    const gate = createCallerGate();
    gate.fallback(businessActionGate(authz, catalog));
    expect(gate.custom()).toBe(false);

    const person = await gate.allowed({
      kind: 'user',
      userId: 'bob',
      displayName: 'Bob',
    });
    expect([...person].sort()).toEqual(
      [
        AGENTS_VIEW_ACTION,
        'crm.deals/delete',
        'crm.deals/export',
        'crm.deals/view',
      ].sort(),
    );
    // Comment is every agent's but not Bob's; Export and Delete are Bob's but no agent's.
    const run = await gate.allowed({
      kind: 'run',
      userId: 'bob',
      displayName: 'Codex',
    });
    expect([...run].sort()).toEqual(
      [AGENTS_VIEW_ACTION, RUN_SELF_ACTION, 'crm.deals/view'].sort(),
    );
    // A key scope narrows a person further.
    const scoped = await gate.allowed({
      kind: 'user',
      userId: 'bob',
      displayName: 'Bob',
      keyScope: {
        allows: (_resource: ResourceRef, action: string) => action === 'view',
      } as never,
    });
    expect([...scoped].sort()).toEqual(
      [AGENTS_VIEW_ACTION, 'crm.deals/view'].sort(),
    );
  });

  it('gives way to what the application provides itself', async () => {
    const catalog = createAgentActionCatalog();
    catalog.fallback(() => [{ key: 'a/x', group: 'a', defaultOn: true }]);
    expect(catalog.provided()).toBe(false);
    const remove = catalog.provide(() => [{ key: 'b/y', group: 'b' }]);
    expect(catalog.provided()).toBe(true);
    expect(catalog.list().map((option) => option.key)).toEqual(['b/y']);
    expect(catalog.defaults()).toEqual([]);
    remove();
    expect(catalog.defaults()).toEqual(['a/x']);

    const gate = createCallerGate();
    gate.fallback({ allowed: () => Promise.resolve(new Set(['a/x'])) });
    gate.set({ allowed: () => Promise.resolve(new Set(['b/y'])) });
    expect(gate.custom()).toBe(true);
    expect(
      await gate.allowed({ kind: 'user', userId: 'u', displayName: 'U' }),
    ).toEqual(new Set(['b/y', AGENTS_VIEW_ACTION]));
  });

  it('stands down as a pair when the application wires either the catalog or the gate', async () => {
    const authz = authorization();
    const bob = { kind: 'user' as const, userId: 'bob', displayName: 'Bob' };

    // Only a catalog of the application's own: its keys are never matched against the plugins', and a person holds
    // what they held before the fallback existed.
    let actions = createAgentActionCatalog();
    let gate = createCallerGate();
    installBusinessActionFallbacks(authz, { actions, gate });
    expect(actions.defaults()).toContain('crm.deals/view');
    actions.provide(() => [{ key: 'app.orders/view', group: 'app.orders' }]);
    expect(await gate.allowed(bob)).toEqual(new Set([AGENTS_VIEW_ACTION]));

    // Only a gate of the application's own: the plugins' catalog stands down too.
    actions = createAgentActionCatalog();
    gate = createCallerGate();
    const remove = installBusinessActionFallbacks(authz, { actions, gate });
    gate.set({ allowed: () => Promise.resolve(new Set(['app.orders/view'])) });
    expect(actions.list()).toEqual([]);
    expect(await gate.allowed(bob)).toEqual(
      new Set(['app.orders/view', AGENTS_VIEW_ACTION]),
    );

    remove();
    expect(actions.list()).toEqual([]);
  });

  it('offers a key two resource types share once, the first registered, and warns', async () => {
    const first = new ResourceItems();
    first.add({
      id: 'shared.records',
      title: 'First',
      actions: [{ name: 'view', agentDefault: true }],
    });
    const second = new ResourceItems();
    second.add({
      id: 'shared.records',
      title: 'Second',
      actions: [{ name: 'view', agentDefault: true }, { name: 'edit' }],
    });
    // Bob holds only the second type's View.
    const authz = {
      resourceTypes: {
        list: () => [
          { type: 'first', actions: [], recordAccess: false, items: first },
          { type: 'second', actions: [], recordAccess: false, items: second },
        ],
      },
      ui: {
        sections: {
          get: (name: string) =>
            name === 'shared' ? { parent: 'business' } : undefined,
          isSubsection: (name: string) => name === 'shared',
          other: (parent: string) => `${parent}.other`,
        },
        defaultSectionOf: () => undefined,
        placementOf: () => ({ section: 'shared' }),
      },
      subjects: { resolveFor: () => Promise.resolve([]) },
      for: () => ({
        can: ({ resource }: { resource: ResourceRef }) =>
          Promise.resolve(resource.type === 'second'),
      }),
    } as unknown as AppAuthorization;
    const conflicts: string[][] = [];
    expect(
      businessActions(authz, {
        onConflict: (...args) => conflicts.push(args),
      }).map((entry) => [entry.resource.type, entry.option.key]),
    ).toEqual([
      ['first', 'shared.records/view'],
      ['second', 'shared.records/edit'],
    ]);
    expect(conflicts).toEqual([['shared.records/view', 'first', 'second']]);

    const warnings: string[] = [];
    const actions = createAgentActionCatalog();
    const gate = createCallerGate();
    installBusinessActionFallbacks(authz, { actions, gate }, (message) =>
      warnings.push(message),
    );
    actions.list();
    actions.list();
    expect(warnings).toHaveLength(1);
    // The second type's View is not taken for the first's.
    expect(
      await gate.allowed({ kind: 'user', userId: 'bob', displayName: 'Bob' }),
    ).toEqual(new Set(['shared.records/edit', AGENTS_VIEW_ACTION]));
  });
});
