import { randomUUID } from 'node:crypto';
import { chmod, mkdir, mkdtemp, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ClaudeAdapter,
  quietEnv,
  DEFAULT_MIN_CLAUDE_VERSION,
  compareVersions,
} from '../../src/agent/adapters/claude.ts';
import type {
  AdapterEvent,
  AdapterSession,
} from '../../src/agent/adapters/types.ts';
import { detectTools } from '../../src/core/tool-capabilities.ts';
import { calls, replay, setScript, setSupportedModels } from './fake-sdk.ts';
import { SESSION_ID, assistant, init, result, toolResult } from './messages.ts';

vi.mock('@anthropic-ai/claude-agent-sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@anthropic-ai/claude-agent-sdk')>()),
  query: (await import('./fake-sdk.ts')).fakeQuery,
}));

async function fakeClaudeDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'nocobase-runner-claude-'));
  const bin = path.join(dir, 'claude');
  await writeFile(bin, '#!/bin/sh\n');
  await chmod(bin, 0o755);
  return dir;
}

function adapterWith(
  version: string | undefined,
  dir: string,
  loggedIn = true,
) {
  return new ClaudeAdapter({
    searchPath: dir,
    exec: async (_file, args) => {
      if (args[0] === '--version')
        return version
          ? { code: 0, stdout: `${version} (Claude Code)\n` }
          : { code: 1, stdout: '' };
      return { code: loggedIn ? 0 : 1, stdout: JSON.stringify({ loggedIn }) };
    },
  });
}

function session(overrides: Partial<AdapterSession> = {}): AdapterSession {
  return {
    workDir: '/work',
    prompt: 'Create hello.txt',
    systemPrompt: 'BRIEF',
    env: { PATH: '/usr/bin', HOME: dir },
    permission: async () => 'allow',
    abort: new AbortController().signal,
    ...overrides,
  };
}

async function collect(
  events: AsyncIterable<AdapterEvent>,
): Promise<AdapterEvent[]> {
  const out: AdapterEvent[] = [];
  for await (const event of events) out.push(event);
  return out;
}

let dir: string;
beforeEach(async () => {
  calls.length = 0;
  dir = await fakeClaudeDir();
  const project = path.join(dir, '.claude/projects/-work');
  await mkdir(project, { recursive: true });
  for (const id of ['old', 'prev'])
    await writeFile(path.join(project, `${id}.jsonl`), '{}\n');
});

describe('missing conversations', () => {
  it('keeps a missing strict session blocked without starting a new query', async () => {
    const handle = adapterWith('9.0.0', dir).start(
      session({ resumeSessionId: 'missing', strictSession: true }),
    );
    await collect(handle.events);
    expect(await handle.result).toMatchObject({
      exit: 'error',
      error: { reason: 'sessionUnavailable' },
    });
    expect(calls).toHaveLength(0);
  });

  it('starts a fresh query for a missing file without consuming or duplicating queued input', async () => {
    setScript(async function* (ctx) {
      expect(ctx.options.resume).toBeUndefined();
      expect(ctx.options.systemPrompt).toMatchObject({ append: 'BRIEF' });
      const prompt = await ctx.nextInput();
      expect(prompt?.message.content).toContain('previous conversation');
      // The new session hears what came before, as the server gave it for this case.
      expect(prompt?.message.content).toContain(
        'What came before:\n\nAlice asked for a test task.',
      );
      expect(prompt?.message.content).toContain('Create hello.txt');
      yield init();
      const steer = await ctx.nextInput();
      expect(steer?.message.content).toBe('early');
      yield assistant([{ type: 'text', text: 'ok' }], {
        user_message_uuids: [prompt?.uuid, steer?.uuid],
      });
      yield result({ user_message_uuids: [prompt?.uuid, steer?.uuid] });
      expect(await ctx.nextInput()).toBeUndefined();
    });
    const handle = adapterWith('9.0.0', dir).start(
      session({
        resumeSessionId: 'missing',
        recoveryContext: 'Alice asked for a test task.',
      }),
    );
    expect(await handle.steer('early', 'early-input')).toBe(true);
    const events = await collect(handle.events);
    expect(await handle.result).toMatchObject({
      exit: 'completed',
      sessionId: SESSION_ID,
    });
    expect(calls).toHaveLength(1);
    expect(events.filter((event) => event.type === 'input')).toHaveLength(1);
    expect(
      events.filter((event) => event.content === 'sessionRecovery'),
    ).toHaveLength(1);
    expect(events.find((event) => event.content === 'started')).toMatchObject({
      meta: { resumed: false, sessionRecovery: true },
    });
  });

  it.each([
    'throw',
    'result',
    'stderr',
    'generic result before stderr',
    'generic result after stderr',
    'generic result before notifications and stderr',
  ])(
    'does not reopen a prechecked conversation after a missing-session %s',
    async (mode) => {
      setScript(async function* (ctx) {
        expect(ctx.options.resume).toBe('old');
        await ctx.nextInput();
        const steer = await ctx.nextInput();
        if (mode === 'throw') throw new Error('No conversation found');
        if (mode === 'stderr') {
          ctx.options.stderr?.('No conver');
          ctx.options.stderr?.('sation found');
          throw new Error('exit 1');
        }
        const failure = result({
          subtype: 'error_during_execution',
          errors: [
            mode === 'result'
              ? 'No conversation found'
              : 'Process exited with code 1',
          ],
          num_turns: 0,
          usage: {},
          user_message_uuids: [steer?.uuid],
        });
        if (mode.endsWith('after stderr'))
          ctx.options.stderr?.('No conversation found');
        yield failure;
        if (mode.includes('notifications'))
          yield {
            type: 'system',
            subtype: 'session_state_changed',
            state: 'idle',
            session_id: 'old',
            uuid: randomUUID(),
          };
        ctx.options.stderr?.('No conversation found');
      });
      const handle = adapterWith('9.0.0', dir).start(
        session({ resumeSessionId: 'old' }),
      );
      await handle.steer('early', 'early-input');
      const events = await collect(handle.events);
      expect((await handle.result).exit).toBe('error');
      expect(calls).toHaveLength(1);
      expect(events.some((event) => event.content === 'sessionRecovery')).toBe(
        false,
      );
    },
  );

  it('closes streaming input immediately on an unrelated startup error result', async () => {
    setScript(async function* (ctx) {
      await ctx.nextInput();
      yield result({
        subtype: 'error_during_execution',
        errors: ['startup failed'],
        num_turns: 0,
        usage: {},
      });
      // A real streaming CLI waits for input to close before exiting.
      expect(await ctx.nextInput()).toBeUndefined();
    });
    const handle = adapterWith('9.0.0', dir).start(
      session({ resumeSessionId: 'old' }),
    );
    expect((await handle.result).exit).toBe('error');
    expect(calls).toHaveLength(1);
  }, 1000);

  it('prechecks the encoded working directory under the query configuration directory', async () => {
    const cwd = path.join(dir, 'work space');
    const config = path.join(dir, 'custom-config');
    await mkdir(cwd);
    const project = path.join(
      config,
      'projects',
      cwd.replace(/[^a-zA-Z0-9]/g, '-'),
    );
    await mkdir(project, { recursive: true });
    await writeFile(path.join(project, 'custom.jsonl'), '{}\n');
    setScript(replay([init(), result()]));
    const handle = adapterWith('9.0.0', dir).start(
      session({
        workDir: cwd,
        env: { HOME: dir, CLAUDE_CONFIG_DIR: config },
        resumeSessionId: 'custom',
      }),
    );
    expect((await handle.result).exit).toBe('completed');
    expect(calls[0].options.resume).toBe('custom');
  });

  it.skipIf(process.getuid?.() === 0)(
    'does not treat inaccessible history as missing',
    async () => {
      const project = path.join(dir, '.claude/projects/-work');
      await chmod(project, 0o000);
      try {
        const handle = adapterWith('9.0.0', dir).start(
          session({ resumeSessionId: 'old' }),
        );
        expect((await handle.result).exit).toBe('error');
        expect(calls).toHaveLength(0);
      } finally {
        await chmod(project, 0o700);
      }
    },
  );

  it('does not start after cancellation while prechecking', async () => {
    const abort = new AbortController();
    const handle = adapterWith('9.0.0', dir).start(
      session({
        resumeSessionId: 'missing',
        abort: abort.signal,
      }),
    );
    abort.abort();
    expect((await handle.result).exit).toBe('aborted');
    expect(calls).toHaveLength(0);
  });

  it('does not retry a failed fresh conversation', async () => {
    setScript(async function* (ctx) {
      yield* [];
      await ctx.nextInput();
      throw new Error('No conversation found');
    });
    const handle = adapterWith('9.0.0', dir).start(
      session({ resumeSessionId: 'missing' }),
    );
    expect((await handle.result).exit).toBe('error');
    expect(calls).toHaveLength(1);
  });

  it.each([
    'authentication failed',
    'No conversation found after model execution',
  ])('does not replay an unrelated or late error: %s', async (message) => {
    setScript(async function* (ctx) {
      await ctx.nextInput();
      if (message.includes('after model'))
        yield assistant([{ type: 'text', text: 'working' }]);
      throw new Error(message);
    });
    const handle = adapterWith('9.0.0', dir).start(
      session({ resumeSessionId: 'old' }),
    );
    expect((await handle.result).exit).toBe('error');
    expect(calls).toHaveLength(1);
  });
});

describe('detect and executable', () => {
  it('uses the claude on PATH, by its absolute path, with its version', async () => {
    const adapter = adapterWith('9.0.0', dir);
    expect(await adapter.detect()).toEqual({
      installed: true,
      version: '9.0.0',
      path: path.join(dir, 'claude'),
      authenticated: true,
    });
    expect(await adapter.resolveExecutable()).toEqual({
      path: path.join(dir, 'claude'),
      version: '9.0.0',
    });
  });

  // What Claude Code itself answers a root user without a prompt, in the mode runs use.
  it.each([
    {
      name: 'refused',
      root: true,
      stderr:
        '--dangerously-skip-permissions cannot be used with root/sudo privileges for security reasons',
      ready: false,
    },
    {
      name: 'allowed in a sandbox',
      root: true,
      stderr:
        'Error: Input must be provided either through stdin or as a prompt argument when using --print',
      ready: true,
    },
    { name: 'not asked for a regular user', root: false, ready: true },
  ])('reports root as Claude Code treats it: $name', async (scenario) => {
    const probes: string[][] = [];
    const adapter = new ClaudeAdapter({
      searchPath: dir,
      isRoot: () => scenario.root,
      exec: async (_file, args) => {
        if (args[0] === '--version')
          return { code: 0, stdout: '9.0.0 (Claude Code)\n' };
        if (args[0] === 'auth') return { code: 0, stdout: '{"loggedIn":true}' };
        probes.push(args);
        return { code: 1, stdout: '', stderr: scenario.stderr };
      },
    });
    const [tool] = await detectTools(new Map([['claude', adapter]]));
    expect(tool).toMatchObject(
      scenario.ready
        ? { authenticated: true, status: 'ready' }
        : { authenticated: false, status: 'failed', statusReason: 'rootUser' },
    );
    expect(Boolean(tool.statusDetail)).toBe(!scenario.ready);
    expect(probes).toEqual(
      scenario.root
        ? [['--print', '--permission-mode', 'bypassPermissions']]
        : [],
    );
  });

  it.skipIf(process.platform === 'win32')(
    'asks as the effective user, with nonessential traffic off',
    async () => {
      vi.spyOn(process, 'getuid').mockReturnValue(1000);
      vi.spyOn(process, 'geteuid').mockReturnValue(0);
      try {
        await writeFile(
          path.join(dir, 'claude'),
          `#!/bin/sh
case "$1" in
  --version) echo '9.0.0 (Claude Code)' ;;
  auth) echo '{"loggedIn":true}' ;;
  *) [ "$CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC" = 1 ] &&
    echo 'cannot be used with root/sudo privileges for security reasons' >&2
    exit 1 ;;
esac
`,
        );
        const adapter = new ClaudeAdapter({ env: { PATH: dir } });
        expect(await adapter.detect()).toMatchObject({
          statusReason: 'rootUser',
        });
      } finally {
        vi.restoreAllMocks();
      }
    },
  );

  it('skips relative PATH entries', async () => {
    const adapter = new ClaudeAdapter({
      searchPath: ['relative/bin', dir].join(path.delimiter),
      exec: async (_file, args) =>
        args[0] === '--version'
          ? { code: 0, stdout: '9.0.0 (Claude Code)\n' }
          : { code: 0, stdout: '{"loggedIn":true}' },
    });
    const detected = await adapter.detect();
    expect(detected.path).toBe(path.join(dir, 'claude'));
    expect(path.isAbsolute(detected.path!)).toBe(true);
  });

  it('reports a claude older than the minimum as not installed, with its version', async () => {
    const adapter = adapterWith('1.0.0', dir);
    expect(await adapter.detect()).toMatchObject({
      installed: false,
      version: '1.0.0',
    });
    expect(await adapter.resolveExecutable()).toBeUndefined();
  });

  it('reports a missing claude and the login state', async () => {
    const empty = await mkdtemp(path.join(tmpdir(), 'nocobase-runner-empty-'));
    const missing = await adapterWith('9.0.0', empty).detect();
    expect(missing).toEqual({ installed: false, authenticated: false });
    expect(
      (await adapterWith('9.0.0', dir, false).detect()).authenticated,
    ).toBe(false);
  });

  it('compares versions numerically', () => {
    expect(compareVersions('2.1.10', '2.1.9')).toBeGreaterThan(0);
    expect(
      compareVersions(DEFAULT_MIN_CLAUDE_VERSION, DEFAULT_MIN_CLAUDE_VERSION),
    ).toBe(0);
  });

  it('declares steering', () => {
    expect(new ClaudeAdapter().features()).toEqual(['steer']);
  });
});

describe('model detection', () => {
  it('lists models by their resolved ids with their efforts, without a prompt, and closes the query', async () => {
    let cwd = '';
    setSupportedModels(async (options) => {
      cwd = options.cwd!;
      return [
        {
          value: 'default',
          resolvedModel: 'claude-sonnet-5',
          displayName: 'Default',
          description: '',
          supportsEffort: true,
          supportedEffortLevels: ['low', 'high'],
        },
        {
          value: 'opus',
          resolvedModel: 'claude-opus-5-5',
          displayName: 'Opus',
          description: '',
          supportsEffort: true,
          supportedEffortLevels: ['low', 'medium', 'high', 'xhigh', 'max'],
        },
        {
          value: 'claude-haiku-4-5',
          displayName: 'Haiku',
          description: '',
          supportsEffort: false,
        },
        { value: 'custom', displayName: 'Custom', description: '' },
      ];
    });
    const adapter = new ClaudeAdapter({
      searchPath: dir,
      env: {
        PATH: dir,
        HOME: '/home/runner',
        CLAUDE_CONFIG_DIR: '/home/runner/custom-claude',
        ANTHROPIC_DEFAULT_SONNET_MODEL: 'provider-sonnet',
      },
      exec: async (_file, args) =>
        args[0] === '--version'
          ? { code: 0, stdout: '9.0.0 (Claude Code)\n' }
          : { code: 0, stdout: '{"loggedIn":true}' },
    });
    expect(await adapter.detectModels(new AbortController().signal)).toEqual({
      modelsDetectionStatus: 'detected',
      models: [
        { id: 'claude-sonnet-5', efforts: ['low', 'high'] },
        {
          id: 'claude-opus-5-5',
          efforts: ['low', 'medium', 'high', 'xhigh', 'max'],
        },
        { id: 'claude-haiku-4-5', efforts: [] },
        { id: 'custom' },
      ],
    });
    expect(calls).toHaveLength(1);
    const { options, closed } = calls[0]!;
    expect(closed).toBe(true);
    expect(options).toMatchObject({
      settingSources: ['user'],
      env: {
        PATH: dir,
        HOME: '/home/runner',
        CLAUDE_CONFIG_DIR: '/home/runner/custom-claude',
        ANTHROPIC_DEFAULT_SONNET_MODEL: 'provider-sonnet',
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
      },
      pathToClaudeCodeExecutable: path.join(dir, 'claude'),
    });
    expect(options.cwd).toBe(cwd);
    await expect(readdir(cwd)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('reports unsupported without a usable claude, without calling the SDK', async () => {
    const empty = await mkdtemp(path.join(tmpdir(), 'nocobase-runner-empty-'));
    expect(
      await adapterWith('9.0.0', empty).detectModels(
        new AbortController().signal,
      ),
    ).toEqual({ modelsDetectionStatus: 'unsupported' });
    expect(calls).toHaveLength(0);
  });

  it('reports the failed operation without exposing the SDK error text', async () => {
    setSupportedModels(() =>
      Promise.reject(new Error('/private/config secret=never-upload')),
    );
    const result = await adapterWith('9.0.0', dir).detectModels(
      new AbortController().signal,
    );
    expect(result).toEqual({
      modelsDetectionStatus: 'failed',
      modelsDetectionError: 'Model detection failed',
      modelsDetectionDetail: 'Claude Code did not complete supportedModels()',
    });
    expect(calls[0]!.closed).toBe(true);
  });

  it('stops waiting and aborts the query when aborted', async () => {
    setSupportedModels(() => new Promise(() => {}));
    const controller = new AbortController();
    const result = adapterWith('9.0.0', dir).detectModels(controller.signal);
    while (calls.length === 0) await new Promise((r) => setTimeout(r, 5));
    controller.abort();
    expect(await result).toEqual({
      modelsDetectionStatus: 'failed',
      modelsDetectionError: 'Model detection timed out',
      modelsDetectionDetail: 'Claude Code did not complete supportedModels()',
    });
    expect(calls[0]!.options.abortController?.signal.aborted).toBe(true);
    expect(calls[0]!.closed).toBe(true);
  });
});

describe('query options', () => {
  it("leaves Claude Code's nonessential traffic alone when allowed, or when the run decides it", () => {
    expect(quietEnv({ HOME: '/h' }, true)).toEqual({ HOME: '/h' });
    expect(
      quietEnv({ CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '0' }, false),
    ).toEqual({ CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '0' });
    expect(quietEnv({}, false)).toEqual({
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
    });
  });

  it('passes the brief, settings, permission mode, env and executable', async () => {
    setScript(replay([init(), result()]));
    const handle = adapterWith('9.0.0', dir).start(
      session({
        model: 'opus',
        effort: 'high',
        maxTurns: 30,
        resumeSessionId: 'prev',
      }),
    );
    await collect(handle.events);
    const options = calls[0]!.options;
    expect(options.systemPrompt).toEqual({
      type: 'preset',
      preset: 'claude_code',
      append: 'BRIEF',
    });
    expect(options.settingSources).toEqual(['user', 'project', 'local']);
    expect(options.permissionMode).toBe('bypassPermissions');
    expect(options.allowDangerouslySkipPermissions).toBe(true);
    // Claude Code's nonessential traffic, which blocks its start, is off unless the runner's owner allows it.
    expect(options.env).toEqual({
      PATH: '/usr/bin',
      HOME: dir,
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
    });
    expect(options.cwd).toBe('/work');
    expect(options.pathToClaudeCodeExecutable).toBe(path.join(dir, 'claude'));
    expect(options).toMatchObject({
      model: 'opus',
      effort: 'high',
      maxTurns: 30,
      resume: 'prev',
    });
    expect(options.abortController).toBeInstanceOf(AbortController);
    // No runner callbacks: filesystem hooks are left to Claude Code.
    expect(options.canUseTool).toBeUndefined();
    expect(options.hooks).toBeUndefined();
  });

  it('fails a run without a usable claude, without calling the SDK', async () => {
    const empty = await mkdtemp(path.join(tmpdir(), 'nocobase-runner-empty-'));
    const handle = adapterWith('9.0.0', empty).start(session());
    const outcome = await handle.result;
    expect(outcome.error?.message).toContain('is not installed on this runner');
    expect(calls).toHaveLength(0);
  });

  it('omits unknown efforts', async () => {
    setScript(replay([init(), result()]));
    const handle = adapterWith('9.0.0', dir).start(
      session({ effort: 'extreme' }),
    );
    await handle.result;
    const options = calls[0]!.options;
    expect(options).not.toHaveProperty('effort');
    expect(options).not.toHaveProperty('resume');
    expect(options).not.toHaveProperty('plugins');
  });

  it("loads the run's skills folder as a local plugin", async () => {
    setScript(replay([init(), result()]));
    const handle = adapterWith('9.0.0', dir).start(
      session({
        skills: {
          root: '/work/.nocobase-runner/plugin',
          dir: '/work/.nocobase-runner/plugin/skills',
          slugs: ['pr-etiquette'],
        },
      }),
    );
    await handle.result;
    expect(calls[0]!.options.plugins).toEqual([
      { type: 'local', path: '/work/.nocobase-runner/plugin' },
    ]);
  });
});

describe('message mapping', () => {
  it('reports how full the context window is after the turn', async () => {
    setScript(
      replay([
        init(),
        assistant([{ type: 'text', text: 'Working.' }], {
          message: {
            id: 'msg_2',
            role: 'assistant',
            model: 'claude-test-1',
            content: [{ type: 'text', text: 'Working.' }],
            stop_reason: null,
            usage: {
              input_tokens: 12,
              cache_read_input_tokens: 30_000,
              cache_creation_input_tokens: 500,
              output_tokens: 88,
            },
          },
        }),
        result(),
      ]),
    );
    const handle = adapterWith('9.0.0', dir).start(session());
    const events = await collect(handle.events);
    expect(
      events.filter((e) => e.type === 'status' && e.content === 'context'),
    ).toEqual([
      expect.objectContaining({
        meta: { context: { used: 30_600, size: 200_000 } },
      }),
    ]);
    await handle.result;
  });

  it('maps a replayed run to events and a result', async () => {
    setScript(
      replay([
        init(),
        assistant([{ type: 'thinking', thinking: 'Plan it', signature: 'x' }]),
        assistant([{ type: 'text', text: 'Creating the file.' }]),
        assistant([
          {
            type: 'tool_use',
            id: 'toolu_1',
            name: 'Write',
            input: { file_path: '/work/hello.txt', content: 'hi' },
          },
        ]),
        toolResult('toolu_1', [{ type: 'text', text: 'File created' }]),
        result({ result: 'Created hello.txt' }),
      ]),
    );
    const handle = adapterWith('9.0.0', dir).start(session());
    const events = await collect(handle.events);
    expect(events.map((e) => [e.type, e.content ?? e.tool ?? null])).toEqual([
      ['status', 'started'],
      ['thinking', 'Plan it'],
      ['text', 'Creating the file.'],
      ['toolUse', 'Write'],
      ['toolResult', 'Write'],
      ['status', 'turnCompleted'],
      ['usage', null],
    ]);
    expect(events[4]).toMatchObject({
      output: 'File created',
      meta: { toolUseId: 'toolu_1', isError: false },
    });
    expect(events.every((e) => typeof e.at === 'string')).toBe(true);
    expect(await handle.result).toEqual({
      exit: 'completed',
      sessionId: SESSION_ID,
      summary: 'Created hello.txt',
      usage: [
        {
          tool: 'claude',
          model: 'claude-test-1',
          inputTokens: 10,
          outputTokens: 5,
          cacheReadTokens: 100,
          cacheWriteTokens: 20,
        },
      ],
    });
  });

  it('truncates large outputs to 64 KB', async () => {
    const big = 'x'.repeat(70 * 1024);
    setScript(
      replay([
        init(),
        assistant([
          { type: 'tool_use', id: 't', name: 'Bash', input: { command: big } },
        ]),
        toolResult('t', big),
        result(),
      ]),
    );
    const events = await collect(
      adapterWith('9.0.0', dir).start(session()).events,
    );
    const use = events.find((e) => e.type === 'toolUse')!;
    const res = events.find((e) => e.type === 'toolResult')!;
    expect(use.meta).toMatchObject({ truncated: true });
    expect(res.output!.length).toBe(64 * 1024);
    expect(res.meta).toMatchObject({ truncated: true });
  });

  it('reports only new model usage and cost over consecutive resumed runs', async () => {
    const adapter = adapterWith('2.1.285', dir);
    const transcript = path.join(
      dir,
      '.claude/projects/-work',
      `${SESSION_ID}.jsonl`,
    );
    const model = (turns: number) => ({
      inputTokens: 10 * turns,
      outputTokens: 5 * turns,
      cacheReadInputTokens: 100 * turns,
      cacheCreationInputTokens: 20 * turns,
      thinkingTokens: 2 * turns,
    });
    const snapshots = [
      { main: 1, child: 0, cumulative: 1, expectedCosts: [1] },
      { main: 2, child: 1, cumulative: 3, expectedCosts: [2] },
      { main: 4, child: 1, cumulative: 5, expectedCosts: [1, 2] },
    ];
    for (const { main, child, cumulative, expectedCosts } of snapshots) {
      const modelUsage = {
        'claude-test-1': model(main),
        ...(child ? { 'claude-child': model(child) } : {}),
      };
      setScript(
        replay([
          init(),
          ...(expectedCosts.length > 1
            ? [
                result({
                  queued_turn_count: 1,
                  modelUsage: {
                    ...modelUsage,
                    'claude-test-1': model(main - 1),
                  },
                  total_cost_usd: cumulative - 1,
                }),
              ]
            : []),
          result({ modelUsage, total_cost_usd: cumulative }),
        ]),
      );
      const handle = adapter.start(
        session(main === 1 ? {} : { resumeSessionId: SESSION_ID }),
      );
      const events = await collect(handle.events);
      expect(
        events
          .filter((event) => event.content === 'turnCompleted')
          .map((event) => event.meta?.costUsd),
      ).toEqual(expectedCosts);
      const expectedUsage = (name: string, turns: number) => ({
        tool: 'claude',
        model: name,
        inputTokens: 10 * turns,
        outputTokens: 5 * turns,
        cacheReadTokens: 100 * turns,
        cacheWriteTokens: 20 * turns,
        reasoningTokens: 2 * turns,
      });
      const usage = [
        expectedUsage('claude-test-1', expectedCosts.length),
        ...(main === 2 ? [expectedUsage('claude-child', 1)] : []),
      ];
      expect(
        events.filter((event) => event.type === 'usage').at(-1)?.meta,
      ).toEqual({ usage });
      expect((await handle.result).usage).toEqual(usage);
      // The SDK persists its own cumulative counters on exit, before the next
      // run starts. A newer transcript entry may follow the checkpoint.
      await writeFile(
        transcript,
        [
          JSON.stringify({
            type: 'cost-state',
            sessionId: SESSION_ID,
            totalCostUSD: cumulative,
            modelUsage,
          }),
          JSON.stringify({ type: 'assistant', padding: 'x'.repeat(64 * 1024) }),
        ].join('\n'),
      );
    }
  });

  it('keeps cache-only main-loop usage when a resume has no usable snapshot', async () => {
    await writeFile(
      path.join(dir, '.claude/projects/-work', `${SESSION_ID}.jsonl`),
      '{"type":"cost-state","modelUsage":{}}\n',
    );
    setScript(
      replay([
        init(),
        result({
          total_cost_usd: 123,
          usage: {
            cache_read_input_tokens: 25,
            cache_creation_input_tokens: 12,
          },
        }),
      ]),
    );
    const handle = adapterWith('2.1.285', dir).start(
      session({ resumeSessionId: SESSION_ID }),
    );
    const events = await collect(handle.events);
    expect(
      events.find((event) => event.content === 'turnCompleted')?.meta,
    ).not.toHaveProperty('costUsd');
    expect((await handle.result).usage).toEqual([
      {
        tool: 'claude',
        model: 'claude-test-1',
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 25,
        cacheWriteTokens: 12,
      },
    ]);
  });

  it('uses query totals on Claude Code versions before restored usage', async () => {
    await writeFile(
      path.join(dir, '.claude/projects/-work', `${SESSION_ID}.jsonl`),
      '{"type":"cost-state"}\n',
    );
    setScript(replay([init(), result()]));
    const handle = adapterWith('2.1.276', dir).start(
      session({ resumeSessionId: SESSION_ID }),
    );
    const events = await collect(handle.events);
    expect(
      events.find((event) => event.content === 'turnCompleted')?.meta,
    ).toHaveProperty('costUsd', 0.01);
    expect((await handle.result).usage).toMatchObject([
      { tool: 'claude', model: 'claude-test-1', cacheWriteTokens: 20 },
    ]);
  });
});

describe('failures', () => {
  it('classifies an error result', async () => {
    setScript(
      replay([
        init(),
        assistant([{ type: 'text', text: 'Rate limited' }], {
          error: 'rate_limit',
        }),
        result({
          subtype: 'error_during_execution',
          is_error: true,
          errors: ['API Error: 429'],
        }),
      ]),
    );
    const handle = adapterWith('9.0.0', dir).start(session());
    const events = await collect(handle.events);
    const res = await handle.result;
    expect(res.exit).toBe('error');
    expect(res.error?.reason).toBe('toolRateLimit');
    expect(events.at(-1)).toMatchObject({
      type: 'error',
      meta: { reason: 'toolRateLimit' },
    });
  });

  it('classifies a failed success result', async () => {
    setScript(
      replay([
        init(),
        result({
          is_error: true,
          result: 'Prompt is too long',
          terminal_reason: 'prompt_too_long',
        }),
      ]),
    );
    const res = await adapterWith('9.0.0', dir).start(session()).result;
    expect(res.error?.reason).toBe('contextOverflow');
  });

  it('classifies a thrown process error', async () => {
    // eslint-disable-next-line require-yield -- the process fails before it says anything
    setScript(async function* () {
      throw new Error('spawn /nope/claude ENOENT');
    });
    const res = await adapterWith('9.0.0', dir).start(session()).result;
    expect(res).toMatchObject({
      exit: 'error',
      error: { reason: 'toolProcess' },
    });
  });

  it('reports a missing result', async () => {
    setScript(replay([init()]));
    const res = await adapterWith('9.0.0', dir).start(session()).result;
    expect(res).toMatchObject({
      exit: 'error',
      error: { reason: 'toolProcess' },
      sessionId: SESSION_ID,
    });
  });
});

describe('permissions', () => {
  it('records denials Claude Code made itself', async () => {
    setScript(
      replay([
        init(),
        {
          type: 'system',
          subtype: 'permission_denied',
          tool_name: 'Bash',
          tool_use_id: 'toolu_x',
          decision_reason: 'deny rule',
          message: 'denied',
          uuid: 'u',
          session_id: SESSION_ID,
        } as never,
        result(),
      ]),
    );
    const events = await collect(
      adapterWith('9.0.0', dir).start(session()).events,
    );
    expect(events.filter((e) => e.type === 'permission')).toMatchObject([
      { tool: 'Bash', meta: { decision: 'deny', reason: 'deny rule' } },
    ]);
  });
});

describe('steering', () => {
  it('delivers a steer into the running turn and ends after it is consumed', async () => {
    const seen: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    setScript(async function* (ctx) {
      const first = await ctx.nextInput();
      seen.push(String(first!.message.content));
      yield init();
      yield assistant([
        { type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'ls' } },
      ]);
      await gate;
      const steer = await ctx.nextInput();
      seen.push(String(steer!.message.content));
      yield toolResult('t1', 'ok');
      yield assistant([{ type: 'text', text: 'Noted.' }], {
        user_message_uuid: steer!.uuid,
        user_message_uuids: [steer!.uuid],
      });
      yield result({ queued_turn_count: 0 });
      seen.push(
        (await ctx.nextInput()) === undefined ? 'input closed' : 'more input',
      );
    });
    const handle = adapterWith('9.0.0', dir).start(session());
    const eventsPromise = collect(handle.events);
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    expect(await handle.steer('Also add a README', 'input-1')).toBe(true);
    release();
    const events = await eventsPromise;
    expect(seen).toEqual([
      'Create hello.txt',
      'Also add a README',
      'input closed',
    ]);
    expect(events.filter((e) => e.type === 'input')).toEqual([
      expect.objectContaining({
        content: 'Also add a README',
        meta: { inputId: 'input-1' },
      }),
    ]);
    expect((await handle.result).exit).toBe('completed');
    expect(await handle.steer('too late')).toBe(false);
  });

  it('keeps the session open for a steer that arrives as the turn ends', async () => {
    let afterFirstResult!: () => void;
    const firstResultSeen = new Promise<void>(
      (resolve) => (afterFirstResult = resolve),
    );
    const turns: string[] = [];
    setScript(async function* (ctx) {
      turns.push(String((await ctx.nextInput())!.message.content));
      yield init();
      await firstResultSeen;
      yield result({ queued_turn_count: 0 });
      const next = await ctx.nextInput();
      if (!next) return;
      turns.push(String(next.message.content));
      yield assistant([{ type: 'text', text: 'ok' }], {
        user_message_uuid: next.uuid,
        user_message_uuids: [next.uuid],
      });
      yield result({ result: 'second' });
    });
    const handle = adapterWith('9.0.0', dir).start(session());
    const eventsPromise = collect(handle.events);
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    expect(await handle.steer('late comment')).toBe(true);
    afterFirstResult();
    await eventsPromise;
    expect(turns).toEqual(['Create hello.txt', 'late comment']);
    expect((await handle.result).summary).toBe('second');
  });
});

describe('stopping', () => {
  function hangingScript() {
    setScript(async function* (ctx) {
      await ctx.nextInput();
      yield init();
      await new Promise(() => {});
    });
  }

  it('stop() aborts the query and reports a cancelled run', async () => {
    hangingScript();
    const handle = adapterWith('9.0.0', dir).start(session());
    const eventsPromise = collect(handle.events);
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    await handle.stop();
    expect(calls[0]!.options.abortController!.signal.aborted).toBe(true);
    expect(await handle.result).toMatchObject({
      exit: 'aborted',
      error: { reason: 'cancelled' },
      sessionId: SESSION_ID,
    });
    expect((await eventsPromise).at(-1)).toMatchObject({
      type: 'error',
      meta: { reason: 'cancelled' },
    });
    expect(await handle.steer('x')).toBe(false);
  });

  it('the session abort signal stops the run', async () => {
    hangingScript();
    const controller = new AbortController();
    const handle = adapterWith('9.0.0', dir).start(
      session({ abort: controller.signal }),
    );
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    controller.abort();
    expect((await handle.result).exit).toBe('aborted');
  });

  it('an already aborted signal never starts claude', async () => {
    const controller = new AbortController();
    controller.abort();
    const res = await adapterWith('9.0.0', dir).start(
      session({ abort: controller.signal }),
    ).result;
    expect(res.exit).toBe('aborted');
    expect(calls).toHaveLength(0);
  });
});

it('uses actual non-contiguous partial indexes and deduplicates completed snapshots', async () => {
  const partial = (event: unknown) =>
    ({
      type: 'stream_event',
      event,
      parent_tool_use_id: null,
      session_id: SESSION_ID,
      uuid: randomUUID(),
    }) as import('@anthropic-ai/claude-agent-sdk').SDKMessage;
  setScript(async function* (ctx) {
    await ctx.nextInput();
    yield init();
    yield partial({ type: 'message_start', message: { id: 'msg_1' } });
    yield partial({
      type: 'content_block_start',
      index: 2,
      content_block: { type: 'thinking', thinking: '' },
    });
    yield partial({
      type: 'content_block_delta',
      index: 2,
      delta: { type: 'thinking_delta', thinking: 'Plan' },
    });
    yield partial({
      type: 'content_block_start',
      index: 7,
      content_block: { type: 'text', text: 'Hello' },
    });
    yield partial({
      type: 'content_block_delta',
      index: 7,
      delta: { type: 'text_delta', text: ' world' },
    });
    yield assistant([{ type: 'thinking', thinking: 'Plan' }]);
    yield assistant([{ type: 'text', text: 'Hello world' }]);
    yield assistant([
      { type: 'thinking', thinking: 'Plan' },
      { type: 'text', text: 'Hello world' },
    ]);
    yield result();
  });
  const handle = adapterWith('9.0.0', dir).start(
    session({ outputBlocks: true }),
  );
  const events = await collect(handle.events);
  const deltas = events.filter(
    (e) => (e.meta?.output as { phase?: string })?.phase === 'delta',
  );
  expect(
    deltas
      .filter((e) => e.type === 'text')
      .map((e) => e.content)
      .join(''),
  ).toBe('Hello world');
  expect(
    deltas
      .filter((e) => e.type === 'thinking')
      .map((e) => e.content)
      .join(''),
  ).toBe('Plan');
  const ends = events.filter(
    (e) => (e.meta?.output as { phase?: string })?.phase === 'end',
  );
  expect(ends.map((e) => e.content)).toEqual(['Plan', 'Hello world']);
  expect(calls[0]?.options.includePartialMessages).toBe(true);
  expect((await handle.result).summary).toBeDefined();
});

it.each(['max_tokens', 'cancelled', 'crash'])(
  'retains native partial output on %s without duplicate completion',
  async (ending) => {
    const partial = (event: unknown) =>
      ({
        type: 'stream_event',
        event,
        parent_tool_use_id: null,
        session_id: SESSION_ID,
        uuid: randomUUID(),
      }) as import('@anthropic-ai/claude-agent-sdk').SDKMessage;
    let ready!: () => void;
    const started = new Promise<void>((resolve) => {
      ready = resolve;
    });
    setScript(async function* (ctx) {
      await ctx.nextInput();
      yield init();
      yield partial({ type: 'message_start', message: { id: 'msg_1' } });
      yield partial({
        type: 'content_block_start',
        index: 7,
        content_block: { type: 'text', text: '' },
      });
      yield partial({
        type: 'content_block_delta',
        index: 7,
        delta: { type: 'text_delta', text: 'Partial answer' },
      });
      ready();
      if (ending === 'cancelled') {
        await ctx.aborted;
        await new Promise(() => {});
      }
      if (ending === 'crash') throw new Error('process failed');
      yield partial({
        type: 'message_delta',
        delta: { stop_reason: 'max_tokens' },
      });
      yield assistant([{ type: 'text', text: 'Partial answer' }]);
      yield result();
    });
    const handle = adapterWith('9.0.0', dir).start(
      session({ outputBlocks: true }),
    );
    const reading = collect(handle.events);
    await started;
    if (ending === 'cancelled') await handle.stop();
    const events = await reading;
    const ends = events.filter(
      (e) =>
        e.type === 'text' &&
        (e.meta?.output as { phase?: string })?.phase === 'end',
    );
    expect(ends).toHaveLength(1);
    expect(ends[0]?.content).toBe(
      ending === 'crash' ? undefined : 'Partial answer',
    );
    expect(ends[0]?.meta?.truncated).toBe(
      ending === 'crash' ? undefined : true,
    );
  },
);

it('matches a long UTF-8 reply using its bounded prefix and emits the native snapshot once', async () => {
  const text = '界'.repeat(30_000) + 'final';
  const partial = (event: unknown) =>
    ({
      type: 'stream_event',
      event,
      parent_tool_use_id: null,
      session_id: SESSION_ID,
      uuid: randomUUID(),
    }) as import('@anthropic-ai/claude-agent-sdk').SDKMessage;
  setScript(async function* (ctx) {
    await ctx.nextInput();
    yield init();
    yield partial({ type: 'message_start', message: { id: 'msg_1' } });
    yield partial({
      type: 'content_block_start',
      index: 2,
      content_block: { type: 'text', text: '' },
    });
    yield partial({
      type: 'content_block_delta',
      index: 2,
      delta: { type: 'text_delta', text: text.slice(0, -5) },
    });
    yield partial({
      type: 'content_block_delta',
      index: 2,
      delta: { type: 'text_delta', text: 'final' },
    });
    yield assistant([{ type: 'text', text }]);
    yield assistant([{ type: 'text', text }]);
    yield result();
  });
  const handle = adapterWith('9.0.0', dir).start(
    session({ outputBlocks: true }),
  );
  const events = await collect(handle.events);
  const ends = events.filter(
    (e) =>
      e.type === 'text' &&
      (e.meta?.output as { phase?: string })?.phase === 'end',
  );
  expect(ends.map((e) => e.content)).toEqual([text]);
  expect(ends[0]?.meta?.truncated).toBeUndefined();
});
