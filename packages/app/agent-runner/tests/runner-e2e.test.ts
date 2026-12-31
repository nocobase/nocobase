import { runTempName, runTempRoot } from '../src/core/run-temp.ts';
import { execFileSync } from 'node:child_process';
// The runner end to end: the real daemon, its worker processes and the echo adapter against the in-memory server.
import {
  existsSync,
  chmodSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { runLogPath, runnerPaths } from '../src/lib/home.ts';
import { spoolPaths } from '../src/core/events.ts';
import ConfigSet from '../src/commands/config/set.ts';
import { localCommand } from './command-fixture.ts';
import { readRecords } from '../src/core/supervisor.ts';
import {
  PROTOCOL_VERSION,
  RUNNER_ROUTES,
  routePath,
} from '../src/protocol/index.ts';
import { FakeServer, waitFor } from './fake-server.ts';
import {
  cli,
  cliEnv,
  FAST_TIMINGS,
  git,
  groupAlive,
  makeRemote,
  makeRemoteTemplate,
  registerRunner,
  removeDir,
  startDaemon,
  stopDaemon,
  tempDir,
  workRootOf,
  writeFakeCli,
  type Daemon,
} from './helpers.ts';

const COMMIT =
  'git -c user.name=Agent -c user.email=agent@example.com -c commit.gpgsign=false';

describe('runner end to end', () => {
  let server: FakeServer;
  let home: string;
  let scratch: string;
  let env: NodeJS.ProcessEnv;
  let fakeCli: string;
  const daemons: Daemon[] = [];
  const workDirOf = (key: string) => {
    const found = [...server.runs.values()].findLast(
      (run) =>
        run.payload.subject.key === key && run.start?.workDir !== undefined,
    );
    return (
      found?.start?.workDir ?? path.join(workRootOf(home), 'test-app', key)
    );
  };

  beforeEach(async () => {
    server = new FakeServer();
    await server.listen();
    home = tempDir('nocobase-runner-home-');
    scratch = tempDir('nocobase-runner-scratch-');
    env = cliEnv(home, {
      NOCOBASE_RUNNER_LEAK_CHECK: 'should-not-leak',
      UNLISTED_SECRET: 'should-not-leak',
    });
    fakeCli = writeFakeCli(scratch);
  });

  afterEach(async () => {
    for (const daemon of daemons.splice(0)) await stopDaemon(daemon);
    await server.close();
    removeDir(home);
    removeDir(workRootOf(home));
    removeDir(scratch);
  });

  let remoteTemplate: string | undefined;
  function createRemote() {
    if (!remoteTemplate) {
      remoteTemplate = tempDir('runner-e2e-template-');
      makeRemoteTemplate(remoteTemplate);
    }
    return makeRemote(scratch, 'origin-repo', remoteTemplate);
  }
  afterAll(() => {
    if (remoteTemplate) removeDir(remoteTemplate);
  });

  const seedRunner = () => server.seedRunner(home, { appcli: fakeCli });
  const daemon = async (): Promise<Daemon> => {
    if (server.runners.size === 0) await seedRunner();
    const started = startDaemon(env);
    daemons.push(started);
    return started;
  };

  it('原生执行机在心跳后异步上传诊断，继续认领并由独立工作进程写 JSON 日志', async () => {
    const paths = runnerPaths(home);
    const date = new Date().toISOString().slice(0, 10);
    mkdirSync(paths.logsDir, { recursive: true });
    writeFileSync(
      path.join(paths.logsDir, `runner.${date}.000000.log`),
      JSON.stringify({
        time: new Date().toISOString(),
        level: 'info',
        msg: 'api_key=fixture-sensitive-value',
      }) + '\n',
    );
    const run = server.enqueue({ workspace: { dirs: [], env: [] } });
    server.diagnostics = {
      requestId: '7e53ca48-1bd0-4343-b027-b5d81bdb7d43',
      window: {
        since: `${date}T00:00:00Z`,
        until: new Date(
          Date.parse(`${date}T00:00:00Z`) + 86400000,
        ).toISOString(),
        runIds: [],
      },
      maxBytes: 131072,
      expiresAt: new Date(Date.now() + 45000).toISOString(),
    };
    await daemon();
    await waitFor(
      () => server.diagnosticsUploads.length === 1,
      undefined,
      'diagnostics upload',
    );
    await waitFor(
      () => run.status === 'completed',
      undefined,
      'worker completion',
    );
    expect(JSON.stringify(server.diagnosticsUploads)).toContain(
      'fixture-sensitive-value',
    );
    const log = path.join(
      paths.logsDir,
      'runs',
      date,
      `${run.payload.run.id}.log`,
    );
    const records = readFileSync(log, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    const raw = path.join(
      paths.logsDir,
      'runs',
      date,
      run.payload.run.id + '.stderr',
    );
    await waitFor(
      () => !existsSync(raw),
      undefined,
      'empty crash sidecar removed',
    );
    expect(records.length).toBeGreaterThan(0);
    expect(
      records.every(
        (entry) =>
          entry.time &&
          entry.runId === run.payload.run.id &&
          typeof entry.msg === 'string',
      ),
    ).toBe(true);
    expect(
      [...server.runners.values()][0].heartbeats.at(-1)?.features,
    ).toContain('diagnostics');
  });

  it('工作进程导入前失败和直接写 fd 的输出仍可收集', async () => {
    const preload = path.join(scratch, 'worker-import-failure.mjs');
    writeFileSync(
      preload,
      "import { writeSync } from 'node:fs'; if (process.argv.some((arg) => arg.startsWith('--nocobase-runner-run='))) { writeSync(1, 'native-stdout-fixture\\n'); writeSync(2, 'native-stderr-fixture api_key=fixture-sensitive-value\\n'); await import('./missing-worker-import-fixture.mjs'); }",
    );
    env.NODE_OPTIONS = [env.NODE_OPTIONS, `--import=${preload}`]
      .filter(Boolean)
      .join(' ');
    const run = server.enqueue({ workspace: { dirs: [], env: [] } });
    await daemon();
    await waitFor(
      () => run.status === 'failed',
      undefined,
      'worker import failure',
    );
    const paths = runnerPaths(home);
    const date = new Date().toISOString().slice(0, 10);
    const raw = path.join(
      paths.logsDir,
      'runs',
      date,
      `${run.payload.run.id}.stderr`,
    );
    const native = readFileSync(raw, 'utf8');
    expect(native).toContain('native-stdout-fixture');
    expect(native).toContain('missing-worker-import-fixture');
    let output = '';
    const { diagnosticsRecords } = await import('../src/core/diagnostics.ts');
    for await (const line of diagnosticsRecords(
      paths,
      {
        requestId: '7e53ca48-1bd0-4343-b027-b5d81bdb7d43',
        window: {
          since: `${date}T00:00:00Z`,
          until: new Date(Date.parse(date) + 86400000).toISOString(),
          runIds: [run.payload.run.id],
        },
        maxBytes: 131072,
        expiresAt: new Date(Date.now() + 45000).toISOString(),
      },
      { version: 'fixture', tools: [] },
    ))
      output += line;
    expect(output).toContain('native-stdout-fixture');
    expect(output).toContain('native-stderr-fixture');
    expect(output).toContain('missing-worker-import-fixture');
    expect(output).toContain('fixture-sensitive-value');
  });

  it('registers with features and tools, and heartbeats', async () => {
    await registerRunner(server.url, env, ['--cli', `appcli=${fakeCli}`]);
    const runner = [...server.runners.values()][0];
    expect(runner?.register).toMatchObject({
      name: 'test-runner',
      protocolVersion: PROTOCOL_VERSION,
    });
    expect(runner?.register).not.toHaveProperty('labels');
    expect(runner?.register.features).toEqual(
      expect.arrayContaining([
        'workspaceKey',
        'input',
        'checkout',
        'directories',
        'secrets',
        'skills',
        'steer',
      ]),
    );
    expect(runner?.register.tools).toEqual([]);
    // The key is in the runner's own directory, private, and apart from the registration.
    const keyFile = path.join(home, 'credentials', 'test-app.json');
    expect(statSync(keyFile).mode & 0o777).toBe(0o600);
    expect(statSync(path.dirname(keyFile)).mode & 0o777).toBe(0o700);
    expect(statSync(home).mode & 0o777).toBe(0o700);
    expect(readFileSync(keyFile, 'utf8')).toContain('runner-key-runner-1');
    expect(
      readFileSync(path.join(home, 'apps', 'test-app.json'), 'utf8'),
    ).not.toContain('runner-key');
    await daemon();
    await waitFor(() => server.lastHeartbeat(), 10_000, 'a heartbeat');
    await waitFor(
      () => server.lastHeartbeat()?.load.capacitySource === 'online',
      10_000,
      'capacity confirmation',
    );
    expect(server.lastHeartbeat()?.load).toEqual({
      slots: 1,
      free: 1,
      capacitySource: 'online',
    });
  });

  it('reports the installed Pi model table on a later heartbeat while continuing to claim', async () => {
    const toolDir = path.join(scratch, 'tools');
    mkdirSync(toolDir);
    const pi = path.join(toolDir, 'pi');
    writeFileSync(
      pi,
      '#!/bin/sh\nif [ "$1" = "--version" ]; then echo "0.99.2"; else printf "provider model context max-out thinking images\\nopenai gpt-6-sol 200K 64K yes yes\\n"; fi\n',
    );
    chmodSync(pi, 0o755);
    const realEnv = {
      ...env,
      NOCOBASE_RUNNER_ADAPTER: '',
      PATH: toolDir,
      HOME: home,
    };
    await seedRunner();
    const started = startDaemon(realEnv);
    daemons.push(started);
    await waitFor(
      () =>
        server
          .lastHeartbeat()
          ?.tools.some(
            (tool) =>
              tool.kind === 'pi' && tool.modelsDetectionStatus === 'detected',
          ),
      10_000,
      'Pi model capabilities',
    );
    expect(
      server.lastHeartbeat()?.tools.find((tool) => tool.kind === 'pi')?.models,
    ).toEqual([{ id: 'openai/gpt-6-sol' }]);
    await waitFor(
      () => ([...server.runners.values()][0]?.claims ?? 0) > 0,
      10_000,
      'claims during capability detection',
    );
  });

  it('runs a read-only step in the fixed directory without publishing or discarding its state', async () => {
    const remote = createRemote();
    // The run writing the subject's code holds its work directory.
    const held = `${workDirOf('PM-8')}.lock`;
    mkdirSync(held, { recursive: true });
    writeFileSync(path.join(held, 'owner'), String(process.pid));
    const run = server.enqueue({
      subject: { key: 'PM-8', url: 'http://app.test/PM-8' },
      workspace: {
        dirs: [
          {
            kind: 'repo',
            url: remote,
            defaultBranch: 'main',
            branch: 'agent/PM-8',
            path: 'app',
          },
        ],
        env: [],
        readOnly: true,
      },
      prompt: {
        system: 'System rules.',
        session: 'fresh',
        turn: [
          'write review.txt looks fine',
          `bash ${COMMIT} add review.txt && ${COMMIT} commit -q -m stray`,
          'say reviewed',
        ].join('\n'),
      },
    });
    await daemon();
    await waitFor(
      () => run.status === 'completed' || run.status === 'failed',
      20_000,
      'the run to end',
    );
    expect(run.fail).toBeUndefined();
    expect(run.status).toBe('completed');
    expect(String(run.start?.workDir)).toContain(`${path.sep}PM-8.task`);
    expect(existsSync(String(run.start?.workDir))).toBe(true);
    expect(run.complete?.repos?.[0]).toMatchObject({
      branch: 'agent/PM-8',
      pushed: false,
    });
    const bare = remote.replace('file://', '');
    expect(() =>
      git(['rev-parse', '--verify', '-q', 'refs/heads/agent/PM-8'], bare),
    ).toThrow();
  });

  it('claims, streams events and observes an explicit agent push', async () => {
    const remote = createRemote();
    await daemon();
    // The production server dispatches only after the runner reports an authenticated tool.
    await waitFor(
      () =>
        server
          .lastHeartbeat()
          ?.tools.some(
            (tool) =>
              tool.kind === 'claude' &&
              tool.authenticated &&
              tool.version === 'echo',
          ),
      10_000,
      'cached Claude capabilities',
    );
    const run = server.enqueue({
      subject: { key: 'PM-7', url: 'http://app.test/PM-7' },
      workspace: {
        dirs: [
          {
            kind: 'repo',
            url: remote,
            defaultBranch: 'main',
            branch: 'agent/PM-7',
            path: 'app',
          },
        ],
        env: [{ name: 'DEPLOY_TOKEN', value: 'secret-value' }],
      },
      prompt: {
        system: 'System rules.',
        session: 'fresh',
        turn: [
          'say starting',
          'bash env',
          'bash appcli whoami',
          'bash ls /',
          'read /etc/hosts',
          'write notes.txt hello from the agent',
          `bash ${COMMIT} add notes.txt && ${COMMIT} commit -q -m agent-work && git push origin agent/PM-7`,
          'say all done',
        ].join('\n'),
      },
    });
    await waitFor(
      () => run.status === 'completed' || run.status === 'failed',
      20_000,
      'the run to end',
    );
    expect(run.fail).toBeUndefined();
    expect(run.status).toBe('completed');

    const workDir = workDirOf('PM-7');
    expect(run.start).toMatchObject({
      workDir,
      acceptsInput: true,
      adapter: { kind: 'claude', version: 'echo' },
    });
    expect(run.complete?.summary).toContain('all done');
    expect(run.complete?.usage?.[0]?.tool).toBe('claude');

    const events = server.events(run.payload.run.id);
    expect(events.map((event) => event.seq)).toEqual(
      events.map((_, index) => index + 1),
    );
    expect(events[0]).toMatchObject({
      type: 'status',
      content: 'preparing',
      meta: { phase: 'dirs' },
    });
    expect(events[1]).toMatchObject({
      type: 'checkout',
      meta: {
        kind: 'repo',
        branch: 'agent/PM-7',
        path: 'app',
        primary: true,
        fresh: true,
      },
    });

    // The agent's environment: whitelisted variables and the run's variables, the real HOME, its own TMPDIR, the push
    // guard as its hooks, nothing else. The variable's value is redacted from the transcript.
    const envOutput = events.find(
      (event) => event.type === 'toolResult' && event.output?.includes('PATH='),
    )?.output;
    expect(envOutput).toContain('DEPLOY_TOKEN=[REDACTED]');
    expect(JSON.stringify(events)).not.toContain('secret-value');
    expect(envOutput).not.toContain('should-not-leak');
    // Of the runner's own variables only where the npm launcher finds the run's socket and npm directory, never its
    // configuration or key.
    expect(
      envOutput!
        .split('\n')
        .filter((line) => line.startsWith('NOCOBASE_RUNNER_'))
        .map((line) => line.slice(0, line.indexOf('=')))
        .sort(),
    ).toEqual([
      'NOCOBASE_RUNNER_GIT_CREDENTIAL_NONCE',
      'NOCOBASE_RUNNER_GIT_CREDENTIAL_SOCKET',
      'NOCOBASE_RUNNER_NPM_DIR',
    ]);
    // The real home of the user the runner runs as, not one inside the work directory.
    expect(envOutput).toMatch(/^HOME=/m);
    expect(envOutput).not.toContain(`HOME=${workDir}`);
    const tmpDir = /^TMPDIR=(.+)$/m.exec(envOutput)![1]!;
    for (const name of ['TMPDIR', 'TMP', 'TEMP'])
      expect(envOutput).toContain(`${name}=${tmpDir}`);
    await waitFor(
      () => !existsSync(tmpDir),
      5_000,
      'temporary directory cleanup',
    );
    expect(envOutput).toContain('GIT_CONFIG_KEY_0=core.hooksPath');
    expect(envOutput).toMatch(
      /PATH=.*\/runs\/private\/[^/]+\/\.nocobase-runner\/bin:/,
    );
    // The runner's own Node.js and pnpm are first on PATH, and pnpm keeps to its version.
    expect(envOutput).toMatch(
      /PATH=.*\/runs\/private\/[^/]+\/\.nocobase-runner\/bin:/,
    );
    expect(envOutput).toContain('pnpm_config_pm_on_fail=ignore');

    // The application's CLI is on the PATH and finds the run's credential, with the server filled in; the run token
    // it read is redacted from the transcript, which stays valid JSON.
    const whoami = events.find(
      (event) =>
        event.type === 'toolResult' && event.output?.includes('"args"'),
    )?.output;
    expect(JSON.parse(whoami ?? '{}')).toMatchObject({
      args: ['whoami'],
      credential: {
        token: '[REDACTED]',
        server: server.url,
      },
      home: os.homedir(),
    });

    // Nothing is refused: the runner is not a sandbox, so reading outside the work directory is allowed.
    expect(
      events.filter(
        (event) =>
          event.type === 'permission' && event.meta?.decision !== 'allow',
      ),
    ).toEqual([]);
    // The branch reached the remote.
    expect(run.complete?.repos).toEqual([
      expect.objectContaining({
        url: remote,
        branch: 'agent/PM-7',
        pushed: true,
      }),
    ]);
    const bare = remote.replace('file://', '');
    expect(git(['rev-parse', 'refs/heads/agent/PM-7'], bare)).toBe(
      run.complete?.repos?.[0]?.headSha,
    );

    // The credentials file is gone; the worktree stays for the next run.
    await waitFor(
      () => !existsSync(path.join(workDir, '.app', 'run.json')),
      5_000,
      'credentials removal',
    );
    expect(git(['show', 'refs/heads/agent/PM-7:notes.txt'], bare)).toBe(
      'hello from the agent',
    );
    expect(existsSync(workDir)).toBe(true);
    await waitFor(
      () => !existsSync(path.join(home, 'runs', `${run.payload.run.id}.json`)),
      5_000,
      'record',
    );
  });

  it("leaves the machine's Node.js and pnpm to agents with agent-tools system", async () => {
    const config = await localCommand(ConfigSet, home, [
      'agent-tools',
      'system',
    ]);
    expect(await config.run()).toMatchObject({ agentTools: 'system' });
    const run = server.enqueue({
      prompt: { system: '', session: 'fresh', turn: 'bash env\nsay done' },
    });
    await daemon();
    await waitFor(() => run.status === 'completed', 20_000, 'the run to end');
    const envOutput = server
      .events(run.payload.run.id)
      .find(
        (event) =>
          event.type === 'toolResult' && event.output?.includes('PATH='),
      )?.output;
    expect(envOutput).not.toContain('pnpm_config_pm_on_fail');
    expect(envOutput).toMatch(/PATH=.*\/runs\/private\//);
  });

  it("writes a 0600 credentials file for the application's CLI and removes it on cancel", async () => {
    const run = server.enqueue({
      prompt: { system: '', session: 'fresh', turn: 'say waiting\nhang' },
    });
    await daemon();
    await waitFor(() => run.status === 'running', 15_000, 'the run to start');
    const workDir = (await readRecords(runnerPaths(home))).find(
      (record) => record.runId === run.payload.run.id,
    )!.privateDir!;
    const file = path.join(workDir, '.app', 'run.json');
    await waitFor(
      () => run.status === 'running' && existsSync(file),
      15_000,
      'the run to start',
    );
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(statSync(path.dirname(file)).mode & 0o777).toBe(0o700);
    expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject({
      runId: run.payload.run.id,
      token: run.payload.cli.credential.content.token,
      server: server.url,
    });
    // The shim on the agent's PATH starts the application's CLI.
    const shim = path.join(workDir, '.nocobase-runner', 'bin', 'appcli');
    expect(statSync(shim).mode & 0o777).toBe(0o700);
    expect(readFileSync(shim, 'utf8')).toContain(fakeCli);
    // It tells the CLI, and only the CLI, where the run's credentials are.
    expect(readFileSync(shim, 'utf8')).toContain(
      `AGENT_RUN_CREDENTIALS='${file}'\nexport AGENT_RUN_CREDENTIALS`,
    );
    await waitFor(
      () =>
        server
          .events(run.payload.run.id)
          .some(
            (event) => event.type === 'text' && event.content === 'waiting',
          ),
      10_000,
      'the tool session to start',
    );
    server.cancel(run.payload.run.id);
    await waitFor(() => run.status === 'cancelled', 15_000, 'cancel');
    expect(run.cancelAck?.sessionId).toMatch(/^echo-/);
    // The worker removes it as it exits, right after acknowledging the cancel.
    await waitFor(() => !existsSync(file), 5_000, 'credentials removal');
  });

  it.each(['worker', 'supervisor'] as const)(
    'cleans up blocked conversation uploads after %s cancellation',
    async (mode) => {
      const run = server.enqueue({
        outputBlocks: true,
        prompt: {
          system: '',
          session: 'fresh',
          turn: 'say ready\nwait-input\nusage demo 12 7\nsay received\nwait-input',
        },
      });
      const id = run.payload.run.id;
      const files = spoolPaths(runnerPaths(home).runsDir, id);
      await daemon();
      const pid = await waitFor(
        () =>
          server.events(id).some((event) => event.content === 'ready') &&
          existsSync(files.ack)
            ? server.workerPid(id)
            : undefined,
        15_000,
        'first acknowledgement',
      );
      server.eventsDown = true;
      const input = server.addInput(id, 'continue');
      await waitFor(
        () =>
          server.eventsFailures > 0 &&
          readFileSync(files.spool, 'utf8').includes('received'),
        5000,
        'blocked upload',
      );
      if (mode === 'supervisor') process.kill(pid, 'SIGSTOP');
      try {
        server.cancel(id);
        await waitFor(
          () => run.status === 'cancelled',
          FAST_TIMINGS.cancelGraceMs + 4000,
          'cancel ack',
        );
        if (mode === 'worker')
          expect(run.cancelAck).toMatchObject({
            sessionId: expect.stringMatching(/^echo-/),
            handledInputIds: [input.id],
            usage: [{ model: 'demo', inputTokens: 12, outputTokens: 7 }],
          });
        else expect(run.cancelAck).toEqual({});
        await waitFor(
          () => !existsSync(files.ack) && !existsSync(files.spool),
          2000,
          'spool cleanup',
        );
      } finally {
        if (mode === 'supervisor' && groupAlive(pid))
          process.kill(pid, 'SIGCONT');
      }
    },
  );

  it('delivers an input that arrives mid-run and covers it on complete', async () => {
    const run = server.enqueue({
      prompt: {
        system: '',
        session: 'fresh',
        turn: 'say ready\nwait-input\nsay finished',
      },
    });
    await daemon();
    const id = run.payload.run.id;
    await waitFor(
      () => server.events(id).some((event) => event.content === 'ready'),
      15_000,
      'ready',
    );
    const input = server.addInput(id, 'please also update the docs');
    await waitFor(
      () => run.status === 'completed' || run.status === 'failed',
      15_000,
      'completion',
    );
    expect(run.status).toBe('completed');
    expect(run.complete?.handledInputIds).toEqual([input.id]);
    const texts = server.events(id).map((event) => event.content);
    expect(texts).toContain(
      'got input: [comment from Ada at ' +
        input.at +
        ']\nplease also update the docs',
    );
    expect(
      server
        .events(id)
        .filter(
          (event) => event.type === 'input' && event.meta?.inputId === input.id,
        ),
    ).toHaveLength(1);
  });

  it('takes an input that arrives mid-run from the next events answer, without waiting for a poll', async () => {
    // Polls and lease renewals far apart: only the events answer can bring the input in time.
    env.NOCOBASE_RUNNER_TIMINGS = JSON.stringify({
      ...FAST_TIMINGS,
      statusIntervalMs: 60_000,
      leaseIntervalMs: 60_000,
    });
    server.inputsOnEvents = true;
    const run = server.enqueue({
      prompt: {
        system: '',
        session: 'fresh',
        turn: 'say ready\nwait-input\nsay finished',
      },
    });
    const id = run.payload.run.id;
    let input: ReturnType<typeof server.addInput> | undefined;
    // Add the input after the first text arrives, before that events request receives its response.
    server.onAcceptedEvents = () => {
      if (
        !input &&
        server.events(id).some((event) => event.content === 'ready')
      )
        input = server.addInput(id, 'one more thing');
    };
    await daemon();
    const pending = await waitFor(
      () => input,
      15_000,
      'first text and pending input',
    );
    await waitFor(
      () =>
        server
          .events(id)
          .some(
            (event) =>
              event.type === 'input' && event.meta?.inputId === pending.id,
          ),
      2_500,
      'the input to reach the agent',
    );
    await waitFor(() => run.status === 'completed', 15_000, 'completion');
    expect(run.complete?.handledInputIds).toEqual([pending.id]);
  });

  it('logs the gateway error before retrying run completion', async () => {
    const run = server.enqueue();
    const runId = run.payload.run.id;
    const route = routePath(RUNNER_ROUTES.complete, { runId });
    server.gatewayErrorOnNextReport = route;

    await daemon();
    await waitFor(() => run.status === 'completed', 15_000, 'completion');

    const messages = readFileSync(runLogPath(runnerPaths(home), runId), 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line).msg);
    expect(messages).toContain(
      `run ${runId}: report failed (POST ${route} answered 502 (server="nginx" body="502 Bad Gateway")); retrying`,
    );
  });

  it('starts another turn when complete answers RUN_INPUT_PENDING', async () => {
    const run = server.enqueue({
      prompt: { system: '', session: 'fresh', turn: 'say one' },
    });
    const id = run.payload.run.id;
    let input: ReturnType<typeof server.addInput> | undefined;
    server.beforeComplete = () => {
      input ??= server.addInput(id, 'late comment');
    };
    await daemon();
    await waitFor(() => run.status === 'completed', 15_000, 'completion');
    expect(input).toBeDefined();
    expect(run.complete?.handledInputIds).toContain(input?.id);
    expect(
      run.reports
        .filter((report) => report.kind === 'complete')
        .map((report) => report.status),
    ).toEqual([409, 200]);
  });

  it('completes again instead of starting an empty turn when pending input is withdrawn', async () => {
    const run = server.enqueue({
      prompt: { system: '', session: 'fresh', turn: 'say one' },
    });
    server.withdrawPendingOnNextComplete(run.payload.run.id);
    await daemon();
    const id = run.payload.run.id;
    await waitFor(() => run.status === 'completed', 15_000, 'completion');
    expect(
      run.reports
        .filter((report) => report.kind === 'complete')
        .map((report) => report.status),
    ).toEqual([409, 200]);
    expect(
      server
        .events(id)
        .some((event) => event.content === 'echo: (empty prompt)'),
    ).toBe(false);
  });

  it.each(['normal', 'forced'] as const)(
    'stops the process group within 15 s and retains shared work before the %s cancel acknowledgement',
    async (mode) => {
      const remote = createRemote();
      const run = server.enqueue({
        workspace: {
          dirs: [
            {
              kind: 'repo',
              url: remote,
              path: 'repo',
              branch: 'agent/cancellation',
              defaultBranch: 'main',
            },
          ],
          env: [],
          git: { author: { name: 'Test', email: 'test@example.com' } },
        },
        prompt: {
          system: '',
          session: 'resume',
          resumeSessionId: 'unconfirmed-old-session',
          turn: 'write cancelled.txt preserved\nsay working\nhang-hard',
        },
      });
      const started = await daemon();
      const id = run.payload.run.id;
      const pid = await waitFor(
        () => (run.status === 'running' ? server.workerPid(id) : undefined),
        15_000,
        'worker pid',
      );
      await waitFor(
        () => server.events(id).some((event) => event.content === 'working'),
        10_000,
        'working',
      );
      const workDir = String(run.start?.workDir);
      const repo = path.join(workDir, 'repo');
      const cache = git(['rev-parse', '--git-common-dir'], repo);
      const paths = runnerPaths(home, workRootOf(home));
      const privateDir = (await readRecords(paths)).find(
        (record) => record.runId === id,
      )!.privateDir!;
      const directoriesAtAck: boolean[] = [];
      server.onCancelAck = (acknowledged) => {
        if (acknowledged.payload.run.id === id)
          directoriesAtAck.push(existsSync(workDir));
      };
      // Freeze the daemon for worker-led cancellation, or the worker for supervisor SIGKILL. Neither choice
      // depends on machine speed; the process must be stopped before cancellation is requested.
      const suspended = mode === 'normal' ? started.child.pid! : pid;
      process.kill(suspended, 'SIGSTOP');
      try {
        await waitFor(
          () =>
            execFileSync('ps', ['-o', 'stat=', '-p', String(suspended)], {
              encoding: 'utf8',
            })
              .trim()
              .startsWith('T'),
          1_000,
          'stopped fixture process',
        );
        const cancelledAt = Date.now();
        server.cancel(id);
        if (mode === 'normal') {
          await waitFor(
            () => run.status === 'cancelled',
            10_000,
            'worker cancel ack',
          );
          await waitFor(
            async () => !(await readRecords(paths)).some((r) => r.runId === id),
            10_000,
            'worker cleanup',
          );
          started.child.kill('SIGCONT');
        }
        await waitFor(() => !groupAlive(pid), 15_000, 'process group gone');
        expect(Date.now() - cancelledAt).toBeLessThan(15_000);
        await waitFor(() => run.status === 'cancelled', 10_000, 'cancel ack');
        expect(run.cancelAck).toBeDefined();
        expect(run.cancelAck?.sessionId).toBeUndefined();
        expect(run.fail).toBeUndefined();
        expect(directoriesAtAck).toEqual([true]);
        expect(existsSync(workDir)).toBe(true);
        const resume = git(
          ['for-each-ref', '--format=%(refname)', 'refs/runner/resume/'],
          cache,
        );
        expect(resume).toBe('');
        expect(readFileSync(path.join(repo, 'cancelled.txt'), 'utf8')).toBe(
          'preserved',
        );
        expect(
          git(
            [
              'for-each-ref',
              '--format=%(refname)',
              'refs/heads/agent/cancellation',
            ],
            remote.replace('file://', ''),
          ),
        ).toBe('');
        const statuses = server
          .events(id)
          .filter((event) => event.type === 'status');
        if (mode === 'normal') {
          expect(started.output()).not.toContain('worker did not stop within');
          expect(
            statuses.filter((event) => event.meta?.status === 'cancelled'),
          ).toHaveLength(1);
        } else {
          expect(started.output()).toContain(
            'worker did not stop within 3000 ms',
          );
          expect(started.output()).toContain('exited (SIGKILL)');
          const orphan = statuses.filter(
            (event) => event.meta?.orphaned === true,
          );
          expect(orphan).toHaveLength(1);
          expect(orphan[0].content).toContain(
            'worker did not stop after the cancel and was killed',
          );
          expect(orphan[0].meta).not.toHaveProperty('localSave');
        }
        await waitFor(
          async () => !(await readRecords(paths)).some((r) => r.runId === id),
          10_000,
          'record removal',
        );
        expect(
          existsSync(
            path.join(await runTempRoot(paths), runTempName(privateDir)),
          ),
        ).toBe(false);
      } finally {
        if (mode === 'normal') started.child.kill('SIGCONT');
      }
    },
    45_000,
  );

  it('kills the tool when the lease is lost and reports nothing more', async () => {
    const run = server.enqueue({
      prompt: { system: '', session: 'fresh', turn: 'say working\nhang' },
    });
    await daemon();
    const id = run.payload.run.id;
    const pid = await waitFor(
      () => (run.status === 'running' ? server.workerPid(id) : undefined),
      15_000,
      'pid',
    );
    const reportsBefore = run.reports.length;
    server.loseLease(id);
    await waitFor(
      () => !groupAlive(pid),
      10_000,
      'the process group to disappear',
    );
    expect(run.reports.slice(reportsBefore)).toEqual([]);
    expect(run.status).toBe('running');
    await waitFor(
      () =>
        !existsSync(
          path.join(workDirOf(run.payload.subject.key), '.app', 'run.json'),
        ),
      5_000,
      'credentials removal',
    );
  });

  it('stops a running tool and reports why the server rejected its events', async () => {
    const run = server.enqueue({
      prompt: {
        system: '',
        session: 'fresh',
        turn: 'say reject this batch\nhang',
      },
    });
    let rejected = false;
    server.eventRejection = (events) => {
      if (!events.some((event) => event.content === 'reject this batch'))
        return undefined;
      rejected = true;
      return 'events.0.tool: Invalid tool title';
    };
    await daemon();
    const id = run.payload.run.id;
    const pid = await waitFor(() => server.workerPid(id), 15_000, 'worker pid');
    await waitFor(() => rejected, 10_000, 'server to reject the batch');
    await waitFor(() => run.status === 'failed', 5_000, 'failure report');
    expect(run.fail).toMatchObject({
      reason: 'unknown',
      detail: expect.stringContaining(
        'INVALID_INPUT: events.0.tool: Invalid tool title',
      ),
    });
    await waitFor(
      () => !groupAlive(pid),
      5_000,
      'the process group to disappear',
    );
    const files = spoolPaths(runnerPaths(home).runsDir, id);
    expect(existsSync(files.spool)).toBe(false);
    expect(existsSync(files.ack)).toBe(false);
  });

  it('recovers an orphaned run after the daemon is killed with SIGKILL', async () => {
    const run = server.enqueue({
      prompt: { system: '', session: 'fresh', turn: 'say working\nhang' },
    });
    const first = await daemon();
    const id = run.payload.run.id;
    const pid = await waitFor(
      () => (run.status === 'running' ? server.workerPid(id) : undefined),
      15_000,
      'pid',
    );
    first.child.kill('SIGKILL');
    await first.exited;
    // The worker outlives its daemon: it leads its own process group.
    expect(groupAlive(pid)).toBe(true);
    const recordFile = path.join(home, 'runs', `${id}.json`);
    expect(existsSync(recordFile)).toBe(true);

    await daemon();
    await waitFor(
      () => run.status === 'failed',
      15_000,
      'the orphan to be reported',
    );
    expect(run.fail).toMatchObject({ reason: 'leaseExpired' });
    expect(groupAlive(pid)).toBe(false);
    // The record goes once the server has acknowledged the report.
    await waitFor(() => !existsSync(recordFile), 5_000, 'the record removal');
    expect(
      existsSync(
        path.join(workDirOf(run.payload.subject.key), '.app', 'run.json'),
      ),
    ).toBe(false);
    expect(server.events(id).at(-1)).toMatchObject({
      type: 'status',
      meta: { orphaned: true },
    });
  });

  it('keeps every event while the server answers 5xx and delivers gzip reports in order', async () => {
    server.gzipRequests = true;
    const lines = Array.from(
      { length: 450 },
      (_, index) => `say line ${index + 1}`,
    );
    const run = server.enqueue({
      prompt: {
        system: '',
        session: 'fresh',
        turn: [...lines, 'sleep 300', 'say end'].join('\n'),
      },
    });
    server.eventsDown = true;
    await daemon();
    const id = run.payload.run.id;
    await waitFor(
      () => server.eventsFailures >= 3,
      15_000,
      'failed event sends',
    );
    expect(run.events.size).toBe(0);
    server.eventsDown = false;
    await waitFor(
      () => run.status === 'completed' || run.status === 'failed',
      30_000,
      'completion',
    );
    expect(run.status).toBe('completed');
    const events = server.events(id);
    expect(events).toHaveLength(451);
    expect(events.map((event) => event.seq)).toEqual(
      events.map((_, index) => index + 1),
    );
    expect(events.at(-1)?.content).toBe('end');
    expect(new Set(server.gzipReports)).toEqual(
      new Set([
        routePath(RUNNER_ROUTES.events, { runId: id }),
        routePath(RUNNER_ROUTES.complete, { runId: id }),
      ]),
    );
  });

  it('redacts the secrets a run carries from its events, summary and failure detail', async () => {
    const secret = 'env-secret-0123456789';
    const github = `ghp_${'Ab1'.repeat(12)}`;
    const workspace = {
      dirs: [],
      env: [{ name: 'SERVICE_KEY', value: secret }],
    };
    const completed = server.enqueue({
      subject: { key: 'PM-8', url: 'http://app.test/PM-8' },
      workspace,
      prompt: {
        system: '',
        session: 'fresh',
        turn: [
          `say the key is ${secret}`,
          'bash printf "%s" "$SERVICE_KEY"',
          `write leak.txt ${github}`,
          `say done with ${secret} and ${github}`,
        ].join('\n'),
      },
    });
    const failed = server.enqueue({
      subject: { key: 'PM-9', url: 'http://app.test/PM-9' },
      workspace,
      prompt: {
        system: '',
        session: 'fresh',
        turn: `fail toolAuth login failed for ${secret}`,
      },
    });
    await daemon();
    await waitFor(
      () => completed.status === 'completed' && failed.status === 'failed',
      20_000,
      'both runs to end',
    );
    const transcript = JSON.stringify([
      server.events(completed.payload.run.id),
      server.events(failed.payload.run.id),
      completed.complete,
      failed.fail,
    ]);
    expect(transcript).not.toContain(secret);
    expect(transcript).not.toContain(github);
    expect(completed.complete?.summary).toBe(
      'done with [REDACTED] and [REDACTED]',
    );
    expect(failed.fail).toMatchObject({
      reason: 'toolAuth',
      detail: expect.stringContaining('login failed for [REDACTED]'),
    });
    // The write itself happened: only what is reported is redacted.
    expect(readFileSync(path.join(workDirOf('PM-8'), 'leak.txt'), 'utf8')).toBe(
      github,
    );
  });

  it.each(['verdict', 'refuse'] as const)(
    'stays up and claims nothing while the application wants an upgrade (%s)',
    async (mode) => {
      await registerRunner(server.url, env, ['--cli', `appcli=${fakeCli}`]);
      server.unsupported = mode;
      const run = server.enqueue({
        prompt: { system: '', session: 'fresh', turn: 'say hello' },
      });
      const started = await daemon();
      const runner = [...server.runners.values()][0]!;
      await waitFor(() => runner.heartbeatsSent >= 2, 10_000, 'heartbeats');
      // Heartbeats keep coming, nothing more is claimed, the run stays queued and the daemon stays up.
      const claims = runner.claims;
      const beats = runner.heartbeatsSent;
      await waitFor(
        () => runner.heartbeatsSent >= beats + 2,
        10_000,
        'more heartbeats',
      );
      expect(runner.protocolHeader).toBe(String(PROTOCOL_VERSION));
      expect(runner.register.features).toEqual(
        expect.arrayContaining(['npm', 'gitCredentials', 'gitTools']),
      );
      expect(runner.heartbeatsSent).toBeGreaterThan(beats);
      expect(runner.claims).toBe(claims);
      expect(run.status).toBe('queued');
      expect(started.child.exitCode).toBeNull();
      expect(started.output()).toContain('upgrade required');

      server.unsupported = undefined;
      await waitFor(() => run.status === 'completed', 30_000, 'the run');
    },
  );

  it('fails with idleTimeout when the tool goes quiet', async () => {
    const run = server.enqueue({
      prompt: { system: '', session: 'fresh', turn: 'say working\nhang' },
      tool: {
        kind: 'claude',
        policy: {
          permissionMode: 'acceptEdits',
          allowedCommands: [],
          deniedPatterns: [],
          idleTimeoutMs: 1_000,
        },
      },
    });
    await daemon();
    await waitFor(() => run.status === 'failed', 15_000, 'idle failure');
    expect(run.fail?.reason).toBe('idleTimeout');
  });

  it('reports a running run as runnerOffline when the runner stops', async () => {
    const run = server.enqueue({
      prompt: { system: '', session: 'fresh', turn: 'say working\nhang' },
    });
    const started = await daemon();
    const pid = await waitFor(() =>
      run.status === 'running'
        ? server.workerPid(run.payload.run.id)
        : undefined,
    );
    const privateDir = (await readRecords(runnerPaths(home))).find(
      (record) => record.runId === run.payload.run.id,
    )!.privateDir!;
    await stopDaemon(started);
    expect(run.fail?.reason).toBe('runnerOffline');
    expect(groupAlive(pid)).toBe(false);
    expect(
      existsSync(
        path.join(
          await runTempRoot(runnerPaths(home)),
          runTempName(privateDir),
        ),
      ),
    ).toBe(false);
  });

  it('starts in the background, reports status and logs, and stops', async () => {
    await seedRunner();
    const started = await cli(['start', '--json'], env);
    expect(started.code).toBe(0);
    const { pid } = (JSON.parse(started.stdout) as { result: { pid: number } })
      .result;
    try {
      const run = server.enqueue();
      await waitFor(
        () => run.status === 'completed',
        15_000,
        'a run in the background daemon',
      );
      const [status, again, logs, runLog] = await Promise.all([
        cli(['status', '--json'], env),
        cli(['start'], env),
        cli(['logs', '-n', '50'], env),
        cli(['logs', '--run', run.payload.run.id], env),
      ]);
      expect(JSON.parse(status.stdout)).toMatchObject({
        ok: true,
        result: { running: true, pid },
      });
      expect(again.code).toBe(6);
      expect(logs.stdout).toContain(`run ${run.payload.run.id}: worker`);
      expect(runLog.stdout).toContain('completed');
    } finally {
      const stopped = await cli(['stop', '--json'], env);
      expect(JSON.parse(stopped.stdout)).toMatchObject({
        ok: true,
        command: 'stop',
        result: { stopped: true, pid },
      });
    }
    expect(groupAlive(pid)).toBe(false);
  });

  it('starts a coding run in a verified empty remote and publishes its first commit', async () => {
    const remote = path.join(scratch, 'empty.git');
    git(['init', '--quiet', '--bare', '--initial-branch=main', remote]);
    const run = server.enqueue({
      workspace: {
        dirs: [
          {
            kind: 'repo',
            url: `file://${remote}`,
            defaultBranch: 'main',
            branch: 'agent/PM-9',
            path: 'app',
            initializeIfEmpty: true,
          },
        ],
        env: [],
      },
      prompt: {
        system: '{{runner.workspaceNotes}}',
        session: 'fresh',
        turn: [
          'system',
          'write app.txt initialized',
          `bash ${COMMIT} add app.txt && ${COMMIT} commit -q -m Initialize && git push origin main`,
          'say done',
        ].join('\n'),
      },
    });
    await daemon();
    await waitFor(
      () => run.status === 'completed' || run.status === 'failed',
      20_000,
      'empty repository run',
    );
    expect(run.fail).toBeUndefined();
    expect(run.status).toBe('completed');
    expect([...run.events.values()]).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'checkout',
          meta: expect.objectContaining({ branch: 'main', initializing: true }),
        }),
      ]),
    );
    expect(run.complete?.repos).toEqual([
      expect.objectContaining({
        branch: 'main',
        pushed: true,
        headSha: git(['rev-parse', 'refs/heads/main'], remote),
      }),
    ]);
    expect(git(['show', 'main:app.txt'], remote)).toBe('initialized');
  });

  it('fails with checkoutFailed when a repository cannot be cloned', async () => {
    const run = server.enqueue({
      workspace: {
        dirs: [
          {
            kind: 'repo',
            url: `file://${scratch}/missing.git`,
            defaultBranch: 'main',
            branch: 'agent/PM-9',
            path: 'app',
          },
        ],
        env: [],
      },
    });
    await daemon();
    await waitFor(() => run.status === 'failed', 15_000, 'checkout failure');
    expect(run.fail?.reason).toBe('checkoutFailed');
    expect(run.start).toBeUndefined();
  });
});

describe('working directories, initialization prompts and skills', () => {
  let server: FakeServer;
  let home: string;
  let scratch: string;
  let env: NodeJS.ProcessEnv;
  const daemons: Daemon[] = [];

  beforeEach(async () => {
    server = new FakeServer();
    await server.listen();
    home = tempDir('nocobase-runner-dirs-');
    scratch = tempDir('nocobase-runner-dirs-scratch-');
    env = cliEnv(home);
    await server.seedRunner(home, { appcli: writeFakeCli(scratch) });
    server.skillBundles.set('pr-etiquette', {
      slug: 'pr-etiquette',
      version: '2',
      hash: 'h2',
      files: [
        {
          path: 'SKILL.md',
          content:
            '---\nname: pr-etiquette\ndescription: How we write PRs.\n---\n\nKeep it short.\n',
        },
        { path: 'references/example.md', content: 'An example.' },
      ],
    });
    daemons.push(startDaemon(env));
  });

  afterEach(async () => {
    for (const daemon of daemons.splice(0)) await stopDaemon(daemon);
    await server.close();
    removeDir(home);
    removeDir(workRootOf(home));
    removeDir(scratch);
  });

  const ended = (run: { status: string }) =>
    waitFor(
      () => run.status === 'completed' || run.status === 'failed',
      20_000,
      'the run to end',
    );
  const texts = (id: string) =>
    server
      .events(id)
      .filter((event) => event.type === 'text')
      .map((event) => event.content ?? '');

  it('works in a directory in place, gives its initialization prompt once, and caches skills', async () => {
    const own = path.join(scratch, 'project');
    mkdirSync(own);
    writeFileSync(path.join(own, 'existing.txt'), 'mine');
    const enqueue = (id: string, clean = false, resumeSessionId?: string) =>
      server.enqueue({
        run: { id },
        subject: { key: 'PM-20', url: 'http://app.test/PM-20' },
        workspace: {
          dirs: [
            {
              kind: 'directory',
              path: own,
              name: 'project',
              initPrompt: 'Run pnpm install, then copy .env.example to .env.',
            },
          ],
          env: [],
          ...(clean ? { clean } : {}),
        },
        skills: [
          {
            slug: 'pr-etiquette',
            name: 'PR etiquette',
            version: '2',
            hash: 'h2',
            description: 'How we write PRs.',
            bundleUrl: `/api/agents/runners/runs/${id}/skills/pr-etiquette`,
          },
        ],
        prompt: {
          system:
            'Rules.\n\n{{runner.workspaceInit}}\n\nNotes:\n{{runner.workspaceNotes}}',
          ...(resumeSessionId
            ? { session: 'resume', resumeSessionId }
            : { session: 'fresh' }),
          turn: [
            'system',
            'skills',
            'write made-by-agent.txt hi',
            'bash appcli whoami',
            ...(id === 'd-1'
              ? ['say inspect-private-skills', 'wait-input']
              : []),
            'say done',
          ].join('\n'),
        },
      });

    const first = enqueue('d-1');
    await waitFor(() => texts('d-1').includes('inspect-private-skills'), 20000);
    expect(first.fail).toBeUndefined();
    const firstTexts = texts('d-1');
    const system = 'Rules.\n\nNotes:';
    expect(firstTexts).toContain(system);
    expect(firstTexts[0]).toContain(`You start in ${own}.`);
    expect(firstTexts).toContain(
      `This working directory was just prepared for this task. Before you start working, do the following in ${own}:`,
    );
    expect(firstTexts).toContain(
      'Run pnpm install, then copy .env.example to .env.',
    );
    const workDir = (await readRecords(runnerPaths(home))).find(
      (record) => record.runId === 'd-1',
    )!.privateDir!;
    const skillsDir = path.join(
      workDir,
      '.nocobase-runner',
      'plugin',
      'skills',
    );
    expect(firstTexts).toContain(`skills: pr-etiquette at ${skillsDir}`);
    expect(
      readFileSync(
        path.join(skillsDir, 'pr-etiquette', 'references', 'example.md'),
        'utf8',
      ),
    ).toBe('An example.');
    expect(
      JSON.parse(
        readFileSync(
          path.join(
            workDir,
            '.nocobase-runner',
            'plugin',
            '.claude-plugin',
            'plugin.json',
          ),
          'utf8',
        ),
      ),
    ).toMatchObject({ name: 'nocobase-runner' });
    // The agent writes in the directory, and its CLI finds the run from there.
    expect(readFileSync(path.join(own, 'made-by-agent.txt'), 'utf8')).toBe(
      'hi',
    );
    expect(existsSync(path.join(own, '.nocobase-runner'))).toBe(false);
    const whoami = server
      .events('d-1')
      .find(
        (event) =>
          event.type === 'toolResult' && event.output?.includes('"args"'),
      )?.output;
    // The CLI read the run's token, which the transcript shows redacted.
    expect(JSON.parse(whoami ?? '{}')).toMatchObject({
      credential: { token: '[REDACTED]', runId: 'd-1' },
    });
    expect(
      server
        .events('d-1')
        .find(
          (event) => event.type === 'status' && event.meta?.phase === 'init',
        ),
    ).toMatchObject({ meta: { dirs: [own] } });

    server.addInput('d-1', 'finish');
    await ended(first);
    expect(first.complete?.sessionId).toBeDefined();
    const second = enqueue('d-2', false, first.complete?.sessionId);
    await ended(second);
    expect(second.complete?.sessionId).toBe(first.complete?.sessionId);
    const resumedTexts = texts('d-2');
    expect(resumedTexts).toContain(system);
    expect(resumedTexts.join('\n')).not.toContain('just prepared');
    expect(resumedTexts.find((line) => line.startsWith('TMPDIR,'))).not.toBe(
      firstTexts.find((line) => line.startsWith('TMPDIR,')),
    );
    expect(server.skillFetches.get('pr-etiquette')).toBe(1);

    const third = enqueue('d-3', true);
    await ended(third);
    expect(texts('d-3').join('\n')).not.toContain('just prepared');
    expect(readFileSync(path.join(own, 'existing.txt'), 'utf8')).toBe('mine');
  });

  it('places mounts in private attempt directories, names them in the notes, and caches them by hash', async () => {
    server.mountBundles.set('knowledge', {
      name: 'knowledge',
      hash: 'k1',
      files: [
        { path: 'INDEX.md', content: '# Knowledge\n\n- project/setup.md\n' },
        {
          path: 'project/setup.md',
          content: '---\nversion: 3\n---\n\n# Setup\n',
        },
      ],
    });
    const enqueue = (id: string) =>
      server.enqueue({
        run: { id },
        subject: { key: 'PM-30', url: 'http://app.test/PM-30' },
        mounts: [
          {
            name: 'knowledge',
            hash: 'k1',
            bundleUrl: `/api/agents/runners/runs/${id}/mounts/knowledge`,
            target: '.nocobase-runner/knowledge',
            note: 'The team knowledge base; start with INDEX.md.',
          },
        ],
        prompt: {
          system: 'Notes:\n{{runner.workspaceNotes}}',
          session: 'fresh',
          turn: 'system\nwait-input\nsay done',
        },
      });

    const first = enqueue('m-1');
    await waitFor(() => texts('m-1').length > 0, 20000);
    expect(first.fail).toBeUndefined();
    const workDir = (await readRecords(runnerPaths(home))).find(
      (record) => record.runId === 'm-1',
    )!.privateDir!;
    const target = path.join(workDir, '.nocobase-runner', 'knowledge');
    expect(readFileSync(path.join(target, 'INDEX.md'), 'utf8')).toContain(
      'project/setup.md',
    );
    expect(
      readFileSync(path.join(target, 'project', 'setup.md'), 'utf8'),
    ).toContain('version: 3');
    expect(existsSync(path.join(target, '.complete'))).toBe(false);
    expect(texts('m-1')).toContain(
      `- ${target}: The team knowledge base; start with INDEX.md.`,
    );

    // What the agent changed there is replaced on the next run, from the cache.
    writeFileSync(path.join(target, 'project', 'setup.md'), 'draft');
    writeFileSync(path.join(target, 'scratch.md'), 'mine');
    server.addInput('m-1', 'finish');
    await ended(first);
    const second = enqueue('m-2');
    await waitFor(() => texts('m-2').length > 0, 20000);
    const secondPrivate = (await readRecords(runnerPaths(home))).find(
      (record) => record.runId === 'm-2',
    )!.privateDir!;
    expect(secondPrivate).not.toBe(workDir);
    expect(
      readFileSync(
        path.join(
          secondPrivate,
          '.nocobase-runner',
          'knowledge',
          'project',
          'setup.md',
        ),
        'utf8',
      ),
    ).toContain('# Setup');
    expect(
      existsSync(
        path.join(secondPrivate, '.nocobase-runner', 'knowledge', 'scratch.md'),
      ),
    ).toBe(false);
    expect(server.mountFetches.get('knowledge')).toBe(1);
    server.addInput('m-2', 'finish');
    await ended(second);
  });

  it('keeps the direct conversation system prompt stable while its workspace notes change', async () => {
    const enqueue = (id: string, resumeSessionId?: string) =>
      server.enqueue({
        run: { id },
        subject: { key: 'chat-21', url: 'http://app.test/?chat=21' },
        prompt: {
          system: 'Conversation rules.\n\n{{runner.workspaceNotes}}',
          turn: 'system\nwrite scratch.txt ok',
          ...(resumeSessionId
            ? { session: 'resume', resumeSessionId }
            : { session: 'fresh' }),
        },
      });
    const first = enqueue('chat-first');
    await ended(first);
    expect(first.complete?.sessionId).toBeDefined();
    const second = enqueue('chat-second', first.complete?.sessionId);
    await ended(second);
    expect(second.complete?.sessionId).toBe(first.complete?.sessionId);
    const prompts = [first, second].map((run) => {
      const lines = texts(run.payload.run.id);
      expect(lines[0]).toContain(
        `Your working directory is ${run.start?.workDir}, an empty directory kept for this task`,
      );
      expect(lines[1]).toMatch(/^TMPDIR,/u);
      expect(lines).toContain('Conversation rules.');
      return lines[1];
    });
    expect(prompts[0]).not.toBe(prompts[1]);
    expect(
      readFileSync(
        path.join(String(first.start?.workDir), 'scratch.txt'),
        'utf8',
      ),
    ).toBe('ok');
  });

  it('fails with checkoutFailed when a directory is not on this runner', async () => {
    const run = server.enqueue({
      workspace: {
        dirs: [{ kind: 'directory', path: path.join(scratch, 'nowhere') }],
        env: [],
      },
    });
    await ended(run);
    expect(run.fail?.reason).toBe('checkoutFailed');
  });
});

describe('one runner, several applications', () => {
  it('claims with independent application slots and reports each run to its own', async () => {
    const first = new FakeServer();
    const second = new FakeServer({ app: { id: 'crm', name: 'CRM' } });
    await first.listen();
    await second.listen();
    const home = tempDir('nocobase-runner-multi-');
    const scratch = tempDir('nocobase-runner-multi-scratch-');
    const env = cliEnv(home);
    const fake = writeFakeCli(scratch);
    const started: Daemon[] = [];
    try {
      await first.seedRunner(home, { appcli: fake });
      await second.seedRunner(home, { appcli: fake });
      const runs = [
        first.enqueue({ run: { id: 'a-1' } }),
        second.enqueue({ run: { id: 'b-1' } }),
        first.enqueue({ run: { id: 'a-2' } }),
        second.enqueue({ run: { id: 'b-2' } }),
      ];
      started.push(startDaemon(env));
      await waitFor(
        () => runs.every((run) => run.status === 'completed'),
        30_000,
        'every run to complete',
      );
      expect(first.run('a-1').complete?.summary).toBe('hello');
      expect(second.run('b-2').complete?.summary).toBe('hello');
      // Each application heard only about its own runs.
      const actives = (server: FakeServer) =>
        [...server.runners.values()].flatMap((runner) =>
          runner.heartbeats.flatMap((beat) =>
            beat.active.map((run) => run.runId),
          ),
        );
      expect(actives(first).every((id) => id.startsWith('a-'))).toBe(true);
      expect(actives(second).every((id) => id.startsWith('b-'))).toBe(true);
      expect(
        [second.run('b-1'), second.run('b-2')].some(
          (run) =>
            typeof run.start?.workDir === 'string' &&
            existsSync(run.start.workDir),
        ),
      ).toBe(true);
    } finally {
      for (const daemon of started) await stopDaemon(daemon);
      await first.close();
      await second.close();
      removeDir(home);
      removeDir(workRootOf(home));
      removeDir(scratch);
    }
  });
});

describe('limits per coding tool', () => {
  it('keeps them and says how many runs of each it can take', async () => {
    const server = new FakeServer();
    await server.listen();
    const home = tempDir('nocobase-runner-tools-');
    const scratch = tempDir('nocobase-runner-tools-scratch-');
    const env = cliEnv(home);
    const started: Daemon[] = [];
    try {
      server.capacity = { slots: 2, toolSlots: { claude: 1 } };
      await registerRunner(server.url, env, [
        '--cli',
        `appcli=${writeFakeCli(scratch)}`,
      ]);
      const registered = [...server.runners.values()][0];
      expect(registered?.register.slots).toBeUndefined();
      started.push(startDaemon(env));
      await waitFor(
        () => (registered?.claimBodies.length ?? 0) > 0,
        10_000,
        'a claim from the runner',
      );
      expect(registered?.claimBodies[0]).toEqual({
        free: 2,
        tools: { claude: 1 },
      });
      await waitFor(
        () => server.lastHeartbeat()?.load.capacitySource === 'online',
        10_000,
        'capacity confirmation',
      );
      expect(server.lastHeartbeat()?.load).toEqual({
        capacitySource: 'online',
        slots: 2,
        free: 2,
        tools: { claude: { slots: 1, free: 1 } },
      });
    } finally {
      for (const daemon of started) await stopDaemon(daemon);
      await server.close();
      removeDir(home);
      removeDir(workRootOf(home));
      removeDir(scratch);
    }
  });
});
