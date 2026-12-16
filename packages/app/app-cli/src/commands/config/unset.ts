import { type Command, Flags, type Interfaces } from '@oclif/core';

import { AppCommand, appContextOf } from '../../context.ts';
import {
  configFileCommandError,
  configWriteFlags,
  type ConfigWriteFlags,
} from '../../lib/config-edit.ts';
import { type ConfigStoreWriteResult } from '../../lib/config-runtime.ts';
import { reportStoreWrite } from './set.ts';
import {
  assertUnsetPaths,
  unsetConfigFile,
  type ConfigUnsetResult,
} from '../../lib/config-unset.ts';
import { runConfigWrite } from '../../lib/config-write.ts';

export default class AppConfigUnset extends AppCommand {
  static override summary =
    'Remove keys from deployment YAML or reset runtime overrides.';
  static override description =
    'Remove one or more dotted paths. With the default auto target, writable paths are reset in the configured store, even if no override exists. Use --target file to remove deployment values and --entry to remove a whole YAML map.';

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
    try {
      const paths = argv.map(String);
      assertUnsetPaths(paths);
      const options = {
        paths,
        entry: flags.entry,
        target: flags.target,
        dryRun: flags['dry-run'],
        ifRevision: flags['if-revision'],
        failOnShadowed: flags['fail-on-shadowed'],
      };
      const outcome = await runConfigWrite(
        appContextOf(this),
        paths.map((path) => ({ op: 'unset', path })),
        options,
        (file, runtime, storeName) =>
          unsetConfigFile(file, options, runtime, storeName),
      );
      if (outcome.target === 'store') {
        if (reportStoreWrite(this, outcome)) this.setStatus('success-noop');
        return { data: outcome };
      }
      const { warnings, ...result } = outcome;
      if (flags['dry-run'] || result.removed.length === 0)
        this.setStatus('success-noop');
      this.log(
        `${flags['dry-run'] ? 'Would remove' : 'Removed'} from ${result.configFile}: ${result.removed.join(', ') || '(nothing)'}.`,
      );
      this.log(
        `Target: file (store: ${result.storeName}). Takes effect: ${result.takesEffect}.`,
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
