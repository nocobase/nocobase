import { readFile } from 'node:fs/promises';
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Args, Flags, type Interfaces } from '@oclif/core';
import type { Application } from '@nocobase/app-server';
import type { z } from 'zod';
import type { ApprovalManagement } from '../server/definitions/management.js';
import type { ApprovalViews } from '../server/documents/views.js';

export function invalid(message: string): CommandError {
  return new CommandError(message, { code: 'INVALID_USAGE', exit: 2 });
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
const pageSize = Flags.string({ description: 'Number of results to return.' });
export const versionArgs: { key: Arg; versionNo: Arg } = {
  key,
  versionNo: Args.string({ required: true, description: 'Version number.' }),
};

/**
 * A command on the application's approvals: it starts the application with local synchronization on, hands
 * `action` its container and default language, prints the result as JSON and reports approval errors as command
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
      const result = await this.withApp(async ({ app }) => {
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
      this.log(JSON.stringify(result, null, 2));
      return result;
    } catch (error) {
      if (error instanceof ApprovalFlowsError)
        throw new CommandError(error.message, {
          code: error.code,
          details: error.details,
        });
      throw error;
    }
  }
}

abstract class LocalCommand extends ApprovalAppCommand {
  protected async execute<T>(
    action: (
      management: ApprovalManagement,
      views: ApprovalViews,
      locale: string | undefined,
    ) => Promise<T>,
    write?: string,
  ): Promise<T> {
    const { approvalManagementToken, approvalViewsToken } =
      await import('../server/tokens.js');
    return this.withApprovals(
      (container, locale) =>
        action(
          container.resolve(approvalManagementToken),
          container.resolve(approvalViewsToken),
          locale,
        ),
      write,
    );
  }
}

export class Versions extends LocalCommand {
  static override summary =
    'List versions with their revision, current, pending and used state and whether submissions are enabled.';
  static override args: { key: Arg } = { key };
  static override flags: { page: Option; 'page-size': Option } = {
    page: Flags.string({ description: 'Page number, starting at 1.' }),
    'page-size': pageSize,
  };
  public async run(): Promise<
    Awaited<ReturnType<ApprovalManagement['versions']>>
  > {
    const { args, flags } = await this.parse(Versions);
    const { PageQuery } =
      await import('../server/routes/management-schemas.js');
    const { KeyParams } = await import('../server/routes/schemas.js');
    const { page, pageSize } = parse(PageQuery, {
      page: flags.page,
      pageSize: flags['page-size'],
    });
    return this.execute((m) =>
      m.versions(parse(KeyParams, args).key, page, pageSize),
    );
  }
}

export class People extends LocalCommand {
  static override summary = 'Look up people by name, username or email.';
  static override flags: {
    q: Option;
    'page-size': Option;
    disabled: Interfaces.BooleanFlag<boolean>;
  } = {
    q: Flags.string({ description: 'Search text.' }),
    'page-size': pageSize,
    disabled: Flags.boolean({ description: 'Include disabled people.' }),
  };
  public async run(): Promise<{
    data: Awaited<ReturnType<ApprovalViews['people']>>;
    meta: Record<string, never>;
  }> {
    const { flags } = await this.parse(People);
    const { PeopleQuery } = await import('../server/routes/schemas.js');
    const query = parse(PeopleQuery, {
      q: flags.q,
      pageSize: flags['page-size'],
      disabled: String(flags.disabled === true),
    });
    return this.execute(async (_, views) => ({
      data: await views.people(query.q, query.pageSize, {
        disabled: query.disabled === true,
        // Whoever runs the application's local commands configures its approvals, so namesakes are told apart.
        detailed: true,
      }),
      meta: {},
    }));
  }
}

export class SetEnv extends LocalCommand {
  static override args: typeof versionArgs = versionArgs;
  static override summary =
    'Set people on a version without submissions in development applications.';
  static override flags: { file: Interfaces.OptionFlag<string> } = {
    file: Flags.string({
      required: true,
      description: 'JSON file containing revision and the personnel patch.',
    }),
  };
  public async run(): Promise<{
    data: Awaited<ReturnType<ApprovalManagement['patchEnv']>>;
  }> {
    const { args, flags } = await this.parse(SetEnv);
    const { VersionParams, PatchEnvBody } =
      await import('../server/routes/management-schemas.js');
    const { key, versionNo } = parse(VersionParams, args);
    const patch = await body(flags.file, PatchEnvBody);
    return this.execute(
      async (m) => ({
        data: await m.patchEnv(
          { id: 'cli', canCode: false, source: 'cli' },
          key,
          patch,
          versionNo,
        ),
      }),
      'versions env set',
    );
  }
}

export class Options extends LocalCommand {
  static override summary = 'List roles, members and designer options.';
  static override flags: {
    'include-collections': Interfaces.BooleanFlag<boolean>;
  } = {
    'include-collections': Flags.boolean({
      description: 'Include field sources.',
    }),
  };
  public async run(): Promise<{
    data: Awaited<ReturnType<ApprovalManagement['designerOptions']>>;
  }> {
    const { flags } = await this.parse(Options);
    return this.execute(async (m) => ({
      data: await m.designerOptions(flags['include-collections']),
    }));
  }
}

export class DataOptions extends LocalCommand {
  static override summary =
    'List the connections, collections, operations and fields available to hooks.';
  public async run(): Promise<{
    data: Awaited<ReturnType<ApprovalManagement['dataOptions']>>;
  }> {
    await this.parse(DataOptions);
    return this.execute(async (m) => ({ data: await m.dataOptions() }));
  }
}
