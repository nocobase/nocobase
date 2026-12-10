import { type Command, Flags, type Interfaces } from '@oclif/core';

import { AppCommand, appContextOf } from '../../context.ts';
import {
  configFileCommandError,
  configWriteFlags,
  type ConfigWriteFlags,
} from '../../lib/config-edit.ts';
import {
  writeConfigStore,
  withConfigStore,
  type ConfigStoreWriteResult,
} from '../../lib/config-runtime.ts';
import { CommandError } from '../../command/errors.ts';
import { reportStoreWrite } from './set.ts';
import {
  runConfigUnset,
  type ConfigUnsetResult,
} from '../../lib/config-unset.ts';

export default class AppConfigUnset extends AppCommand {
  static override summary = 'Remove keys from the YAML configuration file.';
  static override description =
    'Remove one or more dotted paths from the YAML file. Use --entry for a whole map. Parent maps are kept, and missing paths are reported without error. With --target store the stored values are removed instead, so each path follows its default again (the deployment file or code default).';

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> logging.level --dry-run --json',
    '<%= config.bin %> <%= command.id %> drive.backup --entry --if-revision 21b1fb31c7b85499 --json',
    '<%= config.bin %> <%= command.id %> logging.level --target store --json',
  ];

  static override strict = false;

  static override flags: ConfigWriteFlags & {
    entry: Interfaces.BooleanFlag<boolean>;
  } = {
    ...configWriteFlags,
    entry: Flags.boolean({ description: 'Allow removal of an entire map.' }),
  };

  public async run(): Promise<
    | {
        readonly data: Omit<ConfigUnsetResult, 'warnings'>;
      }
    | { readonly data: ConfigStoreWriteResult }
  > {
    const { argv, flags } = await this.parse(AppConfigUnset);
    if (flags.target === 'store') {
      if (flags.entry)
        throw new CommandError(
          '--entry applies only to the configuration file; the store holds leaf values only.',
          { code: 'CONFIG_INVALID_FLAGS', exit: 2 },
        );
      const paths = argv.map(String);
      if (paths.length === 0)
        throw new CommandError('Pass one or more dotted paths.', {
          code: 'CONFIG_INVALID_PATH',
          exit: 2,
        });
      const result = await withConfigStore(appContextOf(this), (app) =>
        writeConfigStore(
          app,
          paths.map((path) => ({ op: 'unset', path })),
          { dryRun: flags['dry-run'], ifRevision: flags['if-revision'] },
        ),
      );
      if (reportStoreWrite(this, result)) this.setStatus('success-noop');
      return { data: result };
    }
    try {
      const { warnings, ...result } = await runConfigUnset({
        rootDir: this.rootDir,
        paths: argv.map(String),
        entry: flags.entry,
        dryRun: flags['dry-run'],
        ifRevision: flags['if-revision'],
        createApp: appContextOf(this).createApp,
        loadRuntime: () =>
          appContextOf(this).loadRuntime({ prepareDatabaseDrivers: false }),
      });
      if (flags['dry-run'] || result.removed.length === 0)
        this.setStatus('success-noop');
      this.log(
        `${flags['dry-run'] ? 'Would remove' : 'Removed'} from ${result.configFile}: ${result.removed.join(', ') || '(nothing)'}.`,
      );
      for (const [key, source] of Object.entries(result.fallback)) {
        this.log(`  ${key} fallback: ${source}`);
      }
      if (result.missing.length > 0)
        this.log(`Missing: ${result.missing.join(', ')}.`);
      for (const warning of warnings) {
        if (this.jsonEnabled()) this.logToStderr(warning);
        this.warn(warning);
      }
      return { data: result };
    } catch (error) {
      throw configFileCommandError(error, 'unset');
    }
  }
}
