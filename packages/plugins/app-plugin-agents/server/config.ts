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
      };
    },
    writable: [
      'runs.retentionDays',
      'runs.retryBaseDelayMs',
      'conversations.archivedRetentionDays',
      'runners.sweepIntervalMs',
    ],
    apply: {
      '*': 'restart',
      'runs.retentionDays': 'live',
      'conversations.archivedRetentionDays': 'live',
    },
    liveMode: 'read-on-use',
    validate(value, context) {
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
