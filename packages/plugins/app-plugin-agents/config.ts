/**
 * The `agents` configuration section: `defineAgentsConfig()` in the application's `server/config/agents.ts`, with the
 * application's own defaults (its model services and agents, see `docs/agents-config.md`). `config check` reports each
 * problem as a warning: a mistake in one service or agent leaves that one out rather than stopping the application.
 */
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { AppRuntimeContext } from '@nocobase/app-server/runtime';

import { resolveAgentDefinitions } from './server/core/agents/definitions.js';
import { modelProviderOf } from './server/online/provider-registry.js';
import type { AgentsConfig } from './server/providers/agents.js';

export type { AgentsConfig };
export type {
  AgentDefinitionInput,
  ServiceDefinitionInput,
  ModelServicesInput,
} from './server/core/agents/definitions.js';

export function defineAgentsConfig(
  defaults: AgentsConfig | ((runtime: AppRuntimeContext) => AgentsConfig) = {},
): AppConfigFactory<AgentsConfig> {
  return defineAppConfig<AgentsConfig>({
    defaults,
    validate(value, context) {
      // Each problem is a warning: the item is left out and the rest still starts (`docs/agents-config.md`).
      for (const problem of resolveAgentDefinitions(value, {
        provider: (type) => modelProviderOf(type),
        env: (name) => process.env[name],
      }).problems)
        context.warning(
          problem.path.replace(/^agents\./u, ''),
          problem.message,
        );
    },
  });
}
