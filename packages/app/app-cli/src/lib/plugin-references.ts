import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { findPluginSourceReferences } from '@nocobase/app-server/plugins';
import type { PluginUnregistrationPlan } from './plugin-registration.ts';
import { resolveRegisteredPluginNames } from './skills-sync.ts';

/**
 * Refuses to drop a plugin another registered plugin requires, or that the application's code would still import once
 * its registrations were removed. The imports are found the way the App Foundation plugins page finds them, so the
 * page offers the disable command exactly when this accepts it.
 */
export async function checkRetainedPluginReferences(
  appRoot: string,
  plan: PluginUnregistrationPlan,
): Promise<void> {
  const { packageName } = plan;
  const blocked: string[] = [];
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
  const referenced = await findPluginSourceReferences(appRoot, [packageName]);
  blocked.push(...(referenced.get(packageName) ?? []));
  if (blocked.length)
    throw new Error(
      `Cannot unregister ${packageName}: still referenced by ${blocked.join(', ')}.`,
    );
}
