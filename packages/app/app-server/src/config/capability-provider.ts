import { ConfigStoreError } from '@nocobase/config';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import type { ApiError } from '../router/api-error.js';
import type { AppConfigAccessor } from './app-config-types.js';
import { AppConfigRevisionConflictError } from './app-config.js';
import { configApiError } from './config-api-error.js';
import {
  ConfigRestartError,
  requestConfigRestart,
  type ConfigRestartRequest,
  type ConfigRestartResult,
} from './restart.js';
import { configStoreRegistryToken } from './store-config.js';
import { configStoreHints } from './store-hints.js';
import {
  configNodeOfflineAfterMs,
  configNodeStatusReaderToken,
  restartOrchestratorToken,
} from './sync.js';

interface ConfigApplication {
  readonly container: ServiceContainer;
  readonly config: AppConfigAccessor;
}

/**
 * Backs `app.config.toApiError()` and `app.config.requestRestart()` with the application's container, so a plugin that
 * changes the configuration through its own routes needs nothing but `app.config`.
 */
export class ConfigCapabilityProvider extends ServiceProvider<ConfigApplication> {
  public readonly name: string = '@nocobase/app-server/config-capability';

  public override register(): void {
    this.app.config.setRuntimeHooks?.({
      toApiError: (error) => this.toApiError(error),
      requestRestart: (request) => this.requestRestart(request),
    });
  }

  private async toApiError(error: unknown): Promise<ApiError | undefined> {
    const { container, config } = this.app;
    // A conflict the store itself detected during the write carries no revision; read the authoritative one when available.
    const current =
      error instanceof ConfigStoreError &&
      error.code === 'CONFIG_REVISION_CONFLICT' &&
      !(error instanceof AppConfigRevisionConflictError) &&
      container.has(configNodeStatusReaderToken)
        ? await container
            .resolve(configNodeStatusReaderToken)
            .storeRevision()
            .catch(() => undefined)
        : undefined;
    return configApiError(
      error,
      current,
      configStoreHints(
        config,
        container.resolveIfCreated(configStoreRegistryToken),
      ),
      (path) => config.publicPath?.(path) ?? path,
    );
  }

  private async requestRestart(
    request: ConfigRestartRequest,
  ): Promise<ConfigRestartResult> {
    const { container, config } = this.app;
    if (!config.status || !config.recordAudit)
      throw new ConfigRestartError(
        'CONFIG_RESTART_UNAVAILABLE',
        'This configuration does not track settings waiting for a restart. Restart the application instances by hand.',
      );
    const now = Date.now();
    const nodes = container.has(configNodeStatusReaderToken)
      ? await container.resolve(configNodeStatusReaderToken).nodes()
      : [];
    return requestConfigRestart(
      {
        config: {
          status: () => config.status!(),
          recordAudit: (event) => config.recordAudit!(event),
        },
        orchestrator: container.has(restartOrchestratorToken)
          ? container.resolve(restartOrchestratorToken)
          : undefined,
        // A restart does not reach an offline instance, so what it waited for never counts.
        nodes: nodes.filter(
          (node) =>
            now - new Date(node.heartbeatAt).getTime() <=
            configNodeOfflineAfterMs,
        ),
      },
      request,
    );
  }
}
