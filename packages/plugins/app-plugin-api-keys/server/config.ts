/**
 * `apiKeys` in the application's configuration. The four key rules an administrator changes in System settings › API
 * keys › Key rules are writable and read on every use, so a value saved from the page, `config.yml`, an environment
 * variable or `config.locked` decide them in the configuration's usual order. Which administration routes are mounted
 * is decided at deployment and requires a restart.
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
   * Allow personal keys to inherit the owner’s permissions ("same as me": `permissions: null`). Off by default.
   * Account management still requires a signed-in session. Existing keys keep working either way.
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
  /** @deprecated Configure the in-app channel under notification.channels and remove this option. */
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

/** The ranges of the rules counted in days, by field, each with what a value outside it is told. */
const DAY_RULES = {
  personalMaxDays: {
    accepts: (days: number) => days >= 0 && days <= MAX_RULE_DAYS,
    message: `must be 0 for no limit or a whole number of days from 1 to ${MAX_RULE_DAYS}.`,
  },
  maxScopedKeyDays: {
    accepts: (days: number) => days >= 0 && days <= MAX_RULE_DAYS,
    message: `must be 0 for no limit or a whole number of days from 1 to ${MAX_RULE_DAYS}.`,
  },
  personalDefaultDays: {
    accepts: (days: number) => days >= 1 && days <= MAX_RULE_DAYS,
    message: `must be a whole number of days from 1 to ${MAX_RULE_DAYS}.`,
  },
  idleDisableDays: {
    accepts: (days: number) =>
      days === 0 || (days >= MIN_IDLE_DISABLE_DAYS && days <= MAX_RULE_DAYS),
    message: `must be 0 to turn it off or a whole number of days from ${MIN_IDLE_DISABLE_DAYS} to ${MAX_RULE_DAYS}, leaving a week for the reminder.`,
  },
} as const;

type DayRuleField = keyof typeof DAY_RULES;

/** Whether `days` is unset, `null` or a whole number in `field`'s range. */
const inRange = (field: DayRuleField, days: unknown) =>
  days === undefined ||
  days === null ||
  (isWholeNumber(days) && DAY_RULES[field].accepts(days));

/**
 * Checks the rules wherever they come from, as startup, every reload, `config check` and every save do, in three passes:
 * what the deployment itself sets (config.yml and the environment), so a value saved to the store cannot hide an
 * invalid one underneath; whether the former name `maxScopedKeyDays` disagrees with `personalMaxDays` there; and the
 * values that apply, with the default expiry against the longest allowed.
 */
export function validateApiKeysConfig(
  value: ApiKeysConfig,
  context: ConfigValidationContext,
): void {
  const explicit = (path: string) =>
    context.isUserProvided(path) || context.isStored?.(path) === true;
  // What the deployment sets at `path`; a host without layers counts a stored value as not the deployment's.
  const deployed = (path: keyof ApiKeysConfig): unknown =>
    context.deployed
      ? context.deployed(path)
      : context.isStored?.(path) !== true && context.isUserProvided(path)
        ? value[path]
        : undefined;
  for (const path of ['keyAdministrationRoutes', 'systemApiKeyRoutes'] as const)
    if (value[path] !== undefined && typeof value[path] !== 'boolean')
      context.error(path, 'must be a boolean.');
  if (
    value.inboxChannel !== undefined &&
    (typeof value.inboxChannel !== 'string' || !value.inboxChannel.trim())
  )
    context.error('inboxChannel', 'must be a non-empty channel name.');
  else if (value.inboxChannel !== undefined)
    context.warning(
      'inboxChannel',
      'Remove deprecated apiKeys.inboxChannel. Configure the in-app channel under notification.channels instead.',
    );
  if (
    value.allowSameAsMe !== undefined &&
    value.allowSameAsMe !== null &&
    typeof value.allowSameAsMe !== 'boolean'
  )
    context.error('allowSameAsMe', 'must be a boolean.');

  // 1. What the deployment sets, each on its own, whatever the store saves over it.
  const refused = new Set<DayRuleField>();
  for (const field of Object.keys(DAY_RULES) as DayRuleField[])
    if (!inRange(field, deployed(field))) {
      context.error(field, DAY_RULES[field].message);
      refused.add(field);
    }

  // 2. The former name against the current one, both as the deployment sets them.
  const deployedLegacy = deployed('maxScopedKeyDays');
  const legacyApplies =
    deployedLegacy !== undefined && !refused.has('maxScopedKeyDays');
  if (legacyApplies) {
    const deployedMax = deployed('personalMaxDays');
    if (deployedMax === undefined)
      context.warning(
        'maxScopedKeyDays',
        'is a former name: rename it to apiKeys.personalMaxDays.',
        { fix: 'Rename apiKeys.maxScopedKeyDays to apiKeys.personalMaxDays.' },
      );
    else if (
      !refused.has('personalMaxDays') &&
      ruleDays(deployedMax) !== ruleDays(deployedLegacy)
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

  // 3. The values that apply, a saved one included, and how they fit together.
  for (const field of [
    'personalMaxDays',
    'personalDefaultDays',
    'idleDisableDays',
  ] as const)
    if (!refused.has(field) && !inRange(field, value[field])) {
      context.error(field, DAY_RULES[field].message);
      refused.add(field);
    }
  // A personalMaxDays that is set, saved to the store or not, wins over the former name; without one, the former
  // name sets the limit.
  const max =
    !explicit('personalMaxDays') && legacyApplies
      ? ruleDays(deployedLegacy)
      : ruleDays(value.personalMaxDays);
  const defaultDays = value.personalDefaultDays;
  // Left at its default, it follows a shorter longest-allowed instead.
  if (
    !refused.has('personalDefaultDays') &&
    !refused.has('personalMaxDays') &&
    isWholeNumber(defaultDays) &&
    explicit('personalDefaultDays') &&
    max !== null &&
    defaultDays > max
  )
    context.error(
      'personalDefaultDays',
      'cannot be longer than apiKeys.personalMaxDays.',
    );
}

/** Declares `apiKeys`: register it in the application's configuration as `apiKeys`. */
export function defineApiKeysConfig(): AppConfigFactory<ApiKeysConfig> {
  return defineAppConfig<ApiKeysConfig>({
    defaults: {
      keyAdministrationRoutes: true,
      systemApiKeyRoutes: true,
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
        description:
          'Deprecated. Configure the in-app channel under notification.channels.',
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
