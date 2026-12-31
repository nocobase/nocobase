import {
  defineAppConfig,
  type AppConfigDefinition,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import {
  runRetentionDays,
  archivedRetentionDays,
} from './core/runs/run-data-purge.js';
import { retryBaseDelayMs } from './core/runs/policy.js';
import type { AgentsConfig } from './providers/agents.js';
import { sweepIntervalMs } from './providers/runners.js';
import {
  CLI_ACCESS_CONFIG_PATHS,
  cliAccessConfigProblems,
} from './cli-access/config.js';
import { MCP_CONFIG_PATHS, mcpConfigProblems } from './mcp/config.js';

/** Use the same defaults and checks as the consumers, including zero to retain data indefinitely. */
export function defineAgentsConfig(
  defaults: AppConfigDefinition<AgentsConfig>['defaults'] = {},
): AppConfigFactory<AgentsConfig> {
  return defineAppConfig<AgentsConfig>({
    defaults(runtime) {
      const base =
        typeof defaults === 'function' ? defaults(runtime) : defaults;
      return {
        ...base,
        runs: {
          retentionDays: runRetentionDays(undefined),
          retryBaseDelayMs: retryBaseDelayMs(undefined),
          ...base.runs,
        },
        conversations: {
          archivedRetentionDays: archivedRetentionDays(undefined),
          ...base.conversations,
        },
        runners: {
          sweepIntervalMs: sweepIntervalMs(undefined),
          ...base.runners,
        },
        // Every MCP and CLI access setting has a default, so the settings pages can store strings and lists cleanly.
        mcp: {
          enabled: false,
          readOnly: false,
          excludedModules: [],
          ...base.mcp,
        },
        cli: {
          enabled: false,
          readOnly: false,
          bin: '',
          displayName: '',
          excludedModules: [],
          ...base.cli,
        },
      };
    },
    writable: [
      'runs.retentionDays',
      'runs.retryBaseDelayMs',
      'conversations.archivedRetentionDays',
      'runners.sweepIntervalMs',
      ...Object.values(MCP_CONFIG_PATHS).map((path) =>
        path.slice('agents.'.length),
      ),
      ...Object.values(CLI_ACCESS_CONFIG_PATHS).map((path) =>
        path.slice('agents.'.length),
      ),
    ],
    apply: {
      '*': 'restart',
      'runs.retentionDays': 'live',
      'conversations.archivedRetentionDays': 'live',
      // Read on every MCP and CLI access request.
      ...Object.fromEntries(
        [
          ...Object.values(MCP_CONFIG_PATHS),
          ...Object.values(CLI_ACCESS_CONFIG_PATHS),
        ].map((path) => [path.slice('agents.'.length), 'live' as const]),
      ),
    },
    liveMode: 'read-on-use',
    fields: {
      'skills.disk': { type: 'string', references: 'drive.disks' },
    },
    validate(value, context) {
      for (const problem of mcpConfigProblems(value.mcp))
        context.error(problem.path.slice('agents.'.length), problem.message);
      for (const problem of cliAccessConfigProblems(value.cli))
        context.error(problem.path.slice('agents.'.length), problem.message);
      for (const [path, option, resolve] of [
        ['runs.retentionDays', value.runs?.retentionDays, runRetentionDays],
        [
          'runs.retryBaseDelayMs',
          value.runs?.retryBaseDelayMs,
          retryBaseDelayMs,
        ],
        [
          'conversations.archivedRetentionDays',
          value.conversations?.archivedRetentionDays,
          archivedRetentionDays,
        ],
        [
          'runners.sweepIntervalMs',
          value.runners?.sweepIntervalMs,
          sweepIntervalMs,
        ],
      ] as const) {
        try {
          resolve(option);
        } catch (error) {
          context.error(
            path,
            error instanceof Error ? error.message : 'Invalid integer.',
          );
        }
      }
    },
  });
}
