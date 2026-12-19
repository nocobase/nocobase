/**
 * `apiKeys` in the application's configuration. The four key rules an administrator changes in System settings › API
 * keys › Key rules are writable and read on every use, so a value saved from the page, `config.yml`, an environment
 * variable or `config.locked` decide them in the configuration's usual order. Which administration routes are mounted
 * and the reminder channel are the deployment's and need a restart.
 *
 * In the configuration `0` means "no limit" for `personalMaxDays` and "off" for `idleDisableDays`; a `null` or a
 * missing value in `config.yml` means the same. The HTTP API and the page show both as `null`.
 */
import {
  defineAppConfig,
  envBoolean,
  envInteger,
  type AppConfigFactory,
  type ConfigValidationContext,
  type EnvironmentMapping,
} from '@nocobase/app-server/config';

/** `apiKeys` in the application's configuration. */
export interface ApiKeysConfig {
  /** Mount the member key and rule administration HTTP API. Defaults to true. */
  readonly keyAdministrationRoutes?: boolean;
  /** Mount the system key management HTTP API. Defaults to true. */
  readonly systemApiKeyRoutes?: boolean;
  /**
   * Whether a person may create a key that is them in full ("same as me": `permissions: null`). Off unless set: such a
   * key can do everything its owner can, account endpoints included. Keys that exist keep working either way.
   */
  readonly allowSameAsMe?: boolean | null;
  /** The longest a personal key with permissions may live, in days, from 1 to 365; `0` or `null` sets no limit. */
  readonly personalMaxDays?: number | null;
  /**
   * The expiry a new personal key starts with, in days, from 1 to 365 and no longer than `personalMaxDays`. Unset, it
   * is 90 days, or `personalMaxDays` when that is shorter.
   */
  readonly personalDefaultDays?: number | null;
  /** After how many unused days a key is disabled, from 8 to 365; `0` or `null` never disables a key for being idle. */
  readonly idleDisableDays?: number | null;
  /** @deprecated The former name of `personalMaxDays`, read while `personalMaxDays` is not set. */
  readonly maxScopedKeyDays?: number | null;
  /** The in-app channel reminders about idle keys go to; `inbox` unless set. */
  readonly inboxChannel?: string;
}

/** The rules an administrator may change at runtime, by their name in `apiKeys`. */
export const API_KEY_RULE_FIELDS = [
  'allowSameAsMe',
  'personalMaxDays',
  'personalDefaultDays',
  'idleDisableDays',
] as const;

export type ApiKeyRuleField = (typeof API_KEY_RULE_FIELDS)[number];

/** The expiry a new key with permissions starts with, when no rule says otherwise. */
export const DEFAULT_EXPIRY_DAYS = 90;
/** The longest any rule counts, in days. */
export const MAX_RULE_DAYS = 365;
/** Idle disabling leaves a week for the reminder sent before a key is disabled. */
export const MIN_IDLE_DISABLE_DAYS = 8;

/** The environment variables that set the rules, by variable. */
export const API_KEYS_ENVIRONMENT: Readonly<
  Record<string, EnvironmentMapping>
> = {
  API_KEYS_ALLOW_SAME_AS_ME: envBoolean('allowSameAsMe', {
    description:
      'Whether a person may create a personal API key that acts as them in full.',
  }),
  API_KEYS_PERSONAL_MAX_DAYS: envInteger('personalMaxDays', {
    description:
      'The longest a personal API key with permissions may live, in days; 0 sets no limit.',
  }),
  API_KEYS_PERSONAL_DEFAULT_DAYS: envInteger('personalDefaultDays', {
    description: 'The expiry a new personal API key starts with, in days.',
  }),
  API_KEYS_IDLE_DISABLE_DAYS: envInteger('idleDisableDays', {
    description:
      'After how many unused days an API key is disabled; 0 turns idle disabling off.',
  }),
};

const isWholeNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value);

/** A limit in days as the rules use it: a positive whole number, or `null` for none (`0`, `null` or unset). */
export function ruleDays(value: unknown): number | null {
  return isWholeNumber(value) && value > 0 ? value : null;
}

/**
 * Checks the rules wherever they come from, as startup, every reload, `config check` and every save do: the ranges, the
 * default expiry against the longest allowed, and the former name `maxScopedKeyDays`.
 */
export function validateApiKeysConfig(
  value: ApiKeysConfig,
  context: ConfigValidationContext,
): void {
  const explicit = (path: string) =>
    context.isUserProvided(path) || context.isStored?.(path) === true;
  for (const path of ['keyAdministrationRoutes', 'systemApiKeyRoutes'] as const)
    if (value[path] !== undefined && typeof value[path] !== 'boolean')
      context.error(path, 'must be a boolean.');
  if (
    value.inboxChannel !== undefined &&
    (typeof value.inboxChannel !== 'string' || !value.inboxChannel.trim())
  )
    context.error('inboxChannel', 'must be a non-empty channel name.');
  if (
    value.allowSameAsMe !== undefined &&
    value.allowSameAsMe !== null &&
    typeof value.allowSameAsMe !== 'boolean'
  )
    context.error('allowSameAsMe', 'must be a boolean.');

  const maxDays = (path: 'personalMaxDays' | 'maxScopedKeyDays') => {
    const days = value[path];
    if (days === undefined || days === null) return true;
    if (isWholeNumber(days) && days >= 0 && days <= MAX_RULE_DAYS) return true;
    context.error(
      path,
      `must be 0 for no limit or a whole number of days from 1 to ${MAX_RULE_DAYS}.`,
    );
    return false;
  };
  maxDays('personalMaxDays');
  let max = ruleDays(value.personalMaxDays);
  if (value.maxScopedKeyDays !== undefined && maxDays('maxScopedKeyDays')) {
    const legacy = ruleDays(value.maxScopedKeyDays);
    // The two names are compared as the deployment sets them (config.yml and the environment), before a value saved
    // to the store applies over both: a saved value may replace the former name, but cannot hide that config.yml
    // disagrees with itself. A host without layers counts a stored value as not the deployment's.
    const deployedMax = context.deployed
      ? context.deployed('personalMaxDays')
      : context.isStored?.('personalMaxDays') !== true &&
          context.isUserProvided('personalMaxDays')
        ? value.personalMaxDays
        : undefined;
    if (deployedMax === undefined) {
      // A value saved to the store wins over the former name; without one, the former name sets the limit.
      if (!explicit('personalMaxDays')) max = legacy;
      context.warning(
        'maxScopedKeyDays',
        'is a former name: rename it to apiKeys.personalMaxDays.',
        { fix: 'Rename apiKeys.maxScopedKeyDays to apiKeys.personalMaxDays.' },
      );
    } else if (
      (deployedMax === null ||
        (isWholeNumber(deployedMax) &&
          deployedMax >= 0 &&
          deployedMax <= MAX_RULE_DAYS)) &&
      ruleDays(deployedMax) !== legacy
    )
      context.error(
        'maxScopedKeyDays',
        'is a former name of apiKeys.personalMaxDays and disagrees with it: remove it.',
        { fix: 'Remove apiKeys.maxScopedKeyDays.' },
      );
    else
      context.warning(
        'maxScopedKeyDays',
        'is a former name of apiKeys.personalMaxDays, which is also set: remove it.',
        { fix: 'Remove apiKeys.maxScopedKeyDays.' },
      );
  }

  const defaultDays = value.personalDefaultDays;
  if (defaultDays !== undefined && defaultDays !== null) {
    if (
      !isWholeNumber(defaultDays) ||
      defaultDays < 1 ||
      defaultDays > MAX_RULE_DAYS
    )
      context.error(
        'personalDefaultDays',
        `must be a whole number of days from 1 to ${MAX_RULE_DAYS}.`,
      );
    // Left at its default, it follows a shorter longest-allowed instead.
    else if (
      explicit('personalDefaultDays') &&
      max !== null &&
      defaultDays > max
    )
      context.error(
        'personalDefaultDays',
        'cannot be longer than apiKeys.personalMaxDays.',
      );
  }

  const idle = value.idleDisableDays;
  if (
    idle !== undefined &&
    idle !== null &&
    !(
      isWholeNumber(idle) &&
      (idle === 0 || (idle >= MIN_IDLE_DISABLE_DAYS && idle <= MAX_RULE_DAYS))
    )
  )
    context.error(
      'idleDisableDays',
      `must be 0 to turn it off or a whole number of days from ${MIN_IDLE_DISABLE_DAYS} to ${MAX_RULE_DAYS}, leaving a week for the reminder.`,
    );
}

/** Declares `apiKeys`: register it in the application's configuration as `apiKeys`. */
export function defineApiKeysConfig(): AppConfigFactory<ApiKeysConfig> {
  return defineAppConfig<ApiKeysConfig>({
    defaults: {
      keyAdministrationRoutes: true,
      systemApiKeyRoutes: true,
      inboxChannel: 'inbox',
      allowSameAsMe: false,
      personalMaxDays: 0,
      personalDefaultDays: DEFAULT_EXPIRY_DAYS,
      idleDisableDays: 0,
    },
    // The section is named after keys, but none of its fields is a credential.
    fields: {
      keyAdministrationRoutes: {
        secret: false,
        description:
          'Mount the member key and key rule administration HTTP API.',
      },
      systemApiKeyRoutes: {
        secret: false,
        description: 'Mount the system key management HTTP API.',
      },
      inboxChannel: {
        secret: false,
        description: 'The in-app channel reminders about idle keys go to.',
      },
      allowSameAsMe: {
        secret: false,
        description:
          'Whether a person may create a personal key that acts as them in full.',
      },
      personalMaxDays: {
        secret: false,
        description: `The longest a personal key with permissions may live, in days (1–${MAX_RULE_DAYS}); 0 sets no limit.`,
      },
      personalDefaultDays: {
        secret: false,
        description: `The expiry a new personal key starts with, in days (1–${MAX_RULE_DAYS}); unset, 90 days or the longest allowed when that is shorter.`,
      },
      idleDisableDays: {
        secret: false,
        description: `After how many unused days a key is disabled (${MIN_IDLE_DISABLE_DAYS}–${MAX_RULE_DAYS}); 0 turns it off.`,
      },
      maxScopedKeyDays: {
        secret: false,
        type: 'number',
        description: 'Former name of personalMaxDays.',
      },
    },
    env: API_KEYS_ENVIRONMENT,
    writable: [...API_KEY_RULE_FIELDS],
    apply: {
      '*': 'restart',
      ...Object.fromEntries(
        API_KEY_RULE_FIELDS.map((field) => [field, 'live' as const]),
      ),
    },
    liveMode: 'read-on-use',
    validate: validateApiKeysConfig,
  });
}
