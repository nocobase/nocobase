import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AppCliPlugins } from '@nocobase/app-cli';
import type { ApprovalCheckExtension } from '../server/spi.js';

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
