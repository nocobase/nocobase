import {
  AppConfig,
  resolveDefaultAppConfigFile,
} from '@nocobase/app-server/config';
import type { ResolvedAppRuntimeConfigContext } from '@nocobase/app-server/runtime';
import { attachIntegrationsConfig } from '@nocobase/app-plugin-integrations/server';

export function createAppConfig(
  context: ResolvedAppRuntimeConfigContext,
): AppConfig {
  const config = new AppConfig();
  const configuredPath =
    context.configPath ?? context.environment.APP_CONFIG_FILE;
  // Deployment configuration stays beside the compiled code directory.
  const configPath =
    configuredPath === undefined
      ? resolveDefaultAppConfigFile(context.paths)
      : context.paths.root(configuredPath);

  // Environment variables are declared by the sections they set, in `env` of each `defineAppConfig`, and loaded
  // above this file once the sections are known. `pnpm nocobase config env` lists them.
  config.loadFile(configPath, { optional: configuredPath === undefined });
  // What System settings › Integrations saves goes over this file and under the environment variables, so a saved
  // connection takes effect without a restart.
  attachIntegrationsConfig(config);

  return config;
}
