/**
 * The rules for API keys, read from `apiKeys` in the application's configuration each time they are used, so a value
 * saved from System settings › API keys › Key rules applies at once. They act on keys made or rotated afterwards; a key
 * keeps the idle rule it took when it was issued or last rotated.
 */
import type { AppConfigAccessor } from '@nocobase/app-server/config';

import {
  DEFAULT_EXPIRY_DAYS,
  ruleDays,
  type ApiKeyRuleField,
  type ApiKeysConfig,
} from './config.js';

export { DEFAULT_EXPIRY_DAYS } from './config.js';

/** The rules as they apply now. */
export interface ApiKeyRules {
  /** Whether a person may create a key that acts as them in full ("same as me"). */
  readonly allowSameAsMe: boolean;
  /** The longest a personal key with permissions may live, in days; null allows "never expires". */
  readonly personalMaxDays: number | null;
  /** The expiry a new personal key starts with, in days. */
  readonly personalDefaultDays: number;
  /** After how many days unused a key is disabled; null when keys are never disabled for being idle. */
  readonly idleDisableDays: number | null;
}

/**
 * The rules from `apiKeys`. `explicit` tells whether a rule was set rather than left at its default; without it a rule
 * counts as set when it has a value, as in an application that declares no `apiKeys` section.
 */
export function resolveRules(
  config: ApiKeysConfig | undefined,
  explicit: (field: ApiKeyRuleField) => boolean = (field) =>
    config?.[field] !== undefined && config[field] !== null,
): ApiKeyRules {
  // `maxScopedKeyDays` is the former name, read while `personalMaxDays` is not set.
  const personalMaxDays =
    !explicit('personalMaxDays') && config?.maxScopedKeyDays !== undefined
      ? ruleDays(config.maxScopedKeyDays)
      : ruleDays(config?.personalMaxDays);
  const chosen = explicit('personalDefaultDays')
    ? ruleDays(config?.personalDefaultDays)
    : null;
  const fallback = Math.min(
    DEFAULT_EXPIRY_DAYS,
    personalMaxDays ?? DEFAULT_EXPIRY_DAYS,
  );
  return {
    allowSameAsMe: config?.allowSameAsMe === true,
    personalMaxDays,
    personalDefaultDays:
      chosen === null
        ? fallback
        : Math.min(chosen, personalMaxDays ?? Number.POSITIVE_INFINITY),
    idleDisableDays: ruleDays(config?.idleDisableDays),
  };
}

/** Whether a rule was set rather than left at its default, by where its value comes from. */
export function ruleIsSet(
  config: Pick<AppConfigAccessor, 'get' | 'provenance'>,
  section: ApiKeysConfig | undefined = config.get<ApiKeysConfig>('apiKeys'),
): (field: ApiKeyRuleField) => boolean {
  return (field) => {
    const origin = config.provenance?.(`apiKeys.${field}`);
    return origin
      ? origin.source !== 'defaults'
      : section?.[field] !== undefined && section[field] !== null;
  };
}

/** The rules from an application's configuration, telling a rule left at its default by where its value comes from. */
export function readConfiguredRules(
  config: Pick<AppConfigAccessor, 'get' | 'provenance'>,
): ApiKeyRules {
  const section = config.get<ApiKeysConfig>('apiKeys');
  return resolveRules(section, ruleIsSet(config, section));
}
