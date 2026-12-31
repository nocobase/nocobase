import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  adminRoutes,
  agentsGuards,
  domainRouter,
  requireRunnerAdmin,
  runnerAdminRoutes,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { createAgentsTestApplication } from './helpers/api-routes.js';
import { AGENT_LAYER_PREFIX } from '../server/core/brief/index.js';
import { inputsRepo } from '../server/core/runs/run.store.js';
import type { AgentsNotice } from '../server/tokens.js';
import { claim, createHarness, skillMd, type Harness } from './harness.js';

const ADMIN = [
  'agents.agents/manage',
  'agents.skills/manage',
  'agents.runners/manage',
];

describe('admin API', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.close();
  });

  it('pages active people, searches beyond the first page and resolves only listed IDs', async () => {
    h = await createHarness();
    const users = [
      { id: 'a', name: 'Alice' },
      { id: 'b', name: 'Bob' },
    ];
    h.services.people.provide({
      names: async () => new Map([['removed', 'Former member']]),
      list: async () => users,
    });
    const get = (query: string) =>
      h.request('GET', '/agents/users' + query, {
        user: 'admin',
        can: ['agents.agents/read'],
      });
    expect((await get('')).body).toMatchObject({
      data: users,
      meta: { total: 2 },
    });
    const first = await get('?pageSize=1');
    expect(first.body.data).toEqual([users[0]]);
    const next = await get(
      '?pageSize=1&pageToken=' + first.body.meta.nextPageToken,
    );
    expect(next.body.data).toEqual([users[1]]);
    expect((await get('?q=BO')).body.data).toEqual([users[1]]);
    expect((await get('?id=b')).body.data).toEqual([users[1]]);
    expect((await get('?id=removed')).body.data).toEqual([]);
    expect((await get('?pageSize=101')).status).toBe(400);
  });

  it('protects scopes in ejected routes that only required a signed-in person', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const { container } = createAgentsTestApplication(h.services);
    const { person } = agentsGuards(container);
    const { scopeOf } = adminRoutes.adminRequestHelpers(h.services, container);
    for (const [route, scope, id, resource] of [
      ['variables', 'agent', agentId, 'agents.agents'],
      ['skillAttachments', 'global', 'default', 'agents.skills'],
    ] as const) {
      const path = '/agents/' + route + '/:scopeKind/:scopeId';
      const url = '/agents/' + route + '/' + scope + '/' + id;
      const app = domainRouter()
        .get(path, person, scopeOf(scope === 'agent', false), (c) =>
          c.json(c.get('target')),
        )
        .put(path, person, scopeOf(scope === 'agent', true), (c) =>
          c.json(c.get('target')),
        );
      for (const [grant, read, write] of [
        ['', 404, 404],
        [resource + '/read', 200, 403],
        [resource + '/manage', 200, 200],
      ] as const) {
        const headers = { 'x-test-user': 'alice', 'x-test-can': grant };
        expect((await app.request(url, { headers })).status).toBe(read);
        const result = await app.request(url, { headers, method: 'PUT' });
        expect(result.status).toBe(write);
        if (result.ok)
          expect(await result.json()).toEqual({
            scope,
            scopeId: id,
            manage: true,
          });
      }
    }
  });

  it('keeps runner visibility checks in ejected routes using the one-argument guard', async () => {
    h = await createHarness();
    const { runnerId } = await h.registerRunner({ ownerUserId: 'alice' });
    const { container } = createAgentsTestApplication(h.services);
    const { visibleRunner } = runnerAdminRoutes.runnerAdminRequestHelpers(
      h.services,
    );
    const app = domainRouter().get(
      '/agents/runners/:runnerId',
      requireRunnerAdmin(container),
      async (c) => c.json({ id: (await visibleRunner(c)).id }),
    );
    const path = '/agents/runners/' + runnerId;
    expect((await app.request(path)).status).toBe(401);
    for (const [user, grant, status] of [
      ['alice', '', 200],
      ['bob', '', 404],
      ['bob', 'agents.runners/read', 200],
    ] as const) {
      const headers = { 'x-test-user': user, 'x-test-can': grant };
      expect((await app.request(path, { headers })).status).toBe(status);
    }
  });

  it('lists only usable registration token metadata within the caller visibility, with pagination', async () => {
    h = await createHarness();
    const expired = await h.services.runners.createRegistrationToken(
      'alice',
      {},
    );
    h.clock.advance(11 * 60_000);
    const alice = await h.services.runners.createRegistrationToken('alice', {});
    const bob = await h.services.runners.createRegistrationToken('bob', {});
    await h.registerRunner({ ownerUserId: 'alice' });
    const route = '/me/agents/runners/registrationTokens';
    const adminRoute = '/settings/agents/runners/registrationTokens';
    expect((await h.request('GET', route)).status).toBe(401);
    const own = await h.request('GET', route, { user: 'alice', can: ADMIN });
    expect(own.status).toBe(200);
    expect(own.body.data.map((token: { id: string }) => token.id)).toEqual([
      alice.id,
    ]);
    expect(own.body.meta.total).toBe(1);
    const page = await h.request('GET', `${adminRoute}?pageSize=1`, {
      user: 'admin',
      can: ADMIN,
    });
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta.total).toBe(2);
    const next = await h.request('GET', `${adminRoute}?pageSize=1&page=2`, {
      user: 'admin',
      can: ADMIN,
    });
    expect(
      new Set(
        [...page.body.data, ...next.body.data].map(
          (token: { id: string }) => token.id,
        ),
      ),
    ).toEqual(new Set([alice.id, bob.id]));
    const text = JSON.stringify(own.body);
    for (const secret of [
      alice.token,
      bob.token,
      expired.token,
      'tokenHash',
      'runnerKey',
    ])
      expect(text).not.toContain(secret);
    expect(
      (await h.request('GET', route, { user: 'stranger' })).body.data,
    ).toEqual([]);
    expect(
      (await h.request('GET', `${route}?page=0`, { user: 'alice' })).status,
    ).toBe(400);
  });

  it('lists workspace totals and loads directory diagnostics only for an authorized detail request', async () => {
    h = await createHarness();
    const runner = await h.registerRunner({ ownerUserId: 'alice' });
    const directory = {
      workDir: '/work/PM-396',
      subjectKey: 'PM-396',
      lastUsedAt: h.clock.now().toISOString(),
      unpushed: true,
      sizeBytes: 321,
    };
    const report = await h.request('POST', '/agents/runners/workspaces', {
      runnerKey: runner.key,
      body: {
        workspaces: [],
        reportId: 'summary-report',
        directories: [directory],
        disk: { freeBytes: 500, totalBytes: 1000, minFreeBytes: 100 },
      },
    });
    expect(report.status).toBe(200);
    const list = await h.request('GET', '/me/agents/runners', {
      user: 'alice',
    });
    expect(list.status).toBe(200);
    expect(list.body.data[0].workspaceUsage).toMatchObject({
      count: 1,
      unpushedCount: 1,
      measuredAt: h.clock.now().toISOString(),
    });
    expect(list.body.data[0].workspaceUsage).not.toHaveProperty('workspaces');
    const detail = await h.request(
      'GET',
      `/me/agents/runners/${runner.runnerId}/workspaces`,
      { user: 'alice' },
    );
    expect(detail.body.data).toEqual([expect.objectContaining(directory)]);
    const redacted = await h.request(
      'GET',
      `/settings/agents/runners/${runner.runnerId}/workspaces`,
      { user: 'bob', can: ['agents.runners/read'] },
    );
    expect(redacted.body.data).toEqual([]);
    expect(
      (
        await h.request(
          'GET',
          `/me/agents/runners/${runner.runnerId}/workspaces`,
          {
            user: 'charlie',
          },
        )
      ).status,
    ).toBe(404);
  });

  it('limits chat to visible agents and protects management reads and writes', async () => {
    h = await createHarness();
    expect((await h.request('GET', '/agents')).status).toBe(401);
    const id = await h.createAgent({ source: 'runner', status: 'disabled' });
    const list = await h.request('GET', '/agents', { user: 'bob' });
    expect(list.status).toBe(200);
    expect(list.body.data).toEqual([]);
    expect(
      (await h.request('GET', '/agents/' + id, { user: 'bob' })).status,
    ).toBe(404);
    expect(
      (await h.request('GET', '/settings/agents', { user: 'bob' })).status,
    ).toBe(403);
    expect(
      (await h.request('GET', '/settings/agents/' + id, { user: 'bob' }))
        .status,
    ).toBe(403);
    const reader = await h.request('PATCH', `/agents/${id}`, {
      user: 'bob',
      can: ['agents.agents/read'],
      body: { description: 'Reviews', enabled: true, expectedRevision: 1 },
    });
    expect(reader.status).toBe(403);
    const managed = await h.request('GET', '/settings/agents', {
      user: 'alice',
      can: ADMIN,
    });
    expect(managed.body.data[0].canEdit).toBe(true);
    // Anyone signed in may add a personal runner; a shared runner needs the runners item.
    const personal = await h.request(
      'POST',
      '/me/agents/runners/registrationTokens',
      { user: 'bob', body: {} },
    );
    expect(personal.status).toBe(201);
    expect(personal.body.data.trust).toBe('ownerOnly');
    expect(
      (
        await h.request('POST', '/me/agents/runners/registrationTokens', {
          user: 'bob',
          body: { trust: 'team' },
        })
      ).status,
    ).toBe(403);
  });

  it('persists explicit operations grants and refuses human-only and unregistered actions', async () => {
    h = await createHarness();
    const id = await h.createAgent({ source: 'runner', status: 'enabled' });
    h.services.actions.fallback(() => [
      { key: 'logs/read', group: 'logs', surface: 'settings' },
      {
        key: 'logs/manage',
        group: 'logs',
        surface: 'settings',
        grantable: false,
      },
    ]);
    const patch = async (actions: string[]) =>
      h.request('PATCH', '/agents/' + id, {
        user: 'admin',
        can: ADMIN,
        body: {
          actions,
          expectedRevision: (await h.services.agents.get(id)).revision,
        },
      });
    expect((await patch(['logs/read'])).body.data.actions).toEqual([
      'logs/read',
    ]);
    for (const key of ['logs/manage', 'page/access'])
      expect((await patch([key])).status).toBe(403);
    expect((await h.services.agents.get(id)).actions).toEqual(['logs/read']);
    expect((await patch([])).body.data.actions).toEqual([]);

    const scopeRes = await h.request('PATCH', '/agents/' + id, {
      user: 'admin',
      can: ADMIN,
      body: {
        actionScope: 'caller_business',
        expectedRevision: (await h.services.agents.get(id)).revision,
      },
    });
    expect(scopeRes.status).toBe(200);
    expect(scopeRes.body.data.actionScope).toBe('caller_business');
    expect((await h.services.agents.get(id)).actionScope).toBe(
      'caller_business',
    );
  });

  it('shows every agent the default business actions, and what one would do for a chosen person', async () => {
    h = await createHarness();
    const id = await h.createAgent({
      source: 'runner',
      status: 'enabled',
      actions: ['crm.deals/view'],
    });
    h.services.actions.fallback(() => [
      { key: 'crm.deals/view', group: 'crm.deals', defaultOn: true },
      { key: 'crm.deals/export', group: 'crm.deals' },
    ]);
    h.services.gate.fallback({
      allowed: (identity) =>
        Promise.resolve(
          new Set(
            identity.kind === 'run' && identity.userId === 'bob'
              ? identity.agent?.actionScope === 'caller_business'
                ? ['crm.deals/view', 'crm.deals/export']
                : ['crm.deals/view']
              : [],
          ),
        ),
    });
    const agent = await h.request('GET', `/settings/agents/${id}`, {
      user: 'alice',
      can: ['agents.agents/read'],
    });
    expect(agent.body.data.actions).toEqual(['crm.deals/view']);
    const reach = await h.request('GET', `/agents/${id}/reach?userId=bob`, {
      user: 'alice',
      can: ['agents.agents/read'],
    });
    expect(reach.status).toBe(200);
    expect(reach.body.data).toEqual({
      userId: 'bob',
      actions: ['crm.deals/view'],
    });
    // Switching to caller_business passes the updated actionScope to the gate for reach preview.
    await h.request('PATCH', `/agents/${id}`, {
      user: 'alice',
      can: ['agents.agents/manage'],
      body: {
        actionScope: 'caller_business',
        expectedRevision: agent.body.data.revision,
      },
    });
    const callerBusinessReach = await h.request(
      'GET',
      `/agents/${id}/reach?userId=bob`,
      {
        user: 'alice',
        can: ['agents.agents/read'],
      },
    );
    expect(callerBusinessReach.status).toBe(200);
    expect(callerBusinessReach.body.data).toEqual({
      userId: 'bob',
      actions: ['crm.deals/view', 'crm.deals/export'],
    });
    expect(
      (
        await h.request('GET', `/agents/${id}/reach?userId=bob`, {
          user: 'carol',
        })
      ).status,
    ).toBe(403);
    // With a catalog of the application's own, each agent keeps its own actions.
    const remove = h.services.actions.provide(() => [
      { key: 'app.orders/view', group: 'app.orders', defaultOn: true },
    ]);
    expect(
      (
        await h.request('GET', `/settings/agents/${id}`, {
          user: 'alice',
          can: ['agents.agents/read'],
        })
      ).body.data.actions,
    ).toEqual(['crm.deals/view']);
    remove();
    // So it does with a gate of the application's own.
    h.services.gate.set({ allowed: () => Promise.resolve(new Set<string>()) });
    expect(
      (
        await h.request('GET', `/settings/agents/${id}`, {
          user: 'alice',
          can: ['agents.agents/read'],
        })
      ).body.data.actions,
    ).toEqual(['crm.deals/view']);
  });

  it('enables an agent with or without what it is good at, and changes its effort', async () => {
    h = await createHarness();
    const id = await h.createAgent({
      source: 'runner',
      status: 'disabled',
      modelEntries: [{ tool: 'codex', model: 'gpt-6-astra', effort: 'medium' }],
    });
    // What it is good at is optional: an agent without it is enabled, and clearing it keeps it enabled.
    const bareId = await h.createAgent({
      source: 'runner',
      status: 'disabled',
      modelEntries: [
        { tool: 'claude', model: 'claude-opus-5-5', effort: null },
      ],
    });
    const bare = await h.request('PATCH', `/agents/${bareId}`, {
      user: 'alice',
      can: ADMIN,
      body: { enabled: true, expectedRevision: 1 },
    });
    expect(bare.status).toBe(200);
    expect(bare.body.data).toMatchObject({ status: 'enabled' });
    const cleared = await h.request('PATCH', `/agents/${bareId}`, {
      user: 'alice',
      can: ADMIN,
      body: { description: '', expectedRevision: 2 },
    });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data).toMatchObject({
      status: 'enabled',
      description: null,
    });
    // Neither Codex nor Claude Code takes `minimal`.
    const effort = await h.request('PATCH', `/agents/${id}`, {
      user: 'alice',
      can: ADMIN,
      body: { effort: 'minimal', expectedRevision: 1 },
    });
    expect(effort.status).toBe(400);
    expect(effort.body.error.metadata).toMatchObject({
      reason: 'EFFORT_UNSUPPORTED',
    });
    const enabled = await h.request('PATCH', `/agents/${id}`, {
      user: 'alice',
      can: ADMIN,
      body: {
        description: 'Code review',
        effort: 'high',
        enabled: true,
        expectedRevision: 1,
      },
    });
    expect(enabled.status).toBe(200);
    expect(enabled.body.data).toMatchObject({
      status: 'enabled',
      description: 'Code review',
      modelEntries: [{ tool: 'codex', model: 'gpt-6-astra', effort: 'high' }],
      revision: 2,
    });
    const stale = await h.request('PATCH', `/agents/${id}`, {
      user: 'alice',
      can: ADMIN,
      body: { enabled: false, expectedRevision: 1 },
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error.reason).toBe('REVISION_CONFLICT');
    const history = await h.request('GET', `/agents/${id}/history`, {
      user: 'alice',
      can: ADMIN,
    });
    expect(history.body.data[0]).toMatchObject({
      action: 'enabled',
      actorUserId: 'alice',
    });
    // The application's own agents are changed through the application.
    const own = await h.createAgent({ name: 'Manager' });
    const managed = await h.request('PATCH', `/agents/${own}`, {
      user: 'alice',
      can: ADMIN,
      body: { description: 'x', expectedRevision: 1 },
    });
    expect(managed.status).toBe(400);
    expect(managed.body.error.metadata).toMatchObject({
      reason: 'AGENT_MANAGED',
    });
  });

  it('lists agents with their runs and where they can run', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ source: 'runner' });
    await h.createAgent({
      name: 'Elsewhere',
      source: 'runner',
      modelEntries: [{ tool: 'codex', model: null }],
    });
    await h.enqueue(agentId);
    const runner = await h.registerRunner();
    await claim(h, runner);
    const list = await h.request('GET', '/settings/agents', {
      can: ['agents.agents/read'],
      user: 'alice',
    });
    expect(
      list.body.data.map(
        (agent: {
          name: string;
          busy: number;
          runners: { team: number };
          unusable: string | null;
        }) => [agent.name, agent.busy, agent.runners.team, agent.unusable],
      ),
    ).toEqual([
      ['Coder', 1, 1, null],
      ['Elsewhere', 0, 0, 'noRunner'],
    ]);
    // Every agent's name, the application's own included, for the runs that name them.
    await h.createAgent({ name: 'Manager' });
    const names = await h.request('GET', '/settings/agents/agentNames', {
      user: 'bob',
      can: ['agents.prices/read'],
    });
    expect(
      names.body.data.map((agent: { name: string }) => agent.name),
    ).toEqual(['Coder', 'Elsewhere', 'Manager']);
    // Runners are visible to runtime readers.
    const runners = await h.request('GET', '/settings/agents/runners', {
      user: 'alice',
      can: ['agents.runners/read'],
    });
    expect(runners.body.data).toEqual([
      expect.objectContaining({
        id: runner.runnerId,
        activeRuns: 1,
        canManage: false,
      }),
    ]);
  });

  it('previews what an agent is sent on a sample subject of the first scenario', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ instructions: 'Be brief.' });
    const preview = await h.request(
      'GET',
      // The application's first scenario unless one is named.
      `/agents/${agentId}/previewBrief`,
      { user: 'alice', can: ['agents.agents/read'] },
    );
    expect(preview.status).toBe(200);
    expect(preview.body.data).toMatchObject({
      scenario: 'sample',
      subject: { key: 'SMP-sample', title: '[sample] A sample' },
    });
    // The first message: the turn, then what woke the agent.
    expect(preview.body.data.firstMessage).toMatch(
      /^alice gave you this sample to work on\.\n\n### Signal from alice/u,
    );
    const { platform, agentPrompt } = preview.body.data as {
      platform: string;
      agentPrompt: string;
    };
    // The platform's part: the rules, the task, the context and the lead-in to the agent's prompt; then the agent's
    // own prompt, exactly as written.
    expect(platform).toContain('Rules:');
    expect(platform).toContain('Work on the sample.');
    expect(platform).toContain('[sample] Sample context');
    expect(platform.trimEnd().endsWith(AGENT_LAYER_PREFIX)).toBe(true);
    expect(agentPrompt).toBe('Be brief.');
    expect(platform).not.toContain('{{runner.');
    expect(await h.services.runs.list({})).toEqual([]);
    // A kind that offers no sample is refused.
    const refused = await h.request(
      'GET',
      `/agents/${agentId}/previewBrief?scenario=nope`,
      { user: 'alice', can: ['agents.agents/read'] },
    );
    expect(refused.status).toBe(400);
  });

  it('previews what an agent is sent in a sample conversation', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ instructions: 'Be brief.' });
    const preview = await h.request(
      'GET',
      `/agents/${agentId}/previewBrief?scenario=conversation`,
      { user: 'alice', can: ['agents.agents/read'] },
    );
    expect(preview.status).toBe(200);
    expect(preview.body.data).toMatchObject({
      scenario: 'conversation',
      subject: { key: 'chat-sample', title: '[sample] This week' },
      agentPrompt: 'Be brief.',
    });
    expect(preview.body.data.platform).toContain('a private conversation');
    expect(preview.body.data.firstMessage).toContain(
      '[sample] What is waiting for me this week?',
    );
    expect(await h.services.conversations.list('alice', {})).toMatchObject({
      items: [],
    });
  });

  it('creates registration tokens and revokes runners, giving their runs back', async () => {
    h = await createHarness();
    const token = await h.request(
      'POST',
      '/settings/agents/runners/registrationTokens',
      {
        user: 'alice',
        can: ADMIN,
        body: { trust: 'team' },
      },
    );
    expect(token.status).toBe(201);
    expect(token.body.data).toMatchObject({ trust: 'team' });
    expect(token.body.data).not.toHaveProperty('labels');
    expect(token.body.data.token).toMatch(/^fgreg_/u);

    const agentId = await h.createAgent();
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    await claim(h, runner);
    const notices: AgentsNotice[] = [];
    h.services.events.on('notice', (event) => notices.push(event.notice));
    const logged = vi.spyOn(console, 'info').mockImplementation(() => {});
    const revoked = await h.request(
      'POST',
      `/settings/agents/runners/${runner.runnerId}/revoke`,
      {
        user: 'alice',
        can: ADMIN,
      },
    );
    expect(revoked.body.data.status).toBe('revoked');
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'queued',
      failureReason: 'runnerOfflineBeforeStart',
    });
    // A manager revoking someone else's runner tells its owner.
    expect(notices).toEqual([
      expect.objectContaining({
        type: 'runner_revoked',
        userIds: ['owner'],
        subject: expect.objectContaining({
          kind: 'runner',
          id: runner.runnerId,
        }),
        params: expect.objectContaining({ revokedByUserId: 'alice' }),
      }),
    ]);
    // And the record says who revoked whose runner.
    expect(logged).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        event: 'agents.runner.revoked',
        runnerId: runner.runnerId,
        ownerUserId: 'owner',
        actorId: 'alice',
      }),
    );
    logged.mockRestore();
  });

  it('tells nobody when an owner revokes their own runner', async () => {
    h = await createHarness();
    const runner = await h.registerRunner({ ownerUserId: 'bob' });
    const notices: AgentsNotice[] = [];
    h.services.events.on('notice', (event) => notices.push(event.notice));
    const revoked = await h.request(
      'POST',
      `/me/agents/runners/${runner.runnerId}/revoke`,
      { user: 'bob' },
    );
    expect(revoked.body.data.status).toBe('revoked');
    expect(notices).toEqual([]);
  });

  it("refuses a manager of runners changing someone else's runner, its trust included", async () => {
    h = await createHarness();
    const runner = await h.registerRunner({
      trust: 'ownerOnly',
      ownerUserId: 'bob',
      name: 'bob-laptop',
      slots: 1,
    });
    const path = `/settings/agents/runners/${runner.runnerId}`;
    const listed = await h.request('GET', '/settings/agents/runners', {
      user: 'alice',
      can: ADMIN,
    });
    expect(listed.body.data).toEqual([
      expect.objectContaining({
        id: runner.runnerId,
        canManage: false,
        canChangeTrust: false,
        canRevoke: true,
      }),
    ]);
    for (const body of [
      { name: 'renamed' },
      { slots: 8 },
      { trust: 'team' },
      { enabledTools: [] },
      { acceptJobs: true },
    ]) {
      const denied = await h.request('PATCH', path, {
        user: 'alice',
        can: ADMIN,
        body,
      });
      expect(denied.status).toBe(403);
    }
    expect(await h.services.runners.get(runner.runnerId)).toMatchObject({
      name: 'bob-laptop',
      slots: 1,
      trust: 'ownerOnly',
    });
    const owner = await h.request('PATCH', path.replace('/settings/', '/me/'), {
      user: 'bob',
      body: { name: 'renamed', slots: 2 },
    });
    expect(owner.status).toBe(200);
    expect(owner.body.data).toMatchObject({ name: 'renamed', slots: 2 });
  });

  it('lets a manager of runners change a runner whose owner can no longer act', async () => {
    h = await createHarness();
    const disabled = new Set<string>(['bob']);
    h.services.people.provide({
      names: () => Promise.resolve(new Map()),
      list: () => Promise.resolve([]),
      inactive: (_conn, ids) =>
        Promise.resolve(new Set(ids.filter((id) => disabled.has(id)))),
    });
    const runner = await h.registerRunner({ ownerUserId: 'bob' });
    const path = `/settings/agents/runners/${runner.runnerId}`;
    const listed = await h.request('GET', '/settings/agents/runners', {
      user: 'alice',
      can: ADMIN,
    });
    expect(listed.body.data).toEqual([
      expect.objectContaining({
        id: runner.runnerId,
        canManage: true,
        canChangeTrust: true,
      }),
    ]);
    const reader = await h.request('PATCH', path, {
      user: 'carol',
      can: ['agents.runners/read'],
      body: { slots: 3 },
    });
    expect(reader.status).toBe(403);
    const manager = await h.request('PATCH', path, {
      user: 'alice',
      can: ADMIN,
      body: { slots: 3 },
    });
    expect(manager.status).toBe(200);
    expect(manager.body.data).toMatchObject({ slots: 3 });
    // Once the owner can act again, the runner is theirs alone again.
    disabled.clear();
    const again = await h.request('PATCH', path, {
      user: 'alice',
      can: ADMIN,
      body: { slots: 4 },
    });
    expect(again.status).toBe(403);
  });

  it('lets a manager of runners change a runner without an owner', async () => {
    h = await createHarness();
    const runner = await h.registerRunner({ ownerUserId: null });
    const path = `/settings/agents/runners/${runner.runnerId}`;
    const reader = await h.request('PATCH', path, {
      user: 'carol',
      can: ['agents.runners/read'],
      body: { slots: 3 },
    });
    expect(reader.status).toBe(403);
    const manager = await h.request('PATCH', path, {
      user: 'alice',
      can: ADMIN,
      body: { slots: 3 },
    });
    expect(manager.status).toBe(200);
    expect(manager.body.data).toMatchObject({ slots: 3 });
  });

  it('deletes a runner only once it is revoked', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    const path = `/settings/agents/runners/${runner.runnerId}`;
    const early = await h.request('DELETE', path, {
      user: 'alice',
      can: ADMIN,
    });
    expect(early.status).toBe(400);
    expect(early.body.error.reason).toBe('RUNNER_NOT_REVOKED');
    expect(early.body.error.message).toContain(
      `runtime revoke ${runner.runnerId}`,
    );
    expect(early.body.error.message).toContain(
      `runtime delete ${runner.runnerId}`,
    );
    expect(
      (
        await h.request('DELETE', path, {
          user: 'bob',
          can: ['agents.runners/read'],
        })
      ).status,
    ).toBe(403);
    expect((await h.request('GET', path, { user: 'bob' })).status).toBe(403);
    await h.request('POST', `${path}/revoke`, { user: 'alice', can: ADMIN });
    const deleted = await h.request('DELETE', path, {
      user: 'alice',
      can: ADMIN,
    });
    expect(deleted.status).toBe(204);
    expect(
      (await h.request('GET', path, { user: 'alice', can: ADMIN })).status,
    ).toBe(404);
  });

  it('says which agents a runner takes and which runs it holds', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ name: 'Coder' });
    const runId = await h.enqueue(agentId, '7');
    const runner = await h.registerRunner();
    const codexOnly = await h.registerRunner({
      name: 'codex',
      tools: [{ kind: 'codex', authenticated: true }],
    });
    await claim(h, runner);

    const list = await h.request('GET', '/settings/agents/runners', {
      user: 'alice',
      can: ADMIN,
    });
    const takes = (id: string) =>
      list.body.data.find((item: { id: string }) => item.id === id).takes;
    expect(takes(runner.runnerId)).toEqual([{ id: agentId, name: 'Coder' }]);
    expect(takes(codexOnly.runnerId)).toEqual([]);

    const work = await h.request(
      'GET',
      `/settings/agents/runners/${runner.runnerId}/work`,
      { user: 'alice', can: ADMIN },
    );
    expect(work.body.data).toEqual([
      expect.objectContaining({
        id: runId,
        kind: 'run',
        title: 'Coder',
        path: '/samples/7',
      }),
    ]);
  });

  it('pages multiple run statuses together and preserves run visibility', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      const id = await h.enqueue(agentId, String(i), { actorUserId: 'bob' });
      ids.push(id);
      if (i % 2 === 0) await h.services.runs.cancel(id, 'bob');
    }
    await h.enqueue(agentId, 'private', { actorUserId: 'carol' });
    const path = '/me/agents/runs?status=queued,cancelled,queued&pageSize=2';
    expect((await h.request('GET', path)).status).toBe(401);
    expect(
      (
        await h.request('GET', '/me/agents/runs?status=queued,invalid', {
          user: 'bob',
        })
      ).status,
    ).toBe(400);
    const seen: string[] = [];
    let token: string | undefined;
    do {
      const page = await h.request(
        'GET',
        path + (token ? `&pageToken=${token}` : ''),
        { user: 'bob' },
      );
      expect(page.status).toBe(200);
      seen.push(...page.body.data.map((run: { id: string }) => run.id));
      token = page.body.meta.nextPageToken;
    } while (token);
    expect(seen).toEqual([...ids].reverse());
    const single = await h.request('GET', '/me/agents/runs?status=cancelled', {
      user: 'bob',
    });
    expect(single.body.data).toHaveLength(3);
    expect(
      (await h.request('GET', path, { user: 'stranger' })).body.data,
    ).toEqual([]);
  });

  it("lists the agents of a subject's runs, removed ones included, within run visibility", async () => {
    h = await createHarness();
    const removed = await h.createAgent({ name: 'Alpha' });
    const archived = await h.createAgent({ name: 'Beta' });
    const elsewhere = await h.createAgent({ name: 'Gamma' });
    await h.createAgent({ name: 'Idle' });
    await h.enqueue(removed, '1', { actorUserId: 'bob' });
    await h.enqueue(removed, '1', { actorUserId: 'bob' });
    await h.enqueue(archived, '1', { actorUserId: 'carol' });
    await h.enqueue(elsewhere, '2', { actorUserId: 'bob' });
    const agents = h.services.tx.read().repository('agAgents');
    const now = h.clock.now().toISOString();
    await agents.updateMany({
      filter: { id: removed },
      values: { deletedAt: now },
    });
    await agents.updateMany({
      filter: { id: archived },
      values: { archivedAt: now },
    });
    const path = '/me/agents/runAgents?subjectKind=sample&subjectId=1';
    const names = (body: { data: { name: string }[] }) =>
      body.data.map((agent) => agent.name);

    expect((await h.request('GET', path)).status).toBe(401);
    expect(
      (
        await h.request('GET', '/me/agents/runAgents?subjectKind=sample', {
          user: 'bob',
        })
      ).status,
    ).toBe(400);
    const reader = await h.request('GET', path.replace('/me/', '/settings/'), {
      user: 'dave',
      can: ['agents.agents/read'],
    });
    expect(reader.status).toBe(200);
    expect(reader.body).toEqual({
      data: [
        {
          id: removed,
          name: 'Alpha',
          nameText: null,
          type: 'coding',
          deleted: true,
          hasPage: true,
        },
        {
          id: archived,
          name: 'Beta',
          nameText: null,
          type: 'coding',
          deleted: false,
          hasPage: true,
        },
      ],
      meta: { total: 2 },
    });
    // Without agents read, only the agents of the caller's own runs.
    const own = await h.request('GET', path, { user: 'bob' });
    expect(own.status).toBe(200);
    expect(names(own.body)).toEqual(['Alpha']);
    const stranger = await h.request('GET', path, { user: 'stranger' });
    expect(stranger.status).toBe(200);
    expect(stranger.body.data).toEqual([]);
  });

  it('shows historical inputs with retired types as generic inputs', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const runId = await h.enqueue(agentId, '1', { actorUserId: 'bob' });
    await inputsRepo(h.database.connection()).updateMany({
      filter: { runId },
      values: { type: 'retired-trigger', text: 'Historical context' },
    });

    const detail = await h.request('GET', `/me/agents/runs/${runId}`, {
      user: 'bob',
    });
    expect(detail.status).toBe(200);
    expect(detail.body.data.inputs).toMatchObject([
      { type: 'custom', text: 'Historical context' },
    ]);
  });

  it('shows people their own runs, and every run to readers', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const mine = await h.enqueue(agentId, '1', { actorUserId: 'bob' });
    const theirs = await h.enqueue(agentId, '2', { actorUserId: 'carol' });

    const own = await h.request('GET', '/me/agents/runs', { user: 'bob' });
    expect(own.body.data.map((run: { id: string }) => run.id)).toEqual([mine]);
    expect(
      (await h.request('GET', `/me/agents/runs/${theirs}`, { user: 'bob' }))
        .status,
    ).toBe(404);
    expect(
      (
        await h.request('POST', `/me/agents/runs/${theirs}/cancel`, {
          user: 'bob',
        })
      ).status,
    ).toBe(404);

    const reader = { user: 'bob', can: ['agents.agents/read'] };
    const personal = await h.request(
      'GET',
      '/me/agents/runs?subjectKind=sample',
      reader,
    );
    expect(personal.body.data.map((run: { id: string }) => run.id)).toEqual([
      mine,
    ]);
    expect(
      (await h.request('GET', '/settings/agents/runs', { user: 'bob' })).status,
    ).toBe(403);
    expect(
      (await h.request('POST', `/settings/agents/runs/${theirs}/retry`, reader))
        .status,
    ).toBe(403);
    expect(
      (
        await h.request('POST', `/me/agents/runs/${theirs}/retry`, {
          user: 'bob',
        })
      ).status,
    ).toBe(404);
    const all = await h.request(
      'GET',
      '/settings/agents/runs?subjectKind=sample',
      {
        user: 'dave',
        can: ['agents.agents/read'],
      },
    );
    expect(all.body.data).toHaveLength(2);
    expect(
      (
        await h.request('POST', `/settings/agents/runs/${theirs}/cancel`, {
          user: 'dave',
          can: ['agents.agents/read'],
        })
      ).status,
    ).toBe(403);

    const detail = await h.request('GET', `/me/agents/runs/${mine}`, {
      user: 'bob',
    });
    expect(detail.body.data).toMatchObject({
      id: mine,
      inputs: [{ text: 'Please do it.' }],
    });
    const cancelled = await h.request(
      'POST',
      `/me/agents/runs/${mine}/cancel`,
      {
        user: 'bob',
      },
    );
    expect(cancelled.body.data.status).toBe('cancelled');

    const retried = await h.request('POST', `/me/agents/runs/${mine}/retry`, {
      user: 'bob',
    });
    expect(retried.status).toBe(200);
    expect(retried.body.data).toMatchObject({
      retryOfRunId: mine,
      status: 'queued',
      actorUserId: 'bob',
    });
    const retryDetail = await h.services.runs.detail(retried.body.data.id);
    expect(retryDetail.inputs.map((input) => input.type)).toEqual([
      'comment',
      'retry',
    ]);
    const twice = await h.request('POST', `/me/agents/runs/${mine}/retry`, {
      user: 'bob',
    });
    expect(twice.status).toBe(400);
    expect(twice.body.error.status).toBe('FAILED_PRECONDITION');
    expect(twice.body.error.reason).toBe('RUN_ALREADY_RETRIED');
    expect(twice.body.error.metadata).toMatchObject({
      runId: retried.body.data.id,
    });
    expect((await h.services.runs.detail(mine)).retriedRunId).toBe(
      retried.body.data.id,
    );
    expect(retryDetail.inputs.at(-1)?.payload).toMatchObject({
      source: 'runRecord',
    });
    await h.services.runs.cancel(retried.body.data.id, 'bob');
    const cliRetry = await h.request(
      'POST',
      `/me/agents/runs/${retried.body.data.id}/retry`,
      { user: 'bob', headers: { 'x-nocobase-client': 'cli' } },
    );
    expect(cliRetry.status).toBe(200);
    expect(
      (await h.services.runs.detail(cliRetry.body.data.id)).inputs.at(-1)
        ?.payload,
    ).toMatchObject({ source: 'cli' });
  });

  it('serializes simultaneous retries and remembers the retry after its replacement ends', async () => {
    h = await createHarness();
    const events: {
      runId: string;
      retryOfRunId: string;
      previousStatus: string;
    }[] = [];
    h.services.events.on('run.retried', (event) => {
      events.push(event);
    });
    const agentId = await h.createAgent();
    const original = await h.enqueue(agentId);
    await h.services.runs.cancel(original, 'owner');
    const results = await Promise.allSettled([
      h.services.runs.retry(original, 'owner', 'cli'),
      h.services.runs.retry(original, 'owner', 'card'),
    ]);
    expect(
      results.filter((result) => result.status === 'fulfilled'),
    ).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toEqual([
      expect.objectContaining({
        reason: expect.objectContaining({
          code: 'RUN_ALREADY_RETRIED',
          status: 400,
          apiStatus: 'FAILED_PRECONDITION',
        }),
      }),
    ]);
    const next = (await h.services.runs.detail(original)).retriedRunId!;
    expect(events).toEqual([
      {
        type: 'run.retried',
        runId: next,
        retryOfRunId: original,
        previousStatus: 'cancelled',
      },
    ]);
    await h.services.runs.cancel(next, 'owner');
    await expect(
      h.services.runs.retry(original, 'owner'),
    ).rejects.toMatchObject({
      code: 'RUN_ALREADY_RETRIED',
      details: { runId: next },
    });
    expect(await h.services.runs.list({ agentId })).toHaveLength(2);
    expect(events).toHaveLength(1);
  });

  it('pages a run transcript after a seq', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const runId = await h.enqueue(agentId, '1', { actorUserId: 'bob' });
    const runner = await h.registerRunner();
    await claim(h, runner);
    await h.request('POST', `/agents/runners/runs/${runId}/events`, {
      runnerKey: runner.key,
      body: {
        events: [1, 2, 3].map((seq) => ({
          seq,
          at: 'x',
          type: 'text',
          content: `e${seq}`,
        })),
      },
    });
    const page = await h.request(
      'GET',
      `/me/agents/runs/${runId}/events?after=1&pageSize=1`,
      {
        user: 'bob',
      },
    );
    expect(page.body.data).toEqual([
      expect.objectContaining({ seq: 2, content: 'e2' }),
    ]);
    expect(page.body.meta.lastSeq).toBe(2);
    const next = await h.request(
      'GET',
      `/me/agents/runs/${runId}/events?pageToken=${page.body.meta.nextPageToken}`,
      { user: 'bob' },
    );
    expect(next.body.data).toEqual([
      expect.objectContaining({ seq: 3, content: 'e3' }),
    ]);
  });

  it('filters raw event types before paging and preserves access checks', async () => {
    h = await createHarness();
    const runId = await h.enqueue(await h.createAgent(), '1', {
      actorUserId: 'bob',
    });
    const runner = await h.registerRunner();
    await claim(h, runner);
    const types = [
      'status',
      'text',
      'toolUse',
      'input',
      'permission',
      'text',
      'error',
      'usage',
    ] as const;
    const stored = await h.request(
      'POST',
      `/agents/runners/runs/${runId}/events`,
      {
        runnerKey: runner.key,
        body: {
          events: types.map((type, index) => ({
            seq: index + 1,
            at: 'x',
            type,
            content: `e${index + 1}`,
          })),
        },
      },
    );
    expect(stored.status).toBe(200);
    const base = `/me/agents/runs/${runId}/events`;
    const filtered = `${base}?type=text&type=input&type=text&pageSize=2`;
    const first = await h.request('GET', filtered, { user: 'bob' });
    expect(first.status).toBe(200);
    expect(first.body.data.map((row: { seq: number }) => row.seq)).toEqual([
      2, 4,
    ]);
    expect(first.body.meta.lastSeq).toBe(4);
    const next = await h.request(
      'GET',
      `${filtered}&pageToken=${first.body.meta.nextPageToken}`,
      { user: 'bob' },
    );
    expect(next.body.data.map((row: { seq: number }) => row.seq)).toEqual([6]);
    expect(next.body.meta).toEqual({ lastSeq: 6 });
    const empty = await h.request('GET', `${base}?type=text&after=6`, {
      user: 'bob',
    });
    expect(empty.body).toEqual({ data: [], meta: { lastSeq: 6 } });
    await expect(h.services.runs.events('missing', 0, 1)).rejects.toMatchObject(
      { code: 'RUN_NOT_FOUND' },
    );
    const single = await h.request('GET', `${base}?type=permission`, {
      user: 'bob',
    });
    expect(single.body.data.map((row: { seq: number }) => row.seq)).toEqual([
      5,
    ]);
    const all = await h.request('GET', base, { user: 'bob' });
    expect(all.body.data).toHaveLength(types.length);
    expect(
      (await h.services.runs.events(runId, 0, 2, ['text'])).events.map(
        (row) => row.seq,
      ),
    ).toEqual([2, 6]);
    expect(
      (await h.services.runs.events(runId, 0, 100, [])).events,
    ).toHaveLength(types.length);
    for (const query of ['type=tools', 'type=', 'type=text&type=unknown']) {
      expect(
        (await h.request('GET', `${base}?${query}`, { user: 'bob' })).status,
      ).toBe(400);
    }
    expect((await h.request('GET', filtered)).status).toBe(401);
    expect((await h.request('GET', filtered, { user: 'carol' })).status).toBe(
      404,
    );
    // Invisible runs remain hidden before filter validation.
    expect(
      (await h.request('GET', `${base}?type=unknown`, { user: 'carol' }))
        .status,
    ).toBe(404);
  });

  it('prevents personal requests from sharing a runner', async () => {
    h = await createHarness();
    const runner = await h.registerRunner({
      trust: 'ownerOnly',
      ownerUserId: 'bob',
    });
    const path = `/me/agents/runners/${runner.runnerId}`;
    const mine = await h.request('GET', '/me/agents/runners', {
      user: 'bob',
    });
    expect(mine.body.data).toEqual([
      expect.objectContaining({
        id: runner.runnerId,
        canManage: true,
        canChangeTrust: true,
      }),
    ]);
    expect(
      (await h.request('GET', '/me/agents/runners', { user: 'carol' })).body
        .data,
    ).toEqual([]);
    expect(
      (
        await h.request('PATCH', path, {
          user: 'carol',
          can: ['agents.agents/read'],
          body: { trust: 'team' },
        })
      ).status,
    ).toBe(404);
    const shared = await h.request('PATCH', path, {
      user: 'bob',
      body: { trust: 'team' },
    });
    expect(shared.status).toBe(403);
  });

  it('lets owners and shared runner managers choose tools without granting other settings', async () => {
    h = await createHarness();
    const token = await h.request(
      'POST',
      '/me/agents/runners/registrationTokens',
      { user: 'bob', body: { enabledTools: ['codex'] } },
    );
    expect(token.status).toBe(201);
    expect(token.body.data).toMatchObject({
      trust: 'ownerOnly',
      enabledTools: ['codex'],
    });
    const none = await h.request(
      'POST',
      '/me/agents/runners/registrationTokens',
      {
        user: 'bob',
        body: { enabledTools: [] },
      },
    );
    expect(none.status).toBe(400);
    const unknown = await h.request(
      'POST',
      '/me/agents/runners/registrationTokens',
      { user: 'bob', body: { enabledTools: ['unknown-tool'] } },
    );
    expect(unknown.status).toBe(400);

    const agentId = await h.createAgent({ source: 'runner' });
    const runner = await h.registerRunner({
      trust: 'team',
      ownerUserId: 'bob',
      enabledTools: ['codex'],
    });
    const online = async () =>
      (
        await h.request('GET', '/settings/agents', {
          user: 'alice',
          can: ['agents.agents/read'],
        })
      ).body.data.find((agent: { id: string }) => agent.id === agentId).runners
        .team;
    expect(await online()).toBe(0);
    const listed = await h.request('GET', '/me/agents/runners', {
      user: 'bob',
    });
    expect(listed.body.data).toEqual([
      expect.objectContaining({ id: runner.runnerId, enabledTools: ['codex'] }),
    ]);

    const path = `/settings/agents/runners/${runner.runnerId}`;
    const reader = await h.request('PATCH', path, {
      user: 'carol',
      can: ['agents.agents/read', 'agents.runners/read'],
      body: { enabledTools: null },
    });
    expect(reader.status).toBe(403);
    const owner = await h.request('PATCH', path.replace('/settings/', '/me/'), {
      user: 'bob',
      body: { enabledTools: ['claude', 'codex'] },
    });
    expect(owner.status).toBe(200);
    expect(owner.body.data.enabledTools).toEqual(['claude', 'codex']);
    // A newly enabled tool must report again before it is offered work.
    expect(await online()).toBe(0);
    const manager = await h.request('PATCH', path, {
      user: 'carol',
      can: ['agents.runners/manage'],
      body: { enabledTools: [] },
    });
    expect(manager.status).toBe(200);
    expect(await online()).toBe(0);
    const rename = await h.request('PATCH', path, {
      user: 'carol',
      can: ['agents.runners/manage'],
      body: { enabledTools: ['gemini'], name: 'Changed by manager' },
    });
    expect(rename.status).toBe(403);
    const personal = await h.registerRunner({
      trust: 'ownerOnly',
      ownerUserId: 'bob',
    });
    expect(
      (
        await h.request(
          'PATCH',
          `/settings/agents/runners/${personal.runnerId}`,
          {
            user: 'carol',
            can: ['agents.runners/manage'],
            body: { enabledTools: ['gemini'] },
          },
        )
      ).status,
    ).toBe(403);
  });

  it('refuses variables with SECRETS_KEY_MISSING when no secrets key is configured', async () => {
    h = await createHarness({ secrets: null });
    const agentId = await h.createAgent();
    const set = await h.request(
      'PUT',
      `/settings/agents/variables/agent/${agentId}/API_KEY`,
      { user: 'alice', can: ADMIN, body: { value: 'k-123' } },
    );
    expect(set.status).toBe(503);
    expect(set.body.error).toMatchObject({
      reason: 'SECRETS_KEY_MISSING',
      domain: 'agents',
      message:
        'Secrets need a key: set secrets.keys in the application configuration, or SECRETS_KEYS in the environment.',
    });
  });

  it('keeps variables sealed and write-only, reveals them on request and audits it', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const base = `/settings/agents/variables/agent/${agentId}`;
    const set = await h.request('PUT', `${base}/API_KEY`, {
      user: 'alice',
      can: ADMIN,
      body: { value: 'k-123' },
    });
    expect(set.status).toBe(200);
    expect(set.body.data).toMatchObject({ name: 'API_KEY' });
    for (const name of ['bad-name', 'PATH', 'ACME_TOKEN'])
      expect(
        (
          await h.request('PUT', `${base}/${name}`, {
            user: 'alice',
            can: ADMIN,
            body: { value: 'x' },
          })
        ).status,
      ).toBe(400);
    expect(
      (
        await h.request('PUT', `${base}/BIG`, {
          user: 'alice',
          can: ADMIN,
          body: { value: 'x'.repeat(9000) },
        })
      ).status,
    ).toBe(400);
    const read = await h.request('GET', base, {
      user: 'alice',
      can: ['agents.agents/read'],
    });
    expect(read.body.data).toEqual([
      expect.objectContaining({ name: 'API_KEY', updatedById: 'alice' }),
    ]);
    expect(JSON.stringify(read.body.data)).not.toContain('k-123');
    const stored = await h.database
      .connection()
      .query.selectFrom('agSecrets')
      .select(['valueEncrypted'])
      .execute();
    expect(String(stored[0]?.valueEncrypted)).not.toContain('k-123');

    expect(
      (
        await h.request('POST', `${base}/reveal`, {
          user: 'bob',
          can: ['agents.agents/read'],
        })
      ).status,
    ).toBe(403);
    const revealed = await h.request('POST', `${base}/reveal`, {
      user: 'alice',
      can: ADMIN,
    });
    expect(revealed.body.data).toEqual([{ name: 'API_KEY', value: 'k-123' }]);
    const audits = await h.request('GET', `${base}/audits`, {
      user: 'alice',
      can: ADMIN,
    });
    expect(
      audits.body.data.map((audit: { action: string }) => audit.action),
    ).toEqual(['reveal', 'set']);
    expect(
      (
        await h.request('DELETE', `${base}/API_KEY`, {
          user: 'alice',
          can: ADMIN,
        })
      ).status,
    ).toBe(204);

    // A scope nobody registered is not one; a working directory's: nobody decides without the application.
    expect(
      (
        await h.request('GET', '/me/agents/variables/team/t-1', {
          user: 'alice',
          can: ADMIN,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await h.request('GET', '/me/agents/variables/workdir/res-1', {
          user: 'alice',
          can: ADMIN,
        })
      ).status,
    ).toBe(404);
    const release = h.services.scopes.register({
      key: 'team',
      title: { key: 'scopes.team', ns: 'test' },
      access: (_id, userId) =>
        Promise.resolve({ visible: true, manage: userId === 'lead' }),
    });
    expect(
      (
        await h.request('PUT', '/me/agents/variables/team/t-1/DB_URL', {
          user: 'member',
          body: { value: 'x' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await h.request('PUT', '/me/agents/variables/team/t-1/DB_URL', {
          user: 'lead',
          body: { value: 'x' },
        })
      ).status,
    ).toBe(200);
    // The application's scopes, and what it calls its subjects, for the pages.
    const vocabulary = await h.request('GET', '/agents/vocabulary', {
      user: 'alice',
      can: ['agents.agents/read'],
    });
    expect(vocabulary.status).toBe(200);
    expect(vocabulary.body.data.scopes).toEqual([
      {
        key: 'team',
        title: { key: 'scopes.team', ns: 'test' },
        description: null,
      },
      {
        key: 'workdir',
        title: { key: 'scopes.workdir', ns: '@nocobase/app-plugin-agents' },
        description: null,
      },
    ]);
    expect(
      vocabulary.body.data.subjects.map(
        (subject: { kind: string }) => subject.kind,
      ),
    ).toEqual(['conversation', 'sample']);
    expect(vocabulary.body.data.subjects[0]).toMatchObject({
      kind: 'conversation',
      preview: true,
    });
    expect(vocabulary.body.data.subjects[1]).toMatchObject({
      title: { key: 'subjects.sample', ns: 'test' },
      triggers: { nudge: { key: 'triggers.nudge', ns: 'test' } },
      preview: true,
    });
    // Labels only: anyone signed in reads them, for the run panels on other pages.
    expect(
      (
        await h.request('GET', '/agents/vocabulary', {
          user: 'member',
        })
      ).status,
    ).toBe(200);
    release();
  });

  it('keeps every version of a skill and restores an old one as a new version', async () => {
    h = await createHarness();
    const first = skillMd('pr-etiquette', 'How we write PRs.');
    const created = await h.request('POST', '/agents/skills', {
      user: 'alice',
      can: ADMIN,
      body: { content: first },
    });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      slug: 'pr-etiquette',
      name: 'pr-etiquette',
      description: 'How we write PRs.',
      version: 1,
      content: first,
      files: [],
    });
    const id = created.body.data.id as string;
    const saved = await h.request('PATCH', `/agents/skills/${id}`, {
      user: 'alice',
      can: ADMIN,
      body: {
        content: skillMd(
          'pull-requests',
          'How we write pull requests.',
          '# PRs\n\nUse conventional titles.',
        ),
        files: [{ path: 'scripts/check.sh', content: 'echo ok' }],
        note: 'Titles',
        expectedRevision: 1,
      },
    });
    // A new name in the front matter renames the skill.
    expect(saved.body.data).toMatchObject({
      version: 2,
      fileCount: 1,
      slug: 'pull-requests',
      scripts: ['scripts/check.sh'],
    });
    for (const path of ['../x', '/etc/x', 'SKILL.md', 'scripts/check.sh/x'])
      expect(
        (
          await h.request('PATCH', `/agents/skills/${id}`, {
            user: 'alice',
            can: ADMIN,
            body: {
              content: skillMd('pull-requests', 'x'),
              files: [
                { path: 'scripts/check.sh', content: '' },
                { path, content: '' },
              ],
              expectedRevision: 2,
            },
          })
        ).status,
      ).toBe(400);
    const versions = await h.request('GET', `/agents/skills/${id}/versions`, {
      user: 'bob',
      can: ['agents.skills/read'],
    });
    expect(
      versions.body.data.map((version: { version: number }) => version.version),
    ).toEqual([2, 1]);
    expect(versions.body.meta).toEqual({ total: 2 });
    expect(versions.body.data[0]).not.toHaveProperty('content');
    const restored = await h.request(
      'POST',
      `/agents/skills/${id}/versions/1/restore`,
      { user: 'alice', can: ADMIN, body: { expectedRevision: 2 } },
    );
    // Restoring the first version restores its name too.
    expect(restored.body.data).toMatchObject({
      version: 3,
      slug: 'pr-etiquette',
      description: 'How we write PRs.',
      content: first,
      files: [],
    });
    const agentId = await h.createAgent({ skillIds: [id] });
    const detail = await h.request('GET', `/agents/skills/${id}`, {
      user: 'bob',
      can: ['agents.skills/read'],
    });
    expect(detail.body.data.attachments).toEqual([]);
    expect(detail.body.data).not.toHaveProperty('agentCount');
    expect(
      (
        await h.request('DELETE', `/agents/skills/${id}`, {
          user: 'alice',
          can: ADMIN,
        })
      ).status,
    ).toBe(204);
    expect(await h.services.agents.get(agentId)).not.toHaveProperty('skillIds');
  });
});
