/**
 * Pausing a runtime on the web, and the coding tools a runner finds on its machine before any is enabled: a paused
 * runner takes no new runs and keeps those it holds, and `installedTools` is stored as reported, kept when an older
 * runner leaves it out and stripped of tools this server does not know.
 */
import { RUNNER_ROUTES } from '@nocobase/agent-protocol';
import { afterEach, describe, expect, it } from 'vitest';

import { api, claim, createHarness, type Harness } from './harness.js';

const MANAGE = ['agents.runners/manage'];

const heartbeat = (h: Harness, key: string, extra: object = {}) =>
  h.request('POST', api(RUNNER_ROUTES.heartbeat), {
    runnerKey: key,
    body: {
      version: '0.1.0',
      features: ['input', 'checkout'],
      tools: [{ kind: 'claude', authenticated: true }],
      active: [],
      load: { slots: 2, free: 2 },
      ...extra,
    },
  });

describe('pausing a runtime', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.close();
  });

  it('takes no new runs while paused, keeps the ones it holds, and takes them again once resumed', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const runner = await h.registerRunner({ ownerUserId: 'admin' });
    const held = await h.enqueue(agentId, '1');
    expect(await claim(h, runner)).toHaveLength(1);
    const path = `/agents/runners/${runner.runnerId}`;
    const paused = await h.request('PATCH', path, {
      user: 'admin',
      can: MANAGE,
      body: { paused: true },
    });
    expect(paused.status).toBe(200);
    expect(paused.body.data.paused).toBe(true);
    const waiting = await h.enqueue(agentId, '2');
    expect(await claim(h, runner, 2)).toEqual([]);
    expect((await h.services.runs.get(waiting)).status).toBe('queued');
    expect((await h.services.runs.get(held)).status).not.toBe('queued');
    const listed = await h.request('GET', '/agents/runners', {
      user: 'admin',
      can: MANAGE,
    });
    expect(listed.body.data[0]).toMatchObject({ paused: true });
    await h.request('PATCH', path, {
      user: 'admin',
      can: MANAGE,
      body: { paused: false },
    });
    expect(await claim(h, runner, 2)).toHaveLength(1);
  });

  it('lets only who may manage the runtime pause it', async () => {
    h = await createHarness();
    const runner = await h.registerRunner({ ownerUserId: 'bob' });
    const denied = await h.request(
      'PATCH',
      `/agents/runners/${runner.runnerId}`,
      { user: 'alice', can: MANAGE, body: { paused: true } },
    );
    expect(denied.status).toBe(403);
  });

  it('stores the tools a runner finds installed, keeps them when it leaves them out and drops unknown ones', async () => {
    h = await createHarness();
    const runner = await h.registerRunner({ ownerUserId: 'admin' });
    const read = async () =>
      (
        await h.request('GET', `/agents/runners/${runner.runnerId}`, {
          user: 'admin',
          can: MANAGE,
        })
      ).body.data;
    // A runner from before installed tools were reported.
    expect(await read()).toMatchObject({ installedTools: null, paused: false });
    expect(
      (
        await heartbeat(h, runner.key, {
          installedTools: ['codex', 'claude', 'someday-tool'],
        })
      ).status,
    ).toBe(200);
    expect((await read()).installedTools).toEqual(['claude', 'codex']);
    expect((await heartbeat(h, runner.key)).status).toBe(200);
    expect((await read()).installedTools).toEqual(['claude', 'codex']);
  });
});
