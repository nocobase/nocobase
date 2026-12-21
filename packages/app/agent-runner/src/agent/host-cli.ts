// The code host CLIs a run names (`RunGit.tools`: GitHub `gh`, GitLab `glab`, Gitea `gt`, Gitee `gitee`), found or
// installed when the agent first calls one, never while a run is prepared:
//
// 1. the machine's own on PATH, the first in PATH order that answers `--version` as the official CLI (Graphite's `gt`
//    is not Gitea's), looked up again on every call so a CLI installed on the machine later takes over;
// 2. the copy this runner installed before, in `<runner home>/host-tools/<platform>/<version>/bin/<bin>`;
// 3. otherwise installed there on the spot: the pinned release for this system and architecture, checked against its
//    SHA-256 (`gitee` with the runner's pnpm from npm), in a temporary directory renamed into place, one installation
//    per tool at a time (`acquireLock`). It uses the machine's proxy and CA variables.
//
// No sudo, nothing on the system PATH, no upgrade of an older managed copy. Automatic installation covers macOS and Linux
// on amd64 and arm64; elsewhere a missing CLI is installed by hand. A failed installation is kept in
// `<platform>/failure.json` for the heartbeat (`probeHostTools`) until one succeeds, as a one-line summary without
// command lines or paths of this machine, and fails only the call that needed it, with what to do instead.
//
// Run as a script (`<node> host-cli.js ensure <platform> <home>`, by the wrapper host-tools.ts writes on every call), it
// prints the executable's path, or the guidance on stderr and exits 1. What `--version` answered is kept in
// `host-tools/probes.json`, so a call asks an unchanged binary only once: keyed by size, modification time and mode, so
// a `chmod` asks again; a file that is not executable, or a `--version` that failed, is never kept and never used.
import { execFile } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import {
  accessSync,
  constants as fsConstants,
  realpathSync,
  statSync,
} from 'node:fs';
import {
  chmod,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import {
  HOST_TOOL_BINS,
  HOST_TOOL_PLATFORMS,
  MAX_HOST_TOOL_ERROR_LENGTH,
  redactPatterns,
  type HostToolPlatform,
  type HostToolState,
  type HostToolsReport,
} from '../protocol/index.ts';

import { acquireLock } from '../core/checkout.ts';
import { runnerHost } from '../host.ts';
import { whichAll } from './cli.ts';
import { bundledPnpmEntry } from './runner-tools.ts';

const run = promisify(execFile);

/** A system and architecture the runner installs on, as Node names them. */
export type InstallTarget =
  'darwin-x64' | 'darwin-arm64' | 'linux-x64' | 'linux-arm64';

interface ReleaseAsset {
  readonly url: string;
  readonly sha256: string;
  /** `binary`: the file is the executable; otherwise an archive holding it at `member`. */
  readonly kind: 'binary' | 'tar.gz' | 'zip';
  readonly member?: string;
}

export interface HostCliRelease {
  readonly platform: HostToolPlatform;
  readonly bin: string;
  readonly name: string;
  readonly version: string;
  /** Where people read how to install it by hand. */
  readonly docs: string;
  /** What the official CLI prints for `--version`. */
  readonly identity: RegExp;
  /** A download per target, or the npm package installed with pnpm. */
  readonly source:
    | {
        readonly kind: 'download';
        readonly assets: Readonly<Record<InstallTarget, ReleaseAsset>>;
      }
    | { readonly kind: 'npm'; readonly spec: string; readonly package: string };
}

const gh = (
  target: string,
  kind: 'tar.gz' | 'zip',
  sha256: string,
): ReleaseAsset => ({
  url: `https://github.com/cli/cli/releases/download/v2.108.0/gh_2.108.0_${target}.${kind}`,
  sha256,
  kind,
  member: `gh_2.108.0_${target}/bin/gh`,
});
const glab = (target: string, sha256: string): ReleaseAsset => ({
  url: `https://gitlab.com/api/v4/projects/gitlab-org%2Fcli/packages/generic/glab/1.140.0/glab_1.140.0_${target}.tar.gz`,
  sha256,
  kind: 'tar.gz',
  member: 'bin/glab',
});
const gitea = (target: string, sha256: string): ReleaseAsset => ({
  url: `https://gitea.com/gitea/cli/releases/download/v2.3.0/gitea-cli-2.3.0-${target}`,
  sha256,
  kind: 'binary',
});

/** The pinned releases, with the SHA-256 each project publishes beside it. */
export const HOST_CLI_RELEASES: Readonly<
  Record<HostToolPlatform, HostCliRelease>
> = {
  github: {
    platform: 'github',
    bin: 'gh',
    name: 'GitHub CLI',
    version: '2.108.0',
    docs: 'https://github.com/cli/cli#installation',
    identity: /github\.com\/cli\/cli/u,
    source: {
      kind: 'download',
      assets: {
        'linux-x64': gh(
          'linux_amd64',
          'tar.gz',
          '09e70fd99387e52be0194131aafbac111d3404970ccc0a936f77654bba5f691e',
        ),
        'linux-arm64': gh(
          'linux_arm64',
          'tar.gz',
          '46bb1b078dc84ce817b6a14dc1eeb3e1d7c7e6c16f61a84b73ed8a2f4466df02',
        ),
        'darwin-x64': gh(
          'macOS_amd64',
          'zip',
          '6cbee34b495083414c5d24539741b1cd0628ac96f8ee1007ca205f1a4a3f50c4',
        ),
        'darwin-arm64': gh(
          'macOS_arm64',
          'zip',
          '1d64e18a3b08c9c22109179b4c7e71efee59851afdcf36a67f0dbedbb77dc509',
        ),
      },
    },
  },
  gitlab: {
    platform: 'gitlab',
    bin: 'glab',
    name: 'GitLab CLI',
    version: '1.140.0',
    docs: 'https://gitlab.com/gitlab-org/cli#installation',
    identity: /^glab(?: version)? v?\d/mu,
    source: {
      kind: 'download',
      assets: {
        'linux-x64': glab(
          'linux_amd64',
          '122d79b077a23cebe169e9fc529b2fb94dcb7591babf9dfd6ece0ef32ef12b3c',
        ),
        'linux-arm64': glab(
          'linux_arm64',
          '1ba946e3599f9a32ffde4726c11aa9a24e7640ae80c6933a03e754e5600767b5',
        ),
        'darwin-x64': glab(
          'darwin_amd64',
          '33dadc388df24208e5f2366d1886d098ee1e5c679dd48d33f013336ed3c590b7',
        ),
        'darwin-arm64': glab(
          'darwin_arm64',
          'e463d3e3323ad8c6e47f9e912ed6d540dd1b847de68db8735511ab4105ab11da',
        ),
      },
    },
  },
  gitea: {
    platform: 'gitea',
    bin: 'gt',
    name: 'Gitea CLI',
    version: '2.3.0',
    docs: 'https://docs.gitea.com/cli/installation/',
    identity: /gitea\.com\/gitea\/cli/u,
    source: {
      kind: 'download',
      assets: {
        'linux-x64': gitea(
          'linux-amd64',
          'b0d151bd85c26b95b779acc18d898fd62558ddc30dcdc7053222c29a29f9c884',
        ),
        'linux-arm64': gitea(
          'linux-arm64',
          '10479699e4d7e8401a57d8bb97f79664fef94c26ca97c470af21d3e6643842ff',
        ),
        'darwin-x64': gitea(
          'darwin-amd64',
          '1ef63dc0cf6d924dc35e5d55d26e4296f27473ee29211fa539aafe506e3a9442',
        ),
        'darwin-arm64': gitea(
          'darwin-arm64',
          '12cf5b1f09d307019af52a2edde987cab82a4e69ccda358fd38b3ff6a464bc9b',
        ),
      },
    },
  },
  gitee: {
    platform: 'gitee',
    bin: 'gitee',
    name: 'Gitee CLI',
    version: '0.3.4',
    docs: 'https://gitee.com/oschina/gitee-cli',
    identity: /^gitee version v?\d/mu,
    source: {
      kind: 'npm',
      spec: '@gitee/gitee-cli@0.3.4',
      package: '@gitee/gitee-cli',
    },
  },
};

/** The platform whose CLI `bin` is, if any. */
export function hostToolPlatformOf(bin: string): HostToolPlatform | undefined {
  return HOST_TOOL_PLATFORMS.find(
    (platform) => HOST_TOOL_BINS[platform] === bin,
  );
}

/** This machine's target, or undefined where the runner does not install automatically (Windows, 32-bit…). */
export function installTarget(
  platform: string = process.platform,
  arch: string = process.arch,
): InstallTarget | undefined {
  const target = `${platform}-${arch}`;
  return target === 'darwin-x64' ||
    target === 'darwin-arm64' ||
    target === 'linux-x64' ||
    target === 'linux-arm64'
    ? target
    : undefined;
}

export function hostToolsDir(home: string): string {
  return path.join(home, 'host-tools');
}

/** Where the runner keeps (or would keep) its copy of the platform's pinned release. */
export function managedBin(
  home: string,
  platform: HostToolPlatform,
  release: HostCliRelease = HOST_CLI_RELEASES[platform],
): string {
  return path.join(
    hostToolsDir(home),
    platform,
    release.version,
    'bin',
    release.bin,
  );
}

function failureFile(home: string, platform: HostToolPlatform): string {
  return path.join(hostToolsDir(home), platform, 'failure.json');
}

/**
 * An absolute path of this machine, POSIX or Windows, not the path of a URL: `/` must not follow a word character, `:`
 * or another `/` (`https://host/a`, `host/a`), and `~/…` counts as one.
 */
const LOCAL_PATH =
  /(?:~|(?<![\w:/.~-]))\/(?:[^\s'"`/:;,()]+\/?)*|\b[A-Za-z]:\\[^\s'"`;,()]*/gu;

/**
 * A reason fit to show and report: secrets, credentials in URLs, home directories and every other path of this machine
 * replaced, one line, bounded.
 */
export function redactHostToolError(message: string, home?: string): string {
  let text = redactPatterns(message).replace(/(\w+:\/\/)[^/\s@]+@/gu, '$1');
  for (const dir of [home, os.homedir()])
    if (dir !== undefined && dir.length > 1) text = text.split(dir).join('~');
  text = text.replace(LOCAL_PATH, '<path>');
  text = text.replace(/\s+/gu, ' ').trim();
  return text.length > MAX_HOST_TOOL_ERROR_LENGTH
    ? `${text.slice(0, MAX_HOST_TOOL_ERROR_LENGTH - 1)}…`
    : text;
}

export interface FoundCli {
  readonly path: string;
  readonly source: 'system' | 'managed';
  readonly version?: string;
}

/**
 * `--version` answers by executable, file size, modification time and mode: a heartbeat starts no process once known.
 * Only answers from a binary that ran are kept.
 */
const identities = new Map<
  string,
  { key: string; version: string | undefined; official: boolean }
>();

let identitiesChanged = false;

/**
 * Forgets what `--version` answered, in this process and, given the runner's home, in what calls keep on disk, so the
 * next look and the next call both ask again (the application's "Detect again").
 */
export async function forgetHostToolProbes(home?: string): Promise<void> {
  identities.clear();
  identitiesChanged = false;
  if (home !== undefined)
    await rm(probesFile(home), { force: true }).catch(() => undefined);
}

function probesFile(home: string): string {
  return path.join(hostToolsDir(home), 'probes.json');
}

/** Takes what earlier calls learned from `--version` (`host-tools/probes.json`); a missing or broken file is no news. */
async function readProbes(home: string): Promise<void> {
  const saved = await readFile(probesFile(home), 'utf8')
    .then((text) => JSON.parse(text) as unknown)
    .catch(() => undefined);
  if (saved === null || typeof saved !== 'object') return;
  for (const [file, value] of Object.entries(saved)) {
    const entry = value as Record<string, unknown> | null;
    if (
      typeof entry?.key === 'string' &&
      typeof entry.official === 'boolean' &&
      (entry.version === undefined || typeof entry.version === 'string')
    )
      identities.set(file, {
        key: entry.key,
        official: entry.official,
        version: entry.version,
      });
  }
}

/** Keeps what this call learned for the next one; losing it only costs another `--version`. */
async function writeProbes(home: string): Promise<void> {
  if (!identitiesChanged) return;
  const file = probesFile(home);
  const temporary = `${file}.${process.pid}.${randomBytes(4).toString('hex')}`;
  try {
    await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    await writeFile(temporary, JSON.stringify(Object.fromEntries(identities)));
    await rename(temporary, file);
  } catch {
    await rm(temporary, { force: true }).catch(() => undefined);
  }
}

function executable(file: string): boolean {
  try {
    accessSync(file, fsConstants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Whether the runner's own copy can run: the one check the heartbeat (`findHostCli`) and a call (`installHostCli`, before
 * and after its lock) share, so a copy that lost its execute permission reads as missing and is installed again.
 */
function usableManaged(bin: string): boolean {
  return executable(bin);
}

async function identify(
  file: string,
  release: HostCliRelease,
): Promise<{ version: string | undefined; official: boolean }> {
  let key: string;
  try {
    // Changing only the mode keeps size and modification time: the mode is part of the key, and a file this process may
    // not execute is nobody's CLI, whatever an earlier look learned.
    accessSync(file, fsConstants.X_OK);
    const info = statSync(file);
    key = `${info.size}:${info.mtimeMs}:${info.mode}`;
  } catch {
    return { version: undefined, official: false };
  }
  const known = identities.get(file);
  if (known?.key === key) return known;
  let ran = true;
  const output = await run(file, ['--version'], {
    timeout: 5_000,
    env: { ...process.env, NO_COLOR: '1' },
  })
    .then(({ stdout, stderr }) => `${stdout}\n${stderr}`)
    .catch((error: { stdout?: string; stderr?: string }) => {
      ran = false;
      return `${error.stdout ?? ''}\n${error.stderr ?? ''}`;
    });
  // A failed run (a timeout, a busy file, a broken interpreter, an exit code other than 0) is not a CLI to use, whatever
  // it printed, and is not kept: the next look asks again.
  if (!ran) return { version: undefined, official: false };
  const official = release.identity.test(output);
  const version = official
    ? /v?(\d+\.\d+\.\d+[\w.+-]*)/u.exec(output)?.[1]
    : undefined;
  const answer = { key, version, official };
  identities.set(file, answer);
  identitiesChanged = true;
  return answer;
}

/**
 * The first official CLI on `searchPath`, in PATH order and past another project's binary of the same name, or the
 * runner's copy; undefined when neither exists.
 */
export async function findHostCli(
  platform: HostToolPlatform,
  options: { readonly home: string; readonly searchPath?: string },
): Promise<FoundCli | undefined> {
  const release = HOST_CLI_RELEASES[platform];
  for (const system of whichAll(
    release.bin,
    options.searchPath ?? process.env.PATH ?? '',
  )) {
    const { official, version } = await identify(system, release);
    if (official)
      return {
        path: system,
        source: 'system',
        ...(version ? { version } : {}),
      };
  }
  const managed = managedBin(options.home, platform);
  if (usableManaged(managed))
    return { path: managed, source: 'managed', version: release.version };
  return undefined;
}

export class HostCliUnavailableError extends Error {
  override name = 'HostCliUnavailableError';
}

export interface InstallHostCliOptions {
  readonly home: string;
  readonly target?: InstallTarget | undefined;
  readonly fetch?: typeof fetch;
  /** Installs the npm package into a directory; the runner's pnpm by default. */
  readonly npm?: (spec: string, dir: string) => Promise<void>;
  /** How long to wait for another process installing the same tool. */
  readonly lockTimeoutMs?: number;
  readonly log?: (message: string) => void;
  /** The releases to install; tests give their own. */
  readonly releases?: Readonly<Record<HostToolPlatform, HostCliRelease>>;
}

async function download(
  asset: ReleaseAsset,
  fetcher: typeof fetch,
): Promise<Buffer> {
  const response = await fetcher(asset.url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(180_000),
  });
  if (!response.ok)
    throw new Error(
      `downloading ${asset.url} answered HTTP ${response.status}`,
    );
  const body = Buffer.from(await response.arrayBuffer());
  const sha256 = createHash('sha256').update(body).digest('hex');
  if (sha256 !== asset.sha256)
    throw new Error(
      `${asset.url} does not match its published SHA-256 (got ${sha256})`,
    );
  return body;
}

/**
 * What a failed package manager said, without its command line: the exit code or signal and its last error line
 * (`ERR_PNPM_FETCH_404 …`, `npm error code E404`). Paths in it are removed when it is reported (`redactHostToolError`).
 */
function packageManagerFailure(tool: string, spec: string, error: unknown) {
  const failed = error as {
    code?: unknown;
    signal?: unknown;
    killed?: unknown;
    stderr?: unknown;
    stdout?: unknown;
  };
  const how =
    failed.killed === true
      ? 'timed out'
      : typeof failed.code === 'number'
        ? `exited with ${failed.code}`
        : typeof failed.signal === 'string'
          ? `stopped by ${failed.signal}`
          : typeof failed.code === 'string'
            ? `could not start (${failed.code})`
            : 'failed';
  const said = [failed.stderr, failed.stdout]
    .map((text) => (typeof text === 'string' ? text : ''))
    .join('\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /\b(?:ERR_|E\d{3}\b|error|ERR!)/iu.test(line))
    .pop();
  return new Error(
    `${tool} could not install ${spec}: it ${how}${said ? `: ${said}` : ''}`,
  );
}

async function defaultNpm(spec: string, dir: string): Promise<void> {
  const pnpm = bundledPnpmEntry();
  const [tool, command, args] =
    pnpm === undefined
      ? [
          'npm',
          'npm',
          ['install', '--no-save', '--no-audit', '--no-fund', spec],
        ]
      : ['pnpm', process.execPath, [pnpm, 'add', spec, '--ignore-workspace']];
  await run(command, args, {
    cwd: dir,
    timeout: 300_000,
    maxBuffer: 16 * 1024 * 1024,
  }).catch((error: unknown) => {
    throw packageManagerFailure(tool, spec, error);
  });
}

/** Puts the release's executable at `<dir>/bin/<bin>`; `final` is where `dir` will be once renamed. */
async function unpack(
  release: HostCliRelease,
  dir: string,
  final: string,
  options: InstallHostCliOptions,
  target: InstallTarget,
): Promise<void> {
  const bin = path.join(dir, 'bin', release.bin);
  await mkdir(path.dirname(bin), { recursive: true, mode: 0o700 });
  if (release.source.kind === 'npm') {
    await writeFile(path.join(dir, 'package.json'), '{"private":true}\n');
    await (options.npm ?? defaultNpm)(release.source.spec, dir);
    // The package's JavaScript entry only picks the platform's binary; run that binary directly, so no Node is needed.
    const native = `gitee-cli-${target.replace('x64', 'amd64')}`;
    // pnpm links the package's dependencies beside its real directory, not beside the link.
    const require = createRequire(
      realpathSync(
        path.join(dir, 'node_modules', release.source.package, 'package.json'),
      ),
    );
    const found = require.resolve(`@gitee/${native}/bin/${native}`);
    const relative = path.relative(realpathSync(dir), found);
    const quote = (value: string): string =>
      `'${value.replace(/'/g, `'\\''`)}'`;
    await writeFile(
      bin,
      `#!/bin/sh\nGITEE_INSTALL_METHOD=npm GITEE_NPM_PACKAGE_ROOT=${quote(path.join(final, 'node_modules', release.source.package))} exec ${quote(path.join(final, relative))} "$@"\n`,
      { mode: 0o755 },
    );
    return;
  }
  const asset = release.source.assets[target];
  const body = await download(asset, options.fetch ?? fetch);
  if (asset.kind === 'binary') {
    await writeFile(bin, body, { mode: 0o755 });
  } else {
    const archive = path.join(dir, `download.${asset.kind}`);
    const out = path.join(dir, 'unpacked');
    await writeFile(archive, body);
    await mkdir(out, { recursive: true });
    // GNU tar reads gzip with -x alone; macOS's bsdtar also reads the zip archives GitHub ships for macOS.
    await run('tar', ['-xf', archive, '-C', out, asset.member!], {
      timeout: 120_000,
    }).catch(() => {
      throw new Error(`could not unpack ${asset.member!} from ${asset.url}`);
    });
    await rename(path.join(out, asset.member!), bin);
    await rm(archive, { force: true });
    await rm(out, { recursive: true, force: true });
  }
  await chmod(bin, 0o755);
}

/**
 * Installs the platform's pinned CLI into the runner's directory and answers its path; the copy already there when
 * it can run, a fresh one in its place when it cannot (a lost execute permission). Records a failure for the heartbeat and throws `HostCliUnavailableError` with the redacted reason.
 */
export async function installHostCli(
  platform: HostToolPlatform,
  options: InstallHostCliOptions,
): Promise<string> {
  const release = (options.releases ?? HOST_CLI_RELEASES)[platform];
  const bin = managedBin(options.home, platform, release);
  if (usableManaged(bin)) return bin;
  const target = 'target' in options ? options.target : installTarget();
  const failure = failureFile(options.home, platform);
  const final = path.dirname(path.dirname(bin));
  let lock: { release(): Promise<void> } | undefined;
  try {
    // Recorded like any other failure: after a call that could not get the CLI, the heartbeat says so.
    if (target === undefined)
      throw new Error(
        `the runner does not install ${release.bin} automatically on ${process.platform}/${process.arch}`,
      );
    lock = await acquireLock(`${final}.lock`, {
      timeoutMs: options.lockTimeoutMs ?? 300_000,
    });
    if (usableManaged(bin)) return bin;
    const temporary = `${final}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`;
    try {
      options.log?.(
        `host tools: installing ${release.name} ${release.version} into ${final}`,
      );
      await unpack(release, temporary, final, options, target);
      await rm(final, { recursive: true, force: true });
      await rename(temporary, final);
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
    await rm(failure, { force: true });
    return bin;
  } catch (error) {
    const reason = redactHostToolError(
      error instanceof Error ? error.message : String(error),
      options.home,
    );
    await mkdir(path.dirname(failure), { recursive: true, mode: 0o700 }).catch(
      () => undefined,
    );
    await writeFile(
      failure,
      JSON.stringify({ error: reason, at: new Date().toISOString() }),
    ).catch(() => undefined);
    throw new HostCliUnavailableError(reason);
  } finally {
    await lock?.release();
  }
}

/** How a wrapper in `wrapperDir` runs this file to get the platform's CLI: the runner's Node with its resolve hooks. */
export function hostCliCommand(
  platform: HostToolPlatform,
  home: string,
  wrapperDir: string,
): string[] {
  const extension = import.meta.filename.endsWith('.ts') ? 'ts' : 'js';
  return [
    process.execPath,
    '--import',
    path.resolve(import.meta.dirname, '../../bin/source-hooks.js'),
    path.join(import.meta.dirname, `host-cli.${extension}`),
    'ensure',
    platform,
    home,
    wrapperDir,
  ];
}

/** The command people run to install a platform's CLI by hand into the runner's directory. */
export function installCommand(
  platform: HostToolPlatform,
  bin = 'nocobase-runner',
): string {
  return `${bin} host-tools install ${platform}`;
}

/** What the agent reads when a call cannot get the CLI: what is missing, why, and what to do instead. */
export function hostCliGuidance(
  platform: HostToolPlatform,
  reason: string,
  bin?: string,
): string {
  const release = HOST_CLI_RELEASES[platform];
  return [
    `nocobase-runner: ${release.bin} (${release.name}) is not installed on this runner and could not be installed: ${reason}`,
    `To install it, run \`${installCommand(platform, bin)}\` on the runner's machine, or install it by hand: ${release.docs}`,
    'Do not try to install it yourself in this run; tell the user that this runtime needs it.',
  ].join('\n');
}

/** The CLI to run: found, or installed now. Throws `HostCliUnavailableError` with the redacted reason. */
export async function ensureHostCli(
  platform: HostToolPlatform,
  options: InstallHostCliOptions & { readonly searchPath?: string },
): Promise<string> {
  const found = await findHostCli(platform, options);
  if (found !== undefined) return found.path;
  return installHostCli(platform, options);
}

/** The state of every platform's CLI, for the heartbeat and `nocobase-runner status`; no path leaves this machine. */
export async function probeHostTools(
  home: string,
  searchPath: string = process.env.PATH ?? '',
): Promise<HostToolsReport> {
  const tools = await Promise.all(
    HOST_TOOL_PLATFORMS.map(async (platform): Promise<HostToolState> => {
      const bin = HOST_TOOL_BINS[platform];
      const found = await findHostCli(platform, { home, searchPath });
      if (found !== undefined)
        return {
          platform,
          bin,
          status: 'ready',
          source: found.source,
          ...(found.version ? { version: found.version.slice(0, 64) } : {}),
        };
      const failure = await readFile(failureFile(home, platform), 'utf8')
        .then((text) => JSON.parse(text) as { error?: unknown })
        .catch(() => undefined);
      return failure === undefined
        ? { platform, bin, status: 'missing' }
        : {
            platform,
            bin,
            status: 'failed',
            error: redactHostToolError(
              typeof failure.error === 'string'
                ? failure.error
                : 'installation failed',
              home,
            ),
          };
    }),
  );
  return { installSupported: installTarget() !== undefined, tools };
}

/** Lets `fetch` use the machine's HTTP(S)_PROXY and NO_PROXY, as the rest of its tools do. */
export function useEnvironmentProxy(): void {
  const set = (http as { setGlobalProxyFromEnv?: () => void })
    .setGlobalProxyFromEnv;
  if (typeof set === 'function') set();
}

async function main(args: string[]): Promise<number> {
  const [command, platformArg, home, wrapperDir] = args;
  const platform = HOST_TOOL_PLATFORMS.find((name) => name === platformArg);
  if (command !== 'ensure' || platform === undefined || home === undefined) {
    process.stderr.write(
      'usage: host-cli ensure <github|gitlab|gitea|gitee> <runner home> [wrapper dir]\n',
    );
    return 2;
  }
  useEnvironmentProxy();
  // The wrapper's own directory is first on PATH: looking there would find the wrapper itself.
  const searchPath = (process.env.PATH ?? '')
    .split(path.delimiter)
    .filter(
      (dir) =>
        dir !== '' &&
        (wrapperDir === undefined ||
          path.resolve(dir) !== path.resolve(wrapperDir)),
    )
    .join(path.delimiter);
  await readProbes(home);
  try {
    process.stdout.write(
      `${await ensureHostCli(platform, { home, searchPath })}\n`,
    );
    return 0;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    process.stderr.write(
      `${hostCliGuidance(platform, reason, runnerHost().bin)}\n`,
    );
    return 1;
  } finally {
    await writeProbes(home);
  }
}

if (
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  process.exitCode = await main(process.argv.slice(2));
