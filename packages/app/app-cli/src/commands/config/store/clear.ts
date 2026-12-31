import { type Command, Flags, type Interfaces } from '@oclif/core';

import { AppConfigRevisionConflictError } from '@nocobase/app-server/config';
import { isConfigPath } from '@nocobase/config/yaml-editor';

import { CommandError } from '../../../command/errors.ts';
import { AppCommand, appContextOf } from '../../../context.ts';
import {
  configStoreCommandError,
  storedPaths,
  withConfigStore,
  writeConfigStore,
  type ConfigStoreWriteResult,
} from '../../../lib/config-runtime.ts';
import { reportStoreWrite } from '../set.ts';

export default class AppConfigStoreClear extends AppCommand {
  static override summary =
    'Remove stored values from the runtime configuration store.';
  static override description =
    "Remove every stored value, or those at or below each --path, in one store revision, so each path follows its default again: the deployment file or the code default. Entries the application ignores and entries the store cannot open, such as values sealed with another environment's keys, are removed too. Use it after copying a database to another environment to drop the runtime changes that came with it.";

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --dry-run',
    '<%= config.bin %> <%= command.id %> --path logging --json',
  ];

  static override flags: {
    path: Interfaces.OptionFlag<string[] | undefined>;
    'dry-run': Interfaces.BooleanFlag<boolean>;
    'if-revision': Interfaces.OptionFlag<string | undefined>;
  } = {
    path: Flags.string({
      multiple: true,
      description:
        'Only stored values at or below this dotted path; repeatable.',
    }),
    'dry-run': Flags.boolean({ description: 'Preview without writing.' }),
    'if-revision': Flags.string({
      description: 'Write only if the store still has this revision.',
    }),
  };

  public async run(): Promise<{ readonly data: ConfigStoreWriteResult }> {
    const { flags } = await this.parse(AppConfigStoreClear);
    const prefixes = flags.path ?? [];
    if (prefixes.some((path) => !isConfigPath(path)))
      throw new CommandError('Pass valid dotted configuration paths.', {
        code: 'CONFIG_PATH_INVALID',
        exit: 2,
        suggestions: [
          'Pass a dotted path that config get lists, such as logging.level.',
        ],
      });
    const result = await withConfigStore(appContextOf(this), async (app) => {
      const paths = storedPaths(app, prefixes);
      if (paths.length === 0) {
        const { revision, store } = app.config.status!();
        // Nothing to remove still answers a stale revision the way a write would.
        const expected = flags['if-revision'];
        if (expected !== undefined && expected !== revision)
          throw configStoreCommandError(
            new AppConfigRevisionConflictError(revision),
          );
        return {
          revision,
          changed: false,
          changedPaths: [],
          applied: [],
          pendingRestart: [],
          pendingRestartAll: [],
          shadowed: [],
          warnings: [],
          dryRun: flags['dry-run'] === true,
          takesEffect: 'now' as const,
          hint: 'The store holds no matching values.',
          target: 'store' as const,
          storeName: store.name,
          announced: false,
        };
      }
      return writeConfigStore(
        app,
        paths.map((path) => ({ op: 'unset' as const, path })),
        { dryRun: flags['dry-run'], ifRevision: flags['if-revision'] },
      );
    });
    if (reportStoreWrite(this, result)) this.setStatus('success-noop');
    return { data: result };
  }
}
