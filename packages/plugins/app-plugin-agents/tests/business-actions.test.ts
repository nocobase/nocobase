/**
 * The business actions agents work with when the application wires none of its own: read from what plugins register
 * with the authorization plugin, offered to every agent where the plugin says so, and held within the person's roles.
 */
import type { AppAuthorization } from '@nocobase/app-plugin-authorization';
import { cliRoute, describeRoute } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { type ResourceRef } from '@nocobase/authorization/core';
import { describe, expect, it } from 'vitest';

import { ONLINE_AGENT_CREDENTIAL } from '../server/cli/online-credential.js';
import { createAgentActionCatalog } from '../server/core/agents/actions.js';
import {
  AGENTS_VIEW_ACTION,
  RUN_SELF_ACTION,
  createCallerGate,
} from '../server/core/callers/index.js';
import {
  businessActionGate,
  businessActions,
  runActionPolicy,
  installBusinessActionFallbacks,
} from '../server/providers/business-actions.js';

const resources = [
  {
    id: 'crm.deals',
    title: 'Deals',
    collections: { deal: 'deals' },
    actions: {
      view: { agentDefault: true },
      delete: { humanOnly: 'People only' },
      export: {},
      edit: {},
      share: { risk: 'sensitive' },
      purge: { risk: 'high' },
    },
  },
  {
    id: 'reports.sales',
    surface: 'settings',
    title: 'Sales',
    usedOn: ['reports.page', { page: 'reports.archive', linkPage: false }],
    actions: { read: { agentDefault: true } },
  },
  {
    id: 'books.loans',
    surface: 'portal:books',
    title: 'Loans',
    actions: { view: { agentDefault: true } },
  },
  {
    id: 'secrets',
    surface: 'settings',
    title: 'Secrets',
    humanOnly: 'Private',
    actions: { read: {} },
  },
];
function authorization(): AppAuthorization {
  return {
    resources: {
      list: () => resources,
      get: (id: string) => resources.find((item) => item.id === id),
      getAction: (id: string, action: string) => {
        const actions: Record<string, unknown> | undefined = resources.find(
          (item) => item.id === id,
        )?.actions;
        return actions?.[action];
      },
    },
    subjects: { resolveFor: () => Promise.resolve([]) },
    for: (identity: {
      principal: { id: string };
      keyScope?: { allows(resource: ResourceRef, action: string): boolean };
    }) => ({
      can: ({ resource, action }: { resource: ResourceRef; action: string }) =>
        Promise.resolve(
          (identity.principal.id === 'bob'
            ? [
                'crm.deals/view',
                'crm.deals/delete',
                'crm.deals/export',
                'crm.deals/share',
                'crm.deals/purge',
                'secrets/read',
                'reports.sales/read',
              ]
            : []
          ).includes(`${resource.id}/${action}`) &&
            (identity.keyScope?.allows(resource, action) ?? true),
        ),
    }),
  } as unknown as AppAuthorization;
}

describe('business actions from the authorization plugin', () => {
  it('lists composite, settings and portal resources and separates hidden and default actions', () => {
    const catalog = createAgentActionCatalog();
    catalog.fallback(() =>
      businessActions(authorization()).map((entry) => entry.option),
    );
    expect(catalog.keys()).toEqual([
      'crm.deals/view',
      'crm.deals/export',
      'crm.deals/edit',
      'crm.deals/share',
      'crm.deals/purge',
      'reports.sales/read',
      'books.loans/view',
    ]);
    expect(catalog.defaults()).toEqual(['crm.deals/view', 'books.loans/view']);
    expect(
      catalog
        .list()
        .filter((option) => option.grantable === false)
        .map((option) => option.key),
    ).toEqual(['crm.deals/delete', 'secrets/read']);
    // The pages a resource is used on travel with its actions, so the editor lists them under the page that uses them.
    expect(
      catalog.list().find((option) => option.key === 'reports.sales/read')
        ?.pages,
    ).toEqual(['reports.page', 'reports.archive']);
  });

  it('intersects saved actions with the user and key, never granting human-only operations to a run', async () => {
    const gate = createCallerGate();
    gate.fallback(businessActionGate(authorization()));
    const identity = {
      kind: 'run' as const,
      userId: 'bob',
      displayName: 'Assistant',
      agent: {
        actions: [
          'crm.deals/view',
          'books.loans/view',
          'reports.sales/read',
          'secrets/read',
          'crm.deals/delete',
          'crm.deals/purge',
        ],
      } as never,
    };
    expect(await gate.allowed(identity)).toEqual(
      new Set([
        AGENTS_VIEW_ACTION,
        RUN_SELF_ACTION,
        'crm.deals/view',
        'crm.deals/purge',
        'reports.sales/read',
      ]),
    );
    expect(
      await gate.allowed({
        ...identity,
        keyScope: {
          allows: (_resource: ResourceRef, action: string) => action === 'view',
        } as never,
      }),
    ).toEqual(new Set([AGENTS_VIEW_ACTION, RUN_SELF_ACTION, 'crm.deals/view']));
    expect(await gate.allowed({ ...identity, agent: undefined })).toEqual(
      new Set([AGENTS_VIEW_ACTION, RUN_SELF_ACTION]),
    );
  });

  it('enforces Chat Agent action permissions and blocks human-only actions on OnlineAgent callers', async () => {
    const gate = createCallerGate();
    gate.fallback(businessActionGate(authorization()));
    // OnlineAgent keeps kind 'user' so person-only routes still accept it, while carrying its Chat Agent.
    expect(
      await gate.allowed({
        kind: 'user',
        userId: 'bob',
        displayName: 'Bob',
        agent: {
          actions: ['crm.deals/view', 'crm.deals/delete', 'secrets/read'],
        } as never,
      }),
    ).toEqual(new Set([AGENTS_VIEW_ACTION, 'crm.deals/view']));

    const policy = runActionPolicy(authorization(), {
      actions: createAgentActionCatalog(),
      gate: createCallerGate(),
    });
    const app = new Hono()
      .get(
        '/deals',
        async (context, next) => {
          const decision = await policy(context, {
            type: ONLINE_AGENT_CREDENTIAL,
            id: 'exec-1',
            userId: 'bob',
            scheme: 'runToken',
            data: { agent: { actions: ['crm.deals/view'] } },
          });
          if (decision === false) return context.body(null, 403);
          await next();
        },
        describeRoute({ ...cliRoute({ action: 'crm.deals/view' }) }),
        (context) => context.body(null, 204),
      )
      .post(
        '/export',
        async (context, next) => {
          const decision = await policy(context, {
            type: ONLINE_AGENT_CREDENTIAL,
            id: 'exec-1',
            userId: 'bob',
            scheme: 'runToken',
            data: { agent: { actions: ['crm.deals/view'] } },
          });
          if (decision === false) return context.body(null, 403);
          await next();
        },
        describeRoute({ ...cliRoute({ action: 'crm.deals/export' }) }),
        (context) => context.body(null, 204),
      )
      .get(
        '/secrets',
        async (context, next) => {
          const decision = await policy(context, {
            type: ONLINE_AGENT_CREDENTIAL,
            id: 'exec-1',
            userId: 'bob',
            scheme: 'runToken',
            data: { agent: { actions: ['secrets/read'] } },
          });
          if (decision === false) return context.body(null, 403);
          await next();
        },
        describeRoute({ ...cliRoute({ action: 'secrets/read' }) }),
        (context) => context.body(null, 204),
      )
      .get(
        '/person-only',
        async (context, next) => {
          const decision = await policy(context, {
            type: ONLINE_AGENT_CREDENTIAL,
            id: 'exec-1',
            userId: 'bob',
            scheme: 'runToken',
            data: { agent: { actions: [] } },
          });
          if (decision === false) return context.body(null, 403);
          await next();
        },
        describeRoute({ ...cliRoute({ identities: ['person'] }) }),
        (context) => context.body(null, 204),
      );
    expect((await app.request('/deals')).status).toBe(204);
    expect((await app.request('/export', { method: 'POST' })).status).toBe(403);
    expect((await app.request('/secrets')).status).toBe(403);
    expect((await app.request('/person-only')).status).toBe(204);
  });

  it('follows the waking user’s business actions, except high-risk ones, when actionScope is caller_business', async () => {
    const gate = createCallerGate();
    gate.fallback(businessActionGate(authorization()));
    const agent = { actionScope: 'caller_business' as const, actions: [] };

    // Bob holds crm.deals/view, crm.deals/export, crm.deals/delete (humanOnly),
    // reports.sales/read (settings), and secrets/read (settings + humanOnly).
    // Only business actions that are neither a person's only nor high-risk (crm.deals/purge) are allowed.
    expect(
      await gate.allowed({
        kind: 'run',
        userId: 'bob',
        displayName: 'Assistant',
        agent: agent as never,
      }),
    ).toEqual(
      new Set([
        AGENTS_VIEW_ACTION,
        RUN_SELF_ACTION,
        'crm.deals/view',
        'crm.deals/export',
        'crm.deals/share',
      ]),
    );

    expect(
      await gate.allowed({
        kind: 'user',
        userId: 'bob',
        displayName: 'Bob',
        agent: agent as never,
      }),
    ).toEqual(
      new Set([
        AGENTS_VIEW_ACTION,
        'crm.deals/view',
        'crm.deals/export',
        'crm.deals/share',
      ]),
    );

    const policy = runActionPolicy(authorization(), {
      actions: createAgentActionCatalog(),
      gate: createCallerGate(),
    });
    const check = async (
      credentialType: 'run' | typeof ONLINE_AGENT_CREDENTIAL,
      action: string,
      child = false,
    ) => {
      const app = new Hono().post(
        '/op',
        async (context, next) => {
          const decision = await policy(context, {
            type: credentialType,
            id: 'cred',
            userId: 'bob',
            scheme: 'runToken',
            data:
              credentialType === 'run'
                ? {
                    run: { run: child ? { parentRunId: 'parent' } : {} },
                    agent,
                  }
                : { agent },
          });
          if (decision === false) return context.body(null, 403);
          await next();
        },
        describeRoute({ ...cliRoute({ action }) }),
        (context) => context.body(null, 204),
      );
      return (await app.request('/op', { method: 'POST' })).status;
    };

    expect(await check('run', 'crm.deals/view')).toBe(204);
    expect(await check('run', 'crm.deals/export')).toBe(204);
    expect(await check('run', 'crm.deals/export', true)).toBe(403);
    expect(await check('run', 'crm.deals/view', true)).toBe(204);
    expect(await check('run', 'reports.sales/read')).toBe(403);
    expect(await check('run', 'crm.deals/delete')).toBe(403);
    expect(await check('run', 'crm.deals/share')).toBe(204);
    expect(await check('run', 'crm.deals/purge')).toBe(403);
    expect(await check(ONLINE_AGENT_CREDENTIAL, 'crm.deals/purge')).toBe(403);
    expect(await check('run', 'secrets/read')).toBe(403);

    expect(await check(ONLINE_AGENT_CREDENTIAL, 'crm.deals/export')).toBe(204);
    expect(await check(ONLINE_AGENT_CREDENTIAL, 'reports.sales/read')).toBe(
      403,
    );
    expect(await check(ONLINE_AGENT_CREDENTIAL, 'crm.deals/delete')).toBe(403);
    expect(await check(ONLINE_AGENT_CREDENTIAL, 'secrets/read')).toBe(403);
  });

  it('bounds OnlineAgent credentials without a configured agent, blocks disabled agents, and hides settings metadata', async () => {
    const gate = createCallerGate();
    gate.fallback({
      ...businessActionGate(authorization()),
      manifestPermissions: async (identity) => ({
        actions: await businessActionGate(authorization()).allowed(identity),
        settings: ['reports.sales'],
      }),
    });

    // Without a configured agent record, OnlineAgent still cannot reach settings or human-only actions.
    const unbound = await gate.manifestPermissions!({
      kind: 'user',
      onlineAgent: true,
      userId: 'bob',
      displayName: 'Bob',
    });
    expect(unbound.actions).toEqual(
      new Set([
        AGENTS_VIEW_ACTION,
        'crm.deals/view',
        'crm.deals/export',
        'crm.deals/share',
      ]),
    );
    expect(unbound.settings).toEqual([]);

    // A disabled or removed Chat Agent gets no business actions at all.
    const disabledAgent = {
      status: 'disabled' as const,
      actionScope: 'caller_business' as const,
      actions: ['crm.deals/view'],
    };
    expect(
      await gate.allowed({
        kind: 'user',
        onlineAgent: true,
        userId: 'bob',
        displayName: 'Bob',
        agent: disabledAgent as never,
      }),
    ).toEqual(new Set([AGENTS_VIEW_ACTION]));

    const policy = runActionPolicy(authorization(), {
      actions: createAgentActionCatalog(),
      gate: createCallerGate(),
    });
    const check = async (
      action: string,
      data?: Record<string, unknown>,
    ): Promise<number> => {
      const app = new Hono().post(
        '/op',
        async (context, next) => {
          const decision = await policy(context, {
            type: ONLINE_AGENT_CREDENTIAL,
            id: 'cred',
            userId: 'bob',
            scheme: 'runToken',
            ...(data ? { data } : {}),
          });
          if (decision === false) return context.body(null, 403);
          await next();
        },
        describeRoute({ ...cliRoute({ action }) }),
        (context) => context.body(null, 204),
      );
      return (await app.request('/op', { method: 'POST' })).status;
    };

    // Unbound OnlineAgent credential: business actions allowed, settings and human-only blocked.
    expect(await check('crm.deals/view')).toBe(204);
    expect(await check('reports.sales/read')).toBe(403);
    expect(await check('crm.deals/delete')).toBe(403);
    expect(await check('crm.deals/purge')).toBe(403);
    expect(await check('secrets/read')).toBe(403);
    // Given by name, a high-risk action works.
    expect(
      await check('crm.deals/purge', {
        agent: { actionScope: 'custom', actions: ['crm.deals/purge'] },
      }),
    ).toBe(204);

    // Disabled agent: every business action is blocked.
    expect(await check('crm.deals/view', { agent: disabledAgent })).toBe(403);

    // Strict bound credential without a resolved agent fails closed.
    expect(
      await check('crm.deals/view', {
        agentId: 'missing-agent',
        strictAgent: true,
      }),
    ).toBe(403);
  });

  const view = 'crm.deals/view';
  const edit = 'crm.deals/edit';
  const exportDeals = 'crm.deals/export';
  const writes = [edit, exportDeals];
  const guarded = { action: view, requiresAny: writes };
  const all = { action: view, requiresAll: writes };
  const unavailable = ['crm.deals/delete', 'crm.deals/unknown'];
  it.each([
    ['direct write', { action: edit }, [edit], false, 204],
    ['consultation write', { action: edit }, [edit], true, 403],
    ['missing the first required action', all, [view, exportDeals], false, 403],
    ['missing the second required action', all, [view, edit], false, 403],
    [
      'missing the primary with all additional actions',
      all,
      writes,
      false,
      403,
    ],
    ['every required action', all, [view, ...writes], false, 204],
    ['required write in a consultation', all, [view, ...writes], true, 403],
    [
      'required action without a primary',
      { requiresAll: writes },
      [edit],
      false,
      403,
    ],
    [
      'missing an alternative',
      { ...all, requiresAny: unavailable },
      [view, ...writes],
      false,
      403,
    ],
    ['only the primary action', guarded, [view], false, 403],
    ['missing primary action', guarded, writes, false, 403],
    ['first alternative', guarded, [view, edit], false, 204],
    ['second alternative', guarded, [view, exportDeals], false, 204],
    ['consultation with both writes', guarded, [view, ...writes], true, 403],
    [
      'consultation with a read',
      { requiresAny: [...writes, view] },
      [view],
      true,
      204,
    ],
    ['no primary action', { requiresAny: writes }, [view], false, 403],
    [
      'universal primary action',
      { action: RUN_SELF_ACTION, requiresAny: writes },
      [],
      false,
      403,
    ],
    [
      'human-only and unregistered alternatives',
      { action: view, requiresAny: unavailable },
      [view, ...unavailable],
      false,
      403,
    ],
  ] as const)(
    'checks a direct request with %s',
    async (_name, route, actions, child, status) => {
      const policy = runActionPolicy(authorization(), {
        actions: createAgentActionCatalog(),
        gate: createCallerGate(),
      });
      const run = child ? { parentRunId: 'parent' } : {};
      const app = new Hono().post(
        '/export',
        async (context, next) => {
          const decision = await policy(context, {
            type: 'run',
            id: 'run',
            userId: 'bob',
            scheme: 'runToken',
            data: { run: { run }, agent: { actions } },
          });
          if (decision === false) return context.body(null, 403);
          await next();
        },
        describeRoute({ ...cliRoute(route) }),
        (context) => context.body(null, 204),
      );
      expect((await app.request('/export', { method: 'POST' })).status).toBe(
        status,
      );
    },
  );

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
});
