import { RunPayloadSchema, SkillBundleSchema } from '@nocobase/agent-protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  claim,
  claimRepeatedly,
  createHarness,
  skillMd,
  type Harness,
} from './harness.js';

describe('claiming', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.close();
  });

  it.each(['needsLogin', 'failed'] as const)(
    'does not dispatch an enabled historical agent when its tool reports %s',
    async (status) => {
      h = await createHarness();
      const agentId = await h.createAgent({
        source: 'runner',
        status: 'enabled',
      });
      const runId = await h.enqueue(agentId, '7');
      const runner = await h.registerRunner({
        tools: [
          {
            kind: 'claude',
            authenticated: true,
            status,
            statusReason: status === 'failed' ? 'versionTooOld' : 'notLoggedIn',
          },
        ],
      });
      expect(await claim(h, runner)).toEqual([]);
      expect((await h.services.runs.get(runId)).status).toBe('queued');
      const response = await h.request('GET', '/agents', {
        user: 'admin',
        can: ['agents.agents/read'],
      });
      expect(
        response.body.data.find(
          (agent: { id: string }) => agent.id === agentId,
        ),
      ).toMatchObject({
        status: 'enabled',
        unusable: 'noRunner',
        runners: { team: 0, personal: 0 },
      });
    },
  );

  it('hands a queued run to a runner with a complete payload', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ instructions: 'Be brief.' });
    const runId = await h.enqueue(agentId, '7', { text: 'Fix the login.' });
    const runner = await h.registerRunner();

    const [payload] = await claim(h, runner);
    expect(RunPayloadSchema.parse(payload)).toEqual(payload);
    expect(payload).toMatchObject({
      run: { id: runId, attempt: 1, maxAttempts: 3, firstSeq: 1 },
      app: { id: 'acme', name: 'Acme' },
      subject: { key: 'SMP-7', url: '/samples/SMP-7' },
      tool: { kind: 'claude', policy: { permissionMode: 'acceptEdits' } },
      prompt: { turn: 'Fix the login.', session: 'fresh' },
      workspace: { dirs: [], env: [] },
      skills: [],
      cli: { name: 'acme', credential: { file: '.acme/run.json' } },
    });
    expect(payload.workspace).not.toHaveProperty('clean');
    // Rules, workspace and environment check, then the task, the context and the agent's own instructions.
    expect(payload.prompt.system).toMatch(
      /^You are Coder[\s\S]*AGENTS\.md, CLAUDE\.md or README[\s\S]*\{\{runner\.workspaceInit\}\}[\s\S]*Work on the sample\.\n\nSample 7[\s\S]*Be brief\.$/u,
    );
    expect(payload.prompt.system).toContain(
      'Use the `acme` command line for all operations on the management Acme instance hosting this task',
    );
    expect(payload.prompt.system).toContain(
      'A refused command (exit code 3) must not be bypassed through a browser, HTTP, another identity or a test environment.',
    );
    expect(payload.prompt.system).toContain(
      'you may use Playwright, a browser and test HTTP requests, even when the tested product is also named Acme.',
    );
    expect(payload.cli.credential.content).toMatchObject({
      runId,
      token: expect.stringMatching(/^fgr_/u),
    });
    expect(payload.inputs).toHaveLength(1);
    expect((await h.services.runs.get(runId)).status).toBe('dispatched');
    expect(await claim(h, runner)).toEqual([]);

    // The brief is kept for people to read.
    const brief = await h.request('GET', `/agents/runs/${runId}/brief`, {
      user: 'owner',
    });
    expect(brief.status).toBe(200);
    expect(brief.body.data).toMatchObject({
      runId,
      attempt: 1,
      turn: 'Fix the login.',
      prompt: payload.prompt.system,
      layers: { task: 'Work on the sample.', context: 'Sample 7' },
    });
  });

  it('matches the tool, trust and features', async () => {
    h = await createHarness();
    const codex = await h.createAgent({
      modelEntries: [{ tool: 'codex', model: null }],
    });
    const plain = await h.createAgent();
    await h.enqueue(codex, '1');
    await h.enqueue(plain, '2', { actorUserId: 'bob' });

    // Owned by alice, trusted only with her work, and Codex is not signed in there.
    const personal = await h.registerRunner({
      trust: 'ownerOnly',
      ownerUserId: 'alice',
      tools: [
        { kind: 'claude', authenticated: true },
        { kind: 'codex', authenticated: false },
      ],
    });
    expect(await claim(h, personal, 4)).toEqual([]);

    const basic = await h.registerRunner({ slots: 4 });
    expect((await claim(h, basic, 4)).map((run) => run.subject.key)).toEqual([
      'SMP-2',
    ]);

    // Codex signed in.
    const capable = await h.registerRunner({
      tools: [
        { kind: 'claude', authenticated: true },
        { kind: 'codex', authenticated: true },
      ],
      slots: 4,
    });
    expect((await claim(h, capable, 4)).map((run) => run.subject.key)).toEqual([
      'SMP-1',
    ]);
  });

  it("takes a run with the first of the agent's entries the runner has signed in", async () => {
    h = await createHarness();
    const agentId = await h.createAgent({
      modelEntries: [
        { tool: 'codex', model: 'gpt-6', effort: 'xhigh' },
        { tool: 'claude', model: 'opus', effort: 'max' },
        { tool: 'claude', model: null },
      ],
    });
    const first = await h.enqueue(agentId, '1');
    // Codex is not signed in here: the first Claude entry is taken, and recorded on the run. An entry naming a model
    // needs the runner to report it, under any spelling of it (`opus` is Opus 5.5).
    const claudeOnly = await h.registerRunner({
      tools: [
        {
          kind: 'claude',
          authenticated: true,
          models: [{ id: 'claude-opus-5-5' }],
        },
        { kind: 'codex', authenticated: false },
      ],
    });
    const [onClaude] = await claim(h, claudeOnly);
    // The entry's effort goes with it.
    expect(onClaude?.tool).toMatchObject({
      kind: 'claude',
      model: 'opus',
      effort: 'max',
    });
    expect(await h.services.runs.get(first)).toMatchObject({
      tool: 'claude',
      modelService: null,
      model: 'opus',
      effort: 'max',
    });

    // A runner with both takes the first entry.
    const second = await h.enqueue(agentId, '2');
    const both = await h.registerRunner({
      tools: [
        { kind: 'claude', authenticated: true },
        { kind: 'codex', authenticated: true, models: [{ id: 'gpt-6' }] },
      ],
    });
    const [onCodex] = await claim(h, both);
    expect(onCodex?.tool).toMatchObject({
      kind: 'codex',
      model: 'gpt-6',
      effort: 'xhigh',
    });
    expect(await h.services.runs.get(second)).toMatchObject({
      tool: 'codex',
      model: 'gpt-6',
      effort: 'xhigh',
    });

    // A runner with none of its tools takes nothing.
    await h.enqueue(agentId, '3');
    const pi = await h.registerRunner({
      tools: [{ kind: 'pi', authenticated: true }],
    });
    expect(await claim(h, pi)).toEqual([]);
  });

  it('offers a runner only the coding tools enabled on it', async () => {
    h = await createHarness();
    const onClaude = await h.createAgent();
    const onCodex = await h.createAgent({
      modelEntries: [{ tool: 'codex', model: null }],
    });
    await h.enqueue(onClaude, '1');
    await h.enqueue(onCodex, '2');
    // Both tools are installed and signed in; only Codex is enabled.
    const runner = await h.registerRunner({
      enabledTools: ['codex'],
      tools: [
        { kind: 'claude', authenticated: true },
        { kind: 'codex', authenticated: true },
      ],
      slots: 4,
    });
    expect((await claim(h, runner, 4)).map((run) => run.subject.key)).toEqual([
      'SMP-2',
    ]);
    expect(await claim(h, runner, 4)).toEqual([]);

    await h.services.runners.update(runner.runnerId, {
      enabledTools: ['claude', 'codex'],
    });
    // Enabling a tool requires a new inspection report before it can receive work.
    expect(await claim(h, runner, 4)).toEqual([]);
    const heartbeat = await h.request('POST', '/agents/runners/heartbeat', {
      runnerKey: runner.key,
      body: {
        version: '0.0.1',
        features: [
          'workspaceKey',
          'input',
          'checkout',
          'directories',
          'attachments',
          'skills',
          'secrets',
        ],
        tools: [
          { kind: 'claude', authenticated: true },
          { kind: 'codex', authenticated: true },
        ],
        active: [],
        load: { slots: 4, free: 3 },
      },
    });
    expect(heartbeat.status).toBe(200);
    expect((await claim(h, runner, 4)).map((run) => run.subject.key)).toEqual([
      'SMP-1',
    ]);
  });

  it('requires what the payload needs from the runner', async () => {
    h = await createHarness();
    const skill = await h.services.skills.create('owner', {
      content: skillMd('pr-etiquette', 'How we write pull requests.'),
    });
    const agentId = await h.createAgent();
    await h.services.skills.attach({ scope: 'global', scopeId: 'default' }, [
      skill.id,
    ]);
    const runId = await h.enqueue(agentId, '1');
    const old = await h.registerRunner({ features: ['input', 'checkout'] });
    expect(await claim(h, old)).toEqual([]);
    expect((await h.services.runs.get(runId)).status).toBe('queued');

    const runner = await h.registerRunner();
    const [payload] = await claim(h, runner);
    expect(payload.run.requires).toEqual(['skills']);
    expect(payload.skills).toEqual([
      {
        slug: 'pr-etiquette',
        name: 'pr-etiquette',
        version: '1',
        hash: expect.stringMatching(/^[0-9a-f]{64}$/u),
        description: 'How we write pull requests.',
        bundleUrl: `/api/agents/runners/runs/${runId}/skills/pr-etiquette`,
      },
    ]);
    expect(payload.prompt.system).toContain('<name>pr-etiquette</name>');

    // The runner fetches the bundle while it holds the run; no one else may. (The harness mounts the API at its root.)
    const bundleUrl = String(payload.skills[0].bundleUrl).replace(
      /^\/api/u,
      '',
    );
    const bundle = await h.request('GET', bundleUrl, {
      runnerKey: runner.key,
    });
    expect(SkillBundleSchema.parse(bundle.body.data)).toMatchObject({
      slug: 'pr-etiquette',
      version: '1',
      hash: payload.skills[0].hash,
    });
    expect(bundle.body.data.files[0]).toEqual({
      path: 'SKILL.md',
      content:
        '---\nname: pr-etiquette\ndescription: How we write pull requests.\n---\n\n# pr-etiquette\n',
    });
    const stranger = await h.request('GET', bundleUrl, {
      runnerKey: old.key,
    });
    expect(stranger.status).toBe(403);

    // A skill in the library that the run does not get is not handed out through the run.
    await h.services.skills.create('owner', {
      content: skillMd('release-checklist', 'Not attached to this agent.'),
    });
    const other = await h.request(
      'GET',
      bundleUrl.replace(/pr-etiquette$/u, 'release-checklist'),
      { runnerKey: runner.key },
    );
    expect(other.status).toBe(404);
    expect(other.body.error.reason).toBe('SKILL_NOT_FOUND');
  });

  it('pins directories to their runner while allowing concurrent runs in the same directory', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxConcurrentRuns: 5 });
    const elsewhere = await h.registerRunner({ slots: 4 });
    const holder = await h.registerRunner({ slots: 4 });
    const directory = `/srv/${'d'.repeat(1000)}`;
    h.dirs = [
      {
        kind: 'directory',
        path: directory,
        runnerId: holder.runnerId,
        scopeId: 'res-1',
        initPrompt: 'Run make setup.',
      },
    ];
    const first = await h.enqueue(agentId, '1');
    const second = await h.enqueue(agentId, '2');
    expect(await claim(h, elsewhere, 4)).toEqual([]);
    const claimed = await claimRepeatedly(h, holder, 4);
    expect(claimed.map((payload) => payload.run.id)).toEqual([first, second]);
    expect(claimed[0].workspace.dirs).toEqual([
      { kind: 'directory', path: directory, initPrompt: 'Run make setup.' },
    ]);
    expect(claimed[0].run.requires).toEqual(['directories']);

    // Ending one run leaves the other run active in the shared directory.
    const runToken = claimed[0].cli.credential.content.token;
    await h.request('POST', `/agents/runners/runs/${first}/start`, {
      runnerKey: holder.key,
      body: {
        workDir: '/tmp/w',
        adapter: { kind: 'claude' },
        acceptsInput: true,
      },
    });
    expect(runToken).toMatch(/^fgr_/u);
    await h.request('POST', `/agents/runners/runs/${first}/complete`, {
      runnerKey: holder.key,
      body: {
        summary: 'Done.',
        handledInputIds: claimed[0].inputs.map(
          (input: { id: string }) => input.id,
        ),
      },
    });
    expect(
      (await claim(h, holder, 4)).map((payload) => payload.run.id),
    ).toEqual([]);
    expect((await h.services.runs.get(second)).status).toBe('dispatched');
  });

  it('merges variables subject scope < working directory < agent and audits their delivery', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    h.scopes = [{ scope: 'team', scopeId: 't-1' }];
    h.dirs = [
      {
        kind: 'repo',
        url: 'https://example.com/app.git',
        defaultBranch: 'main',
        branch: 'agent/SMP-1',
        path: 'app',
        scopeId: 'res-1',
      },
    ];
    const set = (scope: string, id: string, name: string, value: string) =>
      h.services.variables.set({ scope, scopeId: id }, name, value, 'owner');
    await set('team', 't-1', 'API_URL', 'team');
    await set('team', 't-1', 'ONLY_TEAM', 't');
    await set('workdir', 'res-1', 'API_URL', 'workdir');
    await set('workdir', 'res-1', 'TOKEN', 'workdir');
    await set('agent', agentId, 'TOKEN', 'agent');
    await h.enqueue(agentId, '1');

    const noSecrets = await h.registerRunner({
      features: ['input', 'checkout'],
    });
    expect(await claim(h, noSecrets)).toEqual([]);
    const runner = await h.registerRunner();
    const [payload] = await claim(h, runner);
    expect(
      Object.fromEntries(
        payload.workspace.env.map((v: { name: string; value: string }) => [
          v.name,
          v.value,
        ]),
      ),
    ).toEqual({ API_URL: 'workdir', ONLY_TEAM: 't', TOKEN: 'agent' });
    expect(payload.run.requires.sort()).toEqual(['checkout', 'secrets']);
    const audits = await h.services.variables.audits({
      scope: 'workdir',
      scopeId: 'res-1',
    });
    expect(audits[0]).toMatchObject({
      action: 'deliver',
      names: ['API_URL', 'TOKEN'],
      runId: payload.run.id,
      runnerId: runner.runnerId,
    });
  });

  it('fills passthrough with the variables taken from the runner, a later scope replacing an earlier one', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    h.scopes = [{ scope: 'team', scopeId: 't-1' }];
    h.dirs = [
      {
        kind: 'repo',
        url: 'https://example.com/app.git',
        defaultBranch: 'main',
        branch: 'agent/SMP-1',
        path: 'app',
        scopeId: 'res-1',
      },
    ];
    const variables = h.services.variables;
    const fromRunner = (scope: string, scopeId: string, name: string) =>
      variables.set({ scope, scopeId }, name, undefined, 'owner', {
        fromRunner: true,
      });
    // A key the runner provides on the agent, one on the working directory, and a value on the team that the
    // working directory takes from the runner instead.
    await fromRunner('agent', agentId, 'NOCOBASE_CPA_API_KEY');
    await variables.set(
      { scope: 'team', scopeId: 't-1' },
      'PROXY_TOKEN',
      'team',
      'owner',
    );
    await fromRunner('workdir', 'res-1', 'PROXY_TOKEN');
    // And one the agent sets a value for over the working directory's runner entry.
    await fromRunner('workdir', 'res-1', 'API_URL');
    await variables.set(
      { scope: 'agent', scopeId: agentId },
      'API_URL',
      'agent',
      'owner',
    );
    await h.enqueue(agentId, '1');

    const runner = await h.registerRunner();
    const [payload] = await claim(h, runner);
    expect(payload.workspace.passthrough).toEqual([
      'NOCOBASE_CPA_API_KEY',
      'PROXY_TOKEN',
    ]);
    expect(payload.workspace.env).toEqual([
      { name: 'API_URL', value: 'agent' },
    ]);
    expect(
      (await variables.list({ scope: 'agent', scopeId: agentId })).map(
        (variable) => [variable.name, variable.fromRunner === true],
      ),
    ).toEqual([
      ['API_URL', false],
      ['NOCOBASE_CPA_API_KEY', true],
    ]);
    await expect(
      variables.set(
        { scope: 'agent', scopeId: agentId },
        'X_KEY',
        'v',
        'owner',
        {
          fromRunner: true,
        },
      ),
    ).rejects.toMatchObject({ details: { reason: 'valueNotAllowed' } });
  });

  it('gives a run with nothing taken from the runner no passthrough', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    await h.enqueue(agentId, '1');
    const [payload] = await claim(h, await h.registerRunner());
    expect(payload.workspace.passthrough).toBeUndefined();
  });

  it('rejects runner-owned variable names before saving a runner declaration or a value', async () => {
    h = await createHarness();
    const target = { scope: 'agent', scopeId: await h.createAgent() };
    for (const name of [
      'NOCOBASE_RUNNER_CUSTOM_KEY',
      'AGENT_RUN_CREDENTIALS',
      'GIT_CONFIG_COUNT',
      'PATH',
    ]) {
      await expect(
        h.services.variables.set(target, name, undefined, 'owner', {
          fromRunner: true,
        }),
      ).rejects.toMatchObject({ details: { reason: 'reserved' } });
      await expect(
        h.services.variables.set(target, name, 'unused', 'owner'),
      ).rejects.toMatchObject({ details: { reason: 'reserved' } });
    }
    expect(await h.services.variables.list(target)).toEqual([]);
  });

  it('starts from a fresh working directory once after a reset', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    await h.enqueue(agentId, '1');
    const runner = await h.registerRunner();
    const reset = await h.request('POST', '/agents/workspaces/sample/1/reset', {
      user: 'owner',
    });
    expect(reset.status).toBe(204);
    const [payload] = await claim(h, runner);
    expect(payload.workspace.clean).toBe(true);
    expect(
      (
        await h.request('POST', '/agents/workspaces/sample/1/reset', {
          user: 'stranger',
        })
      ).status,
    ).toBe(403);
  });

  it('keeps each agent within its concurrency limit and each runner within its slots', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxConcurrentRuns: 2 });
    for (const subject of ['1', '2', '3']) await h.enqueue(agentId, subject);
    const runner = await h.registerRunner({ slots: 1 });
    expect(await claim(h, runner, 5)).toHaveLength(1);
    expect(await claim(h, runner, 5)).toHaveLength(0);
    const other = await h.registerRunner({ slots: 5 });
    expect(await claim(h, other, 5)).toHaveLength(1);
    expect(await claim(h, other, 5)).toHaveLength(0);
  });

  it('never hands one run to two runners claiming at once', async () => {
    h = await createHarness();
    const agentId = await h.createAgent({ maxConcurrentRuns: 50 });
    for (let subject = 1; subject <= 12; subject += 1)
      await h.enqueue(agentId, String(subject));
    const runners = await Promise.all(
      Array.from({ length: 4 }, () => h.registerRunner({ slots: 10 })),
    );
    const claimed = (
      await Promise.all(
        runners.flatMap((runner) => [
          claimRepeatedly(h, runner, 3),
          claimRepeatedly(h, runner, 3),
        ]),
      )
    ).flat();
    const ids = claimed.map((payload) => payload.run.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(12);
  });

  it('merges new work for a waiting run, and appends it to one a runner holds', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const first = await h.services.runs.enqueue({
      agentId,
      subject: { kind: 'sample', id: '1' },
      actorUserId: 'owner',
      input: {
        type: 'comment',
        actor: { kind: 'user', id: 'owner', name: 'Owner' },
        text: 'one',
      },
    });
    const second = await h.services.runs.enqueue({
      agentId,
      subject: { kind: 'sample', id: '1' },
      actorUserId: 'owner',
      input: {
        type: 'comment',
        actor: { kind: 'user', id: 'owner', name: 'Owner' },
        text: 'two',
      },
    });
    expect(first.outcome).toBe('created');
    expect(second).toMatchObject({ runId: first.runId, outcome: 'merged' });

    const runner = await h.registerRunner();
    const [payload] = await claim(h, runner);
    expect(payload.inputs.map((input: { text: string }) => input.text)).toEqual(
      ['one', 'two'],
    );
    const third = await h.services.runs.enqueue({
      agentId,
      subject: { kind: 'sample', id: '1' },
      actorUserId: 'owner',
      input: {
        type: 'comment',
        actor: { kind: 'user', id: 'owner', name: 'Owner' },
        text: 'three',
      },
    });
    expect(third).toMatchObject({ runId: first.runId, outcome: 'appended' });
  });

  it('refuses work for an agent that is not enabled', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    await expect(
      h.enqueue(agentId, '1', { actorUserId: 'bob' }),
    ).resolves.toBeTruthy();
    await h.disableAgent(agentId);
    await expect(
      h.enqueue(agentId, '2', { actorUserId: 'bob' }),
    ).rejects.toMatchObject({ code: 'AGENT_NOT_ENABLED' });
  });

  it('leaves a run queued when its payload cannot be assembled, then fails it', async () => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const runId = await h.enqueue(agentId);
    const runner = await h.registerRunner();
    h.failAssembly = true;
    expect(await claim(h, runner)).toEqual([]);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'queued',
      runnerId: null,
      failureReason: 'setupFailed',
      failureDetail: expect.any(String),
    });
    await claim(h, runner);
    await claim(h, runner);
    expect(await h.services.runs.get(runId)).toMatchObject({
      status: 'failed',
      failureReason: 'setupFailed',
    });
    expect(h.finished.map((run) => run.id)).toEqual([runId]);
  });

  it('wakes a waiting claim when work arrives', async () => {
    h = await createHarness({ pollTimeoutMs: 10_000 });
    const agentId = await h.createAgent();
    const runner = await h.registerRunner();
    const registered = Promise.withResolvers<void>();
    const signal = h.services.signal;
    const wait = signal.wait.bind(signal);
    const firstWait = vi
      .spyOn(signal, 'wait')
      .mockImplementationOnce((ms, abort) => {
        const outcome = wait(ms, abort);
        registered.resolve();
        return outcome;
      });
    const waiting = h.request('POST', '/agents/runners/claim?wait=true', {
      runnerKey: runner.key,
      body: { free: 1 },
    });
    await registered.promise;
    expect(signal.waiting()).toBe(1);
    const runId = await h.enqueue(agentId);
    const response = await waiting;
    await expect(firstWait.mock.results[0].value).resolves.toBe('notified');
    expect(
      response.body.data.runs.map((run: { run: { id: string } }) => run.run.id),
    ).toEqual([runId]);
  });

  it('returns an empty claim when the poll times out without work', async () => {
    h = await createHarness();
    const runner = await h.registerRunner();
    const empty = await h.request('POST', '/agents/runners/claim?wait=true', {
      runnerKey: runner.key,
      body: { free: 1 },
    });
    expect(empty.body.data.runs).toEqual([]);
  });
});
