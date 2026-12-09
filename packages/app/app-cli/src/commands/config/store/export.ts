import { writeFile } from 'node:fs/promises';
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
    if (flags.file) {
      const file = path.resolve(flags.file);
      await writeFile(file, text, { mode: 0o600 });
      this.log(
        `Exported ${Object.keys(document.entries).length} stored values and ${Object.keys(document.sealed).length} sealed groups at revision ${document.revision} to ${file}.`,
      );
      for (const omitted of document.omitted)
        this.warn(
          `Sensitive values at or below ${omitted} were left out: no secrets keys can seal them.`,
        );
      return { data: { ...document, file } };
    }
    if (!this.jsonEnabled()) this.log(text.trimEnd());
    return { data: document };
  }
}
