import type { Command } from '@oclif/core';

import { AppCommand, appContextOf } from '../../context.ts';
import {
  readConfigStatus,
  type ConfigStatusResult,
} from '../../lib/config-runtime.ts';

export default class AppConfigStatus extends AppCommand {
  static override summary =
    'Report the configuration store and the state of every instance.';
  static override description =
    'Read the configuration store revision and the node status table directly from the database, without starting the application or needing one to run: how many instances are online, which run the latest store revision, which wait for a restart or report errors, and whether their deployment configuration or environment differ.';

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --json',
  ];

  public async run(): Promise<{ readonly data: ConfigStatusResult }> {
    const result = await readConfigStatus(appContextOf(this));
    this.log(`Store: ${result.store.name}`);
    const { cluster } = result;
    if (cluster) {
      this.log(`Store revision: ${cluster.storeRevision}`);
      this.log(
        `Notifier: ${cluster.notifier.adapter} (${cluster.notifier.sharing})`,
      );
      this.log(
        `Instances: ${cluster.nodes.online} online of ${cluster.nodes.total}, ${cluster.nodes.applied} on the latest revision, ${cluster.nodes.pendingRestart} waiting for a restart, ${cluster.nodes.errors} with errors.`,
      );
      for (const node of cluster.items)
        this.log(
          `  ${node.nodeId}: ${node.online ? 'online' : 'offline'}, revision ${node.storeRevision}${node.pendingRestart.length + node.pendingRestartAll.length ? `, restart for ${[...node.pendingRestart, ...node.pendingRestartAll].join(', ')}` : ''}`,
        );
      if (cluster.deploymentRevisionDiverged)
        this.warn('Instances read different deployment configurations.');
      if (cluster.envRevisionDiverged)
        this.warn(
          'Instances run with different configuration environment variables.',
        );
      for (const warning of cluster.warnings) this.warn(warning.message);
    }
    for (const error of result.errors ?? [])
      this.warn(`Invalid configuration at ${error.path}: ${error.message}`);
    if (result.hint) this.log(result.hint);
    return { data: result };
  }
}
