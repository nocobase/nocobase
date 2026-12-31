import {
  chmod,
  mkdtemp,
  readdir,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { CodexAdapter } from '../../src/agent/adapters/codex.ts';
import { classifyCodexFailure } from '../../src/agent/adapters/codex/classify.ts';
import {
  shellWords,
  unwrapShell,
} from '../../src/agent/adapters/codex/util.ts';
import type {
  AdapterEvent,
  AdapterHandle,
  AdapterSession,
} from '../../src/agent/adapters/types.ts';
import { fakeSpawn } from './fake-codex.ts';
import type { FakeCodex } from './fake-codex.ts';

let binDir: string;
let defaultWorkDir: string;

beforeAll(async () => {
  binDir = await mkdtemp(path.join(tmpdir(), 'nocobase-runner-codex-bin-'));
  defaultWorkDir = await realpath(
    await mkdtemp(path.join(tmpdir(), 'nocobase-runner-codex-work-')),
  );
  await writeFile(path.join(binDir, 'codex'), '#!/bin/sh\n');
  await chmod(path.join(binDir, 'codex'), 0o755);
});

afterAll(async () => {
  await Promise.all(
    [binDir, defaultWorkDir].map((dir) =>
      rm(dir, { recursive: true, force: true }),
    ),
  );
});

function execFor(version: string, loggedIn = true) {
  return async (_file: string, args: string[]) =>
    args[0] === '--version'
      ? { code: 0, stdout: `codex-cli ${version}\n` }
      : { code: loggedIn ? 0 : 1, stdout: '' };
}

function adapterWith(
  script: (fake: FakeCodex) => void | Promise<void>,
  handshakeTimeoutMs?: number,
) {
  const spawn = fakeSpawn(script);
  const adapter = new CodexAdapter({
    spawn,
    handshakeTimeoutMs,
    searchPath: binDir,
    exec: execFor('0.158.0'),
  });
  return { adapter, spawn };
}

function session(overrides: Partial<AdapterSession> = {}): AdapterSession {
  return {
    workDir: defaultWorkDir,
    prompt: 'do it',
    systemPrompt: 'brief',
    env: {},
    abort: new AbortController().signal,
    permission: async () => 'allow',
    ...overrides,
  };
}

async function drain(handle: AdapterHandle): Promise<AdapterEvent[]> {
  const events: AdapterEvent[] = [];
  for await (const event of handle.events) events.push(event);
  return events;
}

/** initialize, thread/start (or resume) and the first turn/start. */
async function handshake(
  fake: FakeCodex,
  turnId = 'turn-1',
  reasoningEffort?: string,
): Promise<Record<string, unknown>> {
  fake.respond(await fake.nextRequest('initialize'), {
    userAgent: 'test',
  });
  await fake.next((m) => m.method === 'initialized');
  const thread = await fake.next(
    (m) => m.method === 'thread/start' || m.method === 'thread/resume',
  );
  fake.respond(thread, {
    thread: { id: 'thread-1' },
    model: 'gpt-test',
    reasoningEffort,
  });
  const turn = await fake.nextRequest('turn/start');
  fake.respond(turn, {
    turn: { id: turnId, status: 'inProgress', error: null },
  });
  fake.notify('turn/started', {
    threadId: 'thread-1',
    turn: { id: turnId, status: 'inProgress', error: null },
  });
  return turn.params as Record<string, unknown>;
}

describe('reported execution settings', () => {
  it('refuses a missing strict rollout without creating a new thread', async () => {
    const { adapter } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), {});
      const resume = await fake.nextRequest('thread/resume');
      fake.emit({
        id: resume.id,
        error: { code: -32000, message: 'no rollout found for thread id old' },
      });
    });
    const handle = adapter.start(
      session({ resumeSessionId: 'old', strictSession: true }),
    );
    await drain(handle);
    expect(await handle.result).toMatchObject({
      exit: 'error',
      error: { reason: 'sessionUnavailable' },
    });
  });

  it('starts a new thread only when resume reports a missing rollout, retaining prompt and early input', async () => {
    const { adapter, spawn } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), {});
      const resume = await fake.nextRequest('thread/resume');
      fake.emit({
        id: resume.id,
        error: { code: -32000, message: 'no rollout found for thread id old' },
      });
      const start = await fake.nextRequest('thread/start');
      expect(start.params).toMatchObject({
        developerInstructions: 'brief',
        model: 'model-test',
      });
      fake.respond(start, { thread: { id: 'thread-1' }, model: 'model-test' });
      const turn = await fake.nextRequest('turn/start');
      expect(turn.params).toMatchObject({
        input: [
          { type: 'text', text: expect.stringContaining('do it') },
          { type: 'text', text: 'early' },
        ],
      });
      expect(JSON.stringify(turn.params)).toContain('previous conversation');
      expect(JSON.stringify(turn.params)).toContain(
        'Alice asked for a test task.',
      );
      fake.respond(turn, {
        turn: { id: 'turn-1', status: 'inProgress', error: null },
      });
      await new Promise<void>((resolve) => setImmediate(resolve));
      completeTurn(fake);
    });
    const handle = adapter.start(
      session({
        resumeSessionId: 'old',
        model: 'model-test',
        recoveryContext: 'Alice asked for a test task.',
      }),
    );
    expect(await handle.steer('early', 'input-1')).toBe(true);
    const events = await drain(handle);
    expect(await handle.result).toMatchObject({
      exit: 'completed',
      sessionId: 'thread-1',
    });
    expect(events.find((e) => e.content === 'started')).toMatchObject({
      meta: { resumed: false, sessionRecovery: true },
    });
    expect(events.filter((e) => e.type === 'input')).toHaveLength(1);
    expect(spawn.processes).toHaveLength(1);
  });

  it.each(['authentication failed', 'permission denied', 'network timeout'])(
    'does not recover from %s',
    async (message) => {
      const { adapter } = adapterWith(async (fake) => {
        fake.respond(await fake.nextRequest('initialize'), {});
        const resume = await fake.nextRequest('thread/resume');
        fake.emit({ id: resume.id, error: { code: -32000, message } });
      });
      const handle = adapter.start(session({ resumeSessionId: 'old' }));
      expect((await handle.result).exit).toBe('error');
      expect(
        (await drain(handle)).some((e) => e.content === 'sessionRecovery'),
      ).toBe(false);
    },
  );

  it('does not retry a failed fresh thread after recovery', async () => {
    const { adapter } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), {});
      const resume = await fake.nextRequest('thread/resume');
      fake.emit({
        id: resume.id,
        error: { code: -32000, message: 'no rollout found for thread id old' },
      });
      const start = await fake.nextRequest('thread/start');
      fake.emit({
        id: start.id,
        error: { code: -32000, message: 'network timeout' },
      });
    });
    const handle = adapter.start(session({ resumeSessionId: 'old' }));
    expect(await handle.result).toMatchObject({ exit: 'error' });
    expect(
      (await drain(handle)).filter((e) => e.content === 'sessionRecovery'),
    ).toHaveLength(1);
  });
  it('reports only tool-returned thread effort and its source', async () => {
    const { adapter } = adapterWith(async (fake) => {
      await handshake(fake, 'turn-1', 'medium');
      completeTurn(fake);
    });
    const events = await drain(adapter.start(session()));
    expect(events.find((event) => event.content === 'started')).toMatchObject({
      tool: 'codex',
      meta: { execution: { effort: 'medium', source: 'codex.thread/start' } },
    });
    expect(events.some((event) => event.content === 'executionSettings')).toBe(
      false,
    );
  });

  it('marks actual effort unreported after a per-turn override, rather than copying the request', async () => {
    const { adapter } = adapterWith(async (fake) => {
      await handshake(fake, 'turn-1', 'medium');
      completeTurn(fake);
    });
    const events = await drain(
      adapter.start(session({ effort: 'high', resumeSessionId: 'thread-1' })),
    );
    expect(events.find((event) => event.content === 'started')).toMatchObject({
      meta: { execution: { effort: 'medium', source: 'codex.thread/resume' } },
    });
    expect(
      events.find((event) => event.content === 'executionSettings'),
    ).toMatchObject({
      meta: { execution: { effort: null, source: 'codex.turn/start' } },
    });
  });

  it.each([
    ['max', 'max'],
    ['ultra', 'ultra'],
    ['minimal', undefined],
  ])('passes effort %s to turn/start as %s', async (effort, expected) => {
    let params: Record<string, unknown> = {};
    const { adapter } = adapterWith(async (fake) => {
      params = await handshake(fake);
      completeTurn(fake);
    });
    await drain(adapter.start(session({ effort })));
    expect(params.effort).toBe(expected);
  });
});

function completeTurn(
  fake: FakeCodex,
  turnId = 'turn-1',
  status = 'completed',
  error: unknown = null,
): void {
  fake.notify('turn/completed', {
    threadId: 'thread-1',
    turn: { id: turnId, status, error, durationMs: 5 },
  });
}

function item(
  fake: FakeCodex,
  phase: 'started' | 'completed',
  value: Record<string, unknown>,
): void {
  fake.notify(`item/${phase}`, {
    threadId: 'thread-1',
    turnId: 'turn-1',
    item: value,
  });
}

describe('detect', () => {
  it('excludes daemon credentials and project configuration and removes its temporary directory', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'daemon-only-test-value');
    vi.stubEnv('CODEX_API_KEY', 'daemon-only-test-value');
    try {
      const { adapter, spawn } = adapterWith(async (fake) => {
        expect(fake.options.env.OPENAI_API_KEY).toBeUndefined();
        expect(fake.options.env.CODEX_API_KEY).toBeUndefined();
        expect(fake.options.env.PATH).toBe(process.env.PATH);
        expect(fake.options.cwd).not.toBe(process.cwd());
        expect(await readdir(fake.options.cwd)).toEqual([]);
        fake.respond(await fake.nextRequest('initialize'), {});
        fake.respond(await fake.nextRequest('model/list'), {
          data: [],
          nextCursor: null,
        });
      });
      await adapter.detectModels(new AbortController().signal);
      await expect(
        readdir(spawn.processes[0]!.options.cwd),
      ).rejects.toMatchObject({ code: 'ENOENT' });
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it('lists models and advertised efforts across pages, closing the discovery process', async () => {
    const { adapter, spawn } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), { userAgent: 'test' });
      await fake.next((message) => message.method === 'initialized');
      fake.respond(await fake.nextRequest('model/list'), {
        data: [
          {
            id: 'display-id',
            model: 'gpt-6-sol',
            supportedReasoningEfforts: [
              { reasoningEffort: 'high', description: 'private metadata' },
            ],
          },
        ],
        nextCursor: 'page2',
      });
      const second = await fake.nextRequest('model/list');
      expect(second.params).toMatchObject({ cursor: 'page2' });
      fake.respond(second, {
        data: [{ model: 'gpt-other' }],
        nextCursor: null,
      });
    });
    expect(await adapter.detectModels(new AbortController().signal)).toEqual({
      modelsDetectionStatus: 'detected',
      models: [{ id: 'gpt-6-sol', efforts: ['high'] }, { id: 'gpt-other' }],
    });
    expect(spawn.processes[0]?.exited).toBe(true);
    expect(
      spawn.processes[0]?.received.some(
        (message) => message.method === 'thread/start',
      ),
    ).toBe(false);
  });

  it.each([-32601, -32603])(
    'distinguishes an unsupported method from failure (%s)',
    async (code) => {
      const { adapter, spawn } = adapterWith(async (fake) => {
        fake.respond(await fake.nextRequest('initialize'), {});
        const request = await fake.nextRequest('model/list');
        fake.emit({
          id: request.id,
          error: { code, message: '/private/config secret=never-upload' },
        });
      });
      const result = await adapter.detectModels(new AbortController().signal);
      expect(result.modelsDetectionStatus).toBe(
        code === -32601 ? 'unsupported' : 'failed',
      );
      expect(JSON.stringify(result)).not.toContain('never-upload');
      expect(spawn.processes[0]?.exited).toBe(true);
      await expect(
        readdir(spawn.processes[0]!.options.cwd),
      ).rejects.toMatchObject({ code: 'ENOENT' });
    },
  );

  it('kills discovery when aborted', async () => {
    const { adapter, spawn } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), {});
    });
    const controller = new AbortController();
    const result = adapter.detectModels(controller.signal);
    while (
      !spawn.processes[0]?.received.some(
        (message) => message.method === 'model/list',
      )
    )
      await new Promise((resolve) => setTimeout(resolve, 1));
    controller.abort();
    expect(await result).toMatchObject({
      modelsDetectionStatus: 'failed',
      modelsDetectionError: 'Model detection timed out',
    });
    expect(spawn.processes[0]?.signals).toContain('SIGKILL');
  });
  it('reports the installed version and login state', async () => {
    const adapter = new CodexAdapter({
      searchPath: binDir,
      exec: execFor('0.158.0'),
    });
    expect(await adapter.detect()).toEqual({
      installed: true,
      version: '0.158.0',
      path: path.join(binDir, 'codex'),
      authenticated: true,
    });
    expect(adapter.features()).toEqual(['steer']);
  });

  it('treats an old codex as not installed and reads the login exit code', async () => {
    const adapter = new CodexAdapter({
      searchPath: binDir,
      exec: execFor('0.120.0', false),
    });
    expect(await adapter.detect()).toMatchObject({
      installed: false,
      version: '0.120.0',
      authenticated: false,
    });
  });

  it('finds no codex on an empty path', async () => {
    const adapter = new CodexAdapter({ searchPath: '' });
    expect((await adapter.detect()).installed).toBe(false);
  });

  it('fails the run as toolProcess when codex is missing', async () => {
    const adapter = new CodexAdapter({ searchPath: '' });
    const handle = adapter.start(session());
    await drain(handle);
    expect((await handle.result).error?.reason).toBe('toolProcess');
  });
});

const skills = {
  root: '/work/.nocobase-runner/plugin',
  dir: '/work/.nocobase-runner/plugin/skills',
  slugs: ['pr-etiquette'],
};

describe('startup handshake', () => {
  const timeoutMs = 500;

  afterEach(() => {
    vi.useRealTimers();
  });

  async function start(overrides: Partial<AdapterSession> = {}) {
    const { adapter, spawn } = adapterWith(() => {}, timeoutMs);
    await adapter.detect();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const handle = adapter.start(session(overrides));
    await vi.advanceTimersByTimeAsync(0);
    return { handle, processes: spawn.processes, first: spawn.processes[0]! };
  }

  it.each([
    'initialize',
    'skills/extraRoots/set',
    'thread/start',
    'thread/resume',
  ])(
    'replaces a process stuck on %s and finishes on the new connection',
    async (method) => {
      const registering = method === 'skills/extraRoots/set';
      const resuming = method === 'thread/resume';
      const { handle, processes, first } = await start({
        ...(registering ? { skills } : {}),
        ...(resuming
          ? { resumeSessionId: 'thread-1', strictSession: true }
          : {}),
      });
      first.exitOnEnd = false;
      first.exitOnTerm = false;
      if (method !== 'initialize')
        first.respond(await first.nextRequest('initialize'), {});
      const stalled = await first.nextRequest(method);
      await handle.steer('early', 'input-1');
      await vi.advanceTimersByTimeAsync(timeoutMs);
      expect(first.exited).toBe(true);
      expect(first.signals).toContain('SIGKILL');
      expect(first.received.at(-1)).toEqual(stalled);
      expect(processes).toHaveLength(2);
      const second = processes[1]!;
      // Buffered lines from the dead server cannot complete the replacement's run.
      completeTurn(first);
      second.respond(await second.nextRequest('initialize'), {});
      if (registering)
        second.respond(await second.nextRequest('skills/extraRoots/set'), {});
      const thread = await second.nextRequest(
        resuming ? 'thread/resume' : 'thread/start',
      );
      if (resuming)
        expect(thread.params).toMatchObject({ threadId: 'thread-1' });
      second.respond(thread, { thread: { id: 'thread-1' }, model: 'gpt-test' });
      const turn = await second.nextRequest('turn/start');
      expect(turn.params).toMatchObject({
        input: [{ text: 'do it' }, { text: 'early' }],
      });
      second.respond(turn, { turn: { id: 'turn-1' } });
      await vi.advanceTimersByTimeAsync(timeoutMs * 2);
      expect(second.exited).toBe(false);
      completeTurn(second);
      expect((await handle.result).exit).toBe('completed');
      const events = await drain(handle);
      expect(
        events.find((e) => e.content === 'retrying')?.meta?.message,
      ).toContain(method);
      expect(events.some((e) => e.content === 'skillsNotRegistered')).toBe(
        false,
      );
      expect(events.filter((e) => e.content === 'turnCompleted')).toHaveLength(
        1,
      );
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it('reports the stalled method and deadline after one retry and cleans up both groups', async () => {
    const { handle, processes } = await start();
    for (let i = 0; i < 2; i++) {
      const fake = processes[i]!;
      fake.respond(await fake.nextRequest('initialize'), {});
      await fake.nextRequest('thread/start');
      fake.stderr('network error');
      await vi.advanceTimersByTimeAsync(timeoutMs);
      expect(fake.exited).toBe(true);
      expect(fake.signals).toContain('SIGKILL');
    }
    expect(processes).toHaveLength(2);
    expect(await handle.result).toMatchObject({
      exit: 'error',
      error: {
        reason: 'toolProcess',
        message: expect.stringContaining(
          `thread/start timed out after ${timeoutMs} ms`,
        ),
      },
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('bounds the first turn/start reply without replaying the submitted prompt', async () => {
    const { handle, first, processes } = await start();
    first.respond(await first.nextRequest('initialize'), {});
    first.respond(await first.nextRequest('thread/start'), {
      thread: { id: 'thread-1' },
    });
    await first.nextRequest('turn/start');
    await vi.advanceTimersByTimeAsync(timeoutMs);
    expect(first.exited).toBe(true);
    expect(processes).toHaveLength(1);
    expect(await handle.result).toMatchObject({
      exit: 'error',
      error: {
        reason: 'toolProcess',
        message: expect.stringContaining('turn/start'),
      },
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not restart if aborted during timeout cleanup', async () => {
    const controller = new AbortController();
    const { handle, first, processes } = await start({
      abort: controller.signal,
    });
    first.onExit(() => controller.abort());
    await vi.advanceTimersByTimeAsync(timeoutMs);
    expect(processes).toHaveLength(1);
    expect((await handle.result).exit).toBe('aborted');
    expect((await drain(handle)).some((e) => e.content === 'retrying')).toBe(
      false,
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['stop', 'abort'])(
    'cancels a stuck handshake immediately on %s',
    async (action) => {
      const controller = new AbortController();
      const { handle, first, processes } = await start({
        abort: controller.signal,
      });
      first.exitOnEnd = false;
      first.exitOnTerm = false;
      await first.nextRequest('initialize');
      if (action === 'stop') await handle.stop();
      else controller.abort();
      expect(await handle.result).toMatchObject({
        exit: 'aborted',
        error: { reason: 'cancelled' },
      });
      expect(first.exited).toBe(true);
      expect(processes).toHaveLength(1);
      expect(vi.getTimerCount()).toBe(0);
    },
  );
});

describe('skills', () => {
  it("adds the run's skills folder as an extra skills root before the thread starts", async () => {
    let roots: unknown;
    const { adapter } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), { userAgent: 't' });
      const set = await fake.nextRequest('skills/extraRoots/set');
      roots = set.params;
      fake.respond(set, {});
      const thread = await fake.nextRequest('thread/start');
      fake.respond(thread, { thread: { id: 'thread-1' }, model: 'gpt-test' });
      const turn = await fake.nextRequest('turn/start');
      fake.respond(turn, {
        turn: { id: 'turn-1', status: 'inProgress', error: null },
      });
      completeTurn(fake);
    });
    const handle = adapter.start(session({ skills }));
    await drain(handle);
    expect(roots).toEqual({ extraRoots: [skills.dir] });
    expect((await handle.result).exit).toBe('completed');
  });

  it('goes on when the app-server does not know the method', async () => {
    const { adapter } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), { userAgent: 't' });
      const set = await fake.nextRequest('skills/extraRoots/set');
      fake.emit({
        id: set.id,
        error: { code: -32601, message: 'Method not found' },
      });
      const thread = await fake.nextRequest('thread/start');
      fake.respond(thread, { thread: { id: 'thread-1' }, model: 'gpt-test' });
      const turn = await fake.nextRequest('turn/start');
      fake.respond(turn, {
        turn: { id: 'turn-1', status: 'inProgress', error: null },
      });
      completeTurn(fake);
    });
    const handle = adapter.start(session({ skills }));
    const events = await drain(handle);
    expect(
      events.some((event) => event.content === 'skillsNotRegistered'),
    ).toBe(true);
    expect((await handle.result).exit).toBe('completed');
  });
});

describe('access', () => {
  it('starts the thread and every turn with full access and no approvals', async () => {
    let start: Record<string, unknown> = {};
    let turn: Record<string, unknown> = {};
    const { adapter } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), { userAgent: 't' });
      const thread = await fake.nextRequest('thread/start');
      start = thread.params as Record<string, unknown>;
      fake.respond(thread, { thread: { id: 'thread-1' }, model: 'gpt-test' });
      const request = await fake.nextRequest('turn/start');
      turn = request.params as Record<string, unknown>;
      fake.respond(request, {
        turn: { id: 'turn-1', status: 'inProgress', error: null },
      });
      completeTurn(fake);
    });
    await drain(adapter.start(session()));
    expect(start).toMatchObject({
      approvalPolicy: 'never',
      sandbox: 'danger-full-access',
    });
    expect(turn).toMatchObject({
      approvalPolicy: 'never',
      sandboxPolicy: { type: 'dangerFullAccess' },
    });
  });
});

describe('shell commands', () => {
  it('unwraps the shell Codex runs commands in', () => {
    expect(unwrapShell("/bin/zsh -lc 'printf hello > hello.txt'")).toBe(
      'printf hello > hello.txt',
    );
    expect(unwrapShell('/bin/zsh -lc ls')).toBe('ls');
    expect(unwrapShell(`bash -c "echo \\"hi\\" && rm -rf x"`)).toBe(
      'echo "hi" && rm -rf x',
    );
    expect(unwrapShell(`/bin/zsh -lc 'echo '"'"'q'"'"''`)).toBe("echo 'q'");
    expect(unwrapShell('git status')).toBe('git status');
    expect(unwrapShell("python -c 'print(1)'")).toBe("python -c 'print(1)'");
    expect(shellWords("a 'b")).toBeUndefined();
  });
});

describe('approvals', () => {
  it('accepts every approval request without asking the runner', async () => {
    const permission = vi.fn(async () => 'allow' as const);
    const { adapter } = adapterWith(async (fake) => {
      await handshake(fake);
      fake.emit({
        id: 3,
        method: 'item/commandExecution/requestApproval',
        params: {
          threadId: 'thread-1',
          turnId: 'turn-1',
          itemId: 'exec-1',
          command: 'cat ../outside.txt',
        },
      });
      expect((await fake.nextAnswer(3)).result).toEqual({ decision: 'accept' });
      fake.emit({
        id: 4,
        method: 'item/fileChange/requestApproval',
        params: {
          threadId: 'thread-1',
          turnId: 'turn-1',
          itemId: 'patch-1',
          grantRoot: '/',
        },
      });
      expect((await fake.nextAnswer(4)).result).toEqual({ decision: 'accept' });
      fake.emit({
        id: 5,
        method: 'item/permissions/requestApproval',
        params: {
          threadId: 'thread-1',
          turnId: 'turn-1',
          itemId: 'perm-1',
          reason: 'need network',
          permissions: { network: { enabled: true } },
        },
      });
      expect((await fake.nextAnswer(5)).result).toEqual({
        permissions: { network: { enabled: true } },
        scope: 'turn',
      });
      fake.emit({ id: 6, method: 'item/tool/call', params: {} });
      expect((await fake.nextAnswer(6)).error?.message).toMatch(
        /Unsupported request/,
      );
      completeTurn(fake);
    });
    const events = await drain(adapter.start(session({ permission })));
    expect(permission).not.toHaveBeenCalled();
    expect(events.filter((e) => e.type === 'permission')).toEqual([]);
  });
});

describe('steering', () => {
  it('carries input sent before the turn starts into the first turn', async () => {
    let turnParams: Record<string, unknown> | undefined;
    const { adapter } = adapterWith(async (fake) => {
      turnParams = await handshake(fake);
      completeTurn(fake);
    });
    const handle = adapter.start(session());
    expect(await handle.steer('early', 'in-0')).toBe(true);
    const events = await drain(handle);
    expect(turnParams?.input).toEqual([
      { type: 'text', text: 'do it', text_elements: [] },
      { type: 'text', text: 'early', text_elements: [] },
    ]);
    expect(events.filter((e) => e.type === 'input')).toMatchObject([
      { content: 'early', meta: { inputId: 'in-0' } },
    ]);
    expect(await handle.steer('late')).toBe(false);
  });

  it('starts a new turn when the active turn can no longer be steered', async () => {
    let steered: Promise<boolean> | undefined;
    const { adapter } = adapterWith(async (fake) => {
      await handshake(fake);
      steered = handle.steer('more', 'in-1');
      const steer = await fake.nextRequest('turn/steer');
      expect(steer.params).toMatchObject({ expectedTurnId: 'turn-1' });
      completeTurn(fake);
      fake.emit({
        id: steer.id,
        error: { code: -32600, message: 'no active turn' },
      });
      const next = await fake.nextRequest('turn/start');
      const params = next.params as {
        input: { text: string }[];
        clientUserMessageId: string;
      };
      expect(params.input.map((i) => i.text)).toEqual(['more']);
      fake.respond(next, {
        turn: { id: 'turn-2', status: 'inProgress', error: null },
      });
      item(fake, 'completed', {
        type: 'userMessage',
        id: 'u-2',
        clientId: params.clientUserMessageId,
        content: [],
      });
      item(fake, 'completed', {
        type: 'agentMessage',
        id: 'm-2',
        text: 'all done',
      });
      completeTurn(fake, 'turn-2');
    });
    const handle = adapter.start(session());
    const events = await drain(handle);
    expect(await steered).toBe(true);
    expect(events.filter((e) => e.type === 'input')).toMatchObject([
      { content: 'more', meta: { inputId: 'in-1' } },
    ]);
    const result = await handle.result;
    expect(result.exit).toBe('completed');
    expect(result.summary).toBe('all done');
  });
});

describe('failures', () => {
  it('classifies a failed turn by its codexErrorInfo', async () => {
    const { adapter } = adapterWith(async (fake) => {
      await handshake(fake);
      completeTurn(fake, 'turn-1', 'failed', {
        message: 'You have hit your usage limit',
        codexErrorInfo: 'usageLimitExceeded',
        additionalDetails: null,
      });
    });
    const handle = adapter.start(session());
    const events = await drain(handle);
    const result = await handle.result;
    expect(result.exit).toBe('error');
    expect(result.error).toEqual({
      reason: 'toolQuota',
      message: 'You have hit your usage limit',
    });
    expect(events.at(-1)).toMatchObject({
      type: 'error',
      meta: { reason: 'toolQuota' },
    });
  });

  it('reports a crashed app-server as toolProcess with its stderr', async () => {
    const { adapter } = adapterWith(async (fake) => {
      await handshake(fake);
      fake.stderr('thread panicked: boom');
      fake.exit(101);
    });
    const handle = adapter.start(session());
    await drain(handle);
    const result = await handle.result;
    expect(result.error?.reason).toBe('toolProcess');
    expect(result.error?.message).toMatch(/code 101.*boom/);
  });

  it('reports an app-server that cannot start', async () => {
    const { adapter } = adapterWith((fake) => {
      fake.failToStart(
        Object.assign(new Error('spawn codex ENOENT'), { code: 'ENOENT' }),
      );
    });
    const handle = adapter.start(session());
    await drain(handle);
    expect((await handle.result).error?.reason).toBe('toolProcess');
  });

  it('classifies RPC errors by their text', async () => {
    const { adapter } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), { userAgent: 't' });
      const start = await fake.nextRequest('thread/start');
      fake.emit({
        id: start.id,
        error: {
          code: -32000,
          message: 'Not logged in: authentication required',
        },
      });
    });
    const handle = adapter.start(session());
    await drain(handle);
    expect((await handle.result).error?.reason).toBe('toolAuth');
  });

  it('maps codexErrorInfo variants', () => {
    expect(
      classifyCodexFailure({
        codexErrorInfo: { responseStreamDisconnected: { httpStatusCode: 401 } },
        message: 'x',
      }).reason,
    ).toBe('toolAuth');
    expect(
      classifyCodexFailure({ codexErrorInfo: 'contextWindowExceeded' }).reason,
    ).toBe('contextOverflow');
    expect(
      classifyCodexFailure({
        codexErrorInfo: { httpConnectionFailed: { httpStatusCode: null } },
      }).reason,
    ).toBe('toolNetwork');
    expect(classifyCodexFailure({ message: 'odd' }).reason).toBe('unknown');
    expect(
      classifyCodexFailure({
        message:
          "The model 'gpt-6' does not exist or you do not have access to it.",
      }).reason,
    ).toBe('modelUnavailable');
  });
});

describe('stopping and resuming', () => {
  it('stops a process that ignores its input and SIGTERM within five seconds', async () => {
    let running!: () => void;
    const turnRunning = new Promise<void>((resolve) => (running = resolve));
    const { adapter, spawn } = adapterWith(async (fake) => {
      fake.exitOnEnd = false;
      fake.exitOnTerm = false;
      await handshake(fake);
      running();
    });
    const handle = adapter.start(session());
    const drained = drain(handle);
    await turnRunning;
    const started = Date.now();
    await handle.stop();
    expect(Date.now() - started).toBeLessThan(5000);
    expect(spawn.processes[0]!.signals).toContain('SIGKILL');
    expect(spawn.processes[0]!.received.at(-1)?.method).toBe('turn/interrupt');
    expect((await handle.result).exit).toBe('aborted');
    await drained;
  }, 10_000);

  it('does not start when aborted already', async () => {
    const controller = new AbortController();
    controller.abort();
    const { adapter, spawn } = adapterWith(() => {});
    const handle = adapter.start(session({ abort: controller.signal }));
    await drain(handle);
    expect((await handle.result).exit).toBe('aborted');
    expect(spawn.processes).toHaveLength(0);
  });

  it('uses the replayed total as the baseline for all calls in a resumed turn', async () => {
    const { adapter } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), {});
      fake.respond(await fake.nextRequest('thread/resume'), {
        thread: { id: 'thread-1' },
        model: 'gpt-test',
      });
      const start = await fake.nextRequest('turn/start');
      const report = (turnId: string, calls: number) => {
        const usage = (n: number) => ({
          totalTokens: 39 * n,
          inputTokens: 24 * n,
          outputTokens: 15 * n,
          cachedInputTokens: 4 * n,
          cacheWriteInputTokens: 2 * n,
          reasoningOutputTokens: 3 * n,
        });
        fake.notify('thread/tokenUsage/updated', {
          threadId: 'thread-1',
          turnId,
          tokenUsage: { total: usage(calls), last: usage(1) },
        });
      };
      report('previous', 2);
      const turn = { id: 'turn-1', status: 'inProgress', error: null };
      fake.respond(start, { turn });
      fake.notify('turn/started', { threadId: 'thread-1', turn });
      report('turn-1', 3);
      report('turn-1', 4);
      completeTurn(fake);
    });
    const handle = adapter.start(session({ resumeSessionId: 'thread-1' }));
    await drain(handle);
    expect((await handle.result).usage).toMatchObject([
      {
        inputTokens: 36,
        outputTokens: 30,
        cacheReadTokens: 8,
        cacheWriteTokens: 4,
        reasoningTokens: 6,
      },
    ]);
  });

  it('resumes a thread and counts only this run’s usage', async () => {
    let resume: Record<string, unknown> | undefined;
    const { adapter } = adapterWith(async (fake) => {
      fake.respond(await fake.nextRequest('initialize'), { userAgent: 't' });
      const request = await fake.nextRequest('thread/resume');
      resume = request.params as Record<string, unknown>;
      fake.respond(request, { thread: { id: 'thread-1' }, model: 'gpt-test' });
      fake.respond(await fake.nextRequest('turn/start'), {
        turn: { id: 'turn-1', status: 'inProgress', error: null },
      });
      const usage = (
        input: number,
        cached: number,
        output: number,
        written = 0,
      ) => ({
        totalTokens: input + output,
        inputTokens: input,
        cachedInputTokens: cached,
        cacheWriteInputTokens: written,
        outputTokens: output,
        reasoningOutputTokens: 0,
      });
      fake.notify('thread/tokenUsage/updated', {
        threadId: 'thread-1',
        turnId: 'turn-1',
        tokenUsage: { total: usage(1000, 500, 50), last: usage(200, 100, 10) },
      });
      fake.notify('turn/plan/updated', {
        threadId: 'thread-1',
        turnId: 'turn-1',
        plan: [
          { step: 'Read the code', status: 'completed' },
          { step: 'Fix it', status: 'inProgress' },
          { step: 'Test it', status: 'pending' },
        ],
      });
      fake.notify('thread/tokenUsage/updated', {
        threadId: 'thread-1',
        turnId: 'turn-1',
        tokenUsage: {
          total: usage(1400, 700, 80, 50),
          last: usage(400, 200, 30, 50),
          modelContextWindow: 272_000,
        },
      });
      completeTurn(fake);
    });
    const handle = adapter.start(
      session({ resumeSessionId: 'thread-1', model: 'gpt-test' }),
    );
    const events = await drain(handle);
    const result = await handle.result;
    // How full the context window is after the turn: the latest request against the model's window.
    expect(
      events.filter(
        (event) => event.type === 'status' && event.content === 'context',
      ),
    ).toEqual([
      expect.objectContaining({
        type: 'status',
        content: 'context',
        meta: { context: { used: 430, size: 272_000 } },
      }),
    ]);
    // Its plan, reported the way ACP agents report theirs.
    expect(
      events.find(
        (event) => event.type === 'status' && event.content === 'plan',
      )?.meta,
    ).toEqual({
      plan: [
        { content: 'Read the code', status: 'completed' },
        { content: 'Fix it', status: 'in_progress' },
        { content: 'Test it', status: 'pending' },
      ],
    });
    expect(resume).toMatchObject({
      threadId: 'thread-1',
      model: 'gpt-test',
      approvalPolicy: 'never',
      sandbox: 'danger-full-access',
    });
    // Baseline before this run: 800 input (400 cached), 40 output. Cached input and cache writes are part of
    // OpenAI's input tokens; Usage keeps them apart.
    expect(result.usage).toEqual([
      {
        tool: 'codex',
        model: 'gpt-test',
        inputTokens: 250,
        outputTokens: 40,
        cacheReadTokens: 300,
        cacheWriteTokens: 50,
        reasoningTokens: 0,
      },
    ]);
  });
});

it.each([false, true])(
  'gates native deltas and summary requests with outputBlocks=%s',
  async (outputBlocks) => {
    let settings: Record<string, unknown> = {};
    let advance!: () => void;
    const proceed = new Promise<void>((resolve) => {
      advance = resolve;
    });
    let sent!: () => void;
    const partial = new Promise<void>((resolve) => {
      sent = resolve;
    });
    const { adapter } = adapterWith(async (fake) => {
      settings = await handshake(fake);
      for (const [method, params] of [
        ['item/agentMessage/delta', { itemId: 'body', delta: 'Hello ' }],
        [
          'item/reasoning/summaryTextDelta',
          { itemId: 'reason', summaryIndex: 0, delta: 'Thinking' },
        ],
      ] as const)
        fake.notify(method, {
          threadId: 'thread-1',
          turnId: 'turn-1',
          ...params,
        });
      sent();
      await proceed;
      item(fake, 'completed', {
        type: 'agentMessage',
        id: 'body',
        text: 'Hello world',
      });
      item(fake, 'completed', {
        type: 'agentMessage',
        id: 'body',
        text: 'Hello world',
      });
      item(fake, 'completed', {
        type: 'reasoning',
        id: 'reason',
        summary: ['Thinking'],
        content: ['Original content'],
      });
      completeTurn(fake);
    });
    const handle = adapter.start(session({ outputBlocks }));
    const events: AdapterEvent[] = [];
    const reading = (async () => {
      for await (const event of handle.events) events.push(event);
    })();
    await partial;
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(events.some((e) => e.type === 'text')).toBe(outputBlocks);
    expect(settings.summary).toBe(outputBlocks ? 'auto' : undefined);
    advance();
    await reading;
    expect((await handle.result).summary).toBe('Hello world');
    if (outputBlocks) {
      expect(
        events
          .filter((e) => e.type === 'text' && e.meta?.output?.phase === 'delta')
          .map((e) => e.content)
          .join(''),
      ).toBe('Hello world');
      expect(
        events
          .filter((e) => e.type === 'text' && e.meta?.output?.phase === 'end')
          .map((e) => e.content),
      ).toEqual(['Hello world']);
      expect(
        events
          .filter(
            (e) => e.type === 'thinking' && e.meta?.output?.phase === 'end',
          )
          .map((e) => e.content),
      ).toEqual(['Thinking', 'Original content']);
    } else
      expect(
        events.filter((e) => e.type === 'thinking').map((e) => e.content),
      ).toEqual(['Thinking\n\nOriginal content']);
  },
);

it.each([false, true])(
  'subscribes to content deltas only with outputBlocks=%s',
  async (outputBlocks) => {
    const { adapter } = adapterWith(async (fake) => {
      const init = await fake.nextRequest('initialize');
      const capabilities = init.params?.capabilities as {
        optOutNotificationMethods: string[];
      };
      for (const method of [
        'item/agentMessage/delta',
        'item/reasoning/summaryTextDelta',
      ])
        expect(capabilities.optOutNotificationMethods.includes(method)).toBe(
          !outputBlocks,
        );
      fake.respond(init, {});
      await fake.next((m) => m.method === 'initialized');
      fake.respond(await fake.nextRequest('thread/start'), {
        thread: { id: 'thread-1' },
        model: 'gpt-test',
      });
      fake.respond(await fake.nextRequest('turn/start'), {
        turn: { id: 'turn-1', status: 'inProgress', error: null },
      });
      completeTurn(fake);
    });
    const handle = adapter.start(session({ outputBlocks }));
    await drain(handle);
    expect((await handle.result).exit).toBe('completed');
  },
);

it.each([true, false])(
  'retains a partial response only on native interruption confirmation=%s',
  async (confirmed) => {
    let ready!: () => void;
    const started = new Promise<void>((resolve) => {
      ready = resolve;
    });
    const { adapter } = adapterWith(async (fake) => {
      await handshake(fake);
      fake.notify('item/agentMessage/delta', {
        threadId: 'thread-1',
        turnId: 'turn-1',
        itemId: 'partial',
        delta: 'Partial **reply**',
      });
      ready();
      const interrupt = await fake.nextRequest('turn/interrupt');
      fake.respond(interrupt, {});
      if (confirmed)
        fake.notify('turn/completed', {
          threadId: 'thread-1',
          turn: { id: 'turn-1', status: 'interrupted', error: null },
        });
      else fake.exit(1);
    });
    const handle = adapter.start(session({ outputBlocks: true }));
    const reading = drain(handle);
    await started;
    await handle.stop();
    const events = await reading;
    const ends = events.filter(
      (e) =>
        e.type === 'text' &&
        (e.meta?.output as { phase?: string })?.phase === 'end',
    );
    expect(ends).toHaveLength(1);
    expect(ends[0]?.content).toBe(confirmed ? 'Partial **reply**' : undefined);
    expect((await handle.result).exit).toBe('aborted');
  },
);
