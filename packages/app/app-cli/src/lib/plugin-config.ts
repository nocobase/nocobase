// What the plugin commands share about an application's configuration sections: writing the planned files with the
// application's own formatting, and telling a person what a registration could not add.
import type {
  ConfigFileEdit,
  ConfigRegistration,
  SkippedConfigReason,
} from '@nocobase/app-server/plugins/config-registration';
import { CONFIG_ROOT_FILE } from '@nocobase/app-server/plugins/config-entries';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { CommandError } from '../command/errors.ts';
import { formatPluginsFile } from './client-plugins.ts';

/** The configuration part of a registration or unregistration plan. */
export interface PluginConfigPlan {
  readonly configChanged: boolean;
  /** The files written or deleted, relative to the application. */
  readonly configFiles: readonly string[];
  /** Their contents, `null` for a deleted file. Left out of the JSON output like the other rewritten sources. */
  readonly configEdits: readonly ConfigFileEdit[];
}

export async function pluginConfigPlan(
  appRoot: string,
  edits: readonly ConfigFileEdit[],
): Promise<PluginConfigPlan> {
  return {
    configChanged: edits.length > 0,
    configFiles: edits.map((edit) => edit.path),
    configEdits: await Promise.all(
      edits.map(async ({ path: file, sourceText }) => ({
        path: file,
        sourceText:
          sourceText === null
            ? null
            : await formatPluginsFile(
                appRoot,
                sourceText,
                path.join(appRoot, file),
              ),
      })),
    ),
  };
}

export async function applyPluginConfigPlan(
  appRoot: string,
  { configEdits }: PluginConfigPlan,
): Promise<void> {
  for (const { path: file, sourceText } of configEdits) {
    const target = path.join(appRoot, file);
    if (sourceText === null) await rm(target, { force: true });
    else {
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, sourceText);
    }
  }
}

/** The reasons that leave a section for a person to register. */
const MANUAL_REASONS: ReadonlySet<SkippedConfigReason> = new Set([
  'section-customized',
  'unsupported-config-root',
]);

/**
 * What is left to do by hand when a plugin was registered but its configuration section could not be, or undefined
 * when nothing is. The plugin itself stays registered.
 */
export function pluginConfigIssue(
  packageName: string,
  {
    skipped,
    section = '',
    configFile = '',
    templateText = '',
  }: Omit<ConfigRegistration, 'edits'>,
): CommandError | undefined {
  if (skipped === undefined || !MANUAL_REASONS.has(skipped)) return undefined;
  if (skipped === 'section-customized')
    return new CommandError(
      `${packageName} extends the "${section}" configuration section, but ${configFile} holds changes of this application, so it was kept as it is. The application may not start until it uses the configuration of ${packageName}.`,
      {
        code: 'PLUGIN_CONFIG_NOT_REGISTERED',
        suggestions: [
          `Change ${configFile} to use the factory this plugin's template uses:\n\n${templateText}`,
          'Run pnpm nocobase config check to confirm the configuration.',
        ],
      },
    );
  const module = `./${path.posix.basename(configFile, '.ts')}.js`;
  return new CommandError(
    `${CONFIG_ROOT_FILE} is missing or not in a form plugin register can edit, so the "${section}" configuration section of ${packageName} was not registered. Unless the application registers it already, add it by hand.`,
    {
      code: 'PLUGIN_CONFIG_NOT_REGISTERED',
      suggestions: [
        `Create ${configFile}:\n\n${templateText}`,
        `Register it in ${CONFIG_ROOT_FILE}:\n\nimport ${section} from '${module}';\n\n// In the map passed to defaultAppConfigs({ ... }):\n${section},\n\n// In the type of that map, when it is spelled out:\n${section}: ReturnType<typeof ${section}>;\n`,
        'Run pnpm nocobase config check to confirm the configuration.',
      ],
    },
  );
}
