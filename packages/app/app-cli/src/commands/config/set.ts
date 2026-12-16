import { renderSuggestion } from '@nocobase/cli-envelope';
import { type Command, Flags, type Interfaces } from '@oclif/core';

import { AppCommand, appContextOf } from '../../context.ts';
import {
  configFileCommandError,
  configWriteFlags,
  type ConfigWriteFlags,
} from '../../lib/config-edit.ts';
import { type ConfigStoreWriteResult } from '../../lib/config-runtime.ts';
import {
  checkSecretAssignments,
  readConfigAssignments,
  setConfigFile,
  type ConfigSetResult,
} from '../../lib/config-set.ts';
import { runConfigWrite } from '../../lib/config-write.ts';

type ConfigSetData = Omit<ConfigSetResult, 'warnings'>;
export type AppConfigSetResult = Pick<
  ConfigSetData,
  'configFile' | 'changed'
> & {
  readonly data: ConfigSetData;
};

export default class AppConfigSet extends AppCommand {
  static override summary =
    'Set values in deployment YAML or the runtime configuration store.';
  static override description =
    'By default, route the whole batch by path policy: writable paths go to the configured store and other paths go to config.yml. Use --target to choose explicitly. Values are YAML scalars unless --json-value is given. Use --from-env key=ENV_NAME for secrets, or --from-file and --stdin for JSON batches. Use --dry-run to preview and --if-revision to reject a stale edit.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> database.connections.main.host=db.internal database.connections.main.username=crm',
    '<%= config.bin %> <%= command.id %> --from-env database.connections.main.password=MAIN_DB_PASSWORD',
    '<%= config.bin %> <%= command.id %> i18n.defaultLocale=zh-CN --dry-run --json',
    '<%= config.bin %> <%= command.id %> i18n.defaultLocale=zh-CN --if-revision 21b1fb31c7b85499 --json',
    '<%= config.bin %> <%= command.id %> logging.level=debug --target store --json',
  ];

  static override strict = false;

  static override flags: ConfigWriteFlags & {
    'from-env': Interfaces.BooleanFlag<boolean>;
    'json-value': Interfaces.BooleanFlag<boolean>;
    'from-file': Interfaces.OptionFlag<string | undefined>;
    stdin: Interfaces.BooleanFlag<boolean>;
    literal: Interfaces.BooleanFlag<boolean>;
  } = {
    ...configWriteFlags,
    'from-env': Flags.boolean({
      default: false,
      description:
        'Read each value from the named environment variable to keep it off the command line.',
    }),
    'json-value': Flags.boolean({
      description:
        'Parse key=value assignments or a path and its separate value as JSON. A complete named entry replaces its stored fields.',
    }),
    'from-file': Flags.string({
      description:
        'Read a JSON path-to-value object or an array of {path, value} entries from a file.',
    }),
    stdin: Flags.boolean({
      description: 'Read a JSON batch from standard input.',
    }),
    literal: Flags.boolean({
      description:
        'Allow storing an existing environment variable name as literal text in a sensitive setting.',
    }),
  };

  public async run(): Promise<
    AppConfigSetResult | { readonly data: ConfigStoreWriteResult }
  > {
    const { argv, flags } = await this.parse(AppConfigSet);
    const input = {
      assignments: argv.map(String),
      fromEnv: flags['from-env'],
      literal: flags.literal,
      jsonValue: flags['json-value'],
      fromFile: flags['from-file'],
      stdin: flags.stdin,
    };
    const options = {
      target: flags.target,
      dryRun: flags['dry-run'],
      ifRevision: flags['if-revision'],
      failOnShadowed: flags['fail-on-shadowed'],
    };
    try {
      const changes = await readConfigAssignments(input);
      const outcome = await runConfigWrite(
        appContextOf(this),
        changes,
        options,
        (file, runtime, storeName) =>
          setConfigFile(
            file,
            changes,
            { ...input, ...options },
            runtime,
            storeName,
          ),
        (runtime) => checkSecretAssignments(changes, input, runtime),
      );
      if (outcome.target === 'store') {
        if (reportStoreWrite(this, outcome)) this.setStatus('success-noop');
        return { data: outcome };
      }
      const { warnings, ...result } = outcome;
      if (flags['dry-run'] || result.changed.length === 0)
        this.setStatus('success-noop');
      if (result.changed.length > 0) {
        this.log(
          `${flags['dry-run'] ? 'Would update' : 'Updated'} ${result.configFile}: ${result.changed.join(', ')}.`,
        );
      } else {
        this.log(`No changes to ${result.configFile}.`);
      }
      this.log(
        `Target: file (store: ${result.storeName}). Takes effect: ${result.takesEffect}.`,
      );
      for (const suggestion of result.suggestions) {
        if (suggestion.run) this.log(renderSuggestion(suggestion));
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

/** Prints a store write for people; true for a preview or a write that changed nothing, which is a no-op. */
export function reportStoreWrite(
  command: {
    log(message: string): void;
    warn(message: string): void;
  },
  result: ConfigStoreWriteResult,
): boolean {
  command.log(
    result.changed
      ? `${result.dryRun ? 'Would store' : 'Stored'} ${result.changedPaths.join(', ')} (store revision ${result.revision}).`
      : `No changes to the configuration store (revision ${result.revision}).`,
  );
  command.log(
    `Target: store (${result.storeName}). Takes effect: ${result.takesEffect}. ${result.hint}`,
  );
  for (const warning of result.warnings)
    command.warn(
      `${warning.code ? `${warning.code}: ` : ''}${warning.path} ${warning.message}`,
    );
  return result.dryRun || !result.changed;
}
