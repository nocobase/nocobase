import { describe, expect, it } from 'vitest';

import {
  RunEventSchema,
  ClaimRequestSchema,
  CancelAckRequestSchema,
  ClaimResponseSchema,
  UploadTicketSchema,
  CompleteRequestSchema,
  ERROR_API_STATUS,
  ERROR_STATUS,
  readErrorBody,
  EventsRequestSchema,
  EXIT_CODES,
  exitCodeFor,
  HeartbeatRequestSchema,
  isProtocolSupported,
  acceptedFailure,
  isRetryable,
  MAX_EVENTS_PER_BATCH,
  MIN_PROTOCOL_VERSION,
  missingFeatures,
  MountBundleSchema,
  PROTOCOL_VERSION,
  ProtocolError,
  RegisterRequestSchema,
  routePath,
  RUNNER_ROUTES,
  RunCliSchema,
  RunInputSchema,
  RunMountSchema,
  RunPayloadSchema,
  SkillBundleSchema,
  WorkspaceDirSchema,
  type RunPayload,
  RepoDirSchema,
  GitCredentialRequestSchema,
  RepoReportSchema,
  RunGitSchema,
  RunnerFeatureSchema,
  NpmCredentialRequestSchema,
} from '../src/index.js';

it('reads a retired input type as a generic input without losing its details', () => {
  const input = {
    id: 'input-1',
    type: 'retired-trigger',
    at: '2026-10-01T00:00:00.000Z',
    actor: { kind: 'user', id: 'alice', name: 'Alice' },
    text: 'Historical context',
    payload: { revision: 1 },
  };
  expect(RunInputSchema.parse(input)).toEqual({ ...input, type: 'custom' });
  expect(RunInputSchema.parse({ ...input, type: 'comment' }).type).toBe(
    'comment',
  );
  expect(RunInputSchema.safeParse({ ...input, type: null }).success).toBe(
    false,
  );
});

it('accepts an optional confirmed session on cancellation and remains compatible with old runners', () => {
  expect(CancelAckRequestSchema.parse({})).toEqual({});
  expect(CancelAckRequestSchema.parse({ sessionId: 'replacement' })).toEqual({
    sessionId: 'replacement',
  });
  expect(
    CancelAckRequestSchema.safeParse({ sessionId: 'x'.repeat(201) }).success,
  ).toBe(false);
});

const payload: RunPayload = {
  run: {
    id: 'r1',
    attempt: 1,
    maxAttempts: 3,
    priority: 0,
    createdAt: '2026-10-01T00:00:00.000Z',
    leaseExpiresAt: '2026-10-01T00:00:45.000Z',
    requires: ['input'],
    firstSeq: 1,
  },
  app: { id: 'acme', name: 'Acme' },
  subject: { key: 'PM-1', title: 'Fix it', url: '/issues/PM-1' },
  tool: {
    kind: 'claude',
    model: 'sonnet',
    policy: {
      permissionMode: 'acceptEdits',
      allowedCommands: ['^git '],
      deniedPatterns: ['rm -rf /'],
      idleTimeoutMs: 600_000,
    },
  },
  prompt: { system: 's', turn: 'Do it', session: 'fresh' },
  inputs: [
    {
      id: 'in1',
      type: 'comment',
      at: '2026-10-01T00:00:00.000Z',
      actor: { kind: 'user', id: 'u1', name: 'Alice' },
      text: 'Please fix',
    },
  ],
  workspace: {
    dirs: [
      {
        kind: 'repo',
        url: 'git@example.com:a/b.git',
        defaultBranch: 'main',
        branch: 'agent/PM-1',
        path: 'b',
        initPrompt: 'Run pnpm install.',
      },
      { kind: 'directory', path: '/srv/data', name: 'data' },
    ],
    env: [{ name: 'NPM_TOKEN', value: 'x' }],
  },
  skills: [
    {
      slug: 'pr-etiquette',
      name: 'PR etiquette',
      version: '2',
      hash: 'abc',
      description: 'How we write pull requests.',
      bundleUrl: '/api/agents/runners/runs/r1/skills/pr-etiquette',
    },
  ],
  cli: {
    name: 'acme',
    package: { kind: 'npm', package: '@acme/app-cli', version: '1.0.0' },
    credential: {
      file: '.acme/run.json',
      content: { token: 'fgr_x', runId: 'r1', expiresAt: '2026-10-02' },
    },
  },
};

describe('agent protocol', () => {
  it('is version 18 and still serves versions 3 to 17', () => {
    expect(PROTOCOL_VERSION).toBe(18);
    expect(MIN_PROTOCOL_VERSION).toBe(3);
    expect(isProtocolSupported(3)).toBe(true);
    expect(isProtocolSupported(4)).toBe(true);
    expect(isProtocolSupported(5)).toBe(true);
    expect(isProtocolSupported(6)).toBe(true);
    expect(isProtocolSupported(2)).toBe(false);
    expect(isProtocolSupported(7)).toBe(true);
    expect(isProtocolSupported(8)).toBe(true);
    expect(isProtocolSupported(9)).toBe(true);
    expect(isProtocolSupported(10)).toBe(true);
    expect(isProtocolSupported(11)).toBe(true);
    expect(isProtocolSupported(12)).toBe(true);
    expect(isProtocolSupported(13)).toBe(true);
    expect(isProtocolSupported(14)).toBe(true);
    expect(isProtocolSupported(15)).toBe(true);
    expect(isProtocolSupported(16)).toBe(true);
    expect(isProtocolSupported(17)).toBe(true);
    expect(isProtocolSupported(18)).toBe(true);
    expect(isProtocolSupported(19)).toBe(false);
    expect(isProtocolSupported(3.5)).toBe(false);
  });

  it('names code host CLIs to wrap with a repository credential', () => {
    const git = {
      onDemand: ['http://gitlab.local:8929/group/sub/app.git'],
      tools: [
        {
          bin: 'glab',
          url: 'http://gitlab.local:8929/group/sub/app.git',
          env: {
            GITLAB_TOKEN: { credential: 'password' },
            GITLAB_HOST: 'gitlab.local:8929',
            API_PROTOCOL: 'http',
          },
        },
        {
          bin: 'gh',
          url: 'http://gitlab.local:8929/group/sub/app.git',
          env: { GH_TOKEN: { credential: 'password' } },
        },
      ],
    };
    expect(RunGitSchema.parse(git)).toEqual(git);
    expect(RunnerFeatureSchema.parse('gitTools')).toBe('gitTools');
    const tool = (bin: string, env: Record<string, unknown>) => ({
      tools: [{ bin, url: 'https://x/y.git', env }],
    });
    expect(RunGitSchema.safeParse(tool('Gh', {})).success).toBe(false);
    expect(RunGitSchema.safeParse(tool('../gh', {})).success).toBe(false);
    for (const name of [
      'PATH',
      'GIT_ASKPASS',
      'LD_PRELOAD',
      'gh_token',
      'NOCOBASE_RUNNER_X',
    ])
      expect(RunGitSchema.safeParse(tool('gh', { [name]: 'x' })).success).toBe(
        false,
      );
    expect(
      RunGitSchema.safeParse(tool('gh', { GH_TOKEN: { credential: 'token' } }))
        .success,
    ).toBe(false);
    expect(
      RunGitSchema.safeParse({
        tools: [tool('gh', {}).tools[0], tool('gh', {}).tools[0]],
      }).success,
    ).toBe(false);
  });

  it('lists repositories whose credential is asked for on demand, and reads a payload without them', () => {
    const git = {
      onDemand: ['https://github.com/acme/app.git'],
      credentials: [
        {
          url: 'https://github.com/acme/other.git',
          username: 'x-access-token',
          password: 'synthetic',
          expiresAt: '2026-10-02T01:00:00Z',
        },
      ],
    };
    expect(RunGitSchema.parse(git)).toEqual(git);
    expect(RunGitSchema.parse({}).onDemand).toBeUndefined();
    expect(RunnerFeatureSchema.parse('gitCredentials')).toBe('gitCredentials');
    expect(routePath(RUNNER_ROUTES.gitCredential, { runId: 'r1' })).toBe(
      '/api/agents/runners/runs/r1/gitCredentials',
    );
    expect(
      GitCredentialRequestSchema.safeParse({
        attempt: 2,
        url: 'https://github.com/acme/app.git',
        refresh: true,
      }).success,
    ).toBe(true);
    // Strict: a request names no other field, such as a credential of its own.
    expect(
      GitCredentialRequestSchema.safeParse({
        attempt: 2,
        url: 'https://github.com/acme/app.git',
        password: 'x',
      }).success,
    ).toBe(false);
  });

  it('says why a repository was not pushed, and reads a report without it', () => {
    const report = {
      url: 'https://github.com/acme/app.git',
      branch: 'agent/x',
      pushed: false,
      failure: { reason: 'authFailed', message: 'The remote refused.' },
    };
    expect(RepoReportSchema.parse(report)).toEqual(report);
    expect(
      RepoReportSchema.safeParse({
        ...report,
        failure: { reason: 'other', message: '' },
      }).success,
    ).toBe(false);
    expect(isRetryable('repoAccessUnavailable')).toBe(true);
    expect(isRetryable('repoAccessDenied')).toBe(false);
    expect(ERROR_API_STATUS.REPO_ACCESS_UNAVAILABLE).toBe('UNAVAILABLE');
    expect(ERROR_API_STATUS.REPO_ACCESS_DENIED).toBe('PERMISSION_DENIED');
  });

  it('marks the one run that makes the first commit of an empty repository', () => {
    const dir = {
      kind: 'repo',
      url: 'https://github.com/acme/new.git',
      defaultBranch: 'main',
      branch: 'main',
      path: 'new',
      initial: true,
    };
    expect(RepoDirSchema.parse({ ...dir, initializeIfEmpty: true })).toEqual({
      ...dir,
      initializeIfEmpty: true,
    });
    expect(
      RepoDirSchema.safeParse({ ...dir, initializeIfEmpty: false }).success,
    ).toBe(false);
    expect(RepoDirSchema.parse(dir)).toEqual(dir);
    expect(RepoDirSchema.safeParse({ ...dir, initial: false }).success).toBe(
      false,
    );
  });

  it('round-trips a run payload', () => {
    expect(ClaimResponseSchema.parse({ runs: [payload] })).toEqual({
      runs: [payload],
    });
  });

  it('reports prepareNetwork only to an application that announces it', () => {
    expect(acceptedFailure('prepareNetwork', ['prepareNetwork'])).toBe(
      'prepareNetwork',
    );
    expect(acceptedFailure('prepareNetwork', undefined)).toBe('checkoutFailed');
    expect(acceptedFailure('prepareNetwork', [])).toBe('checkoutFailed');
    expect(acceptedFailure('toolNetwork', undefined)).toBe('toolNetwork');
    const run = {
      ...payload.run,
      acceptedFailures: ['prepareNetwork', 'later'],
    };
    expect(RunPayloadSchema.parse({ ...payload, run }).run).toEqual(run);
    expect(
      RunPayloadSchema.parse(payload).run.acceptedFailures,
    ).toBeUndefined();
  });

  it('carries mounts inside the work directory, and reads a payload without them', () => {
    const mount = {
      name: 'knowledge',
      hash: 'h1',
      bundleUrl: '/api/agents/runners/runs/r1/mounts/knowledge',
      target: '.nocobase-runner/knowledge',
      note: 'Team knowledge; start with INDEX.md.',
    };
    expect(
      ClaimResponseSchema.parse({ runs: [{ ...payload, mounts: [mount] }] }),
    ).toEqual({ runs: [{ ...payload, mounts: [mount] }] });
    expect(RunPayloadSchema.parse(payload).mounts).toBeUndefined();
    for (const target of ['/etc', '../x', 'a/../b', 'a//b', './a', 'C:/x'])
      expect(RunMountSchema.safeParse({ ...mount, target }).success).toBe(
        false,
      );
    expect(RunMountSchema.safeParse({ ...mount, name: 'Bad' }).success).toBe(
      false,
    );
    expect(
      MountBundleSchema.safeParse({
        name: 'knowledge',
        hash: 'h1',
        files: [{ path: '../escape.md', content: '' }],
      }).success,
    ).toBe(false);
    expect(
      MountBundleSchema.parse({
        name: 'knowledge',
        hash: 'h1',
        files: [{ path: 'project/a.md', content: '# A' }],
      }).files,
    ).toHaveLength(1);
    expect(
      routePath(RUNNER_ROUTES.mount, { runId: 'r1', name: 'knowledge' }),
    ).toBe('/api/agents/runners/runs/r1/mounts/knowledge');
  });

  it('keeps the CLI credential file inside the working directory', () => {
    for (const file of ['/etc/x', '../x', 'a/../../x', 'a//b']) {
      expect(
        RunCliSchema.safeParse({
          ...payload.cli,
          credential: { ...payload.cli.credential, file },
        }).success,
      ).toBe(false);
    }
    expect(
      RunCliSchema.safeParse({ ...payload.cli, name: 'Bad Name' }).success,
    ).toBe(false);
    expect(
      RunCliSchema.safeParse({
        ...payload.cli,
        package: { kind: 'tarball', url: 'https://x/t.tgz', sha256: 'abc' },
      }).success,
    ).toBe(false);
  });

  it('keeps working directories where they belong', () => {
    const [repo, directory] = payload.workspace.dirs;
    for (const path of ['/abs', '../x', 'a/../../x', '']) {
      expect(WorkspaceDirSchema.safeParse({ ...repo, path }).success).toBe(
        false,
      );
    }
    expect(
      WorkspaceDirSchema.safeParse({ ...directory, path: 'relative' }).success,
    ).toBe(false);
    expect(
      WorkspaceDirSchema.safeParse({ kind: 'elsewhere', path: '/x' }).success,
    ).toBe(false);
  });

  it('keeps skill files inside the skill', () => {
    const bundle = { slug: 'a', version: '1', hash: 'h' };
    expect(
      SkillBundleSchema.safeParse({
        ...bundle,
        files: [{ path: 'SKILL.md', content: '' }],
      }).success,
    ).toBe(true);
    for (const path of ['../x', '/etc/x', 'a/./b']) {
      expect(
        SkillBundleSchema.safeParse({
          ...bundle,
          files: [{ path, content: '' }],
        }).success,
      ).toBe(false);
    }
    expect(
      SkillBundleSchema.parse({
        ...bundle,
        files: [
          {
            path: 'logo.png',
            content: 'iVBORw0KGgo=',
            encoding: 'base64',
            executable: false,
          },
        ],
      }).files[0],
    ).toMatchObject({ encoding: 'base64', executable: false });
    expect(
      SkillBundleSchema.safeParse({
        ...bundle,
        files: [{ path: 'a', content: '', encoding: 'hex' }],
      }).success,
    ).toBe(false);
    expect(
      SkillBundleSchema.safeParse({ ...bundle, slug: 'Not A Slug', files: [] })
        .success,
    ).toBe(false);
  });

  it('drops fields it does not know, so additions stay compatible', () => {
    const parsed = ClaimResponseSchema.parse({
      runs: [{ ...payload, future: true }],
    });
    expect(parsed.runs[0]).not.toHaveProperty('future');
  });

  it('rejects an unknown feature and an unknown tool', () => {
    const base = {
      registrationToken: 't',
      name: 'n',
      hostname: 'h',
      os: 'darwin',
      arch: 'arm64',
      version: '0.0.1',
      protocolVersion: 1,
      features: ['input'],
      tools: [{ kind: 'claude', authenticated: true }],
    };
    expect(RegisterRequestSchema.safeParse(base).success).toBe(true);
    expect(
      RegisterRequestSchema.safeParse({ ...base, features: ['teleport'] })
        .success,
    ).toBe(false);
    expect(
      RegisterRequestSchema.safeParse({
        ...base,
        tools: [{ kind: 'vim', authenticated: true }],
      }).success,
    ).toBe(false);
  });

  it('limits an events batch', () => {
    const events = Array.from({ length: MAX_EVENTS_PER_BATCH + 1 }, (_, i) => ({
      seq: i + 1,
      at: 'now',
      type: 'text',
      content: 'x',
    }));
    expect(EventsRequestSchema.safeParse({ events }).success).toBe(false);
    expect(
      EventsRequestSchema.safeParse({ events: events.slice(1) }).success,
    ).toBe(true);
  });

  it('requires handled input ids on complete', () => {
    const legacy = { summary: 'done', handledInputIds: [] };
    expect(CompleteRequestSchema.parse(legacy)).toEqual(legacy);
    expect(
      CompleteRequestSchema.parse({ ...legacy, undeliveredEvents: 2 })
        .undeliveredEvents,
    ).toBe(2);
    for (const count of [-1, 0.5])
      expect(
        CompleteRequestSchema.safeParse({ ...legacy, undeliveredEvents: count })
          .success,
      ).toBe(false);
    expect(CompleteRequestSchema.safeParse({ summary: 'done' }).success).toBe(
      false,
    );
  });

  it('describes an upload ticket', () => {
    expect(
      UploadTicketSchema.parse({
        url: '/api/builds/b1/uploadArtifact',
        method: 'POST',
        headers: { authorization: 'Bearer t' },
      }).method,
    ).toBe('POST');
    expect(
      UploadTicketSchema.safeParse({ url: '/x', method: 'GET', headers: {} })
        .success,
    ).toBe(false);
  });

  it('matches features', () => {
    expect(missingFeatures(['input', 'steer'], ['input'])).toEqual(['steer']);
    expect(missingFeatures([], [])).toEqual([]);
  });

  it('fills route parameters', () => {
    expect(routePath(RUNNER_ROUTES.complete, { runId: 'a/b' })).toBe(
      '/api/agents/runners/runs/a%2Fb/complete',
    );
  });

  it('classifies failures and errors', () => {
    expect(isRetryable('runnerOffline')).toBe(true);
    expect(isRetryable('toolAuth')).toBe(false);
    expect(isRetryable('prepareNetwork')).toBe(true);
    expect(isRetryable('workspaceBusy')).toBe(true);
    expect(acceptedFailure('workspaceBusy', ['workspaceBusy'])).toBe(
      'workspaceBusy',
    );
    expect(acceptedFailure('workspaceBusy', undefined)).toBe('checkoutFailed');
    expect(isRetryable('checkoutFailed')).toBe(false);
    expect(ERROR_STATUS.RUN_INPUT_PENDING).toBe(400);
    expect(ERROR_API_STATUS.RUN_INPUT_PENDING).toBe('FAILED_PRECONDITION');
    expect(
      new ProtocolError('RUN_ALREADY_RETRIED', 'Already retried', {
        runId: 'next',
      }),
    ).toMatchObject({
      code: 'RUN_ALREADY_RETRIED',
      status: 400,
      apiStatus: 'FAILED_PRECONDITION',
      domain: 'agents',
      details: { runId: 'next' },
    });
    expect(exitCodeFor('RUN_ALREADY_RETRIED')).toBe(EXIT_CODES.conflict);
    expect(ERROR_STATUS.LEASE_LOST).toBe(409);
    expect(ERROR_STATUS.UPLOAD_TOO_LARGE).toBe(413);
    expect(ERROR_STATUS.NOT_IMPLEMENTED).toBe(503);
    expect(exitCodeFor('RUN_TOKEN_INVALID')).toBe(EXIT_CODES.auth);
    expect(exitCodeFor('COMMAND_UNKNOWN')).toBe(EXIT_CODES.notFound);
    expect(exitCodeFor('RUN_INPUT_PENDING')).toBe(EXIT_CODES.conflict);
    expect(exitCodeFor('INVALID_REQUEST')).toBe(EXIT_CODES.validation);
    expect(exitCodeFor('PROTOCOL_UNSUPPORTED')).toBe(EXIT_CODES.auth);
    expect(exitCodeFor('SOMETHING_NEW')).toBe(EXIT_CODES.general);
    expect(exitCodeFor('ISSUE_NOT_FOUND', 'NOT_FOUND')).toBe(
      EXIT_CODES.notFound,
    );

    const error = new ProtocolError('LEASE_LOST', 'Lost', { runId: 'r1' });
    expect(error).toMatchObject({
      code: 'LEASE_LOST',
      status: 409,
      apiStatus: 'ABORTED',
      domain: 'agents',
      details: { runId: 'r1' },
    });
    expect(
      new ProtocolError('NOT_FOUND', 'Gone', undefined, { domain: 'acme' })
        .domain,
    ).toBe('acme');

    const payload = {
      code: 409,
      status: 'ABORTED',
      reason: 'LEASE_LOST',
      domain: 'agents',
      message: 'Lost',
      requestId: 'req-1',
      metadata: { runId: 'r1' },
    };
    expect(readErrorBody({ error: payload })).toEqual(payload);
    expect(
      readErrorBody({ code: 'LEASE_LOST', message: 'Lost' }),
    ).toBeUndefined();
    expect(readErrorBody({ message: 'no code' })).toBeUndefined();
    expect(readErrorBody('Bad gateway')).toBeUndefined();
  });

  it('accepts legacy, partial and complete host measurements on heartbeats', () => {
    const heartbeat = {
      version: '1',
      features: [],
      tools: [],
      active: [],
      load: { slots: 1, free: 1 },
    };
    expect(HeartbeatRequestSchema.parse(heartbeat)).toEqual(heartbeat);
    for (const hostResources of [
      {},
      { cpuPercent: 0, swapTotalBytes: 0, uptimeSeconds: 0 },
      {
        cpuPercent: 100,
        cpuCores: 8,
        loadAvg: [0, 1.5, 2],
        memoryTotalBytes: 2 ** 34,
        memoryAvailableBytes: 2 ** 33,
        swapTotalBytes: 4096,
        swapUsedBytes: 1024,
        uptimeSeconds: 42.5,
        measuredAt: '2026-01-01T00:00:00.000Z',
      },
    ]) {
      expect(
        HeartbeatRequestSchema.parse({ ...heartbeat, hostResources })
          .hostResources,
      ).toEqual(hostResources);
    }
  });

  it.each([
    { cpuPercent: -1 },
    { cpuPercent: 100.1 },
    { cpuCores: 0 },
    { cpuCores: 1.5 },
    { loadAvg: [0, 1] },
    { loadAvg: [0, -1, 2] },
    { loadAvg: [0, 1, Infinity] },
    { memoryTotalBytes: -1 },
    { memoryAvailableBytes: 0.5 },
    { swapTotalBytes: -1 },
    { swapUsedBytes: -1 },
    { uptimeSeconds: -1 },
    { measuredAt: 'yesterday' },
  ])('rejects invalid host measurements %j', (hostResources) => {
    expect(
      HeartbeatRequestSchema.safeParse({
        version: '1',
        features: [],
        tools: [],
        active: [],
        load: { slots: 1, free: 1 },
        hostResources,
      }).success,
    ).toBe(false);
  });

  it('accepts code host CLI reports on heartbeats and registrations, and refuses paths or unknown platforms', () => {
    const heartbeat = {
      version: '1',
      features: [],
      tools: [],
      active: [],
      load: { slots: 1, free: 1 },
    };
    const hostTools = {
      installSupported: true,
      tools: [
        {
          platform: 'github',
          bin: 'gh',
          status: 'ready',
          source: 'system',
          version: '2.108.0',
        },
        {
          platform: 'gitlab',
          bin: 'glab',
          status: 'ready',
          source: 'managed',
          version: '1.140.0',
        },
        { platform: 'gitea', bin: 'gt', status: 'missing' },
        {
          platform: 'gitee',
          bin: 'gitee',
          status: 'failed',
          error: 'download timed out',
        },
      ],
    };
    expect(
      HeartbeatRequestSchema.parse({ ...heartbeat, hostTools }).hostTools,
    ).toEqual(hostTools);
    expect(HeartbeatRequestSchema.parse(heartbeat).hostTools).toBeUndefined();
    for (const tools of [
      [{ platform: 'bitbucket', bin: 'bb', status: 'ready' }],
      [{ platform: 'github', bin: '/usr/bin/gh', status: 'ready' }],
      [{ platform: 'github', bin: 'gh', status: 'broken' }],
      [
        {
          platform: 'gitee',
          bin: 'gitee',
          status: 'failed',
          error: 'x'.repeat(301),
        },
      ],
    ])
      expect(
        HeartbeatRequestSchema.safeParse({
          ...heartbeat,
          hostTools: { installSupported: false, tools },
        }).success,
      ).toBe(false);
  });

  it('keeps heartbeats free of labels', () => {
    const parsed = HeartbeatRequestSchema.parse({
      version: '1',
      features: [],
      tools: [],
      active: [],
      load: { slots: 1, free: 1 },
      labels: ['x'],
    });
    expect(parsed).not.toHaveProperty('labels');
  });

  it('carries limits per coding tool as optional fields', () => {
    const base = {
      registrationToken: 't',
      name: 'n',
      hostname: 'h',
      os: 'linux',
      arch: 'x64',
      version: '0.0.1',
      protocolVersion: PROTOCOL_VERSION,
      features: [],
      tools: [],
    };
    expect(
      RegisterRequestSchema.parse({
        ...base,
        slots: 3,
        toolSlots: { claude: 2, codex: 1 },
      }).toolSlots,
    ).toEqual({ claude: 2, codex: 1 });
    expect(
      RegisterRequestSchema.safeParse({ ...base, toolSlots: { vim: 1 } })
        .success,
    ).toBe(false);
    expect(
      RegisterRequestSchema.safeParse({ ...base, toolSlots: { claude: 0 } })
        .success,
    ).toBe(false);
    expect(ClaimRequestSchema.parse({ free: 2 })).toEqual({ free: 2 });
    expect(
      ClaimRequestSchema.parse({ free: 2, tools: { claude: 0, codex: 1 } }),
    ).toEqual({ free: 2, tools: { claude: 0, codex: 1 } });
    expect(
      HeartbeatRequestSchema.parse({
        version: '1',
        features: [],
        tools: [],
        active: [],
        load: { slots: 3, free: 1, tools: { claude: { slots: 2, free: 0 } } },
      }).load.tools,
    ).toEqual({ claude: { slots: 2, free: 0 } });
  });
});

it('accepts every npm credential reason and keeps older runner protocols supported', () => {
  for (const reason of ['declared', 'notFound', 'unauthorized'])
    expect(NpmCredentialRequestSchema.parse({ attempt: 1, reason })).toEqual({
      attempt: 1,
      reason,
    });
  expect(
    NpmCredentialRequestSchema.safeParse({ attempt: 1, reason: 'unknown' })
      .success,
  ).toBe(false);
  expect(isProtocolSupported(16)).toBe(true);
  expect(isProtocolSupported(17)).toBe(true);
  expect(isProtocolSupported(PROTOCOL_VERSION + 1)).toBe(false);
});

it('declares optional block streaming and validates empty end events without changing legacy messages', () => {
  expect(RunnerFeatureSchema.parse('outputBlocks')).toBe('outputBlocks');
  expect(RunPayloadSchema.parse(payload).outputBlocks).toBeUndefined();
  expect(
    RunPayloadSchema.parse({ ...payload, outputBlocks: true }).outputBlocks,
  ).toBe(true);
  const event = {
    seq: 1,
    at: '2026-01-01T00:00:00Z',
    type: 'text',
    content: '',
  };
  expect(RunEventSchema.parse(event)).toEqual(event);
  expect(
    RunEventSchema.parse({
      ...event,
      meta: { output: { blockId: 'body', phase: 'end' } },
    }).content,
  ).toBe('');
  expect(
    RunEventSchema.safeParse({
      ...event,
      meta: { output: { blockId: '', phase: 'delta' } },
    }).success,
  ).toBe(false);
  expect(
    RunEventSchema.safeParse({
      ...event,
      type: 'toolUse',
      meta: { output: { blockId: 'body', phase: 'delta' } },
    }).success,
  ).toBe(false);
});
