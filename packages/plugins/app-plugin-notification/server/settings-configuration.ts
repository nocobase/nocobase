import {
  AppConfigRevisionConflictError,
  commitNamedEntryChanges,
  matchesConfigPath,
  namedEntryConfig,
  planLeafPatch,
  type AppConfigAccessor,
  type AppConfigItem,
  type NamedEntryChangePlan,
  type NamedEntryInspection,
} from '@nocobase/app-server/config';
import { ApiError } from '@nocobase/app-server/router';
import type { Context, ErrorHandler } from 'hono';

import {
  NOTIFICATION_CHANNEL_NAME_PATTERN,
  SMTP_DESTINATION_FIELDS,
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
  ChannelSettingsEntry,
  NotificationSettingField,
  NotificationSettingsGroup,
} from '@nocobase/notification';
import {
  localizedNotificationText,
  notificationApiError,
  notificationErrorHandler,
  notificationText,
  NOTIFICATION_ERROR_DOMAIN,
  resolveRequestText,
} from './http-errors.js';
import {
  DEFAULT_MAX_ATTEMPTS,
  DEFAULT_RETRY_INTERVAL_MS,
} from '@nocobase/notification';
import { DEFAULT_NOTIFICATION_RATE_LIMITS } from './rate-limit.js';
import {
  NOTIFICATION_NAMESPACE,
  type NotificationI18nText,
  type NotificationRateLimitedAction,
} from '@nocobase/notification';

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
  /** Where the fields are saved, when they belong to an entry of another section. */
  readonly settingsEntry?: ChannelSettingsEntry;
  /** Not offered for a new channel. */
  readonly legacy?: boolean;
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
  return sectionLeaves(config, NOTIFICATION_CHANNELS_PATH);
}

/** Every leaf of each named entry under `section`, such as each mailer under `mailers`, by name and path below it. */
function sectionLeaves(
  config: AppConfigAccessor,
  section: string,
): ReadonlyMap<string, ReadonlyMap<string, AppConfigItem>> {
  const entries = new Map<string, Map<string, AppConfigItem>>();
  const prefix = `${section}.`;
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

/** Where a leaf comes from, as the settings page names it. */
function leafSource(
  items: readonly AppConfigItem[],
): NotificationChannelConfigView['source'] {
  if (items.some((item) => item.source === 'env')) return 'environment';
  if (
    items.some(
      (item) =>
        item.source === 'deployment' ||
        item.baseSource?.source === 'deployment',
    )
  )
    return 'config';
  return items.length && items.every((item) => item.source === 'store')
    ? 'store'
    : 'code';
}

/** A leaf's value as saved, including one a restart has yet to apply. */
function savedValue(config: AppConfigAccessor, path: string): unknown {
  const item = config.items?.().find((candidate) => candidate.path === path);
  return item ? pendingOrCurrent(item) : config.get(path);
}

/** The name of the section's default entry, such as `mailers.default`. */
function defaultEntry(
  config: AppConfigAccessor,
  entry: ChannelSettingsEntry,
): string | undefined {
  if (!entry.defaultKey) return undefined;
  return (
    entryNameAt(
      config,
      `${entry.section}.${entry.defaultKey}`,
      entry.section,
    ) ?? undefined
  );
}

/**
 * The entry name a reference holds, such as a channel's `mailer` or `mailers.default`, as saved. The listed items hide
 * any value that equals a secret, so a mailer whose password is its own name, such as `test`, would be referred to as
 * `[redacted]` and lose its settings. The hidden value is read from the configuration's layers, here on the server,
 * and used only when it is the key of an entry of `section`, which the listed items name anyway; a reference that names
 * no entry stays hidden and reads as unknown (`null`), so a wrong reference equal to a secret never reaches the page.
 * `undefined` when nothing is set.
 */
function entryNameAt(
  config: AppConfigAccessor,
  path: string,
  section: string,
): string | null | undefined {
  const value = savedValue(config, path);
  if (value !== REDACTED) return typeof value === 'string' ? value : undefined;
  const hidden = unredactedValue(config, path);
  return hidden !== undefined && sectionLeaves(config, section).has(hidden)
    ? hidden
    : null;
}

/** A value as the configuration's layers hold it, before redaction. Server-side only; never send it as is. */
function unredactedValue(
  config: AppConfigAccessor,
  path: string,
): string | undefined {
  const layers = config.layers?.({ redacted: false });
  const deployed = layers?.deployment
    ? layers.deployment.map((source) => source.values).reverse()
    : [layers?.file];
  for (const layer of [
    layers?.env,
    layers?.store,
    layers?.overrides,
    ...deployed,
    layers?.defaults,
  ]) {
    const found = valueAt(layer, path);
    if (typeof found === 'string') return found;
  }
  return undefined;
}

/** What the listed configuration items show for a value they hide. */
const REDACTED = '[redacted]';

/** The value at a dotted path of a configuration tree. */
function valueAt(root: unknown, path: string): unknown {
  let current = root;
  for (const part of path.split('.')) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

/** The entry a channel's settings live in: the one it names, else the section's default. */
function referencedEntry(
  config: AppConfigAccessor,
  entry: ChannelSettingsEntry,
  channel: string,
): string | undefined {
  const named = entryNameAt(
    config,
    `${NOTIFICATION_CHANNELS_PATH}.${channel}.${entry.reference}`,
    entry.section,
  );
  // A hidden reference to no entry is unknown: it does not fall back to the default.
  return named === null ? undefined : (named ?? defaultEntry(config, entry));
}

/** Request text for the names of what uses an entry. */
type RequestText = (value: string | NotificationI18nText) => string;

const englishText: RequestText = (value) =>
  typeof value === 'string' ? value : value.defaultValue;

/**
 * What uses entry `name` of `entry.section` besides channel `except`: what the channel type names, such as password
 * reset, and every channel of a type saved in the same section that names it or follows the default it is.
 */
export function entryUsers(
  config: AppConfigAccessor,
  types: readonly SettingsChannelType[],
  entry: ChannelSettingsEntry,
  name: string,
  except: string | undefined,
  text: RequestText = englishText,
  channelText: (channel: string) => string = (channel) =>
    `Notification channel ${channel}`,
): readonly string[] {
  const isDefault = defaultEntry(config, entry) === name;
  const users = (entry.usedBy?.(config, name, isDefault) ?? []).map(text);
  for (const channel of configuredChannels(config)) {
    if (channel.name === except) continue;
    const other = types.find((item) => item.type === channel.type);
    if (other?.settingsEntry?.section !== entry.section) continue;
    if (referencedEntry(config, other.settingsEntry, channel.name) === name)
      users.push(channelText(channel.name));
  }
  return users;
}

/**
 * How each configured channel can be changed here and what its fields hold, by name. Secrets are reported only as set
 * or not: the configuration already redacts them and their values are never copied. A channel whose settings live in
 * an entry of another section, such as an email channel's mailer, shows that entry's settings, whether it is the
 * default and what else uses it.
 */
export function channelConfigViews(
  config: AppConfigAccessor,
  types: readonly SettingsChannelType[],
  canConfigure: boolean,
  text: RequestText = englishText,
  channelText?: (channel: string) => string,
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
    const channelType = types.find((item) => item.type === type);
    const declared = channelType?.fields;
    const fields = declared ?? [];
    const settingsEntry = channelType?.settingsEntry;
    const entryName = settingsEntry
      ? referencedEntry(config, settingsEntry, name)
      : undefined;
    // The fields live in the entry the channel names, such as its mailer.
    const fieldLeaves =
      settingsEntry && entryName
        ? (sectionLeaves(config, settingsEntry.section).get(entryName) ??
          new Map<string, AppConfigItem>())
        : leaves;
    const isDefault =
      settingsEntry && entryName
        ? defaultEntry(config, settingsEntry) === entryName
        : undefined;
    const values: Record<string, string | number | boolean> = {};
    const secrets: Record<string, boolean> = {};
    const environment: Record<string, string> = {};
    for (const field of [{ key: 'enabled', input: 'switch' }, ...fields]) {
      if (settingsEntry && field.key === settingsEntry.defaultField) {
        values[field.key] = isDefault === true;
        continue;
      }
      const item = (field.key === 'enabled' ? leaves : fieldLeaves).get(
        field.key,
      );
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
    const entryInspection =
      writable && settingsEntry && entryName
        ? namedEntryConfig(writable, settingsEntry.section).inspectOne(
            entryName,
          )
        : undefined;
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
      inspection?.editable === true &&
      (!settingsEntry || entryInspection?.editable === true);
    const readonlyReason = !writable
      ? 'notWritable'
      : !storeEnabled
        ? 'storeDisabled'
        : inspection?.readonlyReason === 'locked' ||
            entryInspection?.readonlyReason === 'locked'
          ? 'locked'
          : 'notWritable';
    views.set(name, {
      values,
      secrets,
      editable,
      deletable:
        canConfigure &&
        inspection?.deletable === true &&
        (!settingsEntry || !entryInspection || entryInspection.deletable),
      readonlyFields: [
        ...new Set([
          ...(inspection?.readonlyFields ?? []),
          ...(entryInspection?.readonlyFields ?? []),
          ...Object.keys(environment),
          // The default stays until another entry is made the default.
          ...(isDefault && settingsEntry?.defaultField
            ? [settingsEntry.defaultField]
            : []),
        ]),
      ],
      environment,
      ...(editable ? {} : { readonlyReason }),
      source: settingsEntry
        ? leafSource([...fieldLeaves.values()])
        : leafSource(leafList) === 'environment'
          ? 'config'
          : leafSource(leafList),
      pendingRestart:
        inspection?.pendingRestart ??
        leafList.some((item) => item.status === 'pendingRestart'),
      pendingRemoval: Boolean(selector) && type === null,
      ...((inspection?.inDeployment && inspection.stored) ||
      (entryInspection?.inDeployment && entryInspection.stored)
        ? { overridden: true }
        : {}),
      ...(settingsEntry && entryName
        ? {
            entry: entryName,
            isDefault: isDefault === true,
            usedBy: entryUsers(
              config,
              types,
              settingsEntry,
              entryName,
              name,
              text,
              channelText,
            ),
          }
        : {}),
    });
  }
  return views;
}

/**
 * The entries of each section a channel type saves its settings in that no channel uses, such as a mailer that
 * config.yml or an environment variable defines for password reset. They are listed beside the channels, and saving
 * one here adds its channel; fields an environment variable sets stay read only.
 */
export function unattachedEntries(
  config: AppConfigAccessor,
  types: readonly SettingsChannelType[],
  canConfigure = false,
): readonly {
  readonly name: string;
  readonly type: SettingsChannelType;
  readonly view: NotificationChannelConfigView;
}[] {
  const channels = configuredChannels(config);
  const seen = new Set<string>();
  const rows: {
    name: string;
    type: SettingsChannelType;
    view: NotificationChannelConfigView;
  }[] = [];
  for (const type of types) {
    const entry = type.settingsEntry;
    if (!entry || type.legacy || seen.has(entry.section)) continue;
    seen.add(entry.section);
    const used = new Set(
      channels.flatMap((channel) => {
        const other = types.find((item) => item.type === channel.type);
        const name =
          other?.settingsEntry?.section === entry.section
            ? referencedEntry(config, other.settingsEntry, channel.name)
            : undefined;
        return name ? [name] : [];
      }),
    );
    const isDefault = defaultEntry(config, entry);
    const writable = isWritableConfig(config) ? config : undefined;
    const storeEnabled = writable?.status().store.name !== 'none';
    const channelsWritable =
      writable
        ?.namedEntries()
        .find(({ path }) => path === NOTIFICATION_CHANNELS_PATH)?.writable ===
      true;
    for (const [name, leaves] of sectionLeaves(config, entry.section)) {
      if (used.has(name) || channels.some((channel) => channel.name === name))
        continue;
      const values: Record<string, string | number | boolean> = {};
      const secrets: Record<string, boolean> = {};
      const environment: Record<string, string> = {};
      for (const field of type.fields ?? []) {
        if (field.key === entry.defaultField) {
          values[field.key] = isDefault === name;
          continue;
        }
        const item = leaves.get(field.key);
        if (item?.source === 'env' && item.variable)
          environment[field.key] = item.variable;
        const value = item ? pendingOrCurrent(item) : undefined;
        if (field.input === 'secret') {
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
      const enabled = leaves.get('enabled');
      values.enabled = !enabled || pendingOrCurrent(enabled) !== false;
      const inspection = writable
        ? namedEntryConfig(writable, entry.section).inspectOne(name)
        : undefined;
      const editable =
        canConfigure &&
        storeEnabled &&
        channelsWritable &&
        NOTIFICATION_CHANNEL_NAME_PATTERN.test(name) &&
        inspection?.editable === true;
      rows.push({
        name,
        type,
        view: {
          values,
          secrets,
          editable,
          deletable: false,
          readonlyFields: [
            ...new Set([
              ...(inspection?.readonlyFields ?? []),
              ...Object.keys(environment),
              ...(isDefault === name && entry.defaultField
                ? [entry.defaultField]
                : []),
            ]),
          ],
          environment,
          ...(editable
            ? {}
            : {
                readonlyReason: !writable
                  ? ('notWritable' as const)
                  : !storeEnabled
                    ? ('storeDisabled' as const)
                    : inspection?.readonlyReason === 'locked'
                      ? ('locked' as const)
                      : ('notWritable' as const),
              }),
          source: leafSource([...leaves.values()]),
          pendingRestart: false,
          pendingRemoval: false,
          entry: name,
          isDefault: isDefault === name,
          entryOnly: true,
          ...(inspection?.inDeployment && inspection.stored
            ? { overridden: true }
            : {}),
        },
      });
    }
  }
  return rows;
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
          !item.legacy &&
          item.fields?.length &&
          Object.hasOwn(group.variants, item.type),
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
    ? entryNames(config.get(field.optionsFrom), field.optionsWhere).map(
        (value) => ({
          value,
          label: value,
        }),
      )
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
    ...(field.beside ? { beside: field.beside } : {}),
  };
}

/** The names of a mapping's entries that match `where`, without the `default` that names one of them. */
function entryNames(
  value: unknown,
  where?: NotificationSettingField['optionsWhere'],
): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  return Object.entries(value)
    .filter(
      ([name, entry]) =>
        name !== 'default' &&
        entry !== null &&
        typeof entry === 'object' &&
        (!where || Reflect.get(entry, where.field) === where.equals),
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

function requiredField(context: Context, field: string): ApiError {
  return settingsError(context, {
    status: 'INVALID_ARGUMENT',
    reason: 'NOTIFICATION_SETTING_REQUIRED',
    key: 'errors.settingRequired',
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
        throw requiredField(context, field.key);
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
  const settingsEntry = types.find((item) => item.type === type)?.settingsEntry;
  if (settingsEntry) {
    // The settings go to a new entry of the section under the channel's name, saved with the channel in one update.
    const section = namedEntryConfig(writable, settingsEntry.section);
    if (
      section.inspectOne(name) ||
      writable.get(`${settingsEntry.section}.${name}`) !== undefined
    )
      throw settingsError(context, {
        status: 'ALREADY_EXISTS',
        reason: 'NOTIFICATION_CHANNEL_ENTRY_TAKEN',
        key: 'errors.channelEntryTaken',
        params: { name },
        fieldViolations: [{ field: 'name', description: '' }],
      });
    const { [settingsEntry.defaultField ?? '']: makeDefault, ...settings } =
      saved;
    const plans = [
      section.planCreate(name, nested(settings)),
      entries.planCreate(name, {
        type,
        [settingsEntry.reference]: name,
        ...(enabled === false ? { enabled: false } : {}),
      }),
      ...(settingsEntry.defaultKey &&
      (makeDefault === true || !defaultEntry(writable, settingsEntry))
        ? [
            planLeafPatch(writable, settingsEntry.section, {
              [settingsEntry.defaultKey]: name,
            }),
          ]
        : []),
    ];
    return settingsChange(
      await commitNamedEntryChanges(writable, combine(plans), {
        expectedRevision: writable.revisions().store,
        actor,
      }),
    );
  }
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

/** Several plans as one, so they are saved in a single update with one revision. */
function combine(plans: readonly NamedEntryChangePlan[]): NamedEntryChangePlan {
  return {
    changes: plans.flatMap((plan) => plan.changes),
    shadowed: plans.flatMap((plan) => plan.shadowed),
  };
}

/**
 * Removes what was saved here over config.yml for a channel and the entry its settings live in: every stored leaf of
 * the channel when config.yml defines it, and of its entry when config.yml defines that. A channel added here to use a
 * config.yml mailer stays.
 */
function restorePlan(
  config: WritableConfig,
  types: readonly SettingsChannelType[],
  channel: ConfiguredChannelEntry,
): NamedEntryChangePlan {
  const settingsEntry = types.find(
    (item) => item.type === channel.type,
  )?.settingsEntry;
  const paths: string[] = [];
  const unsetStored = (section: string, name: string) => {
    const inspection = namedEntryConfig(config, section).inspectOne(name);
    if (!inspection?.inDeployment) return;
    const prefix = `${section}.${name}.`;
    for (const item of config.items())
      if (item.path.startsWith(prefix) && config.isStored(item.path))
        paths.push(item.path);
  };
  unsetStored(NOTIFICATION_CHANNELS_PATH, channel.name);
  const entryName = settingsEntry
    ? referencedEntry(config, settingsEntry, channel.name)
    : undefined;
  if (settingsEntry && entryName) unsetStored(settingsEntry.section, entryName);
  return {
    changes: paths.map((path) => ({ op: 'unset' as const, path })),
    shadowed: [],
  };
}

// Both inline SMTP channels and named mailers must replace the password in the same write as a new destination.
function checkSmtpPassword(
  context: Context,
  config: WritableConfig,
  prefix: string,
  saved: Readonly<Record<string, NotificationSettingValue>>,
): void {
  const changed = SMTP_DESTINATION_FIELDS.filter((key) =>
    Object.hasOwn(saved, key),
  );
  if (!changed.length) return;
  // A failed reload reports the observed revision but retains the previous credentials.
  if (config.status().errors.length)
    throw settingsError(context, {
      status: 'FAILED_PRECONDITION',
      reason: 'NOTIFICATION_SMTP_CONFIG_LOAD_FAILED',
      key: 'errors.smtpConfigLoadFailed',
    });
  const items = config.items();
  const passwordPath = `${prefix}.auth.pass`;
  const password = items.find((item) => item.path === passwordPath);
  if (!(password ? pendingOrCurrent(password) : config.get(passwordPath)))
    return;
  if (
    !changed.some((key) => {
      const path = `${prefix}.${key}`;
      const item = items.find((candidate) => candidate.path === path);
      return saved[key] !== (item ? pendingOrCurrent(item) : config.get(path));
    })
  )
    return;
  // An environment override would still send the old password even if the request included a replacement.
  if (password?.source === 'env') throw invalidField(context, 'auth.pass');
  // Named entry patches skip the redaction marker and keep the stored secret.
  if (!saved['auth.pass'] || saved['auth.pass'] === REDACTED)
    throw requiredField(context, 'auth.pass');
}

/** Changes the given fields of a channel and leaves every other one as it is; a secret left out is kept. */
export async function updateNotificationChannel(
  context: Context,
  config: AppConfigAccessor,
  types: readonly SettingsChannelType[],
  name: string,
  { revision, enabled, values = {}, restore }: NotificationUpdateChannelInput,
  actor: string,
): Promise<NotificationSettingsChange> {
  const writable = requireWritable(context, config);
  // A request can reach an instance that has not loaded the revision the caller edited.
  // The store still checks for concurrent writes at commit.
  const local = writable.status();
  if (revision !== local.revision)
    throw new AppConfigRevisionConflictError(local.revision);
  const configured = configuredChannels(writable).find(
    (item) => item.name === name,
  );
  // A mailer no channel uses, such as one from config.yml, becomes a channel of its own when it is saved here.
  const unattached = configured
    ? undefined
    : unattachedEntries(writable, types, true).find((row) => row.name === name);
  if (!configured && !unattached) throw channelNotFound(context, name);
  const entry: ConfiguredChannelEntry = configured ?? {
    name,
    type: unattached!.type.type,
    enabled: true,
  };
  if (restore)
    return settingsChange(
      await commitNamedEntryChanges(
        writable,
        restorePlan(writable, types, entry),
        { expectedRevision: revision, actor },
      ),
    );
  const fields = types.find((item) => item.type === entry.type)?.fields ?? [];
  if (!fields.length && Object.keys(values).length)
    throw invalidField(context, Object.keys(values)[0]);
  const settingsEntry = types.find(
    (item) => item.type === entry.type,
  )?.settingsEntry;
  const entries = namedEntryConfig(writable, NOTIFICATION_CHANNELS_PATH);
  const entryName = settingsEntry
    ? unattached
      ? name
      : referencedEntry(writable, settingsEntry, name)
    : undefined;
  if (settingsEntry && entryName) {
    // Fields the form only shows for another provider, such as SMTP fields while Resend is chosen, are not saved.
    const current = {
      ...Object.fromEntries(
        fields.map((field) => [
          field.key,
          savedValue(
            writable,
            `${settingsEntry.section}.${entryName}.${field.key}`,
          ),
        ]),
      ),
      ...values,
    };
    const shown = fields.filter((field) => applies(field, current));
    const saved = channelValues(
      context,
      fields,
      Object.fromEntries(
        Object.entries(values).filter(([key]) =>
          shown.some((field) => field.key === key),
        ),
      ),
      false,
    );
    const { [settingsEntry.defaultField ?? '']: makeDefault, ...settings } =
      saved;
    if (settingsEntry.section === 'mailers')
      checkSmtpPassword(
        context,
        writable,
        `${settingsEntry.section}.${entryName}`,
        settings,
      );
    const plans = [
      planLeafPatch(
        writable,
        `${settingsEntry.section}.${entryName}`,
        nested(settings),
      ),
      unattached
        ? entries.planCreate(name, {
            type: entry.type,
            [settingsEntry.reference]: entryName,
            ...(enabled === false ? { enabled: false } : {}),
          })
        : entries.planPatch(name, enabled === undefined ? {} : { enabled }),
      ...(settingsEntry.defaultKey &&
      makeDefault === true &&
      defaultEntry(writable, settingsEntry) !== entryName
        ? [
            planLeafPatch(writable, settingsEntry.section, {
              [settingsEntry.defaultKey]: entryName,
            }),
          ]
        : []),
    ];
    return settingsChange(
      await commitNamedEntryChanges(writable, combine(plans), {
        expectedRevision: revision,
        actor,
      }),
    );
  }
  const saved = channelValues(context, fields, values, false);
  if (entry.type === 'smtp')
    checkSmtpPassword(
      context,
      writable,
      `${NOTIFICATION_CHANNELS_PATH}.${name}`,
      saved,
    );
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
  types: readonly SettingsChannelType[] = [],
): Promise<NotificationSettingsChange> {
  const writable = requireWritable(context, config);
  const channel = configuredChannels(writable).find(
    (entry) => entry.name === name,
  );
  if (!channel) throw channelNotFound(context, name);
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
  const settingsEntry = types.find(
    (item) => item.type === channel.type,
  )?.settingsEntry;
  const entryName = settingsEntry
    ? referencedEntry(writable, settingsEntry, name)
    : undefined;
  if (plan.ok && settingsEntry && entryName) {
    // The channel and its entry go together, never the channel alone while something else still uses the entry.
    const users = entryUsers(
      writable,
      types,
      settingsEntry,
      entryName,
      name,
      (value) => resolveRequestText(context, value),
      (other) =>
        notificationText(context, 'settings.usedByChannel', { name: other }),
    );
    if (users.length)
      throw settingsError(context, {
        status: 'FAILED_PRECONDITION',
        reason: 'NOTIFICATION_CHANNEL_ENTRY_IN_USE',
        key: 'errors.channelEntryInUse',
        params: { name, entry: entryName, users: users.join(', ') },
      });
    const entryPlan = namedEntryConfig(
      writable,
      settingsEntry.section,
    ).planDelete(entryName);
    const plans: NamedEntryChangePlan[] = [plan];
    if (entryPlan.ok) plans.push(entryPlan);
    if (
      entryPlan.ok &&
      settingsEntry.defaultKey &&
      defaultEntry(writable, settingsEntry) === entryName
    )
      plans.push({
        changes: [
          {
            op: 'unset',
            path: `${settingsEntry.section}.${settingsEntry.defaultKey}`,
          },
        ],
        shadowed: [],
      });
    return settingsChange(
      await commitNamedEntryChanges(writable, combine(plans), {
        expectedRevision: writable.revisions().store,
        actor,
      }),
    );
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
 * The jobs configuration deliveries run on, as the deployment named it in `notification.jobs` or `jobs.default`; `null`
 * when it names none and deliveries follow the default. The deployment chooses it, because a backend that only one
 * process sees must not be picked for a deployment of several.
 */
function jobsBackend(config: AppConfigAccessor): string | null {
  return (
    config.get<string>(NOTIFICATION_JOBS_KEY) ??
    config.get<string>('jobs.default') ??
    null
  );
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
      key: 'logs',
      title: coreText('groups.logs', 'Delivery log'),
      fields: [
        {
          key: 'notification.logs.retentionDays',
          label: coreText('retentionDays', 'Keep records for'),
          description: coreText(
            'retentionDaysHint',
            'Finished notifications older than this are deleted automatically. Enter 0 to keep them forever.',
          ),
          input: 'number',
          min: 0,
          max: 36500,
          unit: coreText('daysUnit', 'days'),
        },
        {
          key: 'notification.logs.pruneBatchSize',
          label: coreText(
            'pruneBatchSize',
            'Notifications deleted in one batch',
          ),
          description: coreText(
            'pruneBatchSizeHint',
            'Lower this if cleanup slows the database down.',
          ),
          input: 'number',
          min: 1,
          max: 500,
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
  if (key === 'notification.logs.retentionDays') return 90;
  if (key === 'notification.logs.pruneBatchSize') return 100;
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
