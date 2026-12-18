import {
  commitNamedEntryChanges,
  matchesConfigPath,
  namedEntryConfig,
  planLeafPatch,
  type AppConfigAccessor,
  type AppConfigItem,
  type NamedEntryInspection,
} from '@nocobase/app-server/config';
import { ApiError } from '@nocobase/app-server/router';
import type { Context, ErrorHandler } from 'hono';

import {
  NOTIFICATION_CHANNEL_NAME_PATTERN,
  type NotificationChannelConfigView,
  type NotificationCreateChannelInput,
  type NotificationRuntimeSettingView,
  type NotificationRuntimeSettingsView,
  type NotificationSettingFieldView,
  type NotificationSettingSource,
  type NotificationSettingsChange,
  type NotificationSettingsConfiguration,
  type NotificationSettingValue,
  type NotificationUpdateChannelInput,
  type NotificationUpdateRuntimeSettingsInput,
} from '../shared/settings.js';
import type {
  NotificationSettingField,
  NotificationSettingsGroup,
} from './channel-type.js';
import {
  localizedNotificationText,
  notificationApiError,
  notificationErrorHandler,
  NOTIFICATION_ERROR_DOMAIN,
  resolveRequestText,
} from './http-errors.js';
import {
  DEFAULT_MAX_ATTEMPTS,
  DEFAULT_RETRY_INTERVAL_MS,
} from './channel-manager.js';
import { DEFAULT_NOTIFICATION_RATE_LIMITS } from './rate-limit.js';
import {
  NOTIFICATION_NAMESPACE,
  type NotificationI18nText,
  type NotificationRateLimitedAction,
} from './types.js';

/** Where the channels are configured. */
export const NOTIFICATION_CHANNELS_PATH = 'notification.channels';

type WritableConfig = AppConfigAccessor &
  Required<
    Pick<
      AppConfigAccessor,
      | 'isStored'
      | 'items'
      | 'layers'
      | 'namedEntries'
      | 'provenance'
      | 'revisions'
      | 'status'
      | 'update'
    >
  >;

/** Whether the application can change its configuration at runtime at all. */
export function isWritableConfig(
  config: AppConfigAccessor,
): config is WritableConfig {
  return (
    'update' in config &&
    'revisions' in config &&
    'status' in config &&
    'isStored' in config &&
    'items' in config &&
    'layers' in config &&
    'namedEntries' in config &&
    'provenance' in config
  );
}

/** A channel type as the settings routes need it: its fields, when it declares any. */
export interface SettingsChannelType {
  readonly type: string;
  readonly fields?: readonly NotificationSettingField[];
}

/** One entry of `notification.channels` as the configuration has it, including one a restart has yet to apply. */
export interface ConfiguredChannelEntry {
  readonly name: string;
  readonly type?: string;
  readonly enabled: boolean;
}

/** How saving works, as the viewer sees it; absent when the application cannot change its configuration. */
export function settingsConfiguration(
  config: AppConfigAccessor,
  canConfigure: boolean,
): NotificationSettingsConfiguration | undefined {
  if (!isWritableConfig(config)) return undefined;
  const group = config
    .namedEntries()
    .find(({ path }) => path === NOTIFICATION_CHANNELS_PATH);
  return {
    revision: config.revisions().store,
    storeEnabled: config.status().store.name !== 'none',
    canConfigure,
    channelsWritable: group?.writable === true,
  };
}

/** The value a leaf has once the application restarts: the pending one while it waits for a restart. */
const pendingOrCurrent = (item: AppConfigItem): unknown =>
  'pendingValue' in item ? item.pendingValue : item.value;

/** Every leaf of each channel entry, by entry name and path below it. */
function channelLeaves(
  config: AppConfigAccessor,
): ReadonlyMap<string, ReadonlyMap<string, AppConfigItem>> {
  const entries = new Map<string, Map<string, AppConfigItem>>();
  const prefix = `${NOTIFICATION_CHANNELS_PATH}.`;
  for (const item of config.items?.() ?? []) {
    if (!item.path.startsWith(prefix)) continue;
    const [name, ...field] = item.path.slice(prefix.length).split('.');
    if (!field.length) continue;
    const leaves = entries.get(name) ?? new Map<string, AppConfigItem>();
    leaves.set(field.join('.'), item);
    entries.set(name, leaves);
  }
  return entries;
}

/** The entries the configuration has, the ones a restart adds included and the ones it removes left out. */
export function configuredChannels(
  config: AppConfigAccessor,
): readonly ConfiguredChannelEntry[] {
  return [...channelLeaves(config)].flatMap(([name, leaves]) => {
    const selector = leaves.get('type') ?? leaves.get('provider');
    const type = selector ? pendingOrCurrent(selector) : undefined;
    if (selector && type === null) return [];
    const enabled = leaves.get('enabled');
    return [
      {
        name,
        ...(typeof type === 'string' ? { type } : {}),
        enabled: !enabled || pendingOrCurrent(enabled) !== false,
      },
    ];
  });
}

/** Whether a field takes part in a form holding `values`: it has no condition, or its condition holds. */
const applies = (
  field: Pick<NotificationSettingField, 'when'>,
  values: Readonly<Record<string, unknown>>,
): boolean => !field.when || values[field.when.field] === field.when.equals;

/**
 * How each configured channel can be changed here and what its fields hold, by name. Secrets are reported only as set
 * or not: the configuration already redacts them and their values are never copied.
 */
export function channelConfigViews(
  config: AppConfigAccessor,
  types: readonly SettingsChannelType[],
  canConfigure: boolean,
): ReadonlyMap<string, NotificationChannelConfigView> {
  const writable = isWritableConfig(config) ? config : undefined;
  const storeEnabled = writable?.status().store.name !== 'none';
  const inspections = new Map<string, NamedEntryInspection>(
    writable
      ? namedEntryConfig(writable, NOTIFICATION_CHANNELS_PATH)
          .inspect()
          .map((entry) => [entry.name, entry])
      : [],
  );
  const views = new Map<string, NotificationChannelConfigView>();
  for (const [name, leaves] of channelLeaves(config)) {
    const selector = leaves.get('type') ?? leaves.get('provider');
    const type = selector ? pendingOrCurrent(selector) : undefined;
    const declared = types.find((item) => item.type === type)?.fields;
    const fields = declared ?? [];
    const values: Record<string, string | number | boolean> = {};
    const secrets: Record<string, boolean> = {};
    const environment: Record<string, string> = {};
    for (const field of [{ key: 'enabled', input: 'switch' }, ...fields]) {
      const item = leaves.get(field.key);
      if (item?.source === 'env' && item.variable)
        environment[field.key] = item.variable;
      const value = item ? pendingOrCurrent(item) : undefined;
      if (field.input === 'secret' || item?.secret) {
        if (field.input === 'secret')
          secrets[field.key] =
            value !== undefined && value !== null && value !== '';
        continue;
      }
      if (
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      )
        values[field.key] = value;
    }
    const inspection = inspections.get(name);
    // The `provider` alias derived from `type` is in no source, so it would read as a code default.
    const leafList = [...leaves]
      .filter(
        ([key, item]) =>
          key !== 'provider' || item.source !== 'defaults' || item.stored,
      )
      .map(([, item]) => item);
    const editable =
      canConfigure &&
      storeEnabled &&
      declared !== undefined &&
      inspection?.editable === true;
    const reason = !writable
      ? 'notWritable'
      : !storeEnabled
        ? 'storeDisabled'
        : inspection?.readonlyReason === 'locked'
          ? 'locked'
          : 'notWritable';
    views.set(name, {
      values,
      secrets,
      editable,
      deletable: canConfigure && inspection?.deletable === true,
      readonlyFields: [
        ...new Set([
          ...(inspection?.readonlyFields ?? []),
          ...Object.keys(environment),
        ]),
      ],
      environment,
      ...(editable ? {} : { readonlyReason: reason }),
      source: leafList.some(
        (item) =>
          item.source === 'deployment' ||
          item.baseSource?.source === 'deployment',
      )
        ? 'config'
        : leafList.every((item) => item.source === 'store')
          ? 'store'
          : 'code',
      pendingRestart:
        inspection?.pendingRestart ??
        leafList.some((item) => item.status === 'pendingRestart'),
      pendingRemoval: Boolean(selector) && type === null,
    });
  }
  return views;
}

/** The types a channel can be added as here: declared by the configuration, registered, and with fields to fill in. */
export function addableChannelTypes(
  config: AppConfigAccessor,
  types: readonly SettingsChannelType[],
): ReadonlySet<string> {
  if (!isWritableConfig(config)) return new Set();
  const group = config
    .namedEntries()
    .find(({ path }) => path === NOTIFICATION_CHANNELS_PATH);
  if (!group?.writable) return new Set();
  return new Set(
    types
      .filter(
        (item) =>
          item.fields?.length && Object.hasOwn(group.variants, item.type),
      )
      .map((item) => item.type),
  );
}

/** A field's texts in the request's language, and its options when they are the entries of a configuration path. */
export function fieldView(
  context: Context,
  config: AppConfigAccessor,
  field: NotificationSettingField,
): NotificationSettingFieldView {
  const text = (value: string | NotificationI18nText) =>
    resolveRequestText(context, value);
  const options = field.optionsFrom
    ? entryNames(config.get(field.optionsFrom)).map((value) => ({
        value,
        label: value,
      }))
    : field.options?.map((option) => ({
        value: option.value,
        label: text(option.label),
      }));
  return {
    key: field.key,
    label: text(field.label),
    input: field.input,
    ...(field.required ? { required: true } : {}),
    ...(field.description ? { description: text(field.description) } : {}),
    ...(field.placeholder ? { placeholder: field.placeholder } : {}),
    ...(options ? { options } : {}),
    ...(field.advanced ? { advanced: true } : {}),
    ...(field.when ? { when: field.when } : {}),
    ...(field.min === undefined ? {} : { min: field.min }),
    ...(field.max === undefined ? {} : { max: field.max }),
    ...(field.scale === undefined ? {} : { scale: field.scale }),
    ...(field.unit ? { unit: text(field.unit) } : {}),
    ...(field.generate ? { generate: field.generate } : {}),
  };
}

/** The names of a mapping's entries, without the `default` that names one of them. */
function entryNames(value: unknown): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  return Object.entries(value)
    .filter(
      ([name, entry]) =>
        name !== 'default' && entry !== null && typeof entry === 'object',
    )
    .map(([name]) => name);
}

/** A refusal of the settings routes, in the request's language. */
function settingsError(
  context: Context,
  options: Parameters<typeof notificationApiError>[1],
): ApiError {
  return notificationApiError(context, options);
}

/** The value of `field` as typed, as the configuration saves it; `undefined` when it is not valid. */
function fieldValue(
  field: NotificationSettingField,
  value: unknown,
): NotificationSettingValue | undefined {
  if (value === null) return null;
  switch (field.input) {
    case 'switch':
      return typeof value === 'boolean' ? value : undefined;
    case 'number': {
      if (typeof value !== 'number' || !Number.isInteger(value))
        return undefined;
      const scale = field.scale ?? 1;
      if (field.min !== undefined && value < field.min * scale)
        return undefined;
      if (field.max !== undefined && value > field.max * scale)
        return undefined;
      return value;
    }
    case 'rateLimit': {
      if (!value || typeof value !== 'object') return undefined;
      const { max, windowMs } = value as Record<string, unknown>;
      return typeof max === 'number' &&
        Number.isInteger(max) &&
        max >= 1 &&
        max <= 100_000 &&
        typeof windowMs === 'number' &&
        Number.isInteger(windowMs) &&
        windowMs >= 1000 &&
        windowMs <= 86_400_000
        ? { max, windowMs }
        : undefined;
    }
    case 'readonly':
      return undefined;
    case 'select':
      if (typeof value !== 'string') return undefined;
      if (field.options && !field.options.some((item) => item.value === value))
        return undefined;
      return value;
    default:
      if (typeof value !== 'string') return undefined;
      return value.trim() || null;
  }
}

/** A flat map of dotted keys as the nested object the configuration saves. */
function nested(values: Readonly<Record<string, unknown>>): object {
  const root: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    const segments = key.split('.');
    let node = root;
    for (const segment of segments.slice(0, -1)) {
      const next = node[segment];
      node[segment] = next && typeof next === 'object' ? next : {};
      node = node[segment] as Record<string, unknown>;
    }
    node[segments.at(-1)!] = value;
  }
  return root;
}

function requireWritable(context: Context, config: AppConfigAccessor) {
  if (isWritableConfig(config)) return config;
  throw settingsError(context, {
    status: 'FAILED_PRECONDITION',
    reason: 'NOTIFICATION_SETTINGS_READ_ONLY',
    key: 'errors.settingsReadOnly',
  });
}

function invalidField(context: Context, field: string): ApiError {
  return settingsError(context, {
    status: 'INVALID_ARGUMENT',
    reason: 'NOTIFICATION_SETTING_INVALID',
    key: 'errors.settingInvalid',
    params: { field },
    fieldViolations: [{ field, description: '' }],
  });
}

/** The values of a channel's fields as the configuration saves them, each checked against its declaration. */
function channelValues(
  context: Context,
  fields: readonly NotificationSettingField[],
  values: Readonly<Record<string, unknown>>,
  creating: boolean,
): Record<string, NotificationSettingValue> {
  const known = new Map(fields.map((field) => [field.key, field]));
  for (const key of Object.keys(values))
    if (!known.has(key)) throw invalidField(context, key);
  const saved: Record<string, NotificationSettingValue> = {};
  for (const field of fields) {
    if (!Object.hasOwn(values, field.key)) continue;
    const raw = values[field.key];
    // A secret left empty keeps the saved one.
    if (field.input === 'secret' && (raw === '' || raw === null)) continue;
    const value = fieldValue(field, raw);
    if (value === undefined) throw invalidField(context, field.key);
    if (creating && value === null) continue;
    saved[field.key] = value;
  }
  if (creating)
    for (const field of fields)
      if (
        field.required &&
        applies(field, values) &&
        (saved[field.key] === undefined || saved[field.key] === null)
      )
        throw settingsError(context, {
          status: 'INVALID_ARGUMENT',
          reason: 'NOTIFICATION_SETTING_REQUIRED',
          key: 'errors.settingRequired',
          params: { field: field.key },
          fieldViolations: [{ field: field.key, description: '' }],
        });
  return saved;
}

function channelNotFound(context: Context, name: string): ApiError {
  return settingsError(context, {
    status: 'NOT_FOUND',
    reason: 'NOTIFICATION_CHANNEL_NOT_FOUND',
    key: 'errors.channelNotFound',
    params: { name },
  });
}

function settingsChange({
  takesEffect,
  hint,
  shadowed,
}: NotificationSettingsChange): NotificationSettingsChange {
  return { takesEffect, ...(hint ? { hint } : {}), shadowed };
}

/** Saves a new channel under `name`; a name in use, or a type that cannot be added here, is refused. */
export async function createNotificationChannel(
  context: Context,
  config: AppConfigAccessor,
  types: readonly SettingsChannelType[],
  { name, type, enabled, values }: NotificationCreateChannelInput,
  actor: string,
): Promise<NotificationSettingsChange> {
  const writable = requireWritable(context, config);
  if (!NOTIFICATION_CHANNEL_NAME_PATTERN.test(name))
    throw invalidField(context, 'name');
  if (configuredChannels(writable).some((entry) => entry.name === name))
    throw settingsError(context, {
      status: 'ALREADY_EXISTS',
      reason: 'NOTIFICATION_CHANNEL_NAME_TAKEN',
      key: 'errors.channelNameTaken',
      params: { name },
      fieldViolations: [{ field: 'name', description: '' }],
    });
  if (!addableChannelTypes(writable, types).has(type))
    throw invalidField(context, 'type');
  const fields = (
    types.find((item) => item.type === type)?.fields ?? []
  ).filter((field) => applies(field, values));
  const saved = channelValues(
    context,
    fields,
    Object.fromEntries(
      Object.entries(values).filter(([key]) =>
        fields.some((field) => field.key === key),
      ),
    ),
    true,
  );
  const entries = namedEntryConfig(writable, NOTIFICATION_CHANNELS_PATH);
  const plan = entries.planCreate(name, {
    type,
    ...(enabled === false ? { enabled: false } : {}),
    ...nested(saved),
  });
  return settingsChange(
    await entries.commit(plan, {
      expectedRevision: writable.revisions().store,
      actor,
    }),
  );
}

/** Changes the given fields of a channel and leaves every other one as it is; a secret left out is kept. */
export async function updateNotificationChannel(
  context: Context,
  config: AppConfigAccessor,
  types: readonly SettingsChannelType[],
  name: string,
  { revision, enabled, values = {} }: NotificationUpdateChannelInput,
  actor: string,
): Promise<NotificationSettingsChange> {
  const writable = requireWritable(context, config);
  const entry = configuredChannels(writable).find((item) => item.name === name);
  if (!entry) throw channelNotFound(context, name);
  const fields = types.find((item) => item.type === entry.type)?.fields ?? [];
  if (!fields.length && Object.keys(values).length)
    throw invalidField(context, Object.keys(values)[0]);
  const saved = channelValues(context, fields, values, false);
  const entries = namedEntryConfig(writable, NOTIFICATION_CHANNELS_PATH);
  const plan = entries.planPatch(name, {
    ...(enabled === undefined ? {} : { enabled }),
    ...nested(saved),
  });
  return settingsChange(
    await entries.commit(plan, { expectedRevision: revision, actor }),
  );
}

/**
 * Removes a channel added here. One from config.yml or the application's code would come back, so it can only be
 * disabled.
 */
export async function deleteNotificationChannel(
  context: Context,
  config: AppConfigAccessor,
  name: string,
  actor: string,
): Promise<NotificationSettingsChange> {
  const writable = requireWritable(context, config);
  if (!configuredChannels(writable).some((entry) => entry.name === name))
    throw channelNotFound(context, name);
  const entries = namedEntryConfig(writable, NOTIFICATION_CHANNELS_PATH);
  const plan = entries.planDelete(name);
  if (!plan.ok) {
    if (plan.reason === 'notFound') throw channelNotFound(context, name);
    if (plan.reason === 'inDeployment' || plan.reason === 'protected')
      throw settingsError(context, {
        status: 'FAILED_PRECONDITION',
        reason: 'NOTIFICATION_CHANNEL_NOT_DELETABLE',
        key: 'errors.channelNotDeletable',
        params: { name },
      });
  }
  // Let the configuration service report a disabled store or a locked path in its own terms.
  return settingsChange(
    await entries.commit(
      plan.ok
        ? plan
        : {
            changes: [
              { op: 'unset', path: `${NOTIFICATION_CHANNELS_PATH}.${name}` },
            ],
            shadowed: [],
          },
      { expectedRevision: writable.revisions().store, actor },
    ),
  );
}

const coreText = (key: string, defaultValue: string): NotificationI18nText => ({
  ns: NOTIFICATION_NAMESPACE,
  key: `settings.runtime.${key}`,
  defaultValue,
});

const RATE_LIMIT_TITLES: Readonly<
  Record<NotificationRateLimitedAction, string>
> = {
  channelTest: 'Channel tests',
  deliveryRetry: 'Delivery retries',
  kindPreview: 'Template previews',
  preferencesUpdate: 'Preference changes',
};

const NOTIFICATION_JOBS_KEY = 'notification.jobs';

/**
 * The jobs backend deliveries run on: the adapter of the configuration `notification.jobs` names, else of `jobs.default`,
 * else the built-in memory one. The deployment chooses it, because a backend that only one process sees must not be
 * picked for a deployment of several.
 */
function jobsBackend(config: AppConfigAccessor): string {
  const jobs = config.get<{
    readonly default?: string;
    readonly backends?: Readonly<
      Record<string, { readonly adapter?: unknown }>
    >;
  }>('jobs');
  const name = config.get<string>(NOTIFICATION_JOBS_KEY) ?? jobs?.default;
  if (name === undefined) return 'memory';
  const adapter = jobs?.backends?.[name]?.adapter;
  if (typeof adapter !== 'string' || adapter === name) return name;
  return `${adapter} · ${name}`;
}

/** The runtime settings of notifications themselves; channel types add their own groups after these. */
export const NOTIFICATION_RUNTIME_SETTINGS: readonly NotificationSettingsGroup[] =
  [
    {
      key: 'delivery',
      title: coreText('groups.delivery', 'Delivery'),
      fields: [
        {
          key: 'notification.retry.maxAttempts',
          label: coreText('maxAttempts', 'Attempts per delivery'),
          input: 'number',
          min: 1,
          max: 20,
          unit: coreText('attemptsUnit', 'attempts'),
        },
        {
          key: 'notification.retry.intervalMs',
          label: coreText('retryInterval', 'Time between attempts'),
          input: 'number',
          min: 0,
          max: 86_400,
          scale: 1000,
          unit: coreText('secondsUnit', 'seconds'),
        },
        {
          key: NOTIFICATION_JOBS_KEY,
          label: coreText('jobs', 'Job queue'),
          input: 'readonly',
        },
      ],
    },
    {
      key: 'rateLimits',
      title: coreText('groups.rateLimits', 'Rate limits'),
      fields: (
        Object.keys(RATE_LIMIT_TITLES) as NotificationRateLimitedAction[]
      ).map((action) => ({
        key: `notification.rateLimits.${action}`,
        label: coreText(`rateLimits.${action}`, RATE_LIMIT_TITLES[action]),
        input: 'rateLimit' as const,
      })),
    },
  ];

/** What a runtime setting is when nothing sets it. */
function runtimeDefault(key: string): NotificationRuntimeSettingView['value'] {
  if (key === 'notification.retry.maxAttempts') return DEFAULT_MAX_ATTEMPTS;
  if (key === 'notification.retry.intervalMs') return DEFAULT_RETRY_INTERVAL_MS;
  const action = /^notification\.rateLimits\.(\w+)$/u.exec(key)?.[1];
  if (action && Object.hasOwn(DEFAULT_NOTIFICATION_RATE_LIMITS, action)) {
    const { max, windowMs } =
      DEFAULT_NOTIFICATION_RATE_LIMITS[action as NotificationRateLimitedAction];
    return { max, windowMs };
  }
  return null;
}

const SOURCES: Readonly<
  Record<AppConfigItem['source'], NotificationSettingSource>
> = {
  defaults: 'default',
  deployment: 'config',
  store: 'store',
  env: 'environment',
  runtime: 'code',
};

/** Whether the deployment lets the store hold the path: declared writable, not read only and not locked. */
function storeMayWrite(config: WritableConfig, path: string): boolean {
  const [section, ...rest] = path.split('.');
  const rules = config.manifest?.().sections[section];
  if (!rules) return false;
  const relative = rest.join('.');
  const locks = config.get<readonly string[]>('config.locked') ?? [];
  return (
    rules.writable.some((pattern) => matchesConfigPath(pattern, relative)) &&
    !rules.readonly.some((pattern) => matchesConfigPath(pattern, relative)) &&
    !locks.some(
      (pattern) =>
        matchesConfigPath(pattern, path) ||
        matchesConfigPath(pattern + '.**', path),
    )
  );
}

/** The runtime settings with their values and where those come from; a secret only tells whether it is set. */
export function readRuntimeSettings(
  context: Context,
  config: AppConfigAccessor,
  groups: readonly NotificationSettingsGroup[],
  canConfigure: boolean,
): NotificationRuntimeSettingsView {
  const writable = isWritableConfig(config) ? config : undefined;
  const configuration = settingsConfiguration(config, canConfigure);
  const items = new Map(
    (config.items?.() ?? []).map((item) => [item.path, item]),
  );
  return {
    ...(configuration ? { configuration } : {}),
    groups: groups.map((group) => ({
      key: group.key,
      title: resolveRequestText(context, group.title),
      ...(group.description
        ? { description: resolveRequestText(context, group.description) }
        : {}),
      settings: group.fields.map((field): NotificationRuntimeSettingView => {
        const leaves =
          field.input === 'rateLimit'
            ? [`${field.key}.max`, `${field.key}.windowMs`]
            : [field.key];
        const item = items.get(leaves[0]);
        const provenance = writable?.provenance(leaves[0]);
        const source: NotificationSettingSource = item
          ? SOURCES[item.source]
          : provenance
            ? SOURCES[provenance.source]
            : 'default';
        const variable =
          item?.source === 'env'
            ? item.variable
            : provenance?.source === 'env'
              ? provenance.variable
              : undefined;
        const read = (path: string): unknown => {
          const leaf = items.get(path);
          return leaf && 'pendingValue' in leaf
            ? leaf.pendingValue
            : config.get(path);
        };
        let value: NotificationRuntimeSettingView['value'];
        if (field.input === 'readonly')
          value =
            field.key === NOTIFICATION_JOBS_KEY
              ? jobsBackend(config)
              : runtimeDefault(field.key);
        else if (field.input === 'secret') value = Boolean(read(field.key));
        else if (field.input === 'rateLimit') {
          const max = read(leaves[0]);
          const windowMs = read(leaves[1]);
          const fallback = runtimeDefault(field.key) as {
            max: number;
            windowMs: number;
          };
          value = {
            max: typeof max === 'number' ? max : fallback.max,
            windowMs:
              typeof windowMs === 'number' ? windowMs : fallback.windowMs,
          };
        } else {
          const current = read(field.key);
          value =
            typeof current === 'string' ||
            typeof current === 'number' ||
            typeof current === 'boolean'
              ? current
              : runtimeDefault(field.key);
        }
        const editable =
          field.input !== 'readonly' &&
          canConfigure &&
          configuration?.storeEnabled === true &&
          source !== 'environment' &&
          leaves.every((path) => {
            const leaf = items.get(path);
            return leaf
              ? leaf.editable
              : !!writable && storeMayWrite(writable, path);
          });
        return {
          ...fieldView(context, config, field),
          value,
          source,
          ...(variable ? { variable } : {}),
          editable,
        };
      }),
    })),
  };
}

/** Saves the runtime settings that changed, by their keys; `null` returns one to what the deployment or defaults give. */
export async function updateRuntimeSettings(
  context: Context,
  config: AppConfigAccessor,
  groups: readonly NotificationSettingsGroup[],
  { revision, values }: NotificationUpdateRuntimeSettingsInput,
  actor: string,
): Promise<NotificationSettingsChange> {
  const writable = requireWritable(context, config);
  const fields = new Map(
    groups.flatMap((group) => group.fields).map((field) => [field.key, field]),
  );
  const sections = new Map<string, Record<string, unknown>>();
  for (const [key, raw] of Object.entries(values)) {
    const field = fields.get(key);
    if (!field || field.input === 'readonly') throw invalidField(context, key);
    if (field.input === 'secret' && raw === '') continue;
    const value = fieldValue(field, raw);
    if (value === undefined) throw invalidField(context, key);
    const [section, ...rest] = key.split('.');
    const changes = sections.get(section) ?? {};
    changes[rest.join('.')] = value;
    sections.set(section, changes);
  }
  const plans = [...sections].map(([section, changes]) =>
    planLeafPatch(writable, section, nested(changes)),
  );
  return settingsChange(
    await commitNamedEntryChanges(
      writable,
      {
        changes: plans.flatMap((plan) => plan.changes),
        shadowed: plans.flatMap((plan) => plan.shadowed),
      },
      { expectedRevision: revision, actor },
    ),
  );
}

/** The message shown for each configuration refusal a person can act on. */
const CONFIG_ERROR_KEYS: Readonly<Record<string, string>> = {
  CONFIG_REVISION_CONFLICT: 'errors.settingsChanged',
  CONFIG_STORE_DISABLED: 'errors.settingsStoreDisabled',
  CONFIG_SECRET_REQUIRES_SEALED_STORE: 'errors.settingsSecretsUnavailable',
  CONFIG_PATH_NOT_WRITABLE: 'errors.settingsLocked',
};

/** A configuration error as the API answers it, with a message for the person; anything else unchanged. */
export async function toNotificationSettingsError(
  config: AppConfigAccessor,
  error: unknown,
  context: Context,
): Promise<unknown> {
  const translated = await config.toApiError?.(error);
  if (!translated) return error;
  const key = CONFIG_ERROR_KEYS[translated.reason] ?? 'errors.settingsRejected';
  const localizedMessage = localizedNotificationText(context, key);
  return new ApiError({
    status: translated.status,
    reason: translated.reason,
    domain: translated.domain || NOTIFICATION_ERROR_DOMAIN,
    message: translated.message,
    ...(translated.metadata ? { metadata: translated.metadata } : {}),
    ...(translated.fieldViolations?.length
      ? { fieldViolations: translated.fieldViolations }
      : {}),
    ...(localizedMessage ? { localizedMessage } : {}),
    cause: error,
  });
}

/**
 * The error handler of the routes that change the configuration: a configuration refusal, such as a revision conflict
 * or a disabled store, is answered with a message for the person, and every other error as the other routes answer it.
 */
export const notificationSettingsErrorHandler =
  (config: AppConfigAccessor): ErrorHandler =>
  async (error, context) =>
    notificationErrorHandler(
      (await toNotificationSettingsError(config, error, context)) as Error,
      context,
    );
