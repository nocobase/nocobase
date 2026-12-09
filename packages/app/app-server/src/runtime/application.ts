import type { AppRuntimeContext } from './definition.js';
import { Application, type ApplicationConfig } from '../application/index.js';
import { restartOrchestratorToken } from '../config/sync.js';
import { onceAsync } from './lifecycle.js';
import type { AppLifecycle } from './types.js';

/** Starts an application and binds its shutdown to the host-owned scope. */
export async function startApplicationInScope(
  scope: AppLifecycle,
  app: Application,
): Promise<Application> {
  scope.registerDisposer(
    'application',
    onceAsync(() => app.shutdown()),
  );
  await app.start();
  return app;
}

/** Create the application without starting services or registering contributions. */
export function createAppFromRuntime(runtime: AppRuntimeContext): Application {
  const app = new Application<ApplicationConfig>({
    config: runtime.config,
    mode: runtime.mode,
    nodeEnv: runtime.env.NODE_ENV,
    strictStartup: runtime.env.NOCOBASE_STRICT_STARTUP === 'true',
    paths: runtime.paths,
    configurationFile: runtime.scope.configPath ?? runtime.env.APP_CONFIG_FILE,
    runtimeLogging: runtime.scope.logging,
    managedConfig:
      runtime.scope.managedConfig ??
      runtime.env.NOCOBASE_HOST_MANAGED_CONFIG === 'true',
    consoleLogStream: runtime.scope.consoleLogStream,
  });
  const orchestrator = runtime.scope.restartOrchestrator;
  if (orchestrator) {
    app.container.instance(restartOrchestratorToken, {
      async restart(request) {
        await orchestrator.restart(request);
      },
    });
  }
  runtime.app = app;
  return app;
}
