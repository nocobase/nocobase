/**
 * External CLI access settings, kept under `agents.cli` alongside deployment-only packaging keys (`name`, `package`,
 * `credentialFile`) so `config.yml` can set a baseline and System settings › AI › CLI stores runtime changes through
 * the configuration store, which apply immediately on every instance.
 */
import {
  CLI_DISPLAY_NAME_MAX_LENGTH,
  CLI_DISPLAY_NAME_PATTERN,
  cliBinIssue,
} from '../../shared/cli-access.js';
import { isModuleId } from '../mcp/config.js';

/** Runtime-writable fields under `agents.cli`. */
export interface CliAccessConfig {
  /** Whether external CLI access is on; off by default. Hosted runners and online sandboxes are unaffected. */
  readonly enabled?: boolean;
  /** Offer and allow only read commands for external CLI sessions; off by default. */
  readonly readOnly?: boolean;
  /** Custom CLI command name (empty string inherits the packaged/deployment default). */
  readonly bin?: string;
  /** Custom display name shown in install dialogs, skills and `--help` (empty string inherits the app title). */
  readonly displayName?: string;
  /** Modules switched off for external CLI access, business and system alike; every other module is open. */
  readonly excludedModules?: readonly string[];
}

/** Resolved runtime settings of `agents.cli` with defaults filled in. */
export interface CliAccessSettings {
  readonly enabled: boolean;
  readonly readOnly: boolean;
  readonly bin?: string;
  readonly displayName?: string;
  readonly excludedModules: readonly string[];
}

/** The configuration paths System settings › AI › CLI writes. */
export const CLI_ACCESS_CONFIG_PATHS: {
  readonly enabled: 'agents.cli.enabled';
  readonly readOnly: 'agents.cli.readOnly';
  readonly bin: 'agents.cli.bin';
  readonly displayName: 'agents.cli.displayName';
  readonly excludedModules: 'agents.cli.excludedModules';
} = {
  enabled: 'agents.cli.enabled',
  readOnly: 'agents.cli.readOnly',
  bin: 'agents.cli.bin',
  displayName: 'agents.cli.displayName',
  excludedModules: 'agents.cli.excludedModules',
};

function moduleList(value: unknown): readonly string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter(isModuleId))].sort();
}

function optionalText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** The CLI access settings `config` describes; anything missing or malformed takes its default. */
export function cliAccessSettingsOf(
  config: CliAccessConfig | undefined,
): CliAccessSettings {
  const bin = optionalText(config?.bin);
  const displayName = optionalText(config?.displayName);
  return {
    enabled: config?.enabled === true,
    readOnly: config?.readOnly === true,
    ...(bin && !cliBinIssue(bin) ? { bin } : {}),
    ...(displayName && CLI_DISPLAY_NAME_PATTERN.test(displayName)
      ? { displayName: displayName.slice(0, CLI_DISPLAY_NAME_MAX_LENGTH) }
      : {}),
    excludedModules: moduleList(config?.excludedModules),
  };
}

/** Why `value` has invalid CLI access settings under `agents.cli`, by path, for configuration validation. */
export function cliAccessConfigProblems(
  value: unknown,
): readonly { readonly path: string; readonly message: string }[] {
  if (value === undefined) return [];
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return [{ path: 'agents.cli', message: 'Expected an object.' }];
  const config = value as Record<string, unknown>;
  const problems: { path: string; message: string }[] = [];
  for (const key of ['enabled', 'readOnly'] as const)
    if (config[key] !== undefined && typeof config[key] !== 'boolean')
      problems.push({
        path: CLI_ACCESS_CONFIG_PATHS[key],
        message: 'Expected true or false.',
      });
  if (config.bin !== undefined) {
    if (typeof config.bin !== 'string') {
      problems.push({
        path: CLI_ACCESS_CONFIG_PATHS.bin,
        message: 'Expected a CLI command name string.',
      });
    } else if (config.bin.trim() !== '') {
      const issue = cliBinIssue(config.bin);
      if (issue === 'format')
        problems.push({
          path: CLI_ACCESS_CONFIG_PATHS.bin,
          message:
            'Must start with a lowercase letter and contain 2 to 32 lowercase letters, digits or hyphens.',
        });
      else if (issue === 'reserved')
        problems.push({
          path: CLI_ACCESS_CONFIG_PATHS.bin,
          message: `The command name "${config.bin.trim()}" is reserved and cannot be used.`,
        });
    }
  }
  if (config.displayName !== undefined) {
    if (typeof config.displayName !== 'string') {
      problems.push({
        path: CLI_ACCESS_CONFIG_PATHS.displayName,
        message: 'Expected a string.',
      });
    } else if (config.displayName.trim().length > CLI_DISPLAY_NAME_MAX_LENGTH) {
      problems.push({
        path: CLI_ACCESS_CONFIG_PATHS.displayName,
        message: `Expected at most ${CLI_DISPLAY_NAME_MAX_LENGTH} characters.`,
      });
    } else if (!CLI_DISPLAY_NAME_PATTERN.test(config.displayName)) {
      problems.push({
        path: CLI_ACCESS_CONFIG_PATHS.displayName,
        message: 'Expected a single line without control characters.',
      });
    }
  }
  const list = config.excludedModules;
  if (list !== undefined && (!Array.isArray(list) || !list.every(isModuleId)))
    problems.push({
      path: CLI_ACCESS_CONFIG_PATHS.excludedModules,
      message: 'Expected a list of module ids such as `support-tickets`.',
    });
  return problems;
}
