import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AppCliPlugins, AppCommandApp } from '@nocobase/app-cli';
import type { Flow } from '../shared/definition/types.js';
import type {
  ApprovalCheckContext,
  ApprovalPackage,
} from '../server/definitions/check.js';
import type { StoredEnv } from '../server/compiler/model.js';
import { isEnvPlaceholder } from '../shared/user-scope.js';
import type { ApprovalCheckExtension } from '../server/spi.js';

/** What the application's plugins register that a check of files alone cannot know. */
export type ApprovalRegistrations = Pick<
  ApprovalCheckContext,
  'functions' | 'userScopes'
>;

/**
 * Whether a step, or who may start, names people in flow.json or an environment through a condition type that neither this plugin nor `extensions`
 * provides, such as a department's leaders: only the application's registrations tell whether it exists.
 */
export async function usesPluginScopes(
  pkg: ApprovalPackage,
  extensions: readonly ApprovalCheckExtension[],
): Promise<boolean> {
  const { selections } = await import('../server/engine/assignees.js');
  const { ENV_FILE, envSelections } =
    await import('../server/definitions/env.js');
  const { PEOPLE_FILE } = await import('../server/package-tests/cases.js');
  const known = new Set(['applicant', 'role', 'users']);
  for (const { runtime } of extensions)
    for (const type of runtime.assignees.keys()) known.add(type);
  try {
    const flow = JSON.parse(pkg.files.get('flow.json') ?? '') as Flow;
    const environments = [...pkg.files]
      .filter(([file]) => ENV_FILE.test(file) || file === PEOPLE_FILE)
      .flatMap(([file, text]) => {
        const value = JSON.parse(text) as StoredEnv & { env?: StoredEnv };
        return [
          ...envSelections(flow, (file === PEOPLE_FILE && value.env) || value),
        ];
      });
    return [...selections(flow, extensions), ...environments].some(
      ({ condition: { type } }) => !known.has(type) && !isEnvPlaceholder(type),
    );
  } catch {
    // The check itself reports a file that cannot be read.
    return false;
  }
}

/** Registers the application's providers, without starting it or opening its database, and reads what they declare. */
export async function readRegistrations(
  app: AppCommandApp['app'],
): Promise<ApprovalRegistrations> {
  const { approvalFunctionsToken } = await import('../server/tokens.js');
  const { declaredUserScopes } =
    await import('@nocobase/app-plugin-users/server/tokens');
  app.registerProviders();
  const { container } = app;
  return {
    ...(container.has(approvalFunctionsToken)
      ? { functions: container.resolve(approvalFunctionsToken).list() }
      : {}),
    userScopes: declaredUserScopes(container),
  };
}

/** Load only contributions on the host's explicit CLI registration list. */
export async function approvalExtensions(
  rootDir: string,
): Promise<ApprovalCheckExtension[]> {
  const entry = path.join(rootDir, 'cli', 'plugins.ts');
  if (!existsSync(entry)) return [];
  const { default: registration } = (await import(
    pathToFileURL(entry).href
  )) as { default: AppCliPlugins };
  const extensions: ApprovalCheckExtension[] = [];
  for (const plugin of registration.plugins) {
    const { approvalCheckExtension } = plugin as {
      approvalCheckExtension?: () => Promise<ApprovalCheckExtension>;
    };
    if (approvalCheckExtension) extensions.push(await approvalCheckExtension());
  }
  return extensions;
}
