import { Flags, type Interfaces } from '@oclif/core';
import {
  findApiDocumentProblems,
  type ApiDocumentProblem,
} from '@nocobase/app-server/router';

import { AppCommand } from '../../context.ts';
import { CommandError } from '../../command/errors.ts';
import {
  openApiVerboseFlag,
  withOpenApiApplication,
} from '../../lib/openapi-runtime.ts';

export default class OpenApiCheck extends AppCommand {
  static override summary = 'Check the application’s OpenAPI document.';
  static override description =
    'Starts the application with temporary SQLite databases and in-process queues, jobs and realtime messaging without listening for HTTP requests. Reports incomplete route declarations, duplicate operation IDs and schema problems with fixes. Checks application routes by default and exits non-zero if it finds a problem.';

  static override flags: {
    all: Interfaces.BooleanFlag<boolean>;
    verbose: Interfaces.BooleanFlag<boolean>;
  } = {
    all: Flags.boolean({
      default: false,
      description: 'Also check plugin and framework routes.',
    }),
    verbose: openApiVerboseFlag,
  };

  public override async run(): Promise<{
    problems: readonly ApiDocumentProblem[];
  }> {
    const { flags } = await this.parse(OpenApiCheck);
    const problems = await withOpenApiApplication(this, flags.verbose, (app) =>
      findApiDocumentProblems(app, { applicationOnly: !flags.all }),
    );
    if (problems.length) {
      for (const { message, fix } of problems) {
        if (!this.jsonEnabled()) this.logToStderr(`${message}\n  Fix: ${fix}`);
      }
      throw new CommandError(
        `Found ${problems.length} OpenAPI documentation ${problems.length === 1 ? 'problem' : 'problems'}.`,
        { code: 'OPENAPI_CHECK_FAILED', details: { problems } },
      );
    }
    this.log('OpenAPI documentation check passed.');
    return { problems };
  }
}
