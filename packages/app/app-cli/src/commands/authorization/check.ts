import { Flags, type Interfaces } from '@oclif/core';
import { AppCommand } from '../../context.ts';
import { CommandError } from '../../command/errors.ts';
import type { AuthorizationProblem } from '../../lib/authorization-check.ts';
import path from 'node:path';

export default class AuthorizationCheck extends AppCommand {
  static override summary =
    'Check page, action and record permissions without starting the application.';
  static override description =
    'Checks static declarations in application and plugin sources. Reports inconsistent routes, resource bindings, translations and grants. Dynamic checks still require runtime tests.';
  static override flags: { dir: Interfaces.OptionFlag<string | undefined> } = {
    dir: Flags.string({
      description: 'Application, plugin or source workspace directory.',
    }),
  };
  public override async run(): Promise<{ problems: AuthorizationProblem[] }> {
    const { flags } = await this.parse(AuthorizationCheck);
    const { checkAuthorization } =
      await import('../../lib/authorization-check.ts');
    const problems = checkAuthorization(
      path.resolve(flags.dir ?? process.cwd()),
    );
    if (problems.length) {
      if (!this.jsonEnabled())
        for (const p of problems)
          this.logToStderr(`${p.file}:${p.line} [${p.code}] ${p.message}`);
      throw new CommandError(
        `Found ${problems.length} authorization problem${problems.length === 1 ? '' : 's'}.`,
        { code: 'AUTHORIZATION_CHECK_FAILED', details: { problems } },
      );
    }
    this.log('Authorization check passed.');
    return { problems };
  }
}
