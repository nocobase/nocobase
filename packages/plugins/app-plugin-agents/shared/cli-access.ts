/** What the CLI access settings and info routes answer, shared by the server and the client. */

export type CliModuleCategory = 'business' | 'system';

export interface CliCommandSummary {
  /** The command id with colons, such as `issue:comment:add`. */
  readonly commandId: string;
  /** The space-separated subcommand words, such as `issue comment add`. */
  readonly command: string;
  readonly summary: string;
  /** The longer explanation, when the command has one. */
  readonly description?: string;
  readonly method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly readOnly: boolean;
  readonly destructive: boolean;
}

export interface CliModuleView {
  readonly module: string;
  readonly name: string;
  readonly description: string;
  readonly category: CliModuleCategory;
  /** Whether the current settings expose it. */
  readonly open: boolean;
  readonly commands: readonly CliCommandSummary[];
}

/** `GET /api/agents/cli/settings`. */
export interface CliSettingsView {
  readonly enabled: boolean;
  readonly readOnly: boolean;
  /** Active CLI command name (configured override or packaged default). */
  readonly bin: string;
  /** Stored `agents.cli.bin` override, or `''` when using the packaged default. */
  readonly configuredBin: string;
  /** Packaged or deployment default command name. */
  readonly defaultBin: string;
  /** Underlying distribution product name served by `/api/agents/dist`. */
  readonly product: string;
  /** Active display name shown in dialogs, skills and `--help`. */
  readonly displayName: string;
  /** Stored `agents.cli.displayName` override, or `''` when inheriting the application default. */
  readonly configuredDisplayName: string;
  /** Inherited display name used when `configuredDisplayName` is empty. */
  readonly defaultDisplayName: string;
  /** Environment variable prefix derived from the active command name (such as `ACME_CLI`). */
  readonly envPrefix: string;
  /** Whether `bin` can be customized here (`false` for external npm-distributed CLIs). */
  readonly binEditable: boolean;
  readonly excludedModules: readonly string[];
  /** Install script path with the base path, such as `/main/api/agents/dist/installScript`. */
  readonly installScriptPath: string;
  /** Whether a distributable tarball or npm source is available for installation. */
  readonly available: boolean;
  readonly source: 'tarball' | 'npm' | null;
  readonly version: string | null;
  readonly hasSkills: boolean;
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly canManage: boolean;
  readonly modules: readonly CliModuleView[];
}

/** `PATCH /api/agents/cli/settings`. */
export interface CliSettingsChange {
  readonly revision?: string;
  readonly enabled?: boolean;
  readonly readOnly?: boolean;
  readonly bin?: string;
  readonly displayName?: string;
  readonly excludedModules?: readonly string[];
}

/** `GET /api/agents/cli/info`: what the account menu's "Use <App> in Agent" dialog shows. */
export interface CliAccessInfo {
  readonly enabled: boolean;
  readonly readOnly: boolean;
  readonly allowed: boolean;
  readonly available: boolean;
  readonly source: 'tarball' | 'npm' | null;
  readonly bin: string;
  readonly displayName: string;
  readonly envPrefix: string | null;
  readonly version: string | null;
  readonly hasSkills: boolean;
  /** Whether the caller manages CLI build/runtime artifacts (shows build instructions when unbuilt). */
  readonly canManage: boolean;
  /** Whether the caller can enable or change CLI access settings right here. */
  readonly canManageAccess: boolean;
}

/** Built-in local commands always shipped in the CLI binary alongside dynamic API commands. */
export const CLI_BUILT_IN_COMMANDS: readonly [
  'login',
  'whoami',
  'skills',
  'update',
] = ['login', 'whoami', 'skills', 'update'];

/** Valid custom CLI command name: lowercase ASCII letter followed by 1..31 lowercase letters, digits or hyphens. */
export const CLI_BIN_PATTERN: RegExp = /^[a-z][a-z0-9-]{1,31}$/u;

/** Maximum character length of a custom CLI display name. */
export const CLI_DISPLAY_NAME_MAX_LENGTH = 80;

/**
 * A display name is one line of text: it is written into the install script, `brand.json` and `llms.txt`. Rejects
 * control characters and the Unicode line and paragraph separators.
 */
export const CLI_DISPLAY_NAME_PATTERN: RegExp = /^[^\p{Cc}\u2028\u2029]*$/u;

/** Names that collide with common shell commands, runtimes or NocoBase platform binaries. */
export const RESERVED_CLI_BINS: ReadonlySet<string> = new Set([
  'main',
  'app',
  'cli',
  'node',
  'npm',
  'npx',
  'pnpm',
  'yarn',
  'sh',
  'bash',
  'zsh',
  'git',
  'curl',
  'wget',
  'sudo',
  'su',
  'ssh',
  'scp',
  'docker',
  'python',
  'python3',
  'ruby',
  'go',
  'cargo',
  'make',
  'cat',
  'ls',
  'cd',
  'cp',
  'mv',
  'rm',
  'mkdir',
  'chmod',
  'chown',
  'env',
  'test',
  'nocobase',
  'nocobase-runner',
]);

export type CliBinIssue = 'format' | 'reserved';

/** Returns `'format'` or `'reserved'` when `value` cannot be configured as a custom CLI command name, or `null`. */
export function cliBinIssue(value: string): CliBinIssue | null {
  const trimmed = value.trim();
  if (!CLI_BIN_PATTERN.test(trimmed)) return 'format';
  if (RESERVED_CLI_BINS.has(trimmed)) return 'reserved';
  return null;
}

/** Derives the uppercase environment variable prefix for a CLI command name (`acme-cli` -> `ACME_CLI`). */
export function cliEnvPrefixOf(bin: string): string {
  return bin
    .trim()
    .replace(/[^A-Za-z0-9]+/gu, '_')
    .replace(/^_+|_+$/gu, '')
    .toUpperCase();
}
