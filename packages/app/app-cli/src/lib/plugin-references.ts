import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { findPluginSourceReferences } from '@nocobase/app-server/plugins';
import type { PluginUnregistrationPlan } from './plugin-registration.ts';
import { resolveRegisteredPluginNames } from './skills-sync.ts';

/** Check the sources as they would look after removing the three registration entries. */
export async function checkRetainedPluginReferences(
  appRoot: string,
  plan: PluginUnregistrationPlan,
): Promise<void> {
  const { packageName } = plan;
  const blocked: string[] = [];
  const rewritten = new Map<string, string>();
  for (const [file, text] of [
    [plan.clientPluginsPath, plan.clientPluginsText],
    [plan.serverPluginsPath, plan.serverPluginsText],
    [plan.cliPluginsPath, plan.cliPluginsText],
  ] as const)
    if (text !== undefined) rewritten.set(file, text);
  for (const owner of await resolveRegisteredPluginNames(appRoot)) {
    if (owner === packageName) continue;
    const manifest = JSON.parse(
      await readFile(
        path.join(appRoot, 'node_modules', owner, 'package.json'),
        'utf8',
      ),
    ) as {
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
      peerDependenciesMeta?: Record<string, { optional?: boolean }>;
    };
    if (
      manifest.dependencies?.[packageName] ||
      (manifest.peerDependencies?.[packageName] &&
        !manifest.peerDependenciesMeta?.[packageName]?.optional)
    )
      blocked.push(owner);
  }
  const referenced = await findPluginSourceReferences(appRoot, [packageName], {
    sources: rewritten,
  });
  blocked.push(...(referenced.get(packageName) ?? []));
  if (blocked.length)
    throw new Error(
      `Cannot unregister ${packageName}: still referenced by ${blocked.join(', ')}.`,
    );
}
