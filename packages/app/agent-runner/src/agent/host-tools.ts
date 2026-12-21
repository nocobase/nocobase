// Wrappers for `git` and the code host CLIs (`gh`, `glab`), put first on the agent's PATH beside the application CLI's
// shim. They keep a run's credentials where the runner gives them:
//
// - a code host CLI the run names (`RunGit.tools`) runs with the current credential of its repository: each call asks
//   the worker through the credential helper (`<index> env <spec>`), exports the variables and execs the real binary.
//   Outside a run it runs as it is; when the runner cannot give a credential it fails with the runner's reason rather
//   than falling back to this machine's login;
// - every run refuses what would store or show a credential beyond it: `gh`/`glab` logins and token output
//   (`HOST_LOGIN_COMMANDS`), `credential.*` set with `-c`/`--config-env` or written outside the repository's own config,
//   and git URLs with a user in them (`GUARD_SCRIPT`).
//
// A code host CLI the run names but the machine lacks (or has only under another project's name, like Graphite's `gt`)
// still gets a wrapper: its first call installs the official one into the runner's directory (host-cli.ts) and goes on,
// or fails with what to do instead. Preparing the run downloads nothing. Any other tool the host lacks gets no wrapper. Like the keychain guards, they stop the casual path only: the runner is not a
// security boundary, and the agent can still call a binary by its absolute path.
import {
  chmod,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';

import type { RunGitTool } from '../protocol/index.ts';
import { which } from './cli.ts';
import {
  findHostCli,
  hostCliCommand,
  hostToolPlatformOf,
  managedBin,
} from './host-cli.ts';

/** The first line after the shebang of every wrapper, by which a later run finds and replaces them. */
export const WRAPPER_MARKER = '# nocobase-runner host tool wrapper';

/** The tools wrapped whenever they are installed, credential or not. */
export const GUARDED_TOOLS: readonly string[] = [
  'git',
  'gh',
  'glab',
  'gitee',
  'gt',
];

/** `<bin> auth <subcommand>` that would change this machine's login or print the credential. */
export const HOST_LOGIN_COMMANDS: Readonly<Record<string, readonly string[]>> =
  {
    gh: ['login', 'logout', 'refresh', 'setup-git', 'switch', 'token'],
    glab: ['login', 'logout', 'token'],
    gitee: ['login', 'logout', 'token'],
    gt: ['login', 'logout', 'token', 'refresh', 'switch', 'setup-git'],
  };

export const GUARD_FILE = 'git-guard-nocobase-runner.mjs';

/**
 * The git guard, run by the `git` wrapper as `<node> <file> <args…>` for the calls its quick filter cannot pass. It
 * exits 1 with the reason on stderr when the call is refused, 0 otherwise; it also exports the check as `refusal(args)`.
 */
export const GUARD_SCRIPT: string = `// Installed by nocobase-runner: refuses git calls that would store a credential beyond the run.
import { fileURLToPath } from 'node:url';

// A URL argument (or an option's value) with a user in it: any user for HTTP, a password for any other scheme.
const URL_WITH_USER = /^(?:-[^=]*=)?(?:https?:\\/\\/[^\\/\\s@]+@|[a-z][a-z0-9+.-]*:\\/\\/[^\\/\\s@:]*:[^\\/\\s@]*@)/i;
const GLOBAL_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env', '--exec-path']);
const READS = new Set(['--get', '--get-all', '--get-regexp', '--get-urlmatch', '-l', '--list', '--get-color', '--get-colorbool']);
const CREDENTIAL_KEY = /^credential(\\.|=|$)/i;
const EXTRA_HEADER_KEY = /^http\\..*extraheader$/i;
const BECAUSE = ' The run\\'s git already authenticates through the runner.';

export function refusal(args) {
  if (args.some((arg) => URL_WITH_USER.test(arg)))
    return 'refused: do not put a user or a credential in a git URL; use the repository URL without one.' + BECAUSE;
  let at = 0;
  while (at < args.length && args[at].startsWith('-')) {
    const arg = args[at];
    const value = GLOBAL_WITH_VALUE.has(arg) ? args[at + 1] ?? '' : arg.startsWith('--config-env=') ? arg.slice(13) : '';
    if ((arg === '-c' || arg.startsWith('--config-env')) && CREDENTIAL_KEY.test(value))
      return 'refused: the run may not set credential.* for a git command (' + arg + ').' + BECAUSE;
    at += GLOBAL_WITH_VALUE.has(arg) ? 2 : 1;
  }
  const command = args[at];
  const rest = args.slice(at + 1);
  if (command === 'credential' && (rest[0] === 'approve' || rest[0] === 'store'))
    return 'refused: the run may not store credentials with git.' + BECAUSE;
  if (command !== 'config') return null;
  const outside = rest.some((arg) => arg === '--global' || arg === '--system' || arg === '-f' || arg === '--file' || arg.startsWith('--file='));
  if (outside && rest.some((arg) => arg === '--edit' || arg === '-e') || (outside && rest.filter((arg) => !arg.startsWith('-'))[0] === 'edit'))
    return 'refused: the run may not edit git configuration outside the repository.' + BECAUSE;
  const words = rest.filter((arg, index) => !arg.startsWith('-') && rest[index - 1] !== '-f' && rest[index - 1] !== '--file');
  if (rest.some((arg) => READS.has(arg)) || words[0] === 'get' || words[0] === 'list') return null;
  // The task's working directory is shared across runs, so a header is refused in the repository's config too.
  const unset = words[0] === 'unset' || rest.some((arg) => arg === '--unset' || arg === '--unset-all');
  if (!unset && words.some((word) => EXTRA_HEADER_KEY.test(word)))
    return 'refused: the run may not set http.*.extraHeader in git configuration.' + BECAUSE;
  if (!words.some((word) => CREDENTIAL_KEY.test(word))) return null;
  if (!outside) return null;
  return 'refused: the run may change credential settings only in the repository (not with --global, --system or --file).' + BECAUSE;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const reason = refusal(process.argv.slice(2));
  if (reason !== null) {
    process.stderr.write('nocobase-runner: ' + reason + '\\n');
    process.exit(1);
  }
}
`;

const quote = (value: string): string => `'${value.replace(/'/g, `'\\''`)}'`;

/** Writes the guard into `dir` (the runner's own directory), replacing an older copy atomically; answers its path. */
export async function installCommandGuard(dir: string): Promise<string> {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const file = path.join(dir, GUARD_FILE);
  const temporary = `${file}.${process.pid}.${randomBytes(4).toString('hex')}`;
  await writeFile(temporary, GUARD_SCRIPT, { mode: 0o755 });
  await rename(temporary, file);
  return file;
}

/** The `git` wrapper: hands calls that might store a credential to the guard first. */
export function gitWrapperScript(
  real: string,
  guard: string,
  node: string = process.execPath,
  sshPushCommand?: string,
): string {
  return [
    '#!/bin/sh',
    WRAPPER_MARKER,
    'for arg do',
    '  case "$arg" in',
    `    config|credential|-c|--config-env*|*://*@*) ${quote(node)} ${quote(guard)} "$@" || exit 1; break ;;`,
    '  esac',
    'done',
    ...(sshPushCommand === undefined
      ? []
      : [
          'for arg do',
          '  case "$arg" in',
          `    push) exec ${sshPushCommand} ${quote(real)} "$@" ;;`,
          '  esac',
          'done',
        ]),
    `exec ${quote(real)} "$@"`,
    '',
  ].join('\n');
}

/** Where a code host CLI wrapper gets the run's credential: the helper and the repository's index in the broker. */
export interface ToolCredential {
  readonly helper: string;
  readonly index: number;
  readonly env: RunGitTool['env'];
}

/**
 * A code host CLI the machine lacks: the wrapper runs `managed` once it exists, and until then `ensure`, which installs
 * it and prints its path, or explains on stderr why it cannot (host-cli.ts).
 */
export interface LazyCli {
  readonly managed: string;
  readonly ensure: readonly string[];
}

/** A `gh`/`glab` wrapper: refuses logins, and with `credential` runs the tool with the run's credential. */
export function hostToolWrapperScript(
  bin: string,
  real: string | LazyCli,
  credential?: ToolCredential,
  node: string = process.execPath,
): string {
  const lines = ['#!/bin/sh', WRAPPER_MARKER];
  const logins = HOST_LOGIN_COMMANDS[bin] ?? [];
  if (logins.length > 0 && bin !== 'gitee')
    lines.push(
      'if [ "$1" = auth ]; then',
      '  case "$2" in',
      `    ${logins.join('|')})`,
      // `bin` matches RUN_GIT_TOOL_BIN_PATTERN, so it is safe inside double quotes.
      `      echo "nocobase-runner: refused: '${bin} auth $2' would change this machine's login or show the run's credential. The run's ${bin} already uses the credential the runner gives it." >&2`,
      '      exit 1 ;;',
      '    status)',
      '      for arg do',
      '        case "$arg" in',
      `          -t|--show-token) echo "nocobase-runner: refused: '${bin} auth status $arg' would show the run's credential." >&2; exit 1 ;;`,
      '        esac',
      '      done ;;',
      '  esac',
      'fi',
    );
  if (bin === 'gitee')
    lines.push(
      // Track command positions separately from option values. A title/body may itself be "auth", "login" or a URL.
      'command=',
      'subcommand=',
      'value_for=',
      'positional=',
      'for arg do',
      '  if [ -n "$value_for" ]; then',
      '    case "$value_for" in',
      '      --hostname) if [ "$arg" != gitee.com ]; then echo "nocobase-runner: refused: only gitee.com is supported." >&2; exit 1; fi ;;',
      '    esac',
      '    value_for=',
      '    continue',
      '  fi',
      '  if [ -z "$positional" ]; then',
      '    if [ "$command:$subcommand" = auth:status ]; then',
      '      case "$arg" in -t|--show-token|--show-token=*) echo "nocobase-runner: refused: gitee may not show credentials during a run." >&2; exit 1 ;; esac',
      '    fi',
      '    case "$arg" in',
      '      --) positional=1; continue ;;',
      '      --hostname=*) if [ "$arg" != --hostname=gitee.com ]; then echo "nocobase-runner: refused: only gitee.com is supported." >&2; exit 1; fi; continue ;;',
      '      --method=*) continue ;;',
      '      --hostname|--method|-m|--title|-t|--body|-b|--repo|-R|--head|--base|--sha|--field|-f|--header|-H|--state|-s|--assignee|-a|--reviewer|-r|--label|-l|--limit|-L|--page|--per-page|--search|--jq)',
      '        value_for=$arg; continue ;;',
      '      -m?*) continue ;;',
      // Keep option values in bundled short flags from being interpreted as command words.
      '      -q?*|-j?*|-V?*|-h?*)',
      '        short=${arg#-}',
      '        while [ -n "$short" ]; do',
      '          case "$short" in',
      '            q*|j*|V*|h*) short=${short#?} ;;',
      '            m*) short=${short#m}; if [ -z "$short" ]; then value_for=--method; fi; break ;;',
      '            R*) short=${short#R}; if [ -z "$short" ]; then value_for=--repo; fi; break ;;',
      '            *) break ;;',
      '          esac',
      '        done; continue ;;',
      '    esac',
      '    case "$arg" in -*) continue ;; esac',
      '  fi',
      '  if [ -z "$command" ]; then command=$arg; continue; fi',
      '  if [ -z "$subcommand" ]; then subcommand=$arg; fi',
      '  case "$command:$subcommand" in',
      '    auth:login|auth:logout|auth:token|config:set|alias:set|alias:delete|alias:rm)',
      '      echo "nocobase-runner: refused: gitee may not persist or show credentials during a run." >&2; exit 1 ;;',
      '  esac',
      '  case "$command:$subcommand:$arg" in',
      '    api:*:https://gitee.com/*|pipeline:request:https://go-api.gitee.com/*) ;;',
      '    api:*:*://*|pipeline:request:*://*) echo "nocobase-runner: refused: only public Gitee API URLs are supported." >&2; exit 1 ;;',
      '  esac',
      'done',
    );
  if (bin === 'gt') {
    const base = credential?.env.GITEA_INSTANCE_URL;
    const expected = typeof base === 'string' ? base : '';
    const guard = `
const args = process.argv.slice(1);
const base = ${JSON.stringify(expected)};
const sameInstance = (value) => { try { const given = new URL(value); const expected = new URL(base); const prefix = expected.pathname.endsWith('/') ? expected.pathname.slice(0, -1) : expected.pathname; return !given.username && !given.password && given.origin === expected.origin && given.pathname.startsWith(prefix + '/'); } catch { return false; } };
const fail = () => { process.stderr.write('nocobase-runner: refused: gt may not change credentials, configuration or the run instance.\\n'); process.exit(1); };
const values = new Set(['--repo','-R','--title','-t','--body','-b','--body-file','-F','--head','-H','--base','-B','--label','-l','--reviewer','-r','--assignee','-a','--field','-f','--header','--method','-X','--json','--jq','-q','--limit','-L','--page','--state','--output','--milestone','-m','--ref','--remote','--cwd']);
let command = ''; let subcommand = '';
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (/^--(?:host|user|sudo|config)(?:=|$)/.test(arg)) fail();
  if (arg.startsWith('-')) {
    const key = arg.split('=')[0];
    const inline = arg.includes('=') ? arg.slice(arg.indexOf('=') + 1) : null;
    const value = values.has(key) ? (inline ?? args[++i]) : /^-R./.test(arg) ? arg.slice(2) : null;
    if ((key === '--repo' || key === '-R' || /^-R./.test(arg)) && value?.includes(':') && !sameInstance(value)) fail();
    continue;
  }
  if (!command) { command = arg; if (!['pr','issue','repo','run','workflow','api','help','version','completion'].includes(command)) fail(); continue; }
  if (!subcommand) subcommand = arg;
  if (command === 'auth' && subcommand !== 'status') fail();
  if (command === 'repo' && subcommand === 'set-default') fail();
  if (command === 'api' && (arg.includes('://') || arg.startsWith('//') || arg.includes('..') || arg.includes('\\\\'))) fail();
  if (command === 'repo' && subcommand === 'clone' && arg.includes(':') && !sameInstance(arg)) fail();
}
if (command === 'auth' && args.some(arg => /^--show-token(?:=|$)|^-t$/.test(arg))) fail();
`;
    lines.push(`${quote(node)} -e ${quote(guard)} -- "$@" || exit 1`);
  }
  // Refusals above need no binary; finding (or installing) it comes before the credential is asked for.
  if (typeof real === 'string') lines.push(`real=${quote(real)}`);
  else
    lines.push(
      `real=${quote(real.managed)}`,
      'if [ ! -x "$real" ]; then',
      `  real=$(${real.ensure.map(quote).join(' ')}) || exit $?`,
      'fi',
    );
  if (credential !== undefined)
    lines.push(
      `exports=$(${quote(node)} ${quote(credential.helper)} ${credential.index} env ${quote(JSON.stringify(credential.env))}) || exit 1`,
      'eval "$exports"',
    );
  if (bin === 'gitee' && credential !== undefined)
    lines.push(
      // These environment values override both inherited variables and config.yml in the official CLI.
      'export GITEE_API_PREFIX=https://gitee.com/api/v5',
      'export GITEE_GO_API_HOST=go-api.gitee.com',
    );
  if (bin === 'gt' && credential !== undefined) {
    lines.push(
      'unset GITEA_CLI_HOST GITEA_CLI_USER GITEA_CLI_REPO GITEA_INSTANCE_INSECURE GITEA_INSTANCE_SSH_HOST GITEA_SERVER_URL',
      'export GITEA_CLI_HOST="$GITEA_INSTANCE_URL"',
      'export GITEA_CLI_NO_EXTENSIONS=1 GITEA_CLI_NO_UPDATE_NOTIFIER=1',
      'gt_config=$(mktemp -d) || exit 1',
      'export GITEA_CLI_CONFIG_DIR="$gt_config"',
      'trap \'rm -rf "$gt_config"\' EXIT',
      '"$real" --host "$GITEA_INSTANCE_URL" "$@"',
      'exit $?',
      '',
    );
    return lines.join('\n');
  }
  lines.push(
    `exec "$real"${bin === 'gitee' ? ' --hostname gitee.com' : ''} "$@"`,
    '',
  );
  return lines.join('\n');
}

/** Removes the wrappers an earlier run left in `binDir`, which may name another run's repositories. */
export async function removeHostToolWrappers(binDir: string): Promise<void> {
  let names: string[];
  try {
    names = await readdir(binDir);
  } catch {
    return;
  }
  for (const name of names) {
    const file = path.join(binDir, name);
    const head = await readFile(file, 'utf8')
      .then((text) => text.slice(0, 200))
      .catch(() => '');
    if (head.split('\n')[1] === WRAPPER_MARKER) await rm(file, { force: true });
  }
}

export interface WriteHostToolsOptions {
  binDir: string;
  /** The runner's directory for its helpers (`installCredentialHelper`, `installCommandGuard`). */
  helpersDir: string;
  /** The credential helper, when the run has repository credentials. */
  helper?: string;
  /** The URLs the broker answers for, in its order. */
  urls?: readonly string[];
  tools?: readonly RunGitTool[];
  sshPushCommand?: string;
  /** Where real binaries are looked for, outside `binDir`. */
  searchPath?: string;
  /** The runner's home: with it, a code host CLI the run names is installed on its first call when missing. */
  home?: string;
  log?: (message: string) => void;
}

export interface HostToolsResult {
  /** Bins wrapped with the run's credential. */
  readonly credentialed: readonly string[];
  /** Every bin wrapped. */
  readonly wrapped: readonly string[];
}

/** Writes the run's wrappers into `binDir`, replacing those of an earlier run. */
export async function writeHostTools(
  options: WriteHostToolsOptions,
): Promise<HostToolsResult> {
  const { binDir } = options;
  await removeHostToolWrappers(binDir);
  const others = (options.searchPath ?? process.env.PATH ?? '')
    .split(path.delimiter)
    .filter((dir) => dir !== '' && path.resolve(dir) !== path.resolve(binDir))
    .join(path.delimiter);
  const byBin = new Map((options.tools ?? []).map((tool) => [tool.bin, tool]));
  const bins = [...new Set([...GUARDED_TOOLS, ...byBin.keys()])];
  const wrapped: string[] = [];
  const credentialed: string[] = [];
  let guard: string | undefined;
  for (const bin of bins) {
    const platform = byBin.has(bin) ? hostToolPlatformOf(bin) : undefined;
    let real: string | LazyCli | undefined;
    if (platform !== undefined && options.home !== undefined) {
      const found = await findHostCli(platform, {
        home: options.home,
        searchPath: others,
      });
      real = found?.path ?? {
        managed: managedBin(options.home, platform),
        ensure: hostCliCommand(platform, options.home, binDir),
      };
      if (found === undefined)
        options.log?.(
          `host tools: ${bin} is not installed; it is installed on its first call`,
        );
    } else real = which(bin, others);
    if (real === undefined) {
      if (byBin.has(bin))
        options.log?.(`host tools: ${bin} is not installed; no wrapper`);
      continue;
    }
    let script: string;
    if (bin === 'git') {
      guard ??= await installCommandGuard(options.helpersDir);
      script = gitWrapperScript(
        real as string,
        guard,
        process.execPath,
        options.sshPushCommand,
      );
    } else {
      const tool = byBin.get(bin);
      const index =
        tool === undefined ? -1 : (options.urls ?? []).indexOf(tool.url);
      if (tool !== undefined && (index === -1 || options.helper === undefined))
        options.log?.(
          `host tools: ${bin}: ${tool.url} has no credential in this run; wrapped without one`,
        );
      const credential =
        tool !== undefined && index !== -1 && options.helper !== undefined
          ? { helper: options.helper, index, env: tool.env }
          : undefined;
      script = hostToolWrapperScript(bin, real, credential);
      if (credential !== undefined) credentialed.push(bin);
    }
    await mkdir(binDir, { recursive: true, mode: 0o700 });
    const file = path.join(binDir, bin);
    await writeFile(file, script, { mode: 0o700 });
    await chmod(file, 0o700);
    wrapped.push(bin);
  }
  return { credentialed, wrapped };
}
