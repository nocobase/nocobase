import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  findPluginSourceReferences,
  planConfigUnregistration,
  type RetainedConfigFile,
} from '@nocobase/app-server/plugins';
import { CommandError } from '../command/errors.ts';
import { CONFIG_ROOT_FILE } from '@nocobase/app-server/plugins/config-entries';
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
  const owners = blocked.length;
  const referenced = await findPluginSourceReferences(appRoot, [packageName]);
  blocked.push(...(referenced.get(packageName) ?? []));
  if (!blocked.length) return;
  const files = new Set(
    blocked.slice(owners).map((file) => file.split(path.sep).join('/')),
  );
  const { retained } = await planConfigUnregistration(appRoot, packageName);
  const suggestions = [
    ...blocked
      .slice(0, owners)
      .map((owner) => `Unregister ${owner} first; it requires ${packageName}.`),
    ...retained.map((item) => {
      files.delete(item.path);
      return retainedSuggestion(item);
    }),
    ...(files.size
      ? [`Remove the imports of ${packageName} from ${[...files].join(', ')}.`]
      : []),
  ];
  throw new CommandError(
    `Cannot unregister ${packageName}: still referenced by ${blocked.join(', ')}. Nothing was changed.`,
    { code: 'PLUGIN_STILL_REFERENCED', suggestions, details: { blocked } },
  );
}

function retainedSuggestion({
  path: file,
  reason,
  usedBy = [],
}: RetainedConfigFile): string {
  switch (reason) {
    case 'referenced':
      return `${file} is also used by ${usedBy.join(', ')}. Remove that use, then run the command again.`;
    case 'shared':
      return `${file} also configures ${usedBy.join(', ')}, which stays registered. Change it to use the configuration factory of ${usedBy.join(', ')}, then run the command again.`;
    default:
      return `${file} holds changes of this application, so it is not deleted. Review it, delete it once it is no longer needed, then run the command again; its entry in ${CONFIG_ROOT_FILE} is removed for you.`;
  }
}
