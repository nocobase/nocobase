import { readFile } from 'node:fs/promises';
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Args, type Interfaces } from '@oclif/core';
import type { Application } from '@nocobase/app-server';
import type { z } from 'zod';

export { assumeDevelopment, requireDevelopment } from './local.ts';
export function invalid(message: string): CommandError {
  return new CommandError(message, {
    code: 'INVALID_USAGE',
    exit: 2,
    suggestions: ['pnpm nocobase approvals --help'],
  });
}

export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success)
    throw invalid(
      result.error.issues
        .map((issue) => [issue.path.join('.'), issue.message].join(' '))
        .join('\n'),
    );
  return result.data;
}

export async function body<T>(file: string, schema: z.ZodType<T>): Promise<T> {
  let input: unknown;
  try {
    input = JSON.parse(await readFile(file, 'utf8'));
  } catch {
    throw invalid('Provide a readable JSON file with --file.');
  }
  return parse(schema, input);
}

export type Arg = Interfaces.Arg<string, Interfaces.CustomOptions>;
export type Option = Interfaces.OptionFlag<string | undefined>;
const key = Args.string({ required: true, description: 'Approval key.' });
export const versionArgs: { key: Arg; versionNo: Arg } = {
  key,
  versionNo: Args.string({ required: true, description: 'Version number.' }),
};

/**
 * A command on the application's approvals: it starts the application with local synchronization on, hands
 * `action` its container and default language, and reports approval errors as command
 * errors. An extension builds its own commands on it, resolving its own services from the container.
 */
export abstract class ApprovalAppCommand extends AppCommand {
  /** Checks what the registered plugins provide before the application starts; an extension's commands override it. */
  protected registered(_container: Application['container']): void {}

  /** `write` names a command that changes the database; it then runs only in development. */
  protected async withApprovals<T>(
    action: (
      container: Application['container'],
      locale: string | undefined,
    ) => Promise<T>,
    write?: string,
  ): Promise<T> {
    const { approvalLocalSyncToken } = await import('../server/tokens.js');
    const { ApprovalFlowsError } = await import('../server/errors.js');
    const { assumeDevelopment, requireDevelopment } =
      await import('./local.ts');
    if (write) await assumeDevelopment(this.rootDir);
    try {
      return await this.withApp(async ({ app }) => {
        const { container } = app;
        if (!container.has(approvalLocalSyncToken))
          container.instance(approvalLocalSyncToken, true);
        app.registerProviders();
        this.registered(container);
        if (write) requireDevelopment(app.nodeEnv, write);
        await app.start();
        return action(
          container,
          app.config.get<{ defaultLocale?: string }>('i18n')?.defaultLocale,
        );
      });
    } catch (error) {
      if (error instanceof ApprovalFlowsError)
        throw new CommandError(error.message, {
          code: error.code,
          details: error.details,
          suggestions: [
            'pnpm nocobase approvals list',
            ...(typeof error.details?.['key'] === 'string'
              ? [
                  'pnpm nocobase approvals versions list ' +
                    error.details['key'],
                ]
              : []),
          ],
        });
      throw error;
    }
  }
}
