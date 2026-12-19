/**
 * What System settings › API keys › Key rules reads and saves: the rules as they apply now, where each comes from and
 * whether the page can change it, and a change saved to the configuration store over the deployment's values.
 *
 * The page and the HTTP API say `null` for "no limit" and "off"; the configuration says `0`, so a value from
 * `config.yml` can be overridden with "no limit" and restored again.
 */
import {
  AppConfigRevisionConflictError,
  commitNamedEntryChanges,
  planLeafPatch,
  type AppConfigAccessor,
  type AppConfigItem,
  type NamedEntryChangePlan,
} from '@nocobase/app-server/config';
import { ApiError } from '@nocobase/app-server/router';

import {
  API_KEY_RULE_FIELDS,
  ruleDays,
  type ApiKeyRuleField,
  type ApiKeysConfig,
} from './config.js';
import {
  readConfiguredRules,
  resolveRules,
  ruleIsSet,
  type ApiKeyRules,
} from './rules.js';

/** Where a rule's value comes from: a default, `config.yml`, an environment variable, this page or the code. */
export type ApiKeyRuleSource =
  'default' | 'config' | 'environment' | 'store' | 'code';

/** How one rule can be changed here. */
export interface ApiKeyRuleSetting {
  readonly source: ApiKeyRuleSource;
  /** Whether the reader can change it here and the change is the value in use. */
  readonly editable: boolean;
  /**
   * Why the configuration keeps it as it is: `storeDisabled` (the application saves no settings at runtime), `locked`
   * (`config.locked`), `shadowedByEnv` (an environment variable sets it) or `notWritable`.
   */
  readonly readonlyReason?: string;
  /** The environment variable that sets it. */
  readonly env?: string;
  /** A value saved here is in use over the deployment's; restoring removes it. */
  readonly stored: boolean;
  /** The saved value hides one from `config.yml`. */
  readonly overridden: boolean;
  /** For a stored value, what restoring returns to, in the page's terms (`null` for "no limit" or "off"). */
  readonly restoreValue?: boolean | number | null;
}

/** How the rules can be saved; absent when the application cannot change its configuration at runtime. */
export interface ApiKeyRulesConfiguration {
  /** The store revision a change is saved over; a change over another one is refused as a conflict. */
  readonly revision: string;
  readonly storeEnabled: boolean;
  /** Whether the reader may change the rules (`resource:apiKeys` `manage`). */
  readonly canConfigure: boolean;
}

/** `GET /api/apiKeys/rules`. */
export interface ApiKeyRulesView extends ApiKeyRules {
  /** No longer used: each key keeps the idle rule it took when it was issued or rotated. */
  readonly idleSince: null;
  readonly configuration?: ApiKeyRulesConfiguration;
  readonly fields: Readonly<Record<ApiKeyRuleField, ApiKeyRuleSetting>>;
}

/** What `PATCH /api/apiKeys/rules` changes; a rule left out stays as it is. */
export interface ApiKeyRulesUpdate {
  /** `configuration.revision` as it was read. */
  readonly revision: string;
  readonly allowSameAsMe?: boolean;
  /** `null` for no limit. */
  readonly personalMaxDays?: number | null;
  readonly personalDefaultDays?: number;
  /** `null` turns idle disabling off. */
  readonly idleDisableDays?: number | null;
  /** Remove the values saved here, for every rule (`true`) or the ones named, returning to `config.yml` or the defaults. */
  readonly restore?: true | readonly ApiKeyRuleField[];
}

/** What a save did, as the configuration answers it. */
export interface ApiKeyRulesChange {
  /** `now`, or `shadowed` while an environment variable keeps a value in use. */
  readonly takesEffect: 'now' | 'restart' | 'restartAll' | 'shadowed';
  readonly hint?: string;
  readonly shadowed: readonly {
    readonly path: string;
    readonly variable?: string;
  }[];
}

const SOURCES: Readonly<Record<AppConfigItem['source'], ApiKeyRuleSource>> = {
  defaults: 'default',
  deployment: 'config',
  store: 'store',
  env: 'environment',
  runtime: 'code',
};

const pathOf = (field: ApiKeyRuleField) => `apiKeys.${field}`;

/** The longest lifetime `maxScopedKeyDays`, its former name, sets in config.yml, in the page's terms; `undefined` without it. */
function legacyMaxDays(
  config: Pick<AppConfigAccessor, 'get' | 'provenance'>,
): number | null | undefined {
  return config.provenance?.('apiKeys.maxScopedKeyDays')?.source ===
    'deployment'
    ? ruleDays(config.get('apiKeys.maxScopedKeyDays'))
    : undefined;
}

type ReadableConfig = Pick<
  AppConfigAccessor,
  'get' | 'provenance' | 'items' | 'update' | 'revisions' | 'status'
>;

function configurationOf(
  config: ReadableConfig,
  canConfigure: boolean,
): ApiKeyRulesConfiguration | undefined {
  if (!config.update || !config.revisions || !config.status) return undefined;
  return {
    revision: config.revisions().store,
    storeEnabled: config.status().store.name !== 'none',
    canConfigure,
  };
}

/** The rules as they apply now, with where each comes from and whether the reader can change it here. */
export function readRulesView(
  config: ReadableConfig,
  canConfigure: boolean,
): ApiKeyRulesView {
  const configuration = configurationOf(config, canConfigure);
  const items = new Map(
    (config.items?.() ?? []).map((item) => [item.path, item]),
  );
  const section = config.get<ApiKeysConfig>('apiKeys') ?? {};
  const isSet = ruleIsSet(config, section);
  // While `personalMaxDays` is left at its default, the former name in config.yml sets it.
  const fromConfigYml = legacyMaxDays(config) !== undefined;
  /** What a rule becomes once the value saved here is removed, with the rules that follow it, in the page's terms. */
  const restored = (field: ApiKeyRuleField, item: AppConfigItem) =>
    resolveRules({ ...section, [field]: item.baseValue }, (other) =>
      other === field ? item.baseSource?.source === 'deployment' : isSet(other),
    )[field];
  const fields = Object.fromEntries(
    API_KEY_RULE_FIELDS.map((field): [ApiKeyRuleField, ApiKeyRuleSetting] => {
      const item = items.get(pathOf(field));
      if (!item)
        return [
          field,
          {
            source: 'default',
            editable: false,
            readonlyReason: 'notWritable',
            stored: false,
            overridden: false,
          },
        ];
      const editable =
        canConfigure && configuration?.storeEnabled === true && item.editable;
      const fromLegacy = field === 'personalMaxDays' && fromConfigYml;
      return [
        field,
        {
          source:
            item.source === 'defaults' && fromLegacy
              ? 'config'
              : SOURCES[item.source],
          editable,
          ...(item.editable || !item.readonlyReason
            ? {}
            : { readonlyReason: item.readonlyReason }),
          ...(item.source === 'env' && item.variable
            ? { env: item.variable }
            : {}),
          stored: item.stored,
          overridden:
            item.stored &&
            (item.baseSource?.source === 'deployment' || fromLegacy),
          ...(item.stored ? { restoreValue: restored(field, item) } : {}),
        },
      ];
    }),
  ) as Record<ApiKeyRuleField, ApiKeyRuleSetting>;
  return {
    ...readConfiguredRules(config),
    idleSince: null,
    ...(configuration ? { configuration } : {}),
    fields,
  };
}

/**
 * Saves the rules that changed to the configuration store and removes the ones to restore. Values are checked by the
 * `apiKeys` validator, so a value out of range is refused as `CONFIG_INVALID`; a stale revision as
 * `CONFIG_REVISION_CONFLICT`.
 */
export async function updateRules(
  config: AppConfigAccessor,
  { revision, restore, ...input }: ApiKeyRulesUpdate,
  actor: string,
): Promise<ApiKeyRulesChange> {
  if (!config.update || !config.layers || !config.isStored)
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'API_KEY_RULES_READ_ONLY',
      domain: 'apiKeys',
      message: 'This application cannot change its configuration at runtime.',
    });
  const restored: readonly ApiKeyRuleField[] =
    restore === true ? API_KEY_RULE_FIELDS : (restore ?? []);
  const both = restored.filter((field) => input[field] !== undefined);
  if (both.length)
    throw new ApiError({
      status: 'INVALID_ARGUMENT',
      reason: 'INVALID_RULES',
      domain: 'apiKeys',
      message: 'Restore a rule or change it, not both.',
      fieldViolations: both.map((field) => ({
        field,
        description: 'is both restored and changed.',
      })),
    });
  // The configuration says 0 for "no limit" and "off", so a null here can override a limit from config.yml.
  let personalMaxDays =
    input.personalMaxDays === null ? 0 : input.personalMaxDays;
  const unset: NamedEntryChangePlan['changes'][number][] = restored
    .filter((field) => config.isStored!(pathOf(field)))
    .map((field) => ({ op: 'unset', path: pathOf(field) }));
  const legacy = legacyMaxDays(config);
  const extra: NamedEntryChangePlan['changes'][number][] = [];
  // While the former name sets the longest lifetime, `personalMaxDays` itself is at its default of 0, so "no limit" has
  // to be saved as a value and the former name's value is reached by removing the one saved. Only the exact value
  // compares equal: anything else, a negative number included, is saved and checked like any other value.
  if (personalMaxDays !== undefined && legacy !== undefined) {
    const path = pathOf('personalMaxDays');
    if (personalMaxDays === (legacy ?? 0)) {
      if (config.isStored(path)) extra.push({ op: 'unset', path });
      personalMaxDays = undefined;
    } else if (
      personalMaxDays === 0 &&
      config.provenance?.(path)?.source !== 'env'
    ) {
      extra.push({ op: 'set', path, value: 0 });
      personalMaxDays = undefined;
    }
  }
  const plan = planLeafPatch(config, 'apiKeys', {
    allowSameAsMe: input.allowSameAsMe,
    personalMaxDays,
    personalDefaultDays: input.personalDefaultDays,
    idleDisableDays: input.idleDisableDays === null ? 0 : input.idleDisableDays,
  });
  unset.push(...extra);
  let committed: Awaited<ReturnType<typeof commitNamedEntryChanges>>;
  try {
    committed = await commitNamedEntryChanges(
      config,
      { changes: [...plan.changes, ...unset], shadowed: plan.shadowed },
      { expectedRevision: revision, actor },
    );
  } catch (error) {
    // Another process saved first, and this one may not have read it yet: read the store now, so the page loads the
    // rules and the revision it is told to save over instead of the ones it already had.
    if (error instanceof AppConfigRevisionConflictError)
      await config.reload().catch(() => undefined);
    throw error;
  }
  const { takesEffect, hint, shadowed } = committed;
  return { takesEffect, ...(hint ? { hint } : {}), shadowed };
}
