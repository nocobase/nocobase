import { randomUUID } from 'node:crypto';
import { rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { type Command, Flags, type Interfaces } from '@oclif/core';

import { AppCommand, appContextOf } from '../../../context.ts';
import {
  exportConfigStore,
  withConfigStore,
  type ConfigStoreExport,
} from '../../../lib/config-runtime.ts';

export default class AppConfigStoreExport extends AppCommand {
  static override summary = 'Export the runtime configuration store.';
  static override description =
    'Write every value the runtime configuration store holds to a JSON file, or print it. Sensitive values stay sealed with the application secrets keys and never appear in plain text, so only an application with the same keys can import them.';

  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --file config-store.json',
  ];

  static override flags: { file: Interfaces.OptionFlag<string | undefined> } = {
    file: Flags.string({
      description: 'Write the export to this file instead of printing it.',
    }),
  };

  public async run(): Promise<{
    readonly data: ConfigStoreExport & { readonly file?: string };
  }> {
    const { flags } = await this.parse(AppConfigStoreExport);
    const document = await withConfigStore(appContextOf(this), (app) =>
      Promise.resolve(exportConfigStore(app)),
    );
    const text = `${JSON.stringify(document, null, 2)}\n`;
    const warnLeftOut = () => {
      for (const omitted of document.omitted)
        this.warn(
          `Sensitive values at or below ${omitted} were left out: no secrets keys can seal them.`,
        );
      for (const unsealable of document.unsealable)
        this.warn(
          `The stored value at ${unsealable} was left out: the store cannot open it. Remove it with config store clear --path ${unsealable}, or set it again.`,
        );
    };
    if (flags.file) {
      const file = path.resolve(flags.file);
      await writePrivateFile(file, text);
      this.log(
        `Exported ${Object.keys(document.entries).length} stored values and ${Object.keys(document.sealed).length} sealed groups at revision ${document.revision} to ${file}.`,
      );
      warnLeftOut();
      return { data: { ...document, file } };
    }
    if (!this.jsonEnabled()) this.log(text.trimEnd());
    warnLeftOut();
    return { data: document };
  }
}

/**
 * Writes `text` readable by its owner only, replacing an existing file in one step: a new file is written beside it and
 * renamed over it, so a reader never sees a partial export and an existing file's wider permissions are not kept.
 */
async function writePrivateFile(file: string, text: string): Promise<void> {
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, text, { flag: 'wx', mode: 0o600 });
    await rename(temporary, file);
  } catch (error) {
    await unlink(temporary).catch(() => undefined);
    throw error;
  }
}
