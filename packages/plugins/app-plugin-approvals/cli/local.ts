import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { CommandError } from '@nocobase/app-cli';

/**
 * Marks this command's application as a development one when nothing says otherwise, the way the server decides
 * (`isDevelopment`): an unset `NODE_ENV` in a source checkout is development, since `pnpm dev` sets none. A built
 * deployment (its `package.json` carries `nocobase.buildTarget`) and an explicit `NODE_ENV` are left alone.
 */
export async function assumeDevelopment(rootDir: string): Promise<void> {
  if (process.env['NODE_ENV'] !== undefined) return;
  const { isDevelopment } = await import('../server/settings/config.js');
  if (isDevelopment(undefined, rootDir))
    process.env['NODE_ENV'] = 'development';
}

/** Refuses to write the database outside development: the local commands check no permission. */
export function requireDevelopment(
  nodeEnv: string | undefined,
  command: string,
): void {
  if (nodeEnv !== 'development')
    throw new CommandError(
      `approvals ${command} writes the application's database without checking any permission, so it only runs in development (NODE_ENV is ${nodeEnv ?? 'unset'}). Change a deployed environment by importing the approvals directory or in the designer.`,
      {
        code: 'NOT_DEVELOPMENT',
        suggestions: [
          'Use a local development database or manage deployed approvals through the application.',
        ],
        exit: 1,
        details: { nodeEnv: nodeEnv ?? null },
      },
    );
}

/**
 * The application's default language as its configuration sets it, read without starting the application:
 * `APP_DEFAULT_LOCALE`, else `i18n.defaultLocale` in `config.yml`; undefined when neither says (the checks then use
 * `en-US`, the application's own default). The offline checks need it: a locale key has to be in this language.
 */
export async function appDefaultLocale(
  rootDir: string,
): Promise<string | undefined> {
  const fromEnv = process.env['APP_DEFAULT_LOCALE']?.trim();
  if (fromEnv) return fromEnv;
  const config = await appFileConfig(rootDir);
  const locale = config?.i18n?.defaultLocale;
  return typeof locale === 'string' && locale.trim()
    ? locale.trim()
    : undefined;
}

export async function appFileConfig(rootDir: string): Promise<
  | {
      i18n?: { defaultLocale?: unknown };
      approvals?: import('../server/settings/config.js').ApprovalsConfigInput;
    }
  | undefined
> {
  const text = await readFile(path.join(rootDir, 'config.yml'), 'utf8').catch(
    () => undefined,
  );
  if (text === undefined) return undefined;
  try {
    const { parse } = await import('yaml');
    return parse(text) ?? undefined;
  } catch {
    return undefined;
  }
}

export async function gitCommit(rootDir: string): Promise<string | null> {
  const { execFile } = await import('node:child_process');
  return new Promise<string | null>((resolve) => {
    execFile('git', ['rev-parse', 'HEAD'], { cwd: rootDir }, (error, stdout) =>
      resolve(error ? null : stdout.trim() || null),
    );
  });
}
