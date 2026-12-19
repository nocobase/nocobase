import type { AppConfigAccessor } from './app-config-types.js';
import type {
  ConfigNodeStatus,
  ConfigRestartScope,
  RestartOrchestrator,
} from './sync.js';

export class ConfigRestartError extends Error {
  public constructor(
    public readonly code:
      'CONFIG_RESTART_UNAVAILABLE' | 'CONFIG_RESTART_NOT_NEEDED',
    message: string,
  ) {
    super(message);
    this.name = 'ConfigRestartError';
  }
}

/** A request to restart instances for settings waiting for one; `actor` is the user id the audit record names. */
export interface ConfigRestartRequest {
  readonly scope: ConfigRestartScope;
  readonly force?: boolean;
  readonly actor?: string;
}

export interface ConfigRestartResult {
  readonly scope: Exclude<ConfigRestartScope, 'auto'>;
  readonly paths: readonly string[];
}

/**
 * Asks the orchestrator to restart for the settings this instance and the given online nodes wait for, and records
 * the request with its outcome once the orchestrator answered. Without node status, as with a store that provides no
 * node-status reader or no store, only this instance's own settings count.
 */
export async function requestConfigRestart(
  {
    config,
    orchestrator,
    nodes,
  }: {
    readonly config: Required<
      Pick<AppConfigAccessor, 'status' | 'recordAudit'>
    >;
    readonly orchestrator: RestartOrchestrator | undefined;
    readonly nodes: readonly Pick<
      ConfigNodeStatus,
      'pendingRestart' | 'pendingRestartAll'
    >[];
  },
  request: ConfigRestartRequest,
): Promise<ConfigRestartResult> {
  if (!orchestrator)
    throw new ConfigRestartError(
      'CONFIG_RESTART_UNAVAILABLE',
      'No restart orchestrator is registered. Restart the application instances by hand.',
    );
  const local = config.status();
  const restart = new Set([
    ...local.pendingRestart,
    ...nodes.flatMap((node) => node.pendingRestart),
  ]);
  const restartAll = new Set([
    ...local.pendingRestartAll,
    ...nodes.flatMap((node) => node.pendingRestartAll),
  ]);
  const paths = [...new Set([...restart, ...restartAll])].sort();
  if (paths.length === 0 && !request.force)
    throw new ConfigRestartError(
      'CONFIG_RESTART_NOT_NEEDED',
      'No instance has settings waiting for a restart. Pass force to restart anyway.',
    );
  const scope =
    request.scope === 'auto'
      ? restartAll.size > 0
        ? 'all'
        : 'rolling'
      : request.scope;
  const audit = (outcome: 'requested' | 'failed') =>
    config.recordAudit({
      action: 'restart',
      paths,
      actor: request.actor,
      metadata: { scope, force: request.force === true, outcome },
    });
  try {
    await orchestrator.restart({
      scope,
      reason: 'Configuration settings are waiting for a restart.',
      paths,
    });
  } catch (error) {
    await audit('failed');
    throw error;
  }
  await audit('requested');
  return { scope, paths };
}
