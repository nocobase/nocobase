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
    section: Interfaces.OptionFlag<string[]>;
    path: Interfaces.OptionFlag<string[]>;
    editable: Interfaces.OptionFlag<'true' | 'false' | undefined>;
    status: Interfaces.OptionFlag<(typeof STATUSES)[number] | undefined>;
  } = {
    section: Flags.string({
      multiple: true,
      description:
        'Only values in this section. Repeat to include more sections.',
    }),
    path: Flags.string({
      multiple: true,
      description:
        'Only this path and its descendants. Repeat to include more paths.',
    }),
    editable: Flags.option({
      options: ['true', 'false'] as const,
      description:
        'Filter by whether a store write can change the effective value.',
    })(),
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
      const items = result.items
        .map((item) =>
          item.readonlyReason === 'shadowedByEnv'
            ? { ...item, editable: false }
            : item,
        )
        .filter(
          (item) =>
            (!flags.section?.length ||
              flags.section.includes(item.path.split('.')[0])) &&
            (!flags.path?.length ||
              flags.path.some(
                (path) =>
                  item.path === path || item.path.startsWith(`${path}.`),
              )) &&
            (flags.editable === undefined ||
              item.editable === (flags.editable === 'true')) &&
            (flags.status === undefined || item.status === flags.status),
        );
      for (const item of items)
        this.log(
          `${item.path} = ${JSON.stringify(item.value)} [${item.status ?? 'unknown'}]${item.baseValue !== undefined && item.status === 'customized' ? ` (default ${JSON.stringify(item.baseValue)})` : ''}`,
        );
      if (items.length === 0) this.log('No values match the filters.');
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
