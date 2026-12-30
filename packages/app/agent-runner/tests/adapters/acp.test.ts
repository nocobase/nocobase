import * as detection from '../../src/agent/adapters/detect-exec.ts';
import { existsSync, readFileSync } from 'node:fs';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { acpSpec, createAcpAdapter } from '../../src/agent/adapters/acp.ts';
import { EventSpool } from '../../src/core/events.ts';
import { ApiClient } from '../../src/lib/http.ts';
import { loadAdapters } from '../../src/agent/adapters/registry.ts';
import type {
  AdapterEvent,
  AdapterSession,
} from '../../src/agent/adapters/types.ts';
import {
  AGENT_TOOLS,
  DEFAULT_AGENT_TOOLS,
  EventsRequestSchema,
  MAX_EVENT_TOOL_LENGTH,
  type RunEvent,
  NATIVE_AGENT_TOOLS,
} from '../../src/protocol/index.ts';

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});
async function fixture(
  variant = '',
  specOverrides: Record<string, unknown> = {},
  envOverrides: Record<string, string> = {},
) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'runner-acp-'));
  roots.push(root);
  const trace = path.join(root, 'trace');
  const env = {
    PATH: process.env.PATH!,
    HOME: root,
    ACP_FIXTURE_VARIANT: variant,
    ACP_FIXTURE_TRACE: trace,
    ...envOverrides,
  };
  const spec = {
    id: 'gemini',
    name: 'Gemini CLI',
    launchers: [
      {
        command: path.basename(process.execPath),
        dirs: [path.dirname(process.execPath)],
        args: [path.resolve(import.meta.dirname, '../fixtures/acp-agent.mjs')],
      },
    ],
    signIn: 'gemini',
    allowAll: true,
    permissionEnv: { ACP_FIXTURE_PERMISSION_DEFAULT: 'on' },
    ...specOverrides,
  };
  const adapter = createAcpAdapter(spec, env);
  const session: AdapterSession = {
    workDir: root,
    env,
    prompt: 'Task input',
    systemPrompt: 'Task instructions',
    permission: async () => 'allow',
    abort: new AbortController().signal,
  };
  return {
    root,
    env,
    adapter,
    session,
    trace,
    messages: async () =>
      (await readFile(trace, 'utf8'))
        .trim()
        .split('\n')
        .map(
          (line) =>
            JSON.parse(line) as {
              method: string;
              params: Record<string, unknown>;
            },
        ),
  };
}

async function dshFixture(
  envOverrides: Record<string, string> = {},
): Promise<Awaited<ReturnType<typeof fixture>>> {
  const f = await fixture(
    '',
    {
      id: 'dsh',
      name: 'DeepSeek Harness',
      launchers: [{ command: 'dsh', args: ['--profile', 'acp'] }],
      signIn: 'export DEEPSEEK_API_KEY=...',
      allowAll: true,
      permissionEnv: { DSH_PERMISSION_MODE: 'danger-full-access' },
    },
    envOverrides,
  );
  const bin = path.join(f.root, 'bin');
  await mkdir(bin);
  const executable = path.join(bin, 'dsh');
  const acpFixture = path.resolve(
    import.meta.dirname,
    '../fixtures/acp-agent.mjs',
  );
  await writeFile(
    executable,
    `#!/usr/bin/env node
import { appendFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
if (process.argv.includes('--version')) {
  if (process.env.ACP_FIXTURE_VERSION_TRACE) appendFileSync(process.env.ACP_FIXTURE_VERSION_TRACE, '--version\\n');
  if (process.env.ACP_FIXTURE_VERSION_FAIL) process.exit(1);
  console.log(process.env.ACP_FIXTURE_VERSION ?? 'dsh 0.2.1-rc.5');
} else {
  const child = spawn(process.execPath, [${JSON.stringify(acpFixture)}, ...process.argv.slice(2)], { stdio: 'inherit' });
  child.on('exit', (code) => process.exit(code ?? 1));
}
`,
  );
  await chmod(executable, 0o755);
  f.env.PATH = `${bin}${path.delimiter}${f.env.PATH}`;
  return f;
}

it('resolves native adapters first, deduplicates catalog identities and refuses unknown tools', () => {
  const adapters = loadAdapters({ PATH: '' });
  expect([...adapters.keys()]).toEqual(AGENT_TOOLS);
  expect(adapters.get('codex')!.features()).toContain('steer');
  expect(adapters.get('gemini')!.features()).not.toContain('steer');
  expect(() => loadAdapters({}, [], {}, ['unknown-agent'])).toThrow(
    'Unknown coding tool',
  );
  expect(loadAdapters({}, [], {}, [])).toEqual(new Map());
});

it('orders the tool list and defaults new runners to Codex and Claude', () => {
  expect(AGENT_TOOLS).toEqual([
    'claude',
    'codex',
    'opencode',
    'pi',
    'antigravity',
    'dsh',
    'copilot',
    'cursor',
    'qwen',
    'kimi',
    'codebuddy',
    'qoder',
    'goose',
    'auggie',
    'droid',
    'kilo',
    'cline',
    'amp',
    'vibe',
    'command-code',
    'gemini',
    'trae',
  ]);
  expect(DEFAULT_AGENT_TOOLS).toEqual(['codex', 'claude']);
  expect(NATIVE_AGENT_TOOLS).toEqual(['claude', 'codex', 'opencode', 'pi']);
});

it.each([
  ['antigravity', 'agy', ['acp'], 'agy acp --login'],
  ['command-code', 'command-code', ['acp'], 'command-code login'],
  ['trae', 'traecli', ['acp', 'serve'], 'traecli login'],
] as const)(
  'detects missing, signed-out and ready %s installations',
  async (tool, command, args, signIn) => {
    const spec = acpSpec(tool)!;
    const f = await fixture('auth');
    const bin = path.join(f.root, '.local', 'bin');
    const env = { ...f.env, PATH: tool === 'command-code' ? bin : '' };
    const adapter = createAcpAdapter(spec, env);
    await expect(adapter.detect()).resolves.toEqual({
      installed: false,
      authenticated: false,
      status: 'notInstalled',
    });
    await mkdir(bin, { recursive: true });
    const acpFixture = path.resolve(
      import.meta.dirname,
      '../fixtures/acp-agent.mjs',
    );
    await writeFile(
      path.join(bin, command),
      `#!${process.execPath}
if (JSON.stringify(process.argv.slice(2)) !== ${JSON.stringify(JSON.stringify(args))}) process.exit(1);
void import(${JSON.stringify(acpFixture)});
`,
      { mode: 0o755 },
    );
    await expect(adapter.detect()).resolves.toMatchObject({
      installed: true,
      authenticated: false,
      version: '1.2.3',
      status: 'needsLogin',
      statusReason: 'notLoggedIn',
      statusDetail: `Run ${signIn} on the runtime as the account that runs the Runner, then detect again.`,
    });
    env.ACP_FIXTURE_VARIANT = 'permission';
    env.ACP_FIXTURE_MODES =
      tool === 'command-code' ? 'default,bypass' : 'default,bypass_permissions';
    await expect(adapter.detect()).resolves.toMatchObject({
      installed: true,
      authenticated: true,
      version: '1.2.3',
      status: 'ready',
      models: [
        { id: 'one', name: 'Model One' },
        { id: 'two', name: 'Model Two' },
      ],
    });
    const messages = await f.messages();
    const methods = messages.map(({ method }) => method);
    expect(methods).not.toContain('session/prompt');
    expect(methods).not.toContain('session/set_mode');
    expect(methods).not.toContain('session/set_config_option');
    expect(messages).toContainEqual(
      expect.objectContaining({
        id: 'permission-1',
        result: { outcome: { outcome: 'cancelled' } },
      }),
    );
  },
);

it.each([
  ['default,bypass_permissions', 'bypass_permissions'],
  ['default,auto', null],
] as const)(
  'sets the advertised full-access mode before prompting TRAE (%s)',
  async (modes, selectedMode) => {
    const f = await fixture('legacy', {}, { ACP_FIXTURE_MODES: modes });
    const adapter = createAcpAdapter(
      {
        ...acpSpec('trae')!,
        launchers: [
          {
            command: path.basename(process.execPath),
            dirs: [path.dirname(process.execPath)],
            args: [
              path.resolve(import.meta.dirname, '../fixtures/acp-agent.mjs'),
            ],
          },
        ],
      },
      f.env,
    );
    const result = await adapter.start(f.session).result;
    expect(result).toMatchObject({ exit: 'completed' });
    const requests = (await f.messages()).filter(({ method }) =>
      [
        'session/set_mode',
        'session/set_config_option',
        'session/prompt',
      ].includes(method),
    );
    expect(requests).toMatchObject(
      selectedMode
        ? [
            {
              method: 'session/set_mode',
              params: { sessionId: 'fixture-session', modeId: selectedMode },
            },
            { method: 'session/prompt' },
          ]
        : [{ method: 'session/prompt' }],
    );
  },
);

it.each(['', 'legacy', 'unsupported', 'auth', 'initializeAuth', 'permission'])(
  'detects %s without a prompt and distinguishes authentication from authMethods',
  async (variant) => {
    const f = await fixture(variant);
    const detected = await f.adapter.detect(new AbortController().signal);
    expect(detected).toMatchObject({
      installed: true,
      authenticated: !['auth', 'initializeAuth'].includes(variant),
      status: ['auth', 'initializeAuth'].includes(variant)
        ? 'needsLogin'
        : 'ready',
    });
    if (!variant || variant === 'legacy')
      expect(detected).toMatchObject({
        models: [
          { id: 'one', name: 'Model One' },
          { id: 'two', name: 'Model Two' },
        ],
      });
    if (variant === 'unsupported')
      expect(detected).toMatchObject({ modelsDetectionStatus: 'unsupported' });
    expect(
      (await f.messages()).find((message) => message.method === 'permissionEnv')
        ?.params.value,
    ).toBe('off');
    expect(
      (await f.messages()).some(
        (message) => message.method === 'session/prompt',
      ),
    ).toBe(false);
  },
);

it.each(['populated', 'empty', 'absent'])(
  'never treats authMethods=%s as evidence of authentication',
  async (methods) => {
    const f = await fixture(
      '',
      { signInUnconfirmable: true },
      { ACP_FIXTURE_AUTH_METHODS: methods },
    );
    const result = await f.adapter.detect();
    expect(result).toMatchObject({
      installed: true,
      authenticated: false,
      status: 'failed',
      statusReason: 'signInUnconfirmed',
    });
    expect(result.models).toBeUndefined();
    expect(result.statusDetail).toContain('cannot confirm login');
  },
);

it('uses the reviewed Amp adapter check and recovers after its configuration changes without interpreting its constant authMethods', async () => {
  const spec = {
    signInUnconfirmable: true,
    authenticationCheck: {
      agentName: 'amp-acp',
      versions: ['0.9.0'],
      methodId: 'setup',
      unconfirmedDetail:
        'Native CLI login is unconfirmed. Configure the adapter with amp-acp --setup, then detect again.',
    },
  };
  // Matches upstream v0.9.0 server.ts:157,218: setup is always advertised and authenticate only checks adapter key presence.
  const f = await fixture('', spec, {
    ACP_FIXTURE_AGENT_NAME: 'amp-acp',
    ACP_FIXTURE_AGENT_VERSION: '0.9.0',
    ACP_FIXTURE_AUTH_METHODS: 'setup',
  });
  expect(await f.adapter.detect()).toMatchObject({
    authenticated: false,
    status: 'failed',
    statusReason: 'signInUnconfirmed',
  });
  expect((await f.adapter.detect()).statusDetail).toContain('amp-acp --setup');
  f.session.env.ACP_FIXTURE_AUTH_RESULT = 'configured';
  expect(await f.adapter.detect()).toMatchObject({
    authenticated: true,
    status: 'ready',
  });
  const calls = await f.messages();
  expect(calls.filter((call) => call.method === 'authenticate')).toHaveLength(
    3,
  );
  expect(calls.find((call) => call.method === 'authenticate')?.params).toEqual({
    methodId: 'setup',
  });
  expect(calls.some((call) => call.method === 'session/prompt')).toBe(false);

  const unknown = await fixture('', spec, {
    ACP_FIXTURE_AGENT_NAME: 'amp-acp',
    ACP_FIXTURE_AGENT_VERSION: '99.0.0',
    ACP_FIXTURE_AUTH_RESULT: 'configured',
  });
  expect(await unknown.adapter.detect()).toMatchObject({
    status: 'failed',
    statusReason: 'signInUnconfirmed',
  });
  expect(
    (await unknown.messages()).some((call) => call.method === 'authenticate'),
  ).toBe(false);
});

it.each(['0', '99'])(
  'reports incompatible ACP %s as detection failure, with protocol and tool releases kept separate',
  async (protocol) => {
    const f = await fixture(
      '',
      {},
      {
        ACP_FIXTURE_PROTOCOL_VERSION: protocol,
        ACP_FIXTURE_AGENT_VERSION: '0.9.0',
      },
    );
    const detected = await f.adapter.detect();
    expect(detected).toMatchObject({
      status: 'failed',
      statusReason: 'startFailed',
    });
    expect(detected.statusDetail).toContain(
      `agent selected ${protocol}; this host supports ACP 1`,
    );
    expect(detected.statusDetail).toContain('Reported tool release: 0.9.0');
    expect(detected.statusDetail).toContain(
      'Minimum supported tool release: unknown',
    );
    expect(detected.statusDetail).toContain(
      'Upgrade the tool and its ACP adapter to their latest releases',
    );
  },
);

it('never lists an agent’s non-model options as models when its spec says they are not (amp’s reasoning modes)', async () => {
  const f = await fixture('', { modelsAreNotModels: true });
  const detected = await f.adapter.detect(new AbortController().signal);
  expect(detected).toMatchObject({
    installed: true,
    status: 'ready',
    modelsDetectionStatus: 'unsupported',
  });
  expect(detected.models).toBeUndefined();
});

it('reports a selected missing program without starting anything', async () => {
  const adapter = createAcpAdapter(
    {
      id: 'kimi',
      name: 'Kimi CLI',
      signIn: 'kimi',
      launchers: [{ command: 'missing-acp-fixture', args: [] }],
    },
    { PATH: '' },
  );
  expect(await adapter.detect()).toMatchObject({
    installed: false,
    authenticated: false,
    status: 'notInstalled',
  });
});

/** What the dsh Web settings write: the key under `refs` of `<harness home>/.credentials.yaml`. */
async function saveDshWebKey(
  dshHome: string,
  content = 'version: 1\nrefs:\n  DEEPSEEK_API_KEY: sk-web-secret-value\n',
) {
  await mkdir(dshHome, { recursive: true });
  await writeFile(path.join(dshHome, '.credentials.yaml'), content, {
    mode: 0o600,
  });
}

async function expectNoHandshake(f: Awaited<ReturnType<typeof dshFixture>>) {
  // The fake dsh would answer the handshake with models; none was asked, so none could stand in for a credential.
  expect(existsSync(f.trace)).toBe(false);
}

it.each(['', '   '])(
  'reports dsh as needing login when neither the key variable (%j) nor a saved key exists',
  async (key) => {
    const f = await dshFixture({
      ...(key === '' ? {} : { DEEPSEEK_API_KEY: key }),
    });
    const versionTrace = path.join(f.root, 'version-trace');
    f.env.ACP_FIXTURE_VERSION_TRACE = versionTrace;
    const detected = await f.adapter.detect();
    expect(detected).toMatchObject({
      installed: true,
      authenticated: false,
      status: 'needsLogin',
      statusReason: 'notLoggedIn',
    });
    expect(detected.models).toBeUndefined();
    expect(detected.statusDetail).toContain('dsh Web');
    expect(detected.statusDetail).toContain('--pass-env DEEPSEEK_API_KEY');
    expect(detected.statusDetail).toContain(
      path.join(f.root, '.dsh', '.credentials.yaml'),
    );
    await expectNoHandshake(f);
    await expect(readFile(versionTrace, 'utf8')).rejects.toMatchObject({
      code: 'ENOENT',
    });
  },
);

it.each([
  ['an empty home directory', undefined],
  ['no refs section', 'version: 1\n'],
  ['an empty file', ''],
  ['another key only', 'version: 1\nrefs:\n  OPENAI_API_KEY: sk-other\n'],
  ['a blank value', "version: 1\nrefs:\n  DEEPSEEK_API_KEY: '  '\n"],
])(
  'reports dsh as needing login when the saved credentials hold no DeepSeek key (%s)',
  async (_name, content) => {
    const f = await dshFixture();
    if (content !== undefined)
      await saveDshWebKey(path.join(f.root, '.dsh'), content);
    expect(await f.adapter.detect()).toMatchObject({
      status: 'needsLogin',
      statusReason: 'notLoggedIn',
      authenticated: false,
    });
    await expectNoHandshake(f);
  },
);

it('detects dsh as ready from the key saved in its Web settings, without the key variable', async () => {
  const f = await dshFixture();
  await saveDshWebKey(path.join(f.root, '.dsh'));
  const detected = await f.adapter.detect();
  expect(detected).toMatchObject({
    installed: true,
    authenticated: true,
    status: 'ready',
    version: '0.2.1-rc.5',
    models: [
      { id: 'one', name: 'Model One' },
      { id: 'two', name: 'Model Two' },
    ],
  });
  expect(JSON.stringify(detected)).not.toContain('sk-web-secret-value');
  const methods = (await f.messages()).map(({ method }) => method);
  expect(methods[0]).toBe('initialize');
  expect(methods).not.toContain('session/prompt');
});

it.each([
  ['an absolute path', (root: string) => path.join(root, 'custom-home')],
  ['a path below the home directory', () => '~/custom-home'],
])(
  'reads the saved key from a custom DSH_HOME given as %s',
  async (_name, home) => {
    const f = await dshFixture();
    f.env.DSH_HOME = home(f.root);
    await saveDshWebKey(path.join(f.root, 'custom-home'));
    expect(await f.adapter.detect()).toMatchObject({
      authenticated: true,
      status: 'ready',
    });
  },
);

it('looks only in the DSH_HOME it passes to dsh, not in the default home', async () => {
  const f = await dshFixture();
  await saveDshWebKey(path.join(f.root, '.dsh'));
  f.env.DSH_HOME = path.join(f.root, 'elsewhere');
  const detected = await f.adapter.detect();
  expect(detected).toMatchObject({
    authenticated: false,
    status: 'needsLogin',
    statusReason: 'notLoggedIn',
  });
  expect(detected.statusDetail).toContain(
    path.join(f.root, 'elsewhere', '.credentials.yaml'),
  );
  await expectNoHandshake(f);
});

it('treats a blank DSH_HOME as unset', async () => {
  const f = await dshFixture({ DSH_HOME: '  ' });
  await saveDshWebKey(path.join(f.root, '.dsh'));
  expect(await f.adapter.detect()).toMatchObject({ status: 'ready' });
});

it('keeps the spaces at the end of a DSH_HOME that is not blank', async () => {
  const f = await dshFixture();
  const spaced = path.join(f.root, 'spaced ');
  await saveDshWebKey(spaced);
  f.env.DSH_HOME = spaced;
  expect(await f.adapter.detect()).toMatchObject({ status: 'ready' });
  // The trimmed directory holds no key, and is not the one dsh reads.
  f.env.DSH_HOME = path.join(f.root, 'spaced');
  expect(await f.adapter.detect()).toMatchObject({ status: 'needsLogin' });
});

/** Runs `detect` with the temporary directory moved to `tmp`, where the probe's working directory is created. */
async function detectWithTmpdir<T>(tmp: string, detect: () => Promise<T>) {
  const before = process.env.TMPDIR;
  process.env.TMPDIR = tmp;
  try {
    return await detect();
  } finally {
    if (before === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = before;
  }
}

it('resolves a relative DSH_HOME from the directory dsh is started in', async () => {
  const f = await dshFixture();
  // Deeper than the runner's own directory, so a path climbing out of it never ends up at the same place.
  const tmp = path.join(f.root, ...Array.from({ length: 24 }, () => 't'));
  await mkdir(tmp, { recursive: true });
  f.env.DSH_HOME = '../shared-home';

  // Only the directory next to the probe's working directory holds a key: that is the one dsh reads.
  await saveDshWebKey(path.join(tmp, 'shared-home'));
  expect(await detectWithTmpdir(tmp, () => f.adapter.detect())).toMatchObject({
    authenticated: true,
    status: 'ready',
  });
  await rm(path.join(tmp, 'shared-home'), { recursive: true });
  await rm(f.trace);

  // Only the directory a relative path names from the runner's own directory holds a key: dsh never sees it.
  const keyed = path.join(f.root, 'runner-home');
  await saveDshWebKey(keyed);
  f.env.DSH_HOME = path.relative(process.cwd(), keyed);
  expect(path.resolve(process.cwd(), f.env.DSH_HOME)).toBe(keyed);
  const detected = await detectWithTmpdir(tmp, () => f.adapter.detect());
  expect(detected).toMatchObject({
    authenticated: false,
    status: 'needsLogin',
    statusReason: 'notLoggedIn',
  });
  await expectNoHandshake(f);
});

it('does not read the saved credentials when the key variable is set', async () => {
  const f = await dshFixture({ DEEPSEEK_API_KEY: 'test-key' });
  // A directory at the file's path would fail any read; the variable alone is enough.
  await mkdir(path.join(f.root, '.dsh', '.credentials.yaml'), {
    recursive: true,
  });
  expect(await f.adapter.detect()).toMatchObject({
    authenticated: true,
    status: 'ready',
  });
});

it('tells how to fix a saved credential file the Runner cannot read', async () => {
  const f = await dshFixture();
  const file = path.join(f.root, '.dsh', '.credentials.yaml');
  // Whatever the account (root reads a mode 000 file), a directory in its place is never readable as a file.
  await mkdir(file, { recursive: true });
  const detected = await f.adapter.detect();
  expect(detected).toMatchObject({
    installed: true,
    authenticated: false,
    status: 'failed',
    statusReason: 'startFailed',
  });
  expect(detected.statusDetail).toContain(file);
  expect(detected.statusDetail).toContain('EISDIR');
  expect(detected.statusDetail).toContain('account that saved the key');
  expect(detected.statusDetail).toContain('--pass-env DEEPSEEK_API_KEY');
  await expectNoHandshake(f);
});

it('prints nothing and reports a fixed message when the parser would warn about the key line', async () => {
  const f = await dshFixture();
  // An unknown tag makes the YAML parser warn with the whole source line, secret included.
  await saveDshWebKey(
    path.join(f.root, '.dsh'),
    'refs:\n  DEEPSEEK_API_KEY: !unknown-tag sk-web-secret-value\n',
  );
  const printed: string[] = [];
  const warnings: string[] = [];
  const onWarning = (warning: Error) => warnings.push(warning.message);
  const write = vi
    .spyOn(process.stderr, 'write')
    .mockImplementation((chunk: unknown) => {
      printed.push(String(chunk));
      return true;
    });
  process.on('warning', onWarning);
  let detected;
  try {
    detected = await f.adapter.detect();
    // Node prints a process warning on the next tick.
    await new Promise((resolve) => setTimeout(resolve, 20));
  } finally {
    process.off('warning', onWarning);
    write.mockRestore();
  }
  expect(detected).toMatchObject({
    status: 'failed',
    statusReason: 'startFailed',
  });
  expect(detected.statusDetail).toContain('invalid YAML');
  expect(JSON.stringify(detected)).not.toContain('sk-web-secret-value');
  expect(printed.join('')).not.toContain('sk-web-secret-value');
  expect(warnings).toEqual([]);
  await expectNoHandshake(f);
});

it('refuses a credential file larger than its limit', async () => {
  const f = await dshFixture();
  await saveDshWebKey(
    path.join(f.root, '.dsh'),
    `refs:\n  DEEPSEEK_API_KEY: sk-web-secret-value\n# ${'x'.repeat(1024 * 1024)}\n`,
  );
  const detected = await f.adapter.detect();
  expect(detected).toMatchObject({
    status: 'failed',
    statusReason: 'startFailed',
  });
  expect(detected.statusDetail).toContain('too large');
  await expectNoHandshake(f);
});

it('reports an invalid credential file without quoting its content', async () => {
  const f = await dshFixture();
  await saveDshWebKey(
    path.join(f.root, '.dsh'),
    'refs:\n  DEEPSEEK_API_KEY: sk-web-secret-value\n  - broken: [\n',
  );
  const detected = await f.adapter.detect();
  expect(detected).toMatchObject({
    authenticated: false,
    status: 'failed',
    statusReason: 'startFailed',
  });
  expect(detected.statusDetail).toContain('not valid');
  expect(JSON.stringify(detected)).not.toContain('sk-web-secret-value');
  await expectNoHandshake(f);
});

it('detects dsh only with the passed key and prefers the CLI prerelease version to ACP metadata', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'runner-dsh-version-'));
  roots.push(root);
  const versionTrace = path.join(root, 'version-trace');
  const f = await dshFixture({
    DEEPSEEK_API_KEY: 'test-key',
    ACP_FIXTURE_VERSION: 'dsh 0.2.1-rc.5',
    ACP_FIXTURE_VERSION_TRACE: versionTrace,
    ACP_FIXTURE_AGENT_VERSION: '0.0.1',
  });
  expect(await f.adapter.detect()).toMatchObject({
    installed: true,
    authenticated: true,
    status: 'ready',
    version: '0.2.1-rc.5',
    models: [
      { id: 'one', name: 'Model One' },
      { id: 'two', name: 'Model Two' },
    ],
  });
  expect(await readFile(versionTrace, 'utf8')).toBe('--version\n');
  const messages = await f.messages();
  expect(messages.some(({ method }) => method === 'session/prompt')).toBe(
    false,
  );
  expect(messages[0]?.method).toBe('initialize');
  expect(
    messages.find(({ method }) => method === 'permissionEnv')?.params.value,
  ).toBe('off');
});

it('omits dsh version when the CLI version command fails', async () => {
  const f = await dshFixture({
    DEEPSEEK_API_KEY: 'test-key',
    ACP_FIXTURE_VERSION_FAIL: '1',
    ACP_FIXTURE_AGENT_VERSION: '0.0.1',
  });
  const detected = await f.adapter.detect();
  expect(detected.status).toBe('ready');
  expect(detected.version).toBeUndefined();
});

it('starts dsh with the full-access permission environment', async () => {
  const f = await dshFixture({ DEEPSEEK_API_KEY: 'test-key' });
  const handle = f.adapter.start(f.session);
  for await (const _event of handle.events) {
    // Drain the fixture session.
  }
  expect(await handle.result).toMatchObject({ exit: 'completed' });
  expect(
    (await f.messages()).find(({ method }) => method === 'permissionEnv')
      ?.params.value,
  ).toBe('danger-full-access');
});

it.each(['', 'legacy', 'resume', 'unsupported', 'usage'])(
  'runs %s in the task directory, applies the model and suppresses load replay',
  async (variant) => {
    const commandCode = acpSpec('command-code')!;
    const f =
      variant === '' || variant === 'resume'
        ? await fixture(
            variant,
            { id: commandCode.id, modes: commandCode.modes, allowAll: false },
            { ACP_FIXTURE_AGENT_NAME: commandCode.name },
          )
        : await fixture(variant);
    const handle = f.adapter.start({
      ...f.session,
      resumeSessionId: 'fixture-session',
      ...(variant === 'unsupported' ? {} : { model: 'two' }),
    });
    const events: AdapterEvent[] = [];
    for await (const event of handle.events) events.push(event);
    expect(await handle.result).toMatchObject({
      exit: 'completed',
      sessionId: 'fixture-session',
      usage:
        variant === 'usage'
          ? [{ tool: 'gemini', model: 'two', inputTokens: 5, outputTokens: 3 }]
          : [],
    });
    const transcript = JSON.stringify(events);
    expect(transcript).toContain('Task instructions');
    expect(transcript).toContain('Task input');
    expect(transcript).toContain(
      `cwd=${f.root} model=${variant === 'unsupported' ? 'one' : 'two'}`,
    );
    expect(transcript).not.toContain('REPLAY MUST NOT APPEAR');
    expect(events.filter((event) => event.type === 'toolUse')).toMatchObject([
      {
        tool: 'Read',
        input: { kind: 'read', title: 'Read', path: 'test' },
        meta: { toolUseId: 'tool-1' },
      },
    ]);
    expect(events.filter((event) => event.type === 'toolResult')).toHaveLength(
      1,
    );
    expect(await handle.steer('later')).toBe(false);
    const methods = (await f.messages()).map((message) => message.method);
    expect(methods).toContain(
      variant === 'resume' ? 'session/resume' : 'session/load',
    );
    if (variant === 'unsupported')
      expect(methods).not.toContain('session/set_model');
  },
);

it('reports late ACP tool details using the original call id', async () => {
  const f = await fixture('late-tool-details');
  const handle = f.adapter.start(f.session);
  const steps: AdapterEvent[] = [];
  for await (const event of handle.events) {
    if (event.type === 'toolUse' || event.type === 'toolResult')
      steps.push(event);
  }
  expect(await handle.result).toMatchObject({ exit: 'completed' });
  const meta = { toolUseId: 'tool-1' };
  const details = {
    kind: 'read',
    locations: [{ path: '/work/example.txt', line: 2 }],
    offset: 2,
  };
  expect(steps).toMatchObject([
    {
      type: 'toolUse',
      tool: 'Opening file',
      input: { title: 'Opening file', offset: 2 },
      meta,
    },
    {
      type: 'toolUse',
      tool: 'Opening file',
      input: { ...details, title: 'Opening file' },
      meta,
    },
    {
      type: 'toolUse',
      tool: 'Read example.txt',
      input: { ...details, title: 'Read example.txt' },
      meta,
    },
    {
      type: 'toolResult',
      tool: 'Read example.txt',
      output: 'read result',
      meta: { ...meta, isError: false },
    },
  ]);
});

it.each([
  ['misapply', 'modelUnavailable'],
  ['network', 'toolProcess'],
  ['modelSwitchRejected', 'modelUnavailable'],
  ['modelServiceOutage', 'toolNetwork'],
  ['auth', 'toolAuth'],
  ['promptAuth', 'toolAuth'],
])(
  'stops %s without a silent model or session fallback',
  async (variant, reason) => {
    const f = await fixture(variant);
    const handle = f.adapter.start({
      ...f.session,
      model: 'two',
      ...(variant === 'network' ? { resumeSessionId: 'previous' } : {}),
    });
    expect(await handle.result).toMatchObject({
      exit: 'error',
      error: { reason },
    });
    const methods = (await f.messages()).map((message) => message.method);
    if (variant !== 'promptAuth')
      expect(methods).not.toContain('session/prompt');
    if (variant === 'network') expect(methods).not.toContain('session/new');
  },
);

it('keeps the tool’s own words on a run failure instead of a one-size-fits-all placeholder', async () => {
  const f = await fixture('network');
  const handle = f.adapter.start({
    ...f.session,
    model: 'two',
    resumeSessionId: 'previous',
  });
  const result = await handle.result;
  expect(result.error?.message).toContain('Fixture error');
  expect(result.error?.message).not.toBe(
    'The ACP agent could not complete the request.',
  );
});

it('keeps the tool’s own words alongside the fixed sign-in instruction when a run fails on auth', async () => {
  const f = await fixture('auth');
  const handle = f.adapter.start({ ...f.session, model: 'two' });
  const result = await handle.result;
  expect(result.error?.reason).toBe('toolAuth');
  // Both the actionable instruction (what to run, and where) and the tool's own raw detail must survive.
  expect(result.error?.message).toContain('Run');
  expect(result.error?.message).toContain('then detect again');
  expect(result.error?.message).toContain('Fixture error');
});

it.each(['raw-command', 'title-only'])(
  'reports a long ACP command with %s input and continues streaming',
  async (variant) => {
    const command = `echo '${'界💡'.repeat(100)}'`;
    const f = await fixture(variant, {}, { ACP_FIXTURE_LONG_COMMAND: command });
    const received: RunEvent[] = [];
    const client = new ApiClient({
      server: 'http://fixture.test',
      headers: {},
      fetch: async (_url, request) => {
        const parsed = EventsRequestSchema.safeParse(
          JSON.parse(String(request?.body)),
        );
        if (!parsed.success)
          return Response.json({ error: 'Invalid events' }, { status: 400 });
        received.push(...parsed.data.events);
        return Response.json({ data: {} });
      },
    });
    const spool = EventSpool.open({
      runsDir: f.root,
      runId: 'long-command',
      client,
      firstSeq: 1,
    });
    const handle = f.adapter.start(f.session);
    for await (const event of handle.events) {
      spool.push(event);
      if (event.type === 'toolUse') await spool.flush();
    }
    expect(await handle.result).toMatchObject({ exit: 'completed' });
    expect(await spool.drain(1_000)).toBe(true);
    const use = received.find((event) => event.type === 'toolUse');
    const result = received.find((event) => event.type === 'toolResult');
    expect(use?.tool?.length).toBeLessThanOrEqual(MAX_EVENT_TOOL_LENGTH);
    expect(result?.tool).toBe(use?.tool);
    expect(use?.input).toEqual({
      kind: 'execute',
      title: command,
      ...(variant === 'raw-command' ? { command } : {}),
    });
    expect(received.at(-1)?.content).toBe('continued after the command');
  },
);

it('merges a turn’s small consecutive text chunks into about one event instead of one per chunk', async () => {
  const f = await fixture('chunky');
  const handle = f.adapter.start(f.session);
  const events: AdapterEvent[] = [];
  for await (const event of handle.events) events.push(event);
  await handle.result;
  const text = events.filter((event) => event.type === 'text');
  expect(text.length).toBeLessThan(5);
  expect(text.map((event) => event.content).join('')).toBe(
    Array.from({ length: 30 }, (_, i) => `chunk-${i} `).join(''),
  );
});

const say = (text: string, sessionUpdate = 'agent_message_chunk') => ({
  sessionUpdate,
  content: { type: 'text', text },
});
const step = (toolCallId: string, status = 'completed') => ({
  sessionUpdate: 'tool_call',
  toolCallId,
  title: 'Read',
  status,
});
const think = say('Checking.', 'agent_thought_chunk');

it.each([
  [
    'a heading',
    [say('Looking.'), step('1'), say('## Sa'), say('les\n\nDone.')],
    'Looking.\n\n## Sales\n\nDone.',
  ],
  [
    'a table',
    [say('Looking.'), think, say('| A |\n| - |\n'), say('| 1 |')],
    'Looking.\n\n| A |\n| - |\n| 1 |',
  ],
  [
    'a list',
    [
      say('Looking.'),
      { sessionUpdate: 'plan', entries: [] },
      step('1'),
      say('- one\n'),
      say('- two'),
    ],
    'Looking.\n\n- one\n- two',
  ],
  [
    'text that already has line breaks',
    [say('One.\n'), step('1'), say('\nTwo.\n\n'), step('2'), say('Three.')],
    'One.\n\nTwo.\n\nThree.',
  ],
  [
    'a sentence interrupted by reports that are not steps',
    [
      think,
      step('1', 'in_progress'),
      say('The to'),
      { sessionUpdate: 'usage_update', used: 1, size: 10 },
      say('tal is '),
      {
        sessionUpdate: 'tool_call_update',
        toolCallId: '1',
        status: 'completed',
      },
      say('12.'),
      step('2'),
    ],
    'The total is 12.',
  ],
])(
  'separates passages in the summary only where a step came between them: %s',
  async (_name, updates, summary) => {
    const f = await fixture(
      '',
      {},
      { ACP_FIXTURE_UPDATES: JSON.stringify(updates) },
    );
    const handle = f.adapter.start({ ...f.session, outputBlocks: true });
    const events: AdapterEvent[] = [];
    for await (const event of handle.events) events.push(event);
    expect(await handle.result).toMatchObject({ exit: 'completed', summary });
    // The streamed text itself is untouched.
    expect(
      events
        .filter((e) => e.type === 'text' && e.meta?.output?.phase === 'end')
        .map((e) => e.content)
        .join(''),
    ).toBe(
      updates
        .flatMap((u) =>
          'content' in u && u.sessionUpdate === 'agent_message_chunk'
            ? [u.content.text]
            : [],
        )
        .join(''),
    );
  },
);

it.each([false, true])(
  'cancels a running turn before reaping its process (outputBlocks=%s)',
  async (outputBlocks) => {
    const f = await fixture('hang');
    const handle = f.adapter.start({ ...f.session, outputBlocks });
    const events: AdapterEvent[] = [];
    for await (const event of handle.events) {
      events.push(event);
      if (
        event.type === 'text' &&
        (!outputBlocks || event.meta?.output?.phase === 'delta')
      )
        await handle.stop();
    }
    expect(await handle.result).toMatchObject({ exit: 'aborted' });
    if (outputBlocks)
      expect(
        events.find((e) => e.type === 'text' && e.meta?.output?.phase === 'end')
          ?.content,
      ).toBe('running');
    expect((await f.messages()).map((message) => message.method)).toContain(
      'session/cancel',
    );
  },
);

it('declines permissions during detection', async () => {
  const f = await fixture('permission');
  expect(await f.adapter.detect()).toMatchObject({ authenticated: true });
  const trace = (await readFile(f.trace, 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  expect(
    trace.find((message) => message.id === 'permission-1').result.outcome,
  ).toEqual({ outcome: 'cancelled' });
});

it('aborts detection while the agent ignores session creation', async () => {
  const f = await fixture('hangOpen');
  const controller = new AbortController();
  const detected = f.adapter.detect(controller.signal);
  const { waitFor } = await import('../fake-server.ts');
  await waitFor(
    () =>
      existsSync(f.trace) &&
      readFileSync(f.trace, 'utf8').includes('session/new'),
    3_000,
    'inspection session request',
  );
  controller.abort();
  expect(await detected).toMatchObject({
    status: 'failed',
    authenticated: false,
  });
  expect(
    (await f.messages()).some((message) => message.method === 'session/prompt'),
  ).toBe(false);
});

it('detects behind the same host CLI guard a run gets, not the bare host PATH', async () => {
  // A fake `gh` that always succeeds unwrapped, standing in for a signed-in host login a guard must hide from
  // detection: if detection ever sees the host's raw PATH, the fixture's `gh auth token` call below succeeds and
  // the bug (Copilot-style tools reporting ready from host credentials) goes undetected.
  const root = await mkdtemp(path.join(os.tmpdir(), 'runner-acp-guard-'));
  roots.push(root);
  const hostBin = path.join(root, 'host-bin');
  await import('node:fs/promises').then((fs) => fs.mkdir(hostBin));
  const gh = path.join(hostBin, 'gh');
  await writeFile(gh, '#!/bin/sh\necho "host-token"\n');
  await chmod(gh, 0o755);
  const trace = path.join(root, 'trace');
  const env = {
    PATH: `${hostBin}${path.delimiter}${process.env.PATH}`,
    HOME: root,
    ACP_FIXTURE_VARIANT: 'hostCliCheck',
    ACP_FIXTURE_TRACE: trace,
  };
  const spec = {
    id: 'copilot',
    name: 'GitHub Copilot',
    launchers: [
      {
        command: path.basename(process.execPath),
        dirs: [path.dirname(process.execPath)],
        args: [path.resolve(import.meta.dirname, '../fixtures/acp-agent.mjs')],
      },
    ],
    signIn: 'gh',
    allowAll: true,
  };
  const adapter = createAcpAdapter(spec, env);
  await adapter.detect(new AbortController().signal);
  const messages = (await readFile(trace, 'utf8'))
    .trim()
    .split('\n')
    .map(
      (line) =>
        JSON.parse(line) as { method: string; params: Record<string, unknown> },
    );
  expect(
    messages.find((message) => message.method === 'hostCliCheck')?.params,
  ).toEqual({ ghRefused: true });
});

it('retains canonical ACP blocks behind the conversation flag', async () => {
  const f = await fixture();
  const handle = f.adapter.start({ ...f.session, outputBlocks: true });
  const events: AdapterEvent[] = [];
  for await (const event of handle.events) events.push(event);
  expect((await handle.result).exit).toBe('completed');
  for (const type of ['text', 'thinking']) {
    const deltas = events
      .filter((e) => e.type === type && e.meta?.output?.phase === 'delta')
      .map((e) => e.content)
      .join('');
    const snapshots = events
      .filter((e) => e.type === type && e.meta?.output?.phase === 'end')
      .map((e) => e.content)
      .join('');
    expect(snapshots).toBe(deltas);
  }
  expect(events.some((e) => e.meta?.output?.phase === 'end' && e.content)).toBe(
    true,
  );
});

it.each(['max_tokens', 'refusal', 'cancelled', 'crash'])(
  'retains ACP partial snapshots on %s except process failure',
  async (variant) => {
    const f = await fixture(variant);
    const handle = f.adapter.start({ ...f.session, outputBlocks: true });
    const events: AdapterEvent[] = [];
    for await (const event of handle.events) events.push(event);
    await handle.result;
    const ends = events.filter(
      (e) => e.type === 'text' && e.meta?.output?.phase === 'end',
    );
    expect(ends).toHaveLength(1);
    expect(ends[0].content).toBe(
      variant === 'crash' ? undefined : 'Partial safe answer.',
    );
  },
);

it.each([
  [429, 'Quota exceeded', 'toolQuota'],
  [-32603, 'Your quota has been exhausted', 'toolQuota'],
  [429, 'Usage limit reached', 'toolQuota'],
  [-32603, 'insufficient credit balance', 'toolQuota'],
  [429, 'Rate limit exceeded. Try again later.', 'toolRateLimit'],
  [429, 'Service error', 'toolRateLimit'],
  [-32603, 'RESOURCE_EXHAUSTED', 'toolRateLimit'],
  [-32603, 'Resource has been exhausted', 'toolRateLimit'],
  [-32603, 'No capacity available for model gemini-4-neon', 'toolRateLimit'],
  [429, 'RESOURCE_EXHAUSTED: Requests per day exceeded', 'toolQuota'],
  [
    429,
    'RESOURCE_EXHAUSTED: requests per minute quota exceeded',
    'toolRateLimit',
  ],
  [503, 'upstream unavailable', 'toolNetwork'],
  [-32603, 'Connection closed', 'toolNetwork'],
  [401, 'Sign in', 'toolAuth'],
  [403, 'model not found', 'modelUnavailable'],
])('classifies ACP request errors (%s %s)', async (code, message, reason) => {
  const f = await fixture(
    '',
    {},
    { ACP_FIXTURE_ERROR: JSON.stringify({ code, message }) },
  );
  const handle = f.adapter.start(f.session);
  expect(await handle.result).toMatchObject({
    exit: 'error',
    error: { reason },
  });
  const events: AdapterEvent[] = [];
  for await (const event of handle.events) events.push(event);
  expect(events.some((event) => event.meta?.quota)).toBe(
    reason === 'toolQuota',
  );
});

it.each([
  ['gemini', undefined, 'toolRateLimit'],
  ['antigravity', undefined, 'toolRateLimit'],
  ['gemini', 'No capacity available for model gemini-4-neon', 'toolRateLimit'],
  [
    'antigravity',
    'No capacity available for model gemini-4-neon',
    'toolRateLimit',
  ],
  ['gemini', 'Quota exhausted', 'toolQuota'],
  ['antigravity', 'Quota exhausted', 'toolQuota'],
])(
  'classifies structured %s service errors (%s) without reading the prompt',
  async (id, message, reason) => {
    const f = await fixture(
      '',
      { id },
      {
        ACP_FIXTURE_TURNS: '[]',
        ACP_FIXTURE_ERROR: JSON.stringify({
          code: -32603,
          message: 'Service error',
          data: {
            error: { code: 429, status: 'RESOURCE_EXHAUSTED', message },
            prompt: 'HTTP 503 or quota exhausted',
          },
        }),
      },
    );
    const execute = vi.fn<detection.DetectExecFn>(async () => ({
      code: 0,
      stdout: JSON.stringify({
        command: {
          data: {
            groups: [
              {
                name: 'Gemini Models',
                buckets: [{ window: '5h', remaining_fraction: 0.5 }],
              },
            ],
          },
        },
      }),
    }));
    using probe = vi.spyOn(detection, 'detectExec').mockReturnValue(execute);
    const handle = f.adapter.start({ ...f.session, model: 'gemini-4-neon' });
    const events: AdapterEvent[] = [];
    for await (const event of handle.events) events.push(event);
    expect((await handle.result).error?.reason).toBe(reason);
    const quota = events.find((event) => event.meta?.quota)?.meta?.quota;
    if (reason === 'toolRateLimit') {
      expect(probe).not.toHaveBeenCalled();
      expect(quota).toBeUndefined();
    } else {
      expect(quota).toMatchObject({
        windows: [
          ...(id === 'antigravity'
            ? [{ window: 'five_hour', usedPercent: 50, exhausted: false }]
            : []),
          { window: 'account', exhausted: true },
        ],
      });
    }
  },
);

const steps = JSON.stringify([
  {
    inputTokens: 9187,
    outputTokens: 21,
    cachedReadTokens: 0,
    cachedWriteTokens: 0,
    thoughtTokens: 19,
    totalTokens: 9208,
  },
  { inputTokens: 'bad', outputTokens: 10 },
  {
    inputTokens: 10,
    outputTokens: 4,
    cachedReadTokens: 3,
    cachedWriteTokens: 1,
    thoughtTokens: 2,
    totalTokens: 14,
  },
]);
it.each([
  ['quota', 'error', 'ok'],
  ['usageWarning', 'error', 'ok'],
  ['notice', 'error', 'ok'],
  ['explanation', 'completed', 'ok'],
  ['quota', 'error', 'timeout'],
  ['quota', 'error', 'invalid'],
  ['usage', 'completed', 'timeout'],
  ['usage', 'completed', 'ok'],
  ['hang', 'aborted', 'skip'],
  ['crash', 'error', 'skip'],
])(
  'retains Antigravity usage on %s with %s result and %s quota query',
  async (variant, exit, query) => {
    const f = await fixture(
      variant,
      { id: 'antigravity' },
      { ACP_FIXTURE_TURNS: steps },
    );
    const execute = vi.fn<detection.DetectExecFn>(async () => {
      if (query === 'timeout')
        throw new DOMException('Timed out', 'TimeoutError');
      return {
        code: 0,
        stdout:
          query === 'invalid'
            ? '{'
            : JSON.stringify({
                command: {
                  data: {
                    groups: [
                      {
                        name: 'Gemini Models',
                        buckets: [
                          {
                            window: '5h',
                            remaining_fraction: exit === 'completed' ? 0.5 : 0,
                            reset_time: '2030-12-21T06:18:27Z',
                          },
                        ],
                      },
                    ],
                  },
                },
              }),
      };
    });
    using probe = vi.spyOn(detection, 'detectExec').mockReturnValue(execute);
    const control = new AbortController();
    const handle = f.adapter.start({
      ...f.session,
      model: 'gemini-4-neon',
      abort: control.signal,
    });
    const events: AdapterEvent[] = [];
    for await (const event of handle.events) {
      events.push(event);
      if (
        variant === 'hang' &&
        event.content === 'context' &&
        events.filter((e) => e.content === 'context').length === 3
      )
        control.abort();
    }
    const usage = [
      {
        tool: 'antigravity',
        model: 'gemini-4-neon',
        ...(variant === 'usage'
          ? { inputTokens: 5, outputTokens: 3 }
          : {
              inputTokens: 9197,
              outputTokens: 25,
              cacheReadTokens: 3,
              cacheWriteTokens: 1,
              reasoningTokens: 21,
            }),
      },
    ];
    const result = await handle.result;
    expect(result.exit).toBe(exit);
    expect(result.usage).toEqual(usage);
    expect(
      events.filter((e) => e.type === 'usage').map((e) => e.meta?.usage),
    ).toEqual([usage]);
    expect(execute).toHaveBeenCalledTimes(query === 'skip' ? 0 : 1);
    if (query === 'skip') return;
    expect(probe).toHaveBeenCalledWith(f.env);
    expect(execute.mock.calls[0][1]).toEqual(['usage', '--json']);
    expect(execute.mock.calls[0][2]?.signal).toBeDefined();
    if (exit === 'error') expect(result.error?.reason).toBe('toolQuota');
    const reports = events
      .filter((e) => e.content === 'quota')
      .map((e) => e.meta?.quota);
    if (query !== 'ok' && exit === 'completed') expect(reports).toEqual([]);
    else
      expect(reports).toEqual([
        {
          windows: [
            {
              scope: 'provider',
              target: 'gemini',
              exhausted: exit === 'error',
              ...(query === 'ok'
                ? {
                    window: 'five_hour',
                    usedPercent: exit === 'error' ? 100 : 50,
                    resetsAt: '2030-12-21T06:18:27.000Z',
                  }
                : { window: 'account', resetsAt: null }),
            },
          ],
        },
      ]);
  },
);
