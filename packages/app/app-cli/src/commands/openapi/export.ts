import { writeFile } from 'node:fs/promises';
import type { Interfaces } from '@oclif/core';
import { apiDocsToken, type ApiDocument } from '@nocobase/app-server/router';

import { appPath } from '../../command/flags.ts';
import { AppCommand } from '../../context.ts';
import {
  openApiVerboseFlag,
  withOpenApiApplication,
} from '../../lib/openapi-runtime.ts';

export default class OpenApiExport extends AppCommand {
  static override summary = 'Export the application’s OpenAPI document.';
  static override description: string =
    'Starts the application with temporary SQLite databases and in-process queues, jobs and realtime messaging, then exports the JSON document used by /api/swagger. No running server or API key is required.\n\n' +
    'To compare with a running application, use the same configuration, set APP_SERVER_PORT to the actual backend port (which can differ from the URL printed by pnpm dev), and match APP_BASE_PATH, such as /main. The session cookie name in components.securitySchemes.cookieAuth.name depends on these settings.';

  static override flags: {
    output: Interfaces.OptionFlag<string | undefined>;
    verbose: Interfaces.BooleanFlag<boolean>;
  } = {
    output: appPath({
      description: 'Write the OpenAPI JSON to this file instead of stdout.',
    }),
    verbose: openApiVerboseFlag,
  };

  public override async run(): Promise<ApiDocument | { output: string }> {
    const { flags } = await this.parse(OpenApiExport);
    const document = await withOpenApiApplication(this, flags.verbose, (app) =>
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
