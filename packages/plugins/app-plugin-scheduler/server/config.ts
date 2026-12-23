/**
 * `scheduler` in the application's configuration. `retentionDays` and `maxOccurrencesPerSchedule` bound the run
 * history and are read on every use, so a value saved from System settings › Schedules › Configuration, `config.yml`,
 * an environment variable or `config.locked` decide them in the configuration's usual order. `jobs` and `autoPrune`
 * are the deployment's and need a restart.
 *
 * An application whose `scheduler` section is not declared with {@link defineSchedulerConfig} still runs: every
 * setting then takes its default and none can be changed from the page.
 */
import {
  AppConfigRevisionConflictError,
  commitNamedEntryChanges,
  defineAppConfig,
  envBoolean,
  envInteger,
  envString,
  planLeafPatch,
  type AppConfigAccessor,
  type AppConfigFactory,
  type AppConfigItem,
  type ConfigValidationContext,
  type EnvironmentMapping,
} from '@nocobase/app-server/config';
import { ApiError } from '@nocobase/app-server/router';

import {
  SETTING_LIMITS,
  type SchedulerConfigChange,
  type SchedulerConfigUpdate,
  type SchedulerSettingField,
  type SchedulerSettingSource,
  type SchedulerSettingView,
  type SchedulerSettingsView,
} from '../shared/types.js';

/** The `scheduler` configuration section. */
export interface SchedulerConfig {
  /**
   * The `jobs` configuration the Scheduler's own jobs and deprecated `defineSchedule` schedules run on. Omitted, they
   * follow `jobs.default`, like every other consumer of the jobs service.
   */
  readonly jobs?: string;
  /** How many days of run history to keep, from 1 to 3650. Defaults to 90. */
  readonly retentionDays?: number;
  /**
   * The most runs kept per Schedule, from 100 to 50000. Defaults to 1000. Failed runs inside `retentionDays` are kept
   * even beyond it.
   */
  readonly maxOccurrencesPerSchedule?: number;
  /**
   * At startup, archive schedules that no loaded plugin registers and remove obsolete Scheduler 1.x rules.
   * Defaults to `true`. Disable it when instances run different plugin sets or to keep 1.x rules during a rolling
   * upgrade. Once all instances run 3.x with the same plugins, re-enable it and restart.
   */
  readonly autoPrune?: boolean;
}

/** The settings as they apply, defaults filled in. */
export interface SchedulerSettings {
  readonly retentionDays: number;
  readonly maxOccurrencesPerSchedule: number;
  readonly autoPrune: boolean;
}

export const SCHEDULER_SETTING_FIELDS: readonly SchedulerSettingField[] = [
  'retentionDays',
  'maxOccurrencesPerSchedule',
];

export const SCHEDULER_ENVIRONMENT: Readonly<
  Record<string, EnvironmentMapping>
> = {
  SCHEDULER_JOBS: envString('jobs', {
    description:
      'The jobs configuration the Scheduler runs its own jobs on; jobs.default when unset.',
    required: false,
  }),
  SCHEDULER_RETENTION_DAYS: envInteger('retentionDays', {
    description: 'How many days of schedule run history to keep (1–3650).',
  }),
  SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE: envInteger(
    'maxOccurrencesPerSchedule',
    {
      description: 'The most schedule runs kept per schedule (100–50000).',
    },
  ),
  SCHEDULER_AUTO_PRUNE: envBoolean('autoPrune', {
    description:
      'Archive schedules that no loaded plugin registers and remove obsolete Scheduler 1.x rules at startup.',
  }),
};

const inRange = (
  field: SchedulerSettingField,
  value: unknown,
): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= SETTING_LIMITS[field].min &&
  value <= SETTING_LIMITS[field].max;

/** Checks the section at startup, on every reload, in `config check` and on every save. */
export function validateSchedulerConfig(
  value: SchedulerConfig,
  context: ConfigValidationContext,
): void {
  for (const field of SCHEDULER_SETTING_FIELDS) {
    const setting = value[field];
    if (setting !== undefined && !inRange(field, setting))
      context.error(
        field,
        `must be a whole number from ${SETTING_LIMITS[field].min} to ${SETTING_LIMITS[field].max}.`,
      );
  }
  if (value.autoPrune !== undefined && typeof value.autoPrune !== 'boolean')
    context.error('autoPrune', 'must be true or false.');
  if (
    value.jobs !== undefined &&
    (typeof value.jobs !== 'string' || !value.jobs)
  )
    context.error('jobs', 'must name a jobs configuration.');
}

/** Declares the `scheduler` section; an application registers it in its `server/config`. */
export function defineSchedulerConfig(): AppConfigFactory<SchedulerConfig> {
  return defineAppConfig<SchedulerConfig>({
    defaults: {
      retentionDays: SETTING_LIMITS.retentionDays.default,
      maxOccurrencesPerSchedule:
        SETTING_LIMITS.maxOccurrencesPerSchedule.default,
      autoPrune: true,
    },
    fields: {
      jobs: {
        secret: false,
        type: 'string',
        description: 'The jobs configuration the Scheduler runs its jobs on.',
      },
      retentionDays: {
        secret: false,
        description: 'How many days of schedule run history to keep (1–3650).',
      },
      maxOccurrencesPerSchedule: {
        secret: false,
        description:
          'The most schedule runs kept per schedule (100–50000); failed runs within the retention days are kept.',
      },
      autoPrune: {
        secret: false,
        description:
          'Archive schedules that no loaded plugin registers and remove obsolete Scheduler 1.x rules at startup.',
      },
    },
    env: SCHEDULER_ENVIRONMENT,
    writable: [...SCHEDULER_SETTING_FIELDS],
    apply: {
      '*': 'restart',
      retentionDays: 'live',
      maxOccurrencesPerSchedule: 'live',
    },
    liveMode: 'read-on-use',
    validate: validateSchedulerConfig,
  });
}

/** The settings in use now. A value out of range, which validation refuses, falls back to the default. */
export function readSchedulerSettings(
  config: Pick<AppConfigAccessor, 'get'>,
): SchedulerSettings {
  const section = config.get<SchedulerConfig>('scheduler') ?? {};
  return {
    retentionDays: inRange('retentionDays', section.retentionDays)
      ? section.retentionDays
      : SETTING_LIMITS.retentionDays.default,
    maxOccurrencesPerSchedule: inRange(
      'maxOccurrencesPerSchedule',
      section.maxOccurrencesPerSchedule,
    )
      ? section.maxOccurrencesPerSchedule
      : SETTING_LIMITS.maxOccurrencesPerSchedule.default,
    autoPrune: section.autoPrune !== false,
  };
}

const SOURCES: Readonly<
  Record<AppConfigItem['source'], SchedulerSettingSource>
> = {
  defaults: 'default',
  deployment: 'config',
  store: 'store',
  env: 'environment',
  runtime: 'code',
};

type ReadableConfig = Pick<
  AppConfigAccessor,
  'get' | 'items' | 'update' | 'revisions' | 'status'
>;

/** The settings with where each comes from and whether the reader can change it here. */
export function readSettingsView(
  config: ReadableConfig,
  canManage: boolean,
): SchedulerSettingsView {
  const settings = readSchedulerSettings(config);
  const writable = Boolean(config.update && config.revisions && config.status);
  const storeEnabled = writable && config.status!().store.name !== 'none';
  const items = new Map(
    (config.items?.() ?? []).map((item) => [item.path, item]),
  );
  const view = (
    field: keyof SchedulerSettings,
    changeable: boolean,
  ): SchedulerSettingView => {
    const item = items.get(`scheduler.${field}`);
    if (!item)
      return {
        value: settings[field],
        source: 'default',
        editable: false,
        readonlyReason: 'notWritable',
        stored: false,
      };
    const editable =
      changeable && canManage && storeEnabled && item.editable === true;
    const readonlyReason = editable
      ? undefined
      : !changeable
        ? 'notWritable'
        : !item.editable
          ? (item.readonlyReason ?? 'notWritable')
          : !storeEnabled
            ? 'storeDisabled'
            : 'permission';
    return {
      value: settings[field],
      source: SOURCES[item.source],
      editable,
      ...(readonlyReason ? { readonlyReason } : {}),
      ...(item.source === 'env' && item.variable ? { env: item.variable } : {}),
      stored: item.stored,
    };
  };
  return {
    ...(writable ? { revision: config.revisions!().store } : {}),
    retentionDays: view('retentionDays', true),
    maxOccurrencesPerSchedule: view('maxOccurrencesPerSchedule', true),
    autoPrune: view('autoPrune', false),
  };
}

const configError = (reason: string, message: string) =>
  new ApiError({
    status: 'FAILED_PRECONDITION',
    reason,
    domain: 'scheduler',
    message,
  });

/**
 * Saves the settings given to the configuration store over `config.yml` and removes the ones to restore. The
 * `scheduler` validator checks them, so a value out of range is refused as `CONFIG_INVALID` and a stale revision as
 * `CONFIG_REVISION_CONFLICT`.
 */
export async function updateSchedulerSettings(
  config: AppConfigAccessor,
  { revision, restore, ...input }: SchedulerConfigUpdate,
  actor: string,
): Promise<SchedulerConfigChange> {
  if (!config.update || !config.layers || !config.isStored)
    throw configError(
      'SCHEDULER_CONFIG_READ_ONLY',
      'This application cannot change its configuration at runtime.',
    );
  const restored: readonly SchedulerSettingField[] =
    restore === true ? SCHEDULER_SETTING_FIELDS : (restore ?? []);
  const both = restored.filter((field) => input[field] !== undefined);
  if (both.length)
    throw new ApiError({
      status: 'INVALID_ARGUMENT',
      reason: 'INVALID_SETTINGS',
      domain: 'scheduler',
      message: 'Restore a setting or change it, not both.',
      fieldViolations: both.map((field) => ({
        field,
        description: 'is both restored and changed.',
      })),
    });
  const plan = planLeafPatch(config, 'scheduler', {
    retentionDays: input.retentionDays,
    maxOccurrencesPerSchedule: input.maxOccurrencesPerSchedule,
  });
  const unset = restored
    .filter((field) => config.isStored!(`scheduler.${field}`))
    .map((field) => ({ op: 'unset' as const, path: `scheduler.${field}` }));
  let committed: Awaited<ReturnType<typeof commitNamedEntryChanges>>;
  try {
    committed = await commitNamedEntryChanges(
      config,
      { changes: [...plan.changes, ...unset], shadowed: plan.shadowed },
      { expectedRevision: revision, actor },
    );
  } catch (error) {
    // Another process saved first: read the store now so the page reloads the revision it must save over.
    if (error instanceof AppConfigRevisionConflictError)
      await config.reload().catch(() => undefined);
    throw error;
  }
  return {
    settings: readSettingsView(config, true),
    takesEffect: committed.takesEffect,
  };
}
