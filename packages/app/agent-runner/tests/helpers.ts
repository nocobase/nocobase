import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
  readdirSync,
  readFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const PACKAGE_ROOT = path.resolve(import.meta.dirname, '..');
export const BIN = path.join(PACKAGE_ROOT, 'bin', 'run.js');

/** Read every dated segment, including after midnight or a size rotation. */
export function readDaemonLog(directory: string): string {
  let files: string[];
  try {
    files = readdirSync(directory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return '';
    throw error;
  }
  return files
    .filter((name) => /^runner\.\d{4}-\d{2}-\d{2}\.\d+\.log$/.test(name))
    .sort()
    .map((name) => readFileSync(path.join(directory, name), 'utf8'))
    .join('');
}

/** Fast intervals for driving the daemon in tests. */
export const FAST_TIMINGS = {
  heartbeatIntervalMs: 300,
  pollTimeoutMs: 1_000,
  pollFallbackMs: 500,
  rotationIntervalMs: 200,
  leaseIntervalMs: 400,
  statusIntervalMs: 300,
  eventFlushMs: 100,
  reportTimeoutMs: 20_000,
  cancelGraceMs: 3_000,
  killGraceMs: 1_000,
};

export function tempDir(prefix = 'nocobase-runner-'): string {
  // realpath: macOS's /var is a link to /private/var, and the policy resolves links.
  return realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
}

export function removeDir(dir: string): void {
  rmSync(dir, { recursive: true, force: true });
}

/** The work root a runner with `NOCOBASE_RUNNER_HOME=home` uses when nothing else is set. */
export function workRootOf(home: string): string {
  return `${home}-work`;
}

/**
 * A stand-in for an application CLI: reads the file `AGENT_RUN_CREDENTIALS` names, or walks up from its working
 * directory to `.app/run.json`, and prints what it found,
 * with the HOME and TMPDIR it runs with, as JSON.
 */
export function writeFakeCli(dir: string, name = 'appcli'): string {
  const file = path.join(dir, `${name}.mjs`);
  writeFileSync(
    file,
    `import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
let current = process.cwd();
let credential = null;
const named = process.env.AGENT_RUN_CREDENTIALS;
if (named && existsSync(named)) credential = JSON.parse(readFileSync(named, 'utf8'));
for (;credential === null;) {
  const candidate = path.join(current, '.app', 'run.json');
  if (existsSync(candidate)) { credential = JSON.parse(readFileSync(candidate, 'utf8')); break; }
  const parent = path.dirname(current);
  if (parent === current) break;
  current = parent;
}
process.stdout.write(JSON.stringify({ args: process.argv.slice(2), credential, home: process.env.HOME, tmp: process.env.TMPDIR }) + '\\n');
`,
  );
  return file;
}

export function cliEnv(
  home: string,
  extra: Record<string, string> = {},
): NodeJS.ProcessEnv {
  return {
    ...process.env,
    NOCOBASE_RUNNER_HOME: home,
    NOCOBASE_RUNNER_ADAPTER: 'echo',
    NOCOBASE_RUNNER_TIMINGS: JSON.stringify(FAST_TIMINGS),
    ...extra,
  };
}

export interface CliResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

export interface CliInput {
  readonly chunks: readonly {
    readonly data: string | Buffer;
    readonly delayMs: number;
  }[];
  readonly endDelayMs?: number;
  /** Start input delivery when the CLI's first stdin reader is ready. */
  readonly synchronizeAtStdinRead?: boolean;
}

export function cli(
  args: string[],
  env: NodeJS.ProcessEnv,
  options: { cwd?: string; input?: string | CliInput } = {},
): Promise<CliResult> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [BIN, ...args], {
      env:
        options.input &&
        typeof options.input !== 'string' &&
        options.input.synchronizeAtStdinRead
          ? {
              ...env,
              NODE_OPTIONS: [
                env.NODE_OPTIONS,
                `--import=${path.join(PACKAGE_ROOT, 'tests/fixtures/stdin-reader-gate.mjs')}`,
              ]
                .filter(Boolean)
                .join(' '),
              NOCOBASE_RUNNER_TEST_STDIN_GATE: '1',
            }
          : env,
      cwd: options.cwd ?? PACKAGE_ROOT,
      stdio:
        options.input &&
        typeof options.input !== 'string' &&
        options.input.synchronizeAtStdinRead
          ? ['pipe', 'pipe', 'pipe', 'pipe']
          : undefined,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
    if (typeof options.input === 'string' || options.input === undefined) {
      child.stdin.end(options.input ?? '');
    } else {
      const input = options.input;
      const deliver = (includeImmediateFirstChunk = false) => {
        let lastWriteAt = 0;
        const firstChunk = input.chunks[0];
        if (includeImmediateFirstChunk && firstChunk?.delayMs === 0) {
          child.stdin.write(firstChunk.data);
        }
        for (const [index, chunk] of input.chunks.entries()) {
          if (includeImmediateFirstChunk && index === 0 && chunk.delayMs === 0)
            continue;
          lastWriteAt = Math.max(lastWriteAt, chunk.delayMs);
          setTimeout(() => child.stdin.write(chunk.data), chunk.delayMs);
        }
        setTimeout(
          () => child.stdin.end(),
          lastWriteAt + (input.endDelayMs ?? 0),
        );
      };
      if (options.input.synchronizeAtStdinRead) {
        let gateOutput = '';
        let delivered = false;
        child.stdio[3]?.on('data', (chunk: Buffer) => {
          gateOutput += chunk.toString();
          if (!delivered && gateOutput.includes('stdin-read-start')) {
            delivered = true;
            deliver(true);
            child.stdio[3]?.write('!');
          }
        });
      } else {
        deliver();
      }
    }
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

export interface Daemon {
  child: ChildProcess;
  output(): string;
  exited: Promise<number | null>;
}

export function startDaemon(
  env: NodeJS.ProcessEnv,
  args: string[] = [],
): Daemon {
  const child = spawn(
    process.execPath,
    [BIN, 'start', '--foreground', ...args],
    {
      env,
      cwd: PACKAGE_ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  let output = '';
  child.stdout?.on('data', (chunk: Buffer) => (output += chunk.toString()));
  child.stderr?.on('data', (chunk: Buffer) => (output += chunk.toString()));
  const exited = new Promise<number | null>((resolve) =>
    child.on('exit', (code) => resolve(code)),
  );
  return { child, output: () => output, exited };
}

export async function stopDaemon(daemon: Daemon): Promise<void> {
  if (daemon.child.exitCode !== null || daemon.child.signalCode !== null)
    return;
  daemon.child.kill('SIGTERM');
  const timer = setTimeout(() => daemon.child.kill('SIGKILL'), 15_000);
  await daemon.exited;
  clearTimeout(timer);
}

export function groupAlive(pgid: number): boolean {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

export function git(args: string[], cwd?: string, input?: string): string {
  return execFileSync('git', args, {
    cwd,
    input,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    },
  }).trim();
}

/** A bare "remote" with one commit on main and a working seed for tests that publish changes. */
export function makeRemote(
  root: string,
  name = 'origin-repo',
  template?: string,
): string {
  const bare = path.join(root, `${name}.git`);
  const seed = path.join(root, `${name}-seed`);
  if (template === undefined) {
    git(['init', '--quiet', '--initial-branch=main', seed]);
    writeFileSync(path.join(seed, 'README.md'), '# seed\n');
    git(['add', '.'], seed);
    git(
      ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'seed'],
      seed,
    );
    // Cloning avoids the user's pre-push hooks.
    git(['clone', '--quiet', '--bare', seed, bare]);
    git(['remote', 'add', 'origin', bare], seed);
  } else {
    // Copy both repositories so each test can independently change the work tree, refs and config.
    cpSync(path.join(template, `${name}.git`), bare, { recursive: true });
    cpSync(path.join(template, `${name}-seed`), seed, { recursive: true });
  }
  return `file://${bare}`;
}

/** Build the pair once with sibling URLs so copies need no Git setup. */
export function makeRemoteTemplate(root: string, name = 'origin-repo'): void {
  makeRemote(root, name);
  git(
    ['config', '--local', 'remote.origin.url', `../${name}-seed`],
    path.join(root, `${name}.git`),
  );
  git(
    ['config', '--local', 'remote.origin.url', `../${name}.git`],
    path.join(root, `${name}-seed`),
  );
}

/** Publishes the seed's `main` (`makeRemote`) to its remote, by fetching rather than pushing for the same reason. */
export function publishSeed(root: string, name = 'origin-repo'): void {
  git(
    [
      'fetch',
      '--quiet',
      path.join(root, `${name}-seed`),
      '+refs/heads/main:refs/heads/main',
    ],
    path.join(root, `${name}.git`),
  );
}

export async function registerRunner(
  serverUrl: string,
  env: NodeJS.ProcessEnv,
  extra: string[] = [],
): Promise<void> {
  const result = await cli(
    [
      'register',
      '--server',
      serverUrl,
      '--token',
      'reg-token',
      '--name',
      'test-runner',
      ...extra,
    ],
    env,
  );
  if (result.code !== 0)
    throw new Error(`register failed: ${result.stderr}${result.stdout}`);
}
