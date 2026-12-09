import { writeFile } from 'node:fs/promises';
import type { Interfaces } from '@oclif/core';
import { apiDocsToken, type ApiDocument } from '@nocobase/app-server/router';

import { appPath } from '../../command/flags.ts';
import { AppCommand } from '../../context.ts';
import { withOpenApiApplication } from '../../lib/openapi-runtime.ts';

export default class OpenApiExport extends AppCommand {
  static override summary = 'Export the application’s OpenAPI document.';
  static override description =
    'Starts the application with temporary SQLite databases and in-process queues, jobs and realtime messaging, then exports the JSON document used by /api/swagger. No running server or API key is required.';

  static override flags: { output: Interfaces.OptionFlag<string | undefined> } =
    {
      output: appPath({
        description: 'Write the OpenAPI JSON to this file instead of stdout.',
      }),
    };

  public override async run(): Promise<ApiDocument | { output: string }> {
    const { flags } = await this.parse(OpenApiExport);
    const document = await withOpenApiApplication(this, (app) =>
      app.container.resolve(apiDocsToken).getDocument(),
    );
    const json = JSON.stringify(document, null, 2);
    if (flags.output) {
      await writeFile(flags.output, `${json}\n`);
      this.log(`OpenAPI document written to ${flags.output}`);
      return { output: flags.output };
    }
    if (!this.jsonEnabled()) this.log(json);
    return document;
  }
}
