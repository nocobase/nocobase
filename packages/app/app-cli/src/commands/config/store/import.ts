import { readFile } from 'node:fs/promises';

import { Args, type Command, Flags, type Interfaces } from '@oclif/core';

import { CommandError } from '../../../command/errors.ts';
import { AppCommand, appContextOf } from '../../../context.ts';
import {
  importChanges,
  withConfigStore,
  writeConfigStore,
  type ConfigStoreWriteResult,
} from '../../../lib/config-runtime.ts';
import { reportStoreWrite } from '../set.ts';

export default class AppConfigStoreImport extends AppCommand {
  static override summary =
    'Write the values of a store export into the runtime configuration store.';
  static override description =
    'Set every value of a file written by config store export, in one store revision. Each path is checked like a normal store write: it must exist, be writable at runtime and keep its type, and sealed values must open with this application secrets keys. Values not in the file stay as they are; run config store clear first to restore the export exactly.';

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> config-store.json --dry-run',
  ];

  static override args: { file: Interfaces.Arg<string> } = {
    file: Args.string({ required: true, description: 'The export file.' }),
  };

  static override flags: {
    'dry-run': Interfaces.BooleanFlag<boolean>;
    'if-revision': Interfaces.OptionFlag<string | undefined>;
  } = {
    'dry-run': Flags.boolean({
      description: 'Check and preview without writing.',
    }),
    'if-revision': Flags.string({
      description: 'Write only if the store still has this revision.',
    }),
  };

  public async run(): Promise<{ readonly data: ConfigStoreWriteResult }> {
    const { args, flags } = await this.parse(AppConfigStoreImport);
    let document: unknown;
    try {
      document = JSON.parse(await readFile(args.file, 'utf8'));
    } catch {
      throw new CommandError(`Could not read ${args.file} as JSON.`, {
        code: 'CONFIG_EXPORT_INVALID',
        exit: 2,
      });
    }
    const result = await withConfigStore(appContextOf(this), (app) =>
      writeConfigStore(app, importChanges(app, document), {
        dryRun: flags['dry-run'],
        ifRevision: flags['if-revision'],
      }),
    );
    if (reportStoreWrite(this, result)) this.setStatus('success-noop');
    return { data: result };
  }
}
