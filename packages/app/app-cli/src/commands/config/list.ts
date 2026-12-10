import { type Command, Flags, type Interfaces } from '@oclif/core';

import { AppCommand, appContextOf } from '../../context.ts';
import { configFileCommandError } from '../../lib/config-edit.ts';
import {
  runConfigGet,
  type ConfigGetItem,
  type ConfigGetResult,
} from '../../lib/config-get.ts';

const STATUSES = [
  'default',
  'customized',
  'pendingRestart',
  'lockedByEnv',
  'readonly',
] as const;

export default class AppConfigList extends AppCommand {
  static override summary = 'List configuration values by their state.';
  static override description =
    'Load the configuration and its store without starting the application and list every value, or only those in one state: default (from code or the deployment file), customized (changed in the store at runtime), pendingRestart (stored but waiting for a restart), lockedByEnv (an environment variable decides it) or readonly (only the deployment file or environment can set it). Secret values are redacted.';

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --status customized',
    '<%= config.bin %> <%= command.id %> --status lockedByEnv --json',
  ];

  static override flags: {
    status: Interfaces.OptionFlag<(typeof STATUSES)[number] | undefined>;
  } = {
    status: Flags.option({
      options: STATUSES,
      description: 'Only values in this state.',
    })(),
  };

  public async run(): Promise<{
    readonly data: {
      readonly items: readonly ConfigGetItem[];
      readonly warnings?: ConfigGetResult['warnings'];
    };
  }> {
    const { flags } = await this.parse(AppConfigList);
    try {
      const result = await runConfigGet({
        rootDir: this.rootDir,
        createApp: appContextOf(this).createApp,
        paths: [],
        loadRuntime: () =>
          appContextOf(this).loadRuntime({ prepareDatabaseDrivers: false }),
      });
      const items = result.items.filter(
        (item) => flags.status === undefined || item.status === flags.status,
      );
      for (const item of items)
        this.log(
          `${item.path} = ${JSON.stringify(item.value)} [${item.status ?? 'unknown'}]${item.baseValue !== undefined && item.status === 'customized' ? ` (default ${JSON.stringify(item.baseValue)})` : ''}`,
        );
      if (items.length === 0) this.log('No values in that state.');
      for (const warning of result.warnings ?? []) this.warn(warning.message);
      return {
        data: {
          items,
          ...(result.warnings ? { warnings: result.warnings } : {}),
        },
      };
    } catch (error) {
      throw configFileCommandError(error, 'get');
    }
  }
}
