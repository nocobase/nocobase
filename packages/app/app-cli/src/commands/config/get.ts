import { type Command, Flags, type Interfaces } from '@oclif/core';

import { AppCommand, appContextOf } from '../../context.ts';
import { configFileCommandError } from '../../lib/config-edit.ts';
import { runConfigGet, type ConfigGetResult } from '../../lib/config-get.ts';

export default class AppConfigGet extends AppCommand {
  static override summary =
    'Read effective configuration values and their sources.';
  static override description =
    'Load configuration without starting the application. Pass dotted paths to select values, or omit paths to list all values. Maps expand into leaf paths and secret values are redacted.';

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --json',
    '<%= config.bin %> <%= command.id %> logging database.connections.main',
    '<%= config.bin %> <%= command.id %> logging.level --explain',
  ];

  static override strict = false;

  static override flags: { explain: Interfaces.BooleanFlag<boolean> } = {
    explain: Flags.boolean({
      default: false,
      description:
        'List each value in every layer, code default, deployment sources, store and environment, and the layer that wins.',
    }),
  };

  public async run(): Promise<{ readonly data: ConfigGetResult }> {
    const { argv, flags } = await this.parse(AppConfigGet);
    try {
      const result = await runConfigGet({
        rootDir: this.rootDir,
        createApp: appContextOf(this).createApp,
        paths: argv.map(String),
        explain: flags.explain,
        loadRuntime: () =>
          appContextOf(this).loadRuntime({ prepareDatabaseDrivers: false }),
      });
      for (const item of result.items) {
        this.log(
          `${item.path} = ${JSON.stringify(item.value)} (${item.variable ?? item.sourceName ?? item.source})`,
        );
      }
      const explainedItems = new Map(
        result.items.map((item) => [item.path, item]),
      );
      for (const entry of result.explain ?? []) {
        this.log(`${entry.path}:`);
        for (const layer of entry.layers)
          this.log(
            `  ${layer.layer}${layer.name ? ` (${layer.name})` : ''}: ${JSON.stringify(layer.value)}`,
          );
        this.log(
          `  effective: ${JSON.stringify(entry.effective.value)} from ${entry.effective.variable ?? entry.effective.sourceName ?? entry.effective.source} (${entry.effective.status})`,
        );
        const item = explainedItems.get(entry.path);
        if (item?.apply !== undefined)
          this.log(
            `  policy: editable=${item.editable}, apply=${item.apply}, recommendedTarget=${item.recommendedTarget}`,
          );
      }
      for (const entry of result.namedEntries ?? []) {
        this.log(
          `${entry.path}: keyPattern=${entry.keyPattern}, discriminator=${entry.discriminator}, variants=${entry.variants.join(', ')}, locked=${entry.locked}, recommendedTarget=${entry.recommendedTarget}`,
        );
      }
      if (result.missing.length > 0)
        this.log(`Missing: ${result.missing.join(', ')}.`);
      for (const warning of result.warnings ?? []) this.warn(warning.message);
      if (flags.explain) {
        const { file, store } = result.revisions;
        this.log(
          `Revisions: file=${file}${store === undefined ? '' : `, store=${store}`}`,
        );
      } else {
        this.log(`Revision: ${result.revision}`);
      }
      return { data: result };
    } catch (error) {
      throw configFileCommandError(error, 'get');
    }
  }
}
