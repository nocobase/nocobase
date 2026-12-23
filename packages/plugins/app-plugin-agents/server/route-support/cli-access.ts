/** HTTP contracts of the CLI access settings routes under `/api/agents/cli/settings`. */
import type { AppConfigAccessor } from '@nocobase/app-server/config';
import { z } from 'zod';

import {
  CLI_DISPLAY_NAME_MAX_LENGTH,
  CLI_DISPLAY_NAME_PATTERN,
  cliBinIssue,
  type CliCommandSummary,
  type CliModuleView,
  type CliSettingsChange,
  type CliSettingsView,
} from '../../shared/cli-access.js';
import { isCliModuleOpen } from '../cli-access/catalog.js';
import { CLI_ACCESS_CONFIG_PATHS } from '../cli-access/config.js';
import type { CliAccessService } from '../cli-access/service.js';
import { agentsApiError } from '../kernel/http.js';

export { tags } from './openapi.js';

const ModuleIdSchema: z.ZodType<string> = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{0,63}$/u)
  .meta({
    description:
      'A module id: the first word of its CLI commands, such as `support-tickets`.',
  });

const CliBinInputSchema: z.ZodType<string> = z
  .string()
  .superRefine((value, ctx) => {
    const trimmed = value.trim();
    if (trimmed === '') return;
    const issue = cliBinIssue(trimmed);
    if (issue === 'format') {
      ctx.addIssue({
        code: 'custom',
        message:
          'Must start with a lowercase letter and contain 2 to 32 lowercase letters, digits or hyphens.',
      });
    } else if (issue === 'reserved') {
      ctx.addIssue({
        code: 'custom',
        message: `The command name "${trimmed}" is reserved and cannot be used.`,
      });
    }
  });

export const CliCommandSummarySchema: z.ZodType<CliCommandSummary> = z
  .object({
    commandId: z
      .string()
      .meta({ description: 'The command id, such as `issue:comment:add`.' }),
    command: z.string().meta({
      description:
        'Space-separated subcommand words, such as `issue comment add`.',
    }),
    summary: z.string(),
    description: z.string().optional(),
    method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
    readOnly: z
      .boolean()
      .meta({ description: 'Only reads; offered in read-only mode.' }),
    destructive: z
      .boolean()
      .meta({ description: 'Removes or resets something.' }),
  })
  .meta({ ref: 'AgentsCliCommandSummary' });

export const CliModuleViewSchema: z.ZodType<CliModuleView> = z
  .object({
    module: z.string(),
    name: z.string(),
    description: z.string(),
    category: z.enum(['business', 'system']),
    open: z
      .boolean()
      .meta({ description: 'Whether the current settings expose the module.' }),
    commands: z.array(CliCommandSummarySchema),
  })
  .meta({ ref: 'AgentsCliModule' });

export const CliSettingsSchema: z.ZodType<CliSettingsView> = z
  .object({
    enabled: z.boolean(),
    readOnly: z.boolean(),
    bin: z.string(),
    configuredBin: z.string(),
    defaultBin: z.string(),
    product: z.string(),
    displayName: z.string(),
    configuredDisplayName: z.string(),
    defaultDisplayName: z.string(),
    envPrefix: z.string(),
    binEditable: z.boolean(),
    excludedModules: z.array(z.string()),
    installScriptPath: z.string().meta({
      description:
        'The install script path below the origin, the base path included, such as `/main/api/agents/dist/installScript`.',
    }),
    available: z.boolean(),
    source: z.enum(['tarball', 'npm']).nullable(),
    version: z.string().nullable(),
    hasSkills: z.boolean(),
    revision: z.string().meta({
      description:
        'The configuration store revision to send back with a change.',
    }),
    storeEnabled: z.boolean().meta({
      description:
        'Whether the configuration store is on, so settings can change here.',
    }),
    canManage: z.boolean(),
    modules: z.array(CliModuleViewSchema),
  })
  .meta({ ref: 'AgentsCliSettings' });

export const CliSettingsInput: z.ZodType<CliSettingsChange> = z.strictObject({
  revision: z.string().optional().meta({
    description:
      'From `GET /api/agents/cli/settings`; the change fails when someone changed the configuration since.',
  }),
  enabled: z.boolean().optional(),
  readOnly: z.boolean().optional(),
  bin: CliBinInputSchema.optional().meta({
    description:
      'Custom CLI command name, or empty string to inherit the packaged default.',
  }),
  displayName: z
    .string()
    .max(CLI_DISPLAY_NAME_MAX_LENGTH)
    .regex(
      CLI_DISPLAY_NAME_PATTERN,
      'Expected a single line without control characters.',
    )
    .optional()
    .meta({
      description:
        'Custom display name in one line, or empty string to inherit the application title.',
    }),
  excludedModules: z
    .array(ModuleIdSchema)
    .max(500)
    .optional()
    .meta({ description: 'Modules switched off, business and system alike.' }),
});

/** `PATCH /api/agents/cli/settings`: the settings after the change, and when it takes effect. */
export interface CliSettingsUpdate {
  readonly settings: CliSettingsView;
  readonly takesEffect: string;
  readonly hint?: string;
}

export const CliSettingsUpdateSchema: z.ZodType<CliSettingsUpdate> = z
  .object({
    settings: CliSettingsSchema,
    takesEffect: z.string(),
    hint: z.string().optional(),
  })
  .meta({ ref: 'AgentsCliSettingsUpdate' });

/** The configuration accessor the CLI settings routes read and write. */
export type CliConfigAccess = AppConfigAccessor &
  Required<Pick<AppConfigAccessor, 'revisions' | 'status' | 'update'>>;

/** The install script path below the origin, the application's base path included. */
export const cliInstallScriptPathOf = (basePath: string): string =>
  `${basePath.replace(/\/+$/u, '')}/api/agents/dist/installScript`;

/** What the CLI settings page shows: live settings, resolved brand, artifact status, and every CLI module/command. */
export async function cliSettingsView(
  cliAccess: CliAccessService,
  config: CliConfigAccess,
  basePath: string,
  canManage: boolean,
): Promise<CliSettingsView> {
  const settings = cliAccess.settings();
  const brand = cliAccess.brand();
  const [artifact, catalog] = await Promise.all([
    cliAccess.artifactInfo(),
    cliAccess.catalog(),
  ]);
  const byModule = new Map<string, CliCommandSummary[]>();
  for (const command of catalog.commands.values()) {
    const list = byModule.get(command.module) ?? [];
    list.push({
      commandId: command.commandId,
      command: command.command,
      summary: command.summary,
      ...(command.description ? { description: command.description } : {}),
      method: command.method,
      readOnly: command.readOnly,
      destructive: command.destructive,
    });
    byModule.set(command.module, list);
  }
  const storeEnabled = config.status().store.name !== 'none';
  return {
    enabled: settings.enabled,
    readOnly: settings.readOnly,
    bin: artifact.binEditable ? brand.bin : brand.defaultBin,
    configuredBin: artifact.binEditable ? brand.configuredBin : '',
    defaultBin: brand.defaultBin,
    product: brand.product,
    displayName: brand.displayName,
    configuredDisplayName: brand.configuredDisplayName,
    defaultDisplayName: brand.defaultDisplayName,
    envPrefix: brand.envPrefix,
    binEditable: artifact.binEditable,
    excludedModules: settings.excludedModules,
    installScriptPath: cliInstallScriptPathOf(basePath),
    available: artifact.available,
    source: artifact.source,
    version: artifact.version,
    hasSkills: brand.hasSkills,
    revision: config.revisions().store,
    storeEnabled,
    canManage: canManage && storeEnabled,
    modules: [...catalog.modules.values()].map((module) => ({
      ...module,
      open: isCliModuleOpen(settings, module.module),
      commands: (byModule.get(module.module) ?? []).sort((a, b) =>
        a.commandId.localeCompare(b.commandId),
      ),
    })),
  };
}

/** One stored CLI access setting, as `config.update()` takes it. */
export interface CliConfigChange {
  readonly op: 'set';
  readonly path: string;
  readonly value: boolean | string | string[];
}

/** Converts a `PATCH /api/agents/cli/settings` payload into configuration store updates. */
export function cliChangesOf(
  change: Omit<CliSettingsChange, 'revision'>,
): CliConfigChange[] {
  return (
    Object.keys(
      CLI_ACCESS_CONFIG_PATHS,
    ) as (keyof typeof CLI_ACCESS_CONFIG_PATHS)[]
  ).flatMap((field): CliConfigChange[] => {
    const value = change[field];
    if (value === undefined) return [];
    const normalized =
      typeof value === 'boolean'
        ? value
        : typeof value === 'string'
          ? value.trim()
          : [...new Set<string>(value)].sort();
    return [
      {
        op: 'set',
        path: CLI_ACCESS_CONFIG_PATHS[field],
        value: normalized,
      },
    ];
  });
}

/** Throws `403 CLI_DISABLED` when external CLI access is currently disabled. */
export function assertCliAccessEnabled(cliAccess: CliAccessService): void {
  if (!cliAccess.settings().enabled) {
    throw agentsApiError({
      status: 'PERMISSION_DENIED',
      reason: 'CLI_DISABLED',
      message:
        'CLI access is disabled. Ask an administrator to enable it in System settings > AI > CLI.',
    });
  }
}

/** Error thrown when an administrator tries to rename an npm-distributed CLI command. */
export function cliBinNotEditableError(): Error {
  return agentsApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'CLI_BIN_NOT_EDITABLE',
    message:
      'The CLI command name cannot be customized for an npm-distributed CLI package.',
  });
}
