import type { Command } from '@oclif/core';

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
  ];

  static override strict = false;

  public async run(): Promise<{ readonly data: ConfigGetResult }> {
    const { argv } = await this.parse(AppConfigGet);
    try {
      const result = await runConfigGet({
        rootDir: this.rootDir,
        createApp: appContextOf(this).createApp,
        paths: argv.map(String),
        loadRuntime: () =>
          appContextOf(this).loadRuntime({ prepareDatabaseDrivers: false }),
      });
      for (const item of result.items) {
        this.log(
          `${item.path} = ${JSON.stringify(item.value)} (${item.variable ?? item.sourceName ?? item.source})`,
        );
      }
      if (result.missing.length > 0)
        this.log(`Missing: ${result.missing.join(', ')}.`);
      for (const warning of result.warnings ?? []) this.warn(warning.message);
      this.log(`Revision: ${result.revision}`);
      return { data: result };
    } catch (error) {
      throw configFileCommandError(error, 'get');
    }
  }
}
