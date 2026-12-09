import { type Command, Flags, type Interfaces } from '@oclif/core';

import { AppCommand, appContextOf } from '../../context.ts';
import {
  configFileCommandError,
  configWriteFlags,
  type ConfigWriteFlags,
} from '../../lib/config-edit.ts';
import { runConfigSet, type ConfigSetResult } from '../../lib/config-set.ts';

type ConfigSetData = Omit<ConfigSetResult, 'warnings'>;
export type AppConfigSetResult = Pick<
  ConfigSetData,
  'configFile' | 'changed'
> & {
  readonly data: ConfigSetData;
};

export default class AppConfigSet extends AppCommand {
  static override summary =
    'Set values in the configuration file, keeping its comments.';
  static override description =
    'Set one or more dotted key=value assignments in the YAML file. Values are YAML scalars, including null. Quote text as YAML, edit lists and maps directly, and use --from-env for secrets. Use --dry-run to preview a batch and --if-revision to reject a stale edit.';

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> database.connections.main.host=db.internal database.connections.main.username=crm',
    '<%= config.bin %> <%= command.id %> --from-env database.connections.main.password=MAIN_DB_PASSWORD',
    '<%= config.bin %> <%= command.id %> i18n.defaultLocale=zh-CN --dry-run --json',
    '<%= config.bin %> <%= command.id %> i18n.defaultLocale=zh-CN --if-revision 21b1fb31c7b85499 --json',
  ];

  static override strict = false;

  static override flags: ConfigWriteFlags & {
    'from-env': Interfaces.BooleanFlag<boolean>;
  } = {
    ...configWriteFlags,
    'from-env': Flags.boolean({
      default: false,
      description:
        'Read each value from the named environment variable to keep it off the command line.',
    }),
  };

  public async run(): Promise<AppConfigSetResult> {
    const { argv, flags } = await this.parse(AppConfigSet);
    try {
      const { warnings, ...result } = await runConfigSet({
        rootDir: this.rootDir,
        createApp: appContextOf(this).createApp,
        assignments: argv.map(String),
        fromEnv: flags['from-env'],
        dryRun: flags['dry-run'],
        ifRevision: flags['if-revision'],
        loadRuntime: () =>
          appContextOf(this).loadRuntime({ prepareDatabaseDrivers: false }),
      });
      if (flags['dry-run'] || result.changed.length === 0)
        this.setStatus('success-noop');
      if (result.changed.length > 0) {
        this.log(
          `${flags['dry-run'] ? 'Would update' : 'Updated'} ${result.configFile}: ${result.changed.join(', ')}.`,
        );
      } else {
        this.log(`No changes to ${result.configFile}.`);
      }
      for (const warning of warnings) {
        if (this.jsonEnabled()) this.logToStderr(warning);
        this.warn(warning);
      }
      // Keep the two fields that existing JSON consumers read directly under result.
      return {
        configFile: result.configFile,
        changed: result.changed,
        data: result,
      };
    } catch (error) {
      throw configFileCommandError(error, 'set');
    }
  }
}
