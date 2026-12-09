import { type Command, Flags, type Interfaces } from '@oclif/core';

import { AppCommand, appContextOf } from '../../../context.ts';
import {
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
    'Remove every stored value, or those at or below each --path, in one store revision, so each path follows its default again: the deployment file or the code default. Use it after copying a database to another environment to drop the runtime changes that came with it.';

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
    const result = await withConfigStore(appContextOf(this), async (app) => {
      const paths = storedPaths(app, flags.path ?? []);
      if (paths.length === 0) {
        const { revision } = app.config.status!();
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
